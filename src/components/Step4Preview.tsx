import React, { useState, useRef, useEffect, useCallback } from 'react';
import { MaterialItem } from '../types';
import { Sparkles, Download, MessageCircle, RefreshCcw, ArrowLeft, CheckCircle2, AlertCircle, Edit3, Layers, Sliders, ShieldCheck } from 'lucide-react';
import { DiagnosticView } from './DiagnosticView';

interface Step4PreviewProps {
  wallImageUrl: string | null;
  wallMask: string | null;
  selectedMaterial: MaterialItem | null;
  generatedPreview: string | null;
  generationError: string | null;
  isGenerating: boolean;
  onTryAnotherMaterial: () => void;
  onEditWall: () => void;
  onRetry: () => void;
  onStartOver: () => void;
}

const WHATSAPP_NUMBER = "REPLACE_WITH_NUMBER";

export const Step4Preview: React.FC<Step4PreviewProps> = ({
  wallImageUrl,
  wallMask,
  selectedMaterial,
  generatedPreview,
  generationError,
  isGenerating,
  onTryAnotherMaterial,
  onEditWall,
  onRetry,
  onStartOver,
}) => {
  const [sliderPosition, setSliderPosition] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'slider' | 'sidebyside' | 'mask' | 'diagnostic'>('slider');
  const [notification, setNotification] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDragging(true);
    updateSliderPosition(e.clientX);
  };

  const updateSliderPosition = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  }, []);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      e.preventDefault();
      updateSliderPosition(e.clientX);
    };

    const handlePointerUp = () => {
      if (isDragging) {
        setIsDragging(false);
      }
    };

    if (isDragging) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
    }
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDragging, updateSliderPosition]);

  const handleDownload = () => {
    if (!generatedPreview) {
      setNotification("No generated preview image available to download.");
      setTimeout(() => setNotification(null), 3000);
      return;
    }
    const a = document.createElement('a');
    a.href = generatedPreview;
    a.download = 'wallpreview-ai-preview.jpg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setNotification("Preview downloaded successfully as wallpreview-ai-preview.jpg");
    setTimeout(() => setNotification(null), 3000);
  };

  const handleWhatsAppShare = () => {
    const materialName = selectedMaterial ? selectedMaterial.name : "decorative material";
    const message = `Hello, I tried ${materialName} on my wall using WallPreview. I would like to know the price and availability.`;
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="max-w-4xl mx-auto py-6 px-4 sm:px-6">
      {/* Header & Status */}
      <div className="text-center space-y-2 mb-6">
        {generationError ? (
          <>
            <h2 className="text-2xl sm:text-3xl font-bold text-rose-900 tracking-tight">
              We couldn’t create the preview.
            </h2>
            <p className="text-sm sm:text-base text-stone-600">
              Please try again. Your photo and wall selection are still saved.
            </p>
          </>
        ) : (
          <>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold mb-1 shadow-2xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Preview Ready</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
              Your Wall Preview Is Ready
            </h2>
            <p className="text-sm sm:text-base text-stone-600">
              See how your selected material could look in your space.
            </p>
          </>
        )}
      </div>

      {notification && (
        <div className="mb-4 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center space-x-3 text-amber-900 text-sm shadow-xs animate-fadeIn">
          <Sparkles className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {generationError && (
        <div className="mb-6 p-5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-rose-900">
          <div className="flex items-center space-x-3">
            <AlertCircle className="w-6 h-6 text-rose-600 flex-shrink-0" />
            <div>
              <span className="font-bold block">Generation Failed</span>
              <span className="text-xs text-rose-700">{generationError}</span>
            </div>
          </div>
          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <button
              onClick={onRetry}
              disabled={isGenerating}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              {isGenerating ? 'Generating...' : 'Try Again'}
            </button>
            <button
              onClick={onEditWall}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-rose-300 bg-white hover:bg-rose-50 text-rose-800 text-xs font-semibold transition-colors"
            >
              Edit Wall Selection
            </button>
          </div>
        </div>
      )}

      {/* Selected Material Summary Card */}
      {selectedMaterial && (
        <div className="bg-stone-900 text-white rounded-2xl p-4 sm:p-5 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
          <div className="flex items-center space-x-4">
            <img
              src={selectedMaterial.imageUrl}
              alt={selectedMaterial.name}
              className="w-14 h-14 rounded-xl object-cover border border-stone-700"
              referrerPolicy="no-referrer"
            />
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-amber-400 text-stone-900 uppercase tracking-wide">
                  Selected Material
                </span>
                <span className="text-xs text-stone-400">{selectedMaterial.category}</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold mt-0.5">{selectedMaterial.name}</h3>
              <p className="text-xs text-stone-300 line-clamp-1">{selectedMaterial.description}</p>
            </div>
          </div>

          <button
            onClick={onTryAnotherMaterial}
            className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-400 text-xs sm:text-sm font-semibold transition-colors"
          >
            <RefreshCcw className="w-4 h-4" />
            <span>Try Another Material</span>
          </button>
        </div>
      )}

      {/* Visualization Comparison Container */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-6 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-stone-100 pb-4">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-amber-600" />
            <span className="text-sm font-bold text-stone-900">Before & After AI Comparison</span>
          </div>

          <div className="flex items-center space-x-1 bg-stone-100 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('slider')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'slider' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Interactive Slider
            </button>
            <button
              onClick={() => setViewMode('sidebyside')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'sidebyside' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Side-by-Side
            </button>
            <button
              onClick={() => setViewMode('mask')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'mask' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Mask View
            </button>
            <button
              onClick={() => setViewMode('diagnostic')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center space-x-1 ${
                viewMode === 'diagnostic' ? 'bg-amber-600 text-white shadow-xs' : 'text-amber-700 hover:text-amber-900 bg-amber-50'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Diagnostic View</span>
            </button>
          </div>
        </div>

        {/* View Modes */}
        {viewMode === 'slider' && (
          <div className="space-y-3">
            <div
              ref={containerRef}
              onPointerDown={handlePointerDown}
              className="relative aspect-video rounded-xl overflow-hidden bg-stone-900 select-none touch-none cursor-ew-resize shadow-md max-h-[500px] flex items-center justify-center mx-auto"
            >
              {/* After Image (AI Preview / fallback if missing) */}
              <img
                src={generatedPreview || wallImageUrl || ""}
                alt="AI Preview After"
                className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                referrerPolicy="no-referrer"
              />

              {/* Before Image (Clipped by slider position) */}
              <div
                className="absolute inset-0 overflow-hidden pointer-events-none"
                style={{ width: `${sliderPosition}%` }}
              >
                <img
                  src={wallImageUrl || ""}
                  alt="Original Before"
                  className="absolute inset-0 w-full h-full object-contain max-w-none"
                  style={{ width: containerRef.current ? `${containerRef.current.clientWidth}px` : '100%' }}
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-3 left-3 bg-stone-900/80 backdrop-blur-xs text-white text-[11px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider">
                  Before
                </div>
              </div>

              {/* AI Preview Label on Right */}
              <div className="absolute top-3 right-3 bg-amber-600/90 backdrop-blur-xs text-white text-[11px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider">
                AI Preview
              </div>

              {/* Draggable Divider Bar */}
              <div
                className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_10px_rgba(0,0,0,0.5)] pointer-events-none"
                style={{ left: `${sliderPosition}%` }}
              >
                <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white text-stone-900 shadow-lg flex items-center justify-center font-bold text-xs border border-stone-200">
                  ↔
                </div>
              </div>
            </div>
            <p className="text-xs text-stone-500 text-center">
              Drag the slider left or right to compare the original wall with the AI material preview.
            </p>
          </div>
        )}

        {viewMode === 'sidebyside' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* BEFORE */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-500">Original Wall</span>
                <span className="text-xs px-2 py-0.5 rounded bg-stone-100 text-stone-700 font-medium">Before</span>
              </div>
              <div className="relative aspect-video rounded-xl overflow-hidden bg-stone-900 border border-stone-200 flex items-center justify-center">
                {wallImageUrl && (
                  <img
                    src={wallImageUrl}
                    alt="Original Wall"
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
            </div>

            {/* AFTER */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800">AI Preview</span>
                <span className="text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-medium">After</span>
              </div>
              <div className="relative aspect-video rounded-xl overflow-hidden bg-stone-900 border border-amber-600/40 flex items-center justify-center">
                {generatedPreview ? (
                  <img
                    src={generatedPreview}
                    alt="AI Generated Preview"
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-center p-6 text-stone-400">
                    <Sparkles className="w-8 h-8 mx-auto mb-2 text-amber-500 animate-pulse" />
                    <p className="text-xs">Preview image generating or pending.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {viewMode === 'mask' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">Selected Wall Mask Region</span>
              <span className="text-xs px-2 py-0.5 rounded bg-stone-100 text-stone-700 font-medium">Mask Overlay</span>
            </div>
            <div className="relative aspect-video rounded-xl overflow-hidden bg-stone-900 border border-stone-200 flex items-center justify-center max-h-[450px]">
              {wallImageUrl && (
                <img
                  src={wallImageUrl}
                  alt="Base Wall"
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
              )}
              {wallMask && (
                <img
                  src={wallMask}
                  alt="Wall Mask"
                  className="absolute inset-0 w-full h-full object-contain opacity-80 pointer-events-none"
                />
              )}
            </div>
          </div>
        )}

        {viewMode === 'diagnostic' && (
          <DiagnosticView
            wallImageUrl={wallImageUrl}
            wallMask={wallMask}
            selectedMaterial={selectedMaterial}
          />
        )}

        {/* Action Buttons (4 Primary Actions) */}
        <div className="pt-6 border-t border-stone-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={onTryAnotherMaterial}
            className="flex items-center justify-center space-x-2 px-4 py-3 rounded-xl border border-stone-300 hover:bg-stone-100 text-stone-800 text-xs sm:text-sm font-semibold transition-colors shadow-2xs"
          >
            <RefreshCcw className="w-4 h-4 text-amber-700" />
            <span>Try Another Material</span>
          </button>

          <button
            onClick={onEditWall}
            className="flex items-center justify-center space-x-2 px-4 py-3 rounded-xl border border-stone-300 hover:bg-stone-100 text-stone-800 text-xs sm:text-sm font-semibold transition-colors shadow-2xs"
          >
            <Edit3 className="w-4 h-4 text-stone-700" />
            <span>Edit Wall Area</span>
          </button>

          <button
            onClick={handleDownload}
            disabled={!generatedPreview}
            className="flex items-center justify-center space-x-2 px-4 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold transition-all shadow-sm"
          >
            <Download className="w-4 h-4" />
            <span>Download Preview</span>
          </button>

          <button
            onClick={handleWhatsAppShare}
            className="flex items-center justify-center space-x-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-all shadow-sm"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Share on WhatsApp</span>
          </button>
        </div>
      </div>

      {/* Multiple Material Comparison Section */}
      <div className="mt-6 bg-stone-100 rounded-2xl p-5 border border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-stone-900">Want to compare another material?</h4>
          <p className="text-xs text-stone-600">Test different textures on your exact wall mask instantly.</p>
        </div>
        <button
          onClick={onTryAnotherMaterial}
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold shadow-xs transition-colors"
        >
          <span>Try Another Material →</span>
        </button>
      </div>

      {/* Navigation Footer */}
      <div className="mt-6 flex items-center justify-between pt-4 border-t border-stone-200">
        <button
          onClick={onTryAnotherMaterial}
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl border border-stone-300 hover:bg-stone-100 text-stone-700 text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Materials</span>
        </button>

        <button
          onClick={onStartOver}
          className="px-5 py-2.5 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-800 text-sm font-semibold transition-colors"
        >
          Start Over with New Wall
        </button>
      </div>
    </div>
  );
};
