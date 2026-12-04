import React from 'react';
import { SavedDesign } from '../types';
import { X, Sparkles, Layers } from 'lucide-react';

interface DesignCompareModalProps {
  savedDesigns: SavedDesign[];
  onClose: () => void;
}

export const DesignCompareModal: React.FC<DesignCompareModalProps> = ({
  savedDesigns,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-stone-900/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-5xl w-full p-6 space-y-6 shadow-2xl border border-stone-200 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-amber-600" />
            <h3 className="text-lg font-bold text-stone-900">Compare Saved Designs ({savedDesigns.length})</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {savedDesigns.length === 0 ? (
          <div className="text-center py-12 text-stone-500">
            <p>No saved designs yet. Generate a preview and click 'Save Design' to compare them here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-h-[70vh] overflow-y-auto p-1">
            {savedDesigns.map((design) => (
              <div key={design.id} className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-sm flex flex-col">
                <div className="relative aspect-video bg-stone-900 overflow-hidden">
                  <img
                    src={design.previewUrl}
                    alt={design.title}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <span className="absolute top-2 left-2 px-2.5 py-1 rounded-md bg-black/60 backdrop-blur-md text-white text-[10px] font-bold">
                    {design.title}
                  </span>
                </div>
                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">
                      {new Date(design.createdAt).toLocaleDateString()}
                    </span>
                    <div className="space-y-1">
                      {design.layers.map((l, i) => (
                        <div key={i} className="text-xs text-stone-700 flex items-center justify-between bg-stone-50 px-2 py-1 rounded">
                          <span className="font-medium truncate">{l.material.name}</span>
                          <span className="text-[10px] text-stone-500 font-mono">[{l.area}]</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
