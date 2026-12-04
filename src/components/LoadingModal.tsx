import React from 'react';
import { Sparkles } from 'lucide-react';

interface LoadingModalProps {
  isOpen: boolean;
}

export const LoadingModal: React.FC<LoadingModalProps> = ({ isOpen }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-stone-200 text-center space-y-6">
        <div className="relative w-16 h-16 mx-auto">
          <div className="absolute inset-0 rounded-2xl bg-amber-500/20 animate-ping" />
          <div className="relative w-16 h-16 rounded-2xl bg-stone-900 text-amber-400 flex items-center justify-center shadow-lg">
            <Sparkles className="w-8 h-8 animate-pulse" />
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xl font-bold text-stone-900 tracking-tight">
            Creating your preview…
          </h3>
          <p className="text-sm text-stone-600 leading-relaxed">
            Applying the selected material to your wall.
          </p>
        </div>

        <div className="w-full bg-stone-100 rounded-full h-1.5 overflow-hidden">
          <div className="bg-amber-600 h-full rounded-full animate-[shimmer_1.5s_infinite]" style={{ width: '60%' }} />
        </div>

        <p className="text-xs text-stone-400">
          (Future API integration point: POST /api/generate-preview)
        </p>
      </div>
    </div>
  );
};
