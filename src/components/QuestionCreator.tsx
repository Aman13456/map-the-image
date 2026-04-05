import { useState, useRef, useEffect, useCallback, ChangeEvent } from 'react';
import { RawPart, QuestionData } from '../types/question';
import { generateId, calculatePlacements } from '../utils/layout';

interface Props {
  onSubmit: (data: QuestionData) => void;
}

export default function QuestionCreator({ onSubmit }: Props) {
  const [image, setImage] = useState<string | null>(null);
  const [imageSize, setImageSize] = useState<{ w: number; h: number } | null>(
    null,
  );
  const [parts, setParts] = useState<RawPart[]>([]);
  const [zoom, setZoom] = useState(1);
  const [editingPoint, setEditingPoint] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [partName, setPartName] = useState('');
  const [isListening, setIsListening] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        imgRef.current = img;
        setImage(dataUrl);
        setImageSize({ w: img.naturalWidth, h: img.naturalHeight });
        setParts([]);
        setEditingPoint(null);
        setZoom(1);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !imageSize) return;

    const dpr = window.devicePixelRatio || 1;
    const displayW = imageSize.w;
    const displayH = imageSize.h;

    canvas.width = displayW * dpr;
    canvas.height = displayH * dpr;
    canvas.style.width = `${displayW}px`;
    canvas.style.height = `${displayH}px`;

    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, displayW, displayH);
    ctx.drawImage(img, 0, 0, displayW, displayH);

    parts.forEach((part) => {
      const px = part.relativeX * displayW;
      const py = part.relativeY * displayH;

      ctx.beginPath();
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(59, 130, 246, 0.8)';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    });

    if (editingPoint) {
      const px = editingPoint.x * displayW;
      const py = editingPoint.y * displayH;

      ctx.beginPath();
      ctx.arc(px, py, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.8)';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
  }, [imageSize, parts, editingPoint]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    const clampedX = Math.max(0, Math.min(1, relX));
    const clampedY = Math.max(0, Math.min(1, relY));
    setEditingPoint({ x: clampedX, y: clampedY });
    setPartName('');
    setTimeout(() => nameInputRef.current?.focus(), 100);
  };

  const startListening = () => {
    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SR) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }
    const recognition = new SR();
    recognition.continuous = false;
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setPartName(transcript);
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    setIsListening(true);
    recognition.start();
  };

  const addPart = () => {
    if (!editingPoint || !partName.trim()) return;
    setParts((prev) => [
      ...prev,
      {
        id: generateId(),
        name: partName.trim(),
        relativeX: editingPoint.x,
        relativeY: editingPoint.y,
      },
    ]);
    setEditingPoint(null);
    setPartName('');
  };

  const deletePart = (id: string) => {
    setParts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSubmit = () => {
    if (!image || !imageSize || parts.length === 0) return;
    const processedParts = calculatePlacements(parts);
    const questionData: QuestionData = {
      id: generateId(),
      image,
      imageNaturalWidth: imageSize.w,
      imageNaturalHeight: imageSize.h,
      parts: processedParts,
    };
    onSubmit(questionData);
  };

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

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') addPart();
    if (e.key === 'Escape') {
      setEditingPoint(null);
      setPartName('');
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 mb-2">
          Question Creator
        </h1>
        <p className="text-slate-500 text-sm sm:text-base">
          Upload an image and click on it to label parts. Students will match
          labels to the correct locations.
        </p>
      </div>

      {/* Upload */}
      {!image && (
        <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-slate-300 rounded-2xl cursor-pointer bg-white hover:border-blue-400 hover:bg-blue-50/50 transition-all">
          <svg
            className="w-12 h-12 text-slate-400 mb-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <span className="text-slate-600 font-medium">
            Click to upload an image
          </span>
          <span className="text-slate-400 text-sm mt-1">
            PNG, JPG, SVG, WEBP
          </span>
          <input
            type="file"
            className="hidden"
            accept="image/*"
            onChange={handleImageUpload}
          />
        </label>
      )}

      {/* Image workspace */}
      {image && imageSize && (
        <>
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-4">
            {/* Toolbar */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-slate-600">
                  Click on the image to mark a part
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setZoom((z) => Math.max(0.3, z - 0.25))}
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 text-lg font-bold"
                >
                  -
                </button>
                <span className="text-sm text-slate-600 font-medium w-14 text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  onClick={() => setZoom((z) => Math.min(4, z + 0.25))}
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 text-lg font-bold"
                >
                  +
                </button>
                <button
                  onClick={() => setZoom(1)}
                  className="ml-1 px-2 h-8 rounded-lg border border-slate-300 bg-white text-slate-500 text-xs hover:bg-slate-50"
                >
                  Reset
                </button>
                <label className="ml-3 px-3 h-8 flex items-center rounded-lg bg-blue-50 text-blue-600 text-xs font-medium cursor-pointer hover:bg-blue-100 border border-blue-200">
                  Change Image
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleImageUpload}
                  />
                </label>
              </div>
            </div>

            {/* Canvas viewport */}
            <div
              ref={viewportRef}
              className="overflow-auto bg-slate-100/50"
              style={{ maxHeight: '65vh' }}
            >
              <div
                className="inline-block p-6 min-w-full"
                style={{ transformOrigin: 'top left' }}
              >
                <div
                  className="inline-block shadow-lg rounded-lg overflow-hidden"
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: 'top left',
                  }}
                >
                  <canvas
                    ref={canvasRef}
                    onClick={handleCanvasClick}
                    className="block cursor-crosshair"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Name dialog */}
          {editingPoint && (
            <div className="mb-4 p-4 bg-white rounded-xl border border-blue-200 shadow-sm animate-in">
              <p className="text-sm font-medium text-slate-700 mb-2">
                Name this part:
              </p>
              <div className="flex items-center gap-2">
                <input
                  ref={nameInputRef}
                  type="text"
                  value={partName}
                  onChange={(e) => setPartName(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type the part name..."
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none text-sm"
                />
                <button
                  onClick={startListening}
                  disabled={isListening}
                  className={`w-10 h-10 flex items-center justify-center rounded-lg border transition-all ${
                    isListening
                      ? 'bg-red-50 border-red-300 text-red-500 animate-pulse'
                      : 'bg-slate-50 border-slate-300 text-slate-500 hover:bg-slate-100'
                  }`}
                  title="Speak part name"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                    />
                  </svg>
                </button>
                <button
                  onClick={addPart}
                  disabled={!partName.trim()}
                  className="px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  Add Part
                </button>
                <button
                  onClick={() => {
                    setEditingPoint(null);
                    setPartName('');
                  }}
                  className="px-3 py-2.5 rounded-lg border border-slate-300 text-slate-500 text-sm hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Parts list */}
          {parts.length > 0 && (
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-slate-700 mb-2">
                Marked Parts ({parts.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {parts.map((part, idx) => (
                  <div
                    key={part.id}
                    className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-lg border border-slate-200 shadow-sm"
                  >
                    <span className="w-5 h-5 flex items-center justify-center rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
                      {idx + 1}
                    </span>
                    <span className="text-sm text-slate-700">{part.name}</span>
                    <button
                      onClick={() => deletePart(part.id)}
                      className="w-5 h-5 flex items-center justify-center rounded-full text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all"
                    >
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Submit */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleSubmit}
              disabled={parts.length === 0}
              className="px-6 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
            >
              Preview Question
            </button>
            {parts.length === 0 && (
              <span className="text-sm text-slate-400">
                Mark at least one part to continue
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
