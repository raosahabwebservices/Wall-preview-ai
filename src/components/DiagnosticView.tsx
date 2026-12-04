import React, { useEffect, useRef, useState } from 'react';
import { MaterialItem } from '../types';
import { Layers, ShieldCheck, Sparkles, RefreshCw } from 'lucide-react';

interface DiagnosticViewProps {
  wallImageUrl: string | null;
  wallMask: string | null;
  selectedMaterial: MaterialItem | null;
}

export const DiagnosticView: React.FC<DiagnosticViewProps> = ({
  wallImageUrl,
  wallMask,
  selectedMaterial,
}) => {
  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const warpedCanvasRef = useRef<HTMLCanvasElement>(null);

  const [wallDims, setWallDims] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [maskDims, setMaskDims] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [isWarping, setIsWarping] = useState<boolean>(false);

  // 1. Render Red Semi-Transparent Mask Overlay
  useEffect(() => {
    if (!wallImageUrl) return;

    const wallImg = new Image();
    wallImg.crossOrigin = 'anonymous';
    wallImg.onload = () => {
      setWallDims({ width: wallImg.naturalWidth || wallImg.width, height: wallImg.naturalHeight || wallImg.height });

      const canvas = maskCanvasRef.current;
      if (!canvas) return;
      canvas.width = wallImg.naturalWidth || wallImg.width || 1200;
      canvas.height = wallImg.naturalHeight || wallImg.height || 800;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(wallImg, 0, 0, canvas.width, canvas.height);

      if (!wallMask) return;

      const maskImg = new Image();
      maskImg.crossOrigin = 'anonymous';
      maskImg.onload = () => {
        setMaskDims({ width: maskImg.naturalWidth || maskImg.width, height: maskImg.naturalHeight || maskImg.height });

        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        if (!tempCtx) return;

        tempCtx.drawImage(maskImg, 0, 0, canvas.width, canvas.height);

        // Tint red
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = '#EF4444'; // Red overlay
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(tempCanvas, 0, 0, canvas.width, canvas.height);
        ctx.restore();
      };
      maskImg.src = wallMask;
    };
    wallImg.src = wallImageUrl;
  }, [wallImageUrl, wallMask]);

  // 2. Render Warped Material Sample Canvas Transformation
  useEffect(() => {
    if (!selectedMaterial?.imageUrl) return;
    setIsWarping(true);

    const matImg = new Image();
    matImg.crossOrigin = 'anonymous';
    matImg.onload = () => {
      const canvas = warpedCanvasRef.current;
      if (!canvas) {
        setIsWarping(false);
        return;
      }
      canvas.width = 600;
      canvas.height = 400;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setIsWarping(false);
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Background grid for perspective visualization
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw grid lines
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Apply simple canvas transformation (perspective / shear / scale)
      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.transform(0.85, 0.15, -0.08, 0.90, 0, 0);
      ctx.translate(-canvas.width / 2, -canvas.height / 2);

      const w = 380;
      const h = 260;
      const x = (canvas.width - w) / 2;
      const y = (canvas.height - h) / 2;

      ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
      ctx.shadowBlur = 20;
      ctx.drawImage(matImg, x, y, w, h);

      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);

      ctx.restore();
      setIsWarping(false);
    };
    matImg.onerror = () => setIsWarping(false);
    matImg.src = selectedMaterial.imageUrl;
  }, [selectedMaterial]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Dimension verification banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-amber-900 text-xs">
        <div className="flex items-center space-x-2.5">
          <ShieldCheck className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <div>
            <span className="font-bold block text-sm">Pipeline & Dimension Diagnostic Verifier</span>
            <span>Checking wall image dimensions vs mask dimensions and testing material perspective warping.</span>
          </div>
        </div>
        <div className="flex items-center space-x-4 bg-white px-3 py-2 rounded-lg border border-amber-200 shadow-2xs font-mono text-[11px]">
          <div>Wall: <strong className="text-stone-900">{wallDims.width} × {wallDims.height}</strong></div>
          <div>Mask: <strong className="text-stone-900">{maskDims.width} × {maskDims.height}</strong></div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Mask Overlay Diagnostic */}
        <div className="bg-white rounded-xl border border-stone-200 p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Layers className="w-4 h-4 text-rose-600" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800">Wall Mask Red Overlay</h4>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-medium">1:1 Map</span>
          </div>
          <div className="relative aspect-video rounded-lg overflow-hidden bg-stone-900 border border-stone-200 flex items-center justify-center">
            <canvas ref={maskCanvasRef} className="w-full h-full object-contain" />
            <div className="absolute top-2 left-2 bg-stone-900/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded">
              Red Area = Mask
            </div>
          </div>
          <p className="text-[11px] text-stone-500">
            Verifies drawing coordinates cover target wall without scaling distortion.
          </p>
        </div>

        {/* Warped Material Perspective Diagnostic */}
        <div className="bg-white rounded-xl border border-stone-200 p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800">Warped Material Sample</h4>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-medium">Matrix</span>
          </div>
          <div className="relative aspect-video rounded-lg overflow-hidden bg-stone-900 border border-stone-200 flex items-center justify-center">
            <canvas ref={warpedCanvasRef} className="w-full h-full object-contain" />
            {isWarping && (
              <div className="absolute inset-0 bg-stone-900/60 flex items-center justify-center text-white text-xs">
                <RefreshCw className="w-4 h-4 animate-spin mr-2" /> Warping...
              </div>
            )}
            <div className="absolute top-2 left-2 bg-amber-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow">
              {selectedMaterial ? selectedMaterial.name : 'Sample'}
            </div>
          </div>
          <p className="text-[11px] text-stone-500">
            Simulates perspective transformation matrix projection for surface orientation.
          </p>
        </div>
      </div>
    </div>
  );
};
