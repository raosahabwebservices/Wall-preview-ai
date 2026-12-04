import React, { useState, useRef } from 'react';
import { Upload, Camera, Image as ImageIcon, ArrowRight, RefreshCw, AlertCircle, Check, Paintbrush, CheckCircle2, ScanEye } from 'lucide-react';
import { PRESET_ROOMS, PresetRoom } from '../data/presetRooms';

interface Step1UploadProps {
  wallImageUrl: string | null;
  designScope: string;
  wallMask?: string | null;
  onPhotoUploaded: (file: File | null, url: string, dimensions: { width: number; height: number }) => void;
  onDesignScopeChange: (scope: string) => void;
  onOpenWallEditor?: () => void;
  onClearWallMask?: () => void;
  onContinue: () => void;
}

export const Step1Upload: React.FC<Step1UploadProps> = ({
  wallImageUrl,
  designScope,
  wallMask,
  onPhotoUploaded,
  onDesignScopeChange,
  onOpenWallEditor,
  onClearWallMask,
  onContinue,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const SCOPES = [
    { id: 'Full Wall', label: 'Full Wall', desc: 'Redesign entire wall surface' },
    { id: 'TV Wall', label: 'TV Wall', desc: 'Accent TV unit & console wall' },
    { id: 'Feature Wall', label: 'Feature Wall', desc: 'Striking accent or partition wall' },
    { id: 'Custom Interior Area', label: 'Custom Interior Area', desc: 'Specific section or niche' },
  ];

  const handleFileProcess = (file: File) => {
    setError(null);
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError('Please choose a JPG, PNG or WEBP image.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const dims = { width: img.naturalWidth, height: img.naturalHeight };
        onPhotoUploaded(file, e.target?.result as string, dims);
      };
      img.onerror = () => {
        setError('This image could not be loaded. Please try another photo.');
      };
      img.src = e.target?.result as string;
    };
    reader.onerror = () => {
      setError('Failed to read the uploaded file.');
    };
    reader.readAsDataURL(file);
  };

  const handlePresetSelect = async (preset: PresetRoom) => {
    setError(null);
    try {
      const response = await fetch(preset.url);
      const blob = await response.blob();
      const file = new File([blob], `${preset.id}.jpg`, { type: 'image/jpeg' });
      handleFileProcess(file);
    } catch {
      const img = new Image();
      img.onload = () => {
        onPhotoUploaded(null, preset.url, { width: img.naturalWidth || 1200, height: img.naturalHeight || 800 });
      };
      img.src = preset.url;
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleChangePhoto = () => {
    onPhotoUploaded(null, '', { width: 0, height: 0 });
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleNext = () => {
    if (!wallImageUrl) {
      setError('Please upload or select a room photo first.');
      return;
    }
    setError(null);
    onContinue();
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      <div className="text-center space-y-2 mb-8">
        <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
          Upload Your Room Photo
        </h2>
        <p className="text-sm sm:text-base text-stone-600">
          Take or upload a clear photo of your room wall to start designing.
        </p>
      </div>

      {error && (
        <div className="max-w-md mx-auto mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center space-x-3 text-rose-800 text-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!wallImageUrl ? (
        <div className="space-y-8">
          {/* Upload & Camera Buttons Card */}
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={() => setIsDragging(false)}
            className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition-all bg-white shadow-xs ${
              isDragging ? 'border-amber-600 bg-amber-50/50' : 'border-stone-300 hover:border-stone-400'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) handleFileProcess(e.target.files[0]);
              }}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) handleFileProcess(e.target.files[0]);
              }}
            />

            <div className="w-16 h-16 rounded-2xl bg-stone-900 text-amber-400 flex items-center justify-center mx-auto mb-4 shadow-md">
              <ImageIcon className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-stone-900 mb-1">
              Upload Your Room Photo
            </h3>
            <p className="text-xs sm:text-sm text-stone-500 mb-6 max-w-sm mx-auto">
              Drag & drop your photo here, or use one of the options below to get started instantly.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-semibold text-sm shadow-md transition-all"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Photo</span>
              </button>
              <button
                onClick={() => cameraInputRef.current?.click()}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm shadow-md transition-all"
              >
                <Camera className="w-4 h-4" />
                <span>Take Photo</span>
              </button>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="space-y-4">
            <p className="text-xs font-bold text-stone-500 uppercase tracking-wider text-center">
              Or Try With Sample Room Photos
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {PRESET_ROOMS.map((preset) => (
                <div
                  key={preset.id}
                  onClick={() => handlePresetSelect(preset)}
                  className="group relative rounded-xl overflow-hidden border border-stone-200 cursor-pointer shadow-xs hover:shadow-md transition-all aspect-video bg-stone-100"
                >
                  <img
                    src={preset.url}
                    alt={preset.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-900/70 via-transparent to-transparent opacity-80 group-hover:opacity-60 transition-opacity" />
                  <span className="absolute bottom-2 left-2 right-2 text-white text-xs font-semibold truncate">
                    {preset.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-8 animate-fadeIn">
          {/* Display Original Image & Wall Identification Status */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center space-x-2">
                  <ScanEye className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-stone-900">
                    Wall Identification & Surface Detection
                  </h3>
                </div>
                <p className="text-xs text-stone-500 mt-0.5">
                  The AI identifies your wall surface so wallpapers and fluted louvers blend with room lighting, shadows, and true perspective.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={handleChangePhoto}
                  className="inline-flex items-center space-x-1 text-xs font-semibold text-rose-600 hover:text-rose-800 bg-rose-50 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Change Photo</span>
                </button>
              </div>
            </div>

            <div className="relative aspect-video rounded-xl overflow-hidden bg-stone-950 border border-stone-200 flex items-center justify-center max-h-[450px] mx-auto group">
              <img
                src={wallImageUrl}
                alt="Room Wall"
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />

              {/* Status pill overlay */}
              <div className="absolute top-3 left-3 bg-stone-900/85 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-xl border border-white/10 flex items-center space-x-2 shadow-lg">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>
                  {wallMask
                    ? 'Custom Wall Selection Active'
                    : designScope === 'Full Wall'
                    ? 'Wall Identified: 100% Full Surface (Edge-to-Edge)'
                    : `Wall Identified: ${designScope}`}
                </span>
              </div>

              {/* Quick Shape & Brush Selection Trigger on Image */}
              {onOpenWallEditor && (
                <button
                  type="button"
                  onClick={onOpenWallEditor}
                  className="absolute bottom-3 right-3 bg-white/95 hover:bg-white text-stone-900 text-xs font-bold px-3.5 py-2 rounded-xl shadow-lg border border-stone-200 transition-all flex items-center space-x-1.5 hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <Paintbrush className="w-3.5 h-3.5 text-amber-600" />
                  <span>{wallMask ? 'Edit Shapes / Selection' : 'Custom Shapes (Rectangle, Square, Circle)'}</span>
                </button>
              )}
            </div>

            {/* Wall Mask Confirmation Banner if active */}
            {wallMask && (
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl flex items-center justify-between text-xs text-amber-900">
                <div className="flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span>Custom wall area highlighted. Materials will be applied strictly inside this selection.</span>
                </div>
                {onClearWallMask && (
                  <button
                    onClick={onClearWallMask}
                    className="text-stone-600 hover:text-stone-900 underline font-semibold ml-2"
                  >
                    Reset to Full Wall
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Design Scope Selection */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  Select Wall Coverage & Installation Scope
                </h3>
                <p className="text-xs text-stone-500">
                  Choose how materials should be applied across the identified wall.
                </p>
              </div>

              {onOpenWallEditor && (
                <button
                  onClick={onOpenWallEditor}
                  className="inline-flex items-center space-x-1.5 text-xs font-semibold text-stone-700 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 px-3 py-1.5 rounded-lg transition-colors self-start sm:self-auto"
                >
                  <Paintbrush className="w-3.5 h-3.5 text-amber-700" />
                  <span>Paint Wall Area</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {SCOPES.map((scope) => {
                const isSelected = designScope === scope.id;
                return (
                  <div
                    key={scope.id}
                    onClick={() => {
                      onDesignScopeChange(scope.id);
                      if (scope.id === 'Custom Interior Area' && onOpenWallEditor) {
                        onOpenWallEditor();
                      }
                    }}
                    className={`rounded-xl border p-4 cursor-pointer transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'border-stone-900 bg-stone-900 text-white shadow-md ring-2 ring-stone-900/10'
                        : 'border-stone-200 hover:border-stone-400 bg-stone-50/50 text-stone-900'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm">{scope.label}</span>
                        {isSelected && <Check className="w-4 h-4 text-amber-400" />}
                      </div>
                      <p className={`text-xs ${isSelected ? 'text-stone-300' : 'text-stone-500'}`}>
                        {scope.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Continue Button */}
          <div className="flex justify-end pt-4">
            <button
              onClick={handleNext}
              className="inline-flex items-center space-x-2 px-8 py-3.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-semibold text-base shadow-lg transition-all group"
            >
              <span>Continue to Materials</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
