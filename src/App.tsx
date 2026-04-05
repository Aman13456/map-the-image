import { useState } from 'react';
import QuestionCreator from './components/QuestionCreator';
import QuestionRenderer from './components/QuestionRenderer';
import { QuestionData } from './types/question';
import { uploadToImgBB } from './utils/imageUpload';

type View = 'create' | 'preview' | 'attempt';

const IMGBB_KEY_STORAGE = 'map-the-image:imgbb-api-key';

export default function App() {
  const [view, setView] = useState<View>('create');
  const [questionData, setQuestionData] = useState<QuestionData | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [imgbbApiKey, setImgbbApiKey] = useState(
    () => localStorage.getItem(IMGBB_KEY_STORAGE) || ''
  );

  const saveApiKey = (key: string) => {
    setImgbbApiKey(key);
    localStorage.setItem(IMGBB_KEY_STORAGE, key);
  };

  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const handleSubmit = (data: QuestionData) => {
    setQuestionData(data);
    setExportError(null);
    setView('preview');
  };

  const downloadJson = (data: QuestionData) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `question-${data.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJson = async () => {
    if (!questionData) return;
    setExportError(null);

    if (!imgbbApiKey.trim()) {
      downloadJson(questionData);
      return;
    }

    const isAlreadyUrl =
      questionData.image.startsWith('http://') ||
      questionData.image.startsWith('https://');
    if (isAlreadyUrl) {
      downloadJson(questionData);
      return;
    }

    try {
      setIsExporting(true);
      const imageUrl = await uploadToImgBB(questionData.image, imgbbApiKey.trim());
      const updated = { ...questionData, image: imageUrl };
      setQuestionData(updated);
      downloadJson(updated);
    } catch (err: any) {
      setExportError(err.message || 'Image upload failed');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0020 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
            </div>
            <h1 className="text-lg font-bold text-slate-800">Map the Image</h1>
            <button
              onClick={() => setShowSettings((s) => !s)}
              className={`w-8 h-8 flex items-center justify-center rounded-lg border transition-all ${
                showSettings
                  ? 'bg-slate-200 border-slate-300 text-slate-700'
                  : 'border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50'
              }`}
              title="Image hosting settings"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
            {imgbbApiKey.trim() && (
              <span className="w-2 h-2 rounded-full bg-green-500" title="ImgBB connected" />
            )}
          </div>

          {questionData && (
            <nav className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
              <button
                onClick={() => setView('create')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                  view === 'create'
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Create
              </button>
              <button
                onClick={() => setView('preview')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                  view === 'preview'
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Preview
              </button>
              <button
                onClick={() => setView('attempt')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                  view === 'attempt'
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Student View
              </button>
            </nav>
          )}

          {questionData && (
            <div className="flex items-center gap-2">
              {exportError && (
                <span className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded-md border border-red-200 max-w-[200px] truncate" title={exportError}>
                  {exportError}
                </span>
              )}
              <button
                onClick={exportJson}
                disabled={isExporting}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm text-slate-600 font-medium hover:bg-slate-50 disabled:opacity-50 transition-all flex items-center gap-1.5"
              >
                {isExporting ? (
                  <>
                    <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Uploading...
                  </>
                ) : (
                  'Export JSON'
                )}
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Settings panel */}
      {showSettings && (
        <div className="bg-white border-b border-slate-200 shadow-sm">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  ImgBB API Key
                </label>
                <p className="text-xs text-slate-500 mb-2">
                  Free key from{' '}
                  <a
                    href="https://api.imgbb.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 underline"
                  >
                    api.imgbb.com
                  </a>
                  {' '}- sign up, go to API, copy your key. Images will be hosted
                  on ImgBB instead of embedded as base64.
                </p>
                <input
                  type="text"
                  value={imgbbApiKey}
                  onChange={(e) => saveApiKey(e.target.value)}
                  placeholder="Paste your ImgBB API key here..."
                  className="w-full max-w-md px-3 py-2 rounded-lg border border-slate-300 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none font-mono"
                />
              </div>
              <div className="flex items-center gap-2 pb-0.5">
                {imgbbApiKey.trim() ? (
                  <span className="text-xs text-green-700 bg-green-50 px-2 py-1 rounded-md border border-green-200 font-medium">
                    Key saved - images will be uploaded to ImgBB
                  </span>
                ) : (
                  <span className="text-xs text-slate-500 bg-slate-50 px-2 py-1 rounded-md border border-slate-200">
                    No key - images stored as base64 in JSON
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main */}
      <main className="py-6">
        {view === 'create' && (
          <QuestionCreator onSubmit={handleSubmit} />
        )}

        {view === 'preview' && questionData && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-800">Answer Key Preview</h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  This shows the completed diagram with all labels correctly placed.
                </p>
              </div>
              <button
                onClick={() => setView('attempt')}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-all"
              >
                Try as Student
              </button>
            </div>
            <QuestionRenderer questionData={questionData} mode="preview" />
          </div>
        )}

        {view === 'attempt' && questionData && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="mb-4">
              <h2 className="text-xl font-bold text-slate-800">
                Name the Parts
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Drag the correct label to each input box, or click a label then
                click an input to assign it.
              </p>
            </div>
            <QuestionRenderer questionData={questionData} mode="attempt" />
          </div>
        )}
      </main>
    </div>
  );
}
