import React, { useState, useEffect } from 'react';

export interface FileData {
  url: string;
  type: 'image' | 'pdf' | 'other';
  name?: string;
  size?: number;
  mimeType?: string;
}

interface FileViewerModalProps {
  file?: FileData;
  files?: FileData[];
  initialIndex?: number;
  onClose: () => void;
}

export const FileViewerModal: React.FC<FileViewerModalProps> = ({ file, files, initialIndex = 0, onClose }) => {
  const fileList = files && files.length > 0 ? files : (file ? [file] : []);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const currentFile = fileList[currentIndex];

  const [scale, setScale] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Reset state when file changes
  useEffect(() => {
    setScale(1);
    setLoading(true);
    setError(false);
  }, [currentIndex]);

  const handleZoomIn = () => setScale(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setScale(prev => Math.max(prev - 0.25, 0.5));
  const handleResetZoom = () => setScale(1);

  const handleDownload = () => {
    if (!currentFile) return;
    const a = document.createElement('a');
    a.href = currentFile.url;
    a.download = currentFile.name || 'download';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < fileList.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, fileList.length, onClose]);

  if (!currentFile) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent z-10">
        <div className="text-white font-medium truncate max-w-[70%]">
          {currentFile.name || 'Перегляд файлу'}
        </div>
        <div className="flex items-center gap-2">
          {(currentFile.type === 'image' || currentFile.type === 'pdf') && (
            <>
              <button onClick={handleZoomOut} className="p-2 text-white/80 hover:text-white bg-black/20 hover:bg-black/40 rounded-full transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
              </button>
              <button onClick={handleResetZoom} className="p-2 text-white/80 hover:text-white bg-black/20 hover:bg-black/40 rounded-full transition-colors text-xs font-bold w-10">
                {Math.round(scale * 100)}%
              </button>
              <button onClick={handleZoomIn} className="p-2 text-white/80 hover:text-white bg-black/20 hover:bg-black/40 rounded-full transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
              </button>
            </>
          )}
          <button onClick={handleDownload} className="p-2 text-white/80 hover:text-white bg-black/20 hover:bg-black/40 rounded-full transition-colors ml-2" title="Завантажити">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          </button>
          <button onClick={onClose} className="p-2 text-white/80 hover:text-white bg-black/20 hover:bg-black/40 rounded-full transition-colors ml-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="w-full h-full flex items-center justify-center overflow-auto p-4 pt-16 relative">
        {/* Navigation Buttons */}
        {fileList.length > 1 && (
          <>
            <button 
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className={`absolute left-4 top-1/2 -transurface-y-1/2 p-3 rounded-full bg-black/40 text-white backdrop-blur-sm transition-all z-20 ${currentIndex === 0 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-black/60 hover:scale-110'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <button 
              onClick={handleNext}
              disabled={currentIndex === fileList.length - 1}
              className={`absolute right-4 top-1/2 -transurface-y-1/2 p-3 rounded-full bg-black/40 text-white backdrop-blur-sm transition-all z-20 ${currentIndex === fileList.length - 1 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-black/60 hover:scale-110'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
            
            {/* Image Counter */}
            <div className="absolute bottom-4 left-1/2 -transurface-x-1/2 bg-black/60 text-white px-4 py-1.5 rounded-full text-sm font-medium backdrop-blur-sm z-20">
              {currentIndex + 1} / {fileList.length}
            </div>
          </>
        )}

        {currentFile.type === 'image' && (
          <div className="relative flex items-center justify-center min-h-full min-w-full">
            {loading && !error && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
              </div>
            )}
            {error ? (
              <div className="text-white/60 flex flex-col items-center gap-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                <p>Не вдалося завантажити зображення</p>
                <button onClick={() => { setError(false); setLoading(true); }} className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors">Повторити</button>
              </div>
            ) : (
              <img 
                src={currentFile.url} 
                alt={currentFile.name || 'Image'} 
                className="max-w-none transition-transform duration-200 ease-out origin-center"
                style={{ transform: `scale(${scale})` }}
                onLoad={() => setLoading(false)}
                onError={() => { setLoading(false); setError(true); }}
              />
            )}
          </div>
        )}

        {currentFile.type === 'pdf' && (
          <div className="w-full h-full max-w-5xl bg-white rounded-lg overflow-hidden flex flex-col">
            <object 
              data={`${currentFile.url}#toolbar=0`} 
              type="application/pdf"
              className="w-full h-full border-0 transition-transform duration-200 origin-top"
              style={{ transform: `scale(${scale})`, width: `${100 / scale}%`, height: `${100 / scale}%` }}
              title={currentFile.name || 'PDF Document'}
            >
              <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-surface-50 dark:bg-surface-800">
                <div className="w-16 h-16 bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                </div>
                <h3 className="text-xl font-bold text-surface-900 dark:text-white mb-2">Попередній перегляд недоступний</h3>
                <p className="mb-6 text-surface-600 dark:text-surface-400 max-w-md">
                  Ваш браузер блокує вбудований перегляд PDF (це часто буває в режимі попереднього перегляду). 
                  Будь ласка, завантажте файл або відкрийте додаток у новій вкладці.
                </p>
                <a href={currentFile.url} download={currentFile.name} className="px-6 py-3 bg-brand-600 text-white font-medium rounded-xl hover:bg-brand-700 transition-colors shadow-sm flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  Завантажити PDF
                </a>
              </div>
            </object>
          </div>
        )}

        {currentFile.type === 'other' && (
          <div className="bg-white dark:bg-surface-800 rounded-2xl p-8 max-w-md w-full text-center shadow-2xl">
            <div className="w-20 h-20 bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
            </div>
            <h3 className="text-xl font-bold text-surface-900 dark:text-white mb-2 truncate" title={currentFile.name}>
              {currentFile.name || 'Невідомий файл'}
            </h3>
            <p className="text-surface-500 dark:text-surface-400 mb-8">
              Цей формат файлу не підтримується для попереднього перегляду в додатку.
            </p>
            <button 
              onClick={handleDownload}
              className="w-full py-3 px-4 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Завантажити файл
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
