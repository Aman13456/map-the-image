import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { QuestionData, PartData } from '../types/question';
import { computeLayout, computeArrows, shuffleArray } from '../utils/layout';

interface Props {
  questionData: QuestionData;
  mode: 'preview' | 'attempt';
}

export default function QuestionRenderer({ questionData, mode }: Props) {
  const [zoom, setZoom] = useState(1);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [shuffledAnswers, setShuffledAnswers] = useState<string[]>([]);
  const [results, setResults] = useState<Record<string, boolean> | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(800);

  useEffect(() => {
    const names = questionData.parts.map((p) => p.name);
    setShuffledAnswers(shuffleArray(names));
  }, [questionData]);

  useEffect(() => {
    if (mode === 'preview') {
      const all: Record<string, string> = {};
      questionData.parts.forEach((p) => {
        all[p.id] = p.name;
      });
      setAnswers(all);
    } else {
      setAnswers({});
      setResults(null);
    }
  }, [mode, questionData]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    observer.observe(el);
    setContainerWidth(el.clientWidth);
    return () => observer.disconnect();
  }, []);

  const leftParts = useMemo(
    () =>
      questionData.parts
        .filter((p) => p.side === 'left')
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [questionData.parts],
  );

  const rightParts = useMemo(
    () =>
      questionData.parts
        .filter((p) => p.side === 'right')
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [questionData.parts],
  );

  const layout = useMemo(() => {
    const aspectRatio =
      questionData.imageNaturalWidth / questionData.imageNaturalHeight;
    return computeLayout(
      containerWidth,
      aspectRatio,
      leftParts.length,
      rightParts.length,
    );
  }, [containerWidth, questionData, leftParts.length, rightParts.length]);

  const arrows = useMemo(
    () => computeArrows(layout, questionData.parts),
    [layout, questionData.parts],
  );

  // Draw image on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;

    canvas.width = layout.imgW * dpr;
    canvas.height = layout.imgH * dpr;
    canvas.style.width = `${layout.imgW}px`;
    canvas.style.height = `${layout.imgH}px`;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, layout.imgW, layout.imgH);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.drawImage(img, 0, 0, layout.imgW, layout.imgH);
    };
    img.src = questionData.image;
  }, [questionData.image, layout.imgW, layout.imgH]);

  const handleWheel = useCallback((e: WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = -e.deltaY * 0.002;
      setZoom((z) => Math.max(0.3, Math.min(4, z + delta)));
    }
  }, []);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const assignAnswer = useCallback((partId: string, answer: string) => {
    setAnswers((prev) => {
      const updated = { ...prev };
      for (const key of Object.keys(updated)) {
        if (updated[key] === answer) {
          delete updated[key];
        }
      }
      updated[partId] = answer;
      return updated;
    });
    setSelectedAnswer(null);
    setResults(null);
  }, []);

  const removeAnswer = useCallback((partId: string) => {
    setAnswers((prev) => {
      const updated = { ...prev };
      delete updated[partId];
      return updated;
    });
    setResults(null);
  }, []);

  const handleDragStart = (e: React.DragEvent, answer: string) => {
    e.dataTransfer.setData('text/plain', answer);
    e.dataTransfer.effectAllowed = 'move';
    setSelectedAnswer(answer);
  };

  const handleDrop = (e: React.DragEvent, partId: string) => {
    e.preventDefault();
    const answer = e.dataTransfer.getData('text/plain');
    if (answer) assignAnswer(partId, answer);
    setDragOverId(null);
  };

  const handleDragOver = (e: React.DragEvent, partId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverId(partId);
  };

  const handleInputClick = (partId: string) => {
    if (mode === 'preview') return;
    if (answers[partId]) {
      removeAnswer(partId);
      return;
    }
    if (selectedAnswer) {
      assignAnswer(partId, selectedAnswer);
    }
  };

  const handleAnswerClick = (answer: string) => {
    if (mode === 'preview') return;
    const assignedTo = Object.entries(answers).find(([, v]) => v === answer);
    if (assignedTo) {
      removeAnswer(assignedTo[0]);
      setSelectedAnswer(answer);
    } else if (selectedAnswer === answer) {
      setSelectedAnswer(null);
    } else {
      setSelectedAnswer(answer);
    }
  };

  const checkAnswers = () => {
    const res: Record<string, boolean> = {};
    questionData.parts.forEach((part) => {
      res[part.id] = answers[part.id] === part.name;
    });
    setResults(res);
  };

  const allAnswered = questionData.parts.every((p) => answers[p.id]);
  const isAnswerUsed = (name: string) => Object.values(answers).includes(name);

  const getArrowColor = (partId: string) => {
    if (!results) return '#64748b';
    return results[partId] ? '#16a34a' : '#dc2626';
  };

  const getInputStyle = (partId: string) => {
    const base =
      'w-full h-full rounded-lg border-2 text-sm font-medium flex items-center justify-center px-2 text-center transition-all cursor-pointer truncate';
    if (results) {
      if (results[partId])
        return `${base} border-green-500 bg-green-50 text-green-700`;
      return `${base} border-red-500 bg-red-50 text-red-700`;
    }
    if (dragOverId === partId)
      return `${base} border-blue-500 bg-blue-50 text-blue-700`;
    if (answers[partId])
      return `${base} border-slate-400 bg-white text-slate-700`;
    return `${base} border-dashed border-slate-300 bg-slate-50/50 text-slate-400`;
  };

  const correctCount = results
    ? Object.values(results).filter(Boolean).length
    : 0;

  function renderInput(part: PartData, side: 'left' | 'right', index: number) {
    const top =
      side === 'left'
        ? layout.leftStartY + index * (layout.inputHeight + layout.inputGap)
        : layout.rightStartY + index * (layout.inputHeight + layout.inputGap);
    const left = side === 'left' ? layout.leftInputX : layout.rightInputX;

    return (
      <div
        key={part.id}
        style={{
          position: 'absolute',
          left,
          top,
          width: layout.inputColWidth,
          height: layout.inputHeight,
        }}
        onDragOver={(e) => handleDragOver(e, part.id)}
        onDragLeave={() => setDragOverId(null)}
        onDrop={(e) => handleDrop(e, part.id)}
        onClick={() => handleInputClick(part.id)}
      >
        <div className={getInputStyle(part.id)}>
          {answers[part.id] || (mode === 'preview' ? '' : '?')}
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="w-full">
      {/* Zoom controls */}
      <div className="flex items-center gap-2 mb-3 px-1">
        <button
          onClick={() => setZoom((z) => Math.max(0.3, z - 0.2))}
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 text-lg font-bold"
        >
          -
        </button>
        <span className="text-sm text-slate-600 font-medium w-14 text-center">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => setZoom((z) => Math.min(4, z + 0.2))}
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 text-lg font-bold"
        >
          +
        </button>
        <button
          onClick={() => setZoom(1)}
          className="px-2 h-8 rounded-lg border border-slate-300 bg-white text-slate-500 text-xs hover:bg-slate-50"
        >
          Fit
        </button>
      </div>

      {/* Workspace viewport */}
      <div
        ref={viewportRef}
        className="overflow-auto bg-slate-50 rounded-xl border border-slate-200"
        style={{ maxHeight: '65vh' }}
      >
        <div
          style={{ transformOrigin: 'top left', transform: `scale(${zoom})` }}
        >
          <div
            style={{
              position: 'relative',
              width: layout.workspaceWidth,
              height: layout.workspaceHeight,
            }}
          >
            {/* Canvas image */}
            <div
              style={{
                position: 'absolute',
                left: layout.imageLeft,
                top: layout.imageTop,
                width: layout.imgW,
                height: layout.imgH,
                borderRadius: 8,
                overflow: 'hidden',
                boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
              }}
            >
              <canvas ref={canvasRef} className="block" />
            </div>

            {/* Marker dots */}
            {arrows.map((arrow) => (
              <div
                key={`dot-${arrow.partId}`}
                style={{
                  position: 'absolute',
                  left: arrow.dotX - 6,
                  top: arrow.dotY - 6,
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  backgroundColor: getArrowColor(arrow.partId),
                  border: '2px solid white',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
                  zIndex: 10,
                  transition: 'background-color 0.3s',
                }}
              />
            ))}

            {/* Input boxes */}
            {leftParts.map((part, i) => renderInput(part, 'left', i))}
            {rightParts.map((part, i) => renderInput(part, 'right', i))}

            {/* SVG arrows */}
            <svg
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: layout.workspaceWidth,
                height: layout.workspaceHeight,
                pointerEvents: 'none',
                zIndex: 5,
              }}
            >
              {arrows.map((arrow) => (
                <path
                  key={`arrow-${arrow.partId}`}
                  d={arrow.path}
                  fill="none"
                  stroke={getArrowColor(arrow.partId)}
                  strokeWidth={2}
                  strokeLinecap="round"
                  style={{ transition: 'stroke 0.3s' }}
                />
              ))}
            </svg>
          </div>
        </div>
      </div>

      {/* Answers section */}
      {mode === 'attempt' && (
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">
            Drag an answer to its input box, or click to select then click an
            input:
          </h3>
          <div className="flex flex-wrap gap-2 mb-4">
            {shuffledAnswers.map((name, i) => {
              const used = isAnswerUsed(name);
              const selected = selectedAnswer === name;
              return (
                <div
                  key={`${name}-${i}`}
                  draggable={!used || selected}
                  onDragStart={(e) => handleDragStart(e, name)}
                  onDragEnd={() => setSelectedAnswer(null)}
                  onClick={() => handleAnswerClick(name)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer select-none transition-all ${
                    used && !selected
                      ? 'bg-slate-100 text-slate-400 border border-slate-200 opacity-50'
                      : selected
                        ? 'bg-blue-600 text-white border border-blue-600 shadow-md scale-105'
                        : 'bg-white text-slate-700 border border-slate-300 hover:border-blue-400 hover:shadow-sm'
                  }`}
                >
                  {name}
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={checkAnswers}
              disabled={!allAnswered}
              className="px-6 py-3 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
            >
              Check Answers
            </button>
            {!allAnswered && (
              <span className="text-sm text-slate-400">
                Assign all {questionData.parts.length} answers first
              </span>
            )}
          </div>

          {results && (
            <div
              className={`mt-4 p-4 rounded-xl border ${
                correctCount === questionData.parts.length
                  ? 'bg-green-50 border-green-200'
                  : 'bg-amber-50 border-amber-200'
              }`}
            >
              <p className="font-semibold text-lg">
                {correctCount === questionData.parts.length ? (
                  <span className="text-green-700">
                    All correct! Great job!
                  </span>
                ) : (
                  <span className="text-amber-700">
                    {correctCount} of {questionData.parts.length} correct. Try
                    again!
                  </span>
                )}
              </p>
            </div>
          )}
        </div>
      )}

      {mode === 'preview' && (
        <div className="mt-4 p-3 bg-blue-50 rounded-xl border border-blue-200">
          <p className="text-sm text-blue-700 font-medium">
            Preview Mode - All answers are shown in their correct positions.
            This is how students will see the labeled diagram after answering
            correctly.
          </p>
        </div>
      )}
    </div>
  );
}
