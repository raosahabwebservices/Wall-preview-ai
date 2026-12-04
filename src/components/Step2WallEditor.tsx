import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Brush,
  Eraser,
  Undo2,
  Redo2,
  Trash2,
  ArrowRight,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  Maximize2,
  Square,
  Circle,
  RectangleHorizontal,
  Shapes
} from 'lucide-react';

export type SelectionTool = 'rectangle' | 'square' | 'circle' | 'brush' | 'eraser';

interface Step2WallEditorProps {
  wallImageUrl: string;
  initialMask: string | null;
  onConfirmMask: (maskDataUrl: string) => void;
  onBack: () => void;
}

export const Step2WallEditor: React.FC<Step2WallEditorProps> = ({
  wallImageUrl,
  initialMask,
  onConfirmMask,
  onBack,
}) => {
  const [tool, setTool] = useState<SelectionTool>('rectangle');
  const [brushSize, setBrushSize] = useState<number>(45);
  const [error, setError] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [hasDrawn, setHasDrawn] = useState<boolean>(false);
  const [showConfirmedBanner, setShowConfirmedBanner] = useState<boolean>(false);
  const [dragDimensions, setDragDimensions] = useState<{ width: number; height: number; x: number; y: number } | null>(null);

  const [imageAspect, setImageAspect] = useState<number>(16 / 10);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // History stack for undo/redo (max 15 snapshots)
  const [history, setHistory] = useState<ImageData[]>([]);
  const [historyStep, setHistoryStep] = useState<number>(-1);

  // Drag coordinates for shape & stroke interpolation
  const startPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const preDragSnapshotRef = useRef<ImageData | null>(null);

  const saveStateToHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const newHistory = history.slice(0, historyStep + 1);
    if (newHistory.length >= 15) {
      newHistory.shift();
    }
    setHistory([...newHistory, imageData]);
    setHistoryStep(newHistory.length - (newHistory.length >= 15 ? 0 : 0));
    setHasDrawn(true);
  }, [history, historyStep]);

  // Initialize Image & Canvas
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageRef.current = img;
      const naturalW = img.naturalWidth || 1200;
      const naturalH = img.naturalHeight || 800;
      setImageAspect(naturalW / naturalH);
      const canvas = canvasRef.current;
      if (!canvas) return;

      canvas.width = naturalW;
      canvas.height = naturalH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (initialMask) {
        const maskImg = new Image();
        maskImg.onload = () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(maskImg, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          setHistory([imageData]);
          setHistoryStep(0);
          setHasDrawn(true);
        };
        maskImg.src = initialMask;
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        setHistory([imageData]);
        setHistoryStep(0);
        setHasDrawn(false);
      }
    };
    img.onerror = () => {
      setError('Could not load image for wall selection. Please try re-uploading.');
    };
    img.src = wallImageUrl;
  }, [wallImageUrl, initialMask]);

  // Keyboard shortcut listener (R = Rectangle, S = Square, C = Circle, B = Brush, E = Eraser)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is inside an input
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === 'r' || e.key === 'R') setTool('rectangle');
      if (e.key === 's' || e.key === 'S') setTool('square');
      if (e.key === 'c' || e.key === 'C') setTool('circle');
      if (e.key === 'b' || e.key === 'B') setTool('brush');
      if (e.key === 'e' || e.key === 'E') setTool('eraser');
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        handleUndo();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyStep, history]);

  const getCanvasCoordinates = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      screenX: e.clientX,
      screenY: e.clientY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture error if unsupported
    }

    setIsDrawing(true);
    const coords = getCanvasCoordinates(e);
    startPointRef.current = { x: coords.x, y: coords.y };
    lastPointRef.current = { x: coords.x, y: coords.y };

    // Save snapshot of canvas before dragging so shapes can be previewed cleanly
    preDragSnapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);

    if (tool === 'brush' || tool === 'eraser') {
      const displayWidth = canvas.getBoundingClientRect().width || 600;
      const resolutionScale = canvas.width / displayWidth;
      const currentBrushSize = brushSize * resolutionScale;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = currentBrushSize;

      if (tool === 'brush') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.65)';
        ctx.fillStyle = 'rgba(217, 119, 6, 0.65)';
      } else {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0, 0, 0, 1)';
        ctx.fillStyle = 'rgba(0, 0, 0, 1)';
      }

      // Draw initial point dot
      ctx.beginPath();
      ctx.arc(coords.x, coords.y, currentBrushSize / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(coords.x, coords.y);
      ctx.restore();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const coords = getCanvasCoordinates(e);

    // 1. FREEHAND BRUSH OR ERASER
    if (tool === 'brush' || tool === 'eraser') {
      const displayWidth = canvas.getBoundingClientRect().width || 600;
      const resolutionScale = canvas.width / displayWidth;
      const currentBrushSize = brushSize * resolutionScale;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = currentBrushSize;

      if (tool === 'brush') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.65)';
      } else {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0, 0, 0, 1)';
      }

      if (lastPointRef.current) {
        ctx.beginPath();
        ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
        ctx.lineTo(coords.x, coords.y);
        ctx.stroke();
      }
      lastPointRef.current = { x: coords.x, y: coords.y };
      ctx.restore();
      return;
    }

    // 2. SHAPE SELECTION TOOLS: Rectangle, Square, Circle
    if (!startPointRef.current || !preDragSnapshotRef.current) return;
    const start = startPointRef.current;

    // Restore previous canvas state before drawing current drag frame
    ctx.putImageData(preDragSnapshotRef.current, 0, 0);

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(217, 119, 6, 0.65)';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = Math.max(2, Math.round(canvas.width / 400));

    if (tool === 'rectangle') {
      const left = Math.min(start.x, coords.x);
      const top = Math.min(start.y, coords.y);
      const width = Math.abs(coords.x - start.x);
      const height = Math.abs(coords.y - start.y);

      ctx.fillRect(left, top, width, height);
      ctx.strokeRect(left, top, width, height);
      setDragDimensions({ width: Math.round(width), height: Math.round(height), x: coords.screenX, y: coords.screenY });
    } else if (tool === 'square') {
      const side = Math.max(Math.abs(coords.x - start.x), Math.abs(coords.y - start.y));
      const left = coords.x >= start.x ? start.x : start.x - side;
      const top = coords.y >= start.y ? start.y : start.y - side;

      ctx.fillRect(left, top, side, side);
      ctx.strokeRect(left, top, side, side);
      setDragDimensions({ width: Math.round(side), height: Math.round(side), x: coords.screenX, y: coords.screenY });
    } else if (tool === 'circle') {
      const rx = Math.abs(coords.x - start.x) / 2;
      const ry = Math.abs(coords.y - start.y) / 2;
      const cx = (start.x + coords.x) / 2;
      const cy = (start.y + coords.y) / 2;

      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      setDragDimensions({ width: Math.round(rx * 2), height: Math.round(ry * 2), x: coords.screenX, y: coords.screenY });
    }

    ctx.restore();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture error
    }

    setIsDrawing(false);
    setDragDimensions(null);

    // If a shape was drawn, re-render it clean with solid amber mask (remove temporary stroke outline)
    if (['rectangle', 'square', 'circle'].includes(tool) && startPointRef.current && preDragSnapshotRef.current && ctx) {
      const start = startPointRef.current;
      const coords = getCanvasCoordinates(e);

      // Restore base canvas state
      ctx.putImageData(preDragSnapshotRef.current, 0, 0);

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(217, 119, 6, 0.65)';

      if (tool === 'rectangle') {
        const left = Math.min(start.x, coords.x);
        const top = Math.min(start.y, coords.y);
        const width = Math.abs(coords.x - start.x);
        const height = Math.abs(coords.y - start.y);

        if (width > 5 && height > 5) {
          ctx.fillRect(left, top, width, height);
        }
      } else if (tool === 'square') {
        const side = Math.max(Math.abs(coords.x - start.x), Math.abs(coords.y - start.y));
        const left = coords.x >= start.x ? start.x : start.x - side;
        const top = coords.y >= start.y ? start.y : start.y - side;

        if (side > 5) {
          ctx.fillRect(left, top, side, side);
        }
      } else if (tool === 'circle') {
        const rx = Math.abs(coords.x - start.x) / 2;
        const ry = Math.abs(coords.y - start.y) / 2;
        const cx = (start.x + coords.x) / 2;
        const cy = (start.y + coords.y) / 2;

        if (rx > 5 && ry > 5) {
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    startPointRef.current = null;
    lastPointRef.current = null;
    preDragSnapshotRef.current = null;

    saveStateToHistory();
  };

  const handleUndo = () => {
    if (historyStep > 0) {
      const newStep = historyStep - 1;
      setHistoryStep(newStep);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.putImageData(history[newStep], 0, 0);
      setHasDrawn(newStep > 0);
    }
  };

  const handleRedo = () => {
    if (historyStep < history.length - 1) {
      const newStep = historyStep + 1;
      setHistoryStep(newStep);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.putImageData(history[newStep], 0, 0);
      setHasDrawn(true);
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    saveStateToHistory();
    setHasDrawn(false);
    setShowConfirmedBanner(false);
  };

  const handleSelectFullWall = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(217, 119, 6, 0.65)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    saveStateToHistory();
    setHasDrawn(true);
    setError(null);
  };

  const handleConfirm = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!hasDrawn) {
      setError('Please select a wall area using Rectangle, Square, Circle, or Brush.');
      return;
    }

    setError(null);
    const maskDataUrl = canvas.toDataURL('image/png');
    setShowConfirmedBanner(true);
    onConfirmMask(maskDataUrl);
  };

  return (
    <div className="max-w-4xl mx-auto py-6 px-4 sm:px-6">
      <div className="text-center space-y-2 mb-6">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-800 text-xs font-bold tracking-wide uppercase">
          <Shapes className="w-3.5 h-3.5 text-amber-600" />
          <span>Shape & Precision Selection</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
          Select Your Wall Area
        </h2>
        <p className="text-sm sm:text-base text-stone-600 max-w-xl mx-auto">
          Choose a geometric shape (<strong className="text-stone-900">Rectangle, Square, Circle</strong>) or use the freehand brush to mark the wall section for wallpapers and marble sheets.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center space-x-3 text-rose-800 text-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {showConfirmedBanner && (
        <div className="mb-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-emerald-900 text-sm shadow-xs animate-fadeIn">
          <div className="flex items-center space-x-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <div>
              <span className="font-semibold block">✓ Wall area successfully selected & mask generated!</span>
              <span className="text-xs text-emerald-700">Ready to test wallpapers and marble sheets on this custom area.</span>
            </div>
          </div>
          <button
            onClick={() => setShowConfirmedBanner(false)}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-200/60 hover:bg-emerald-200 text-emerald-900 transition-colors"
          >
            Edit Selection
          </button>
        </div>
      )}

      {/* Main Toolbar with Shape & Freehand Tools */}
      <div className="bg-white rounded-2xl border border-stone-200 p-3 sm:p-4 mb-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Tool Selector Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Shape: Rectangle */}
          <button
            type="button"
            onClick={() => setTool('rectangle')}
            className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              tool === 'rectangle'
                ? 'bg-amber-500 text-stone-950 shadow-md ring-2 ring-amber-400/40'
                : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
            }`}
            title="Rectangle Tool: Click and drag to create any rectangular wall section (Shortcut: R)"
          >
            <RectangleHorizontal className="w-4 h-4" />
            <span>Rectangle</span>
          </button>

          {/* Shape: Square */}
          <button
            type="button"
            onClick={() => setTool('square')}
            className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              tool === 'square'
                ? 'bg-amber-500 text-stone-950 shadow-md ring-2 ring-amber-400/40'
                : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
            }`}
            title="Square Tool: Click and drag to create a 1:1 square wall section (Shortcut: S)"
          >
            <Square className="w-4 h-4" />
            <span>Square</span>
          </button>

          {/* Shape: Circle */}
          <button
            type="button"
            onClick={() => setTool('circle')}
            className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              tool === 'circle'
                ? 'bg-amber-500 text-stone-950 shadow-md ring-2 ring-amber-400/40'
                : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
            }`}
            title="Circle Tool: Click and drag to create circular/oval wall section (Shortcut: C)"
          >
            <Circle className="w-4 h-4" />
            <span>Circle</span>
          </button>

          <div className="h-6 w-px bg-stone-300 mx-1 hidden sm:block" />

          {/* Freehand Brush */}
          <button
            type="button"
            onClick={() => setTool('brush')}
            className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              tool === 'brush'
                ? 'bg-stone-900 text-white shadow-md'
                : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
            }`}
            title="Freehand Brush: Paint irregular areas freely (Shortcut: B)"
          >
            <Brush className="w-4 h-4" />
            <span>Brush</span>
          </button>

          {/* Eraser */}
          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              tool === 'eraser'
                ? 'bg-stone-900 text-white shadow-md'
                : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
            }`}
            title="Eraser: Remove parts of your selection (Shortcut: E)"
          >
            <Eraser className="w-4 h-4" />
            <span>Eraser</span>
          </button>

          {/* Select Full Wall 100% */}
          <button
            type="button"
            onClick={handleSelectFullWall}
            className="inline-flex items-center space-x-1 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 transition-all shadow-2xs cursor-pointer ml-auto sm:ml-0"
            title="Auto-select 100% of the entire wall"
          >
            <Maximize2 className="w-3.5 h-3.5 text-amber-700" />
            <span className="hidden sm:inline">Select Full Wall</span>
            <span className="sm:hidden">Full</span>
          </button>
        </div>

        {/* Brush Size / Line thickness slider (Only visible when brush or eraser is active) */}
        {(tool === 'brush' || tool === 'eraser') && (
          <div className="flex items-center space-x-2 pt-2 md:pt-0 border-t md:border-t-0 border-stone-200">
            <span className="text-xs font-semibold text-stone-600 whitespace-nowrap">Size: {brushSize}px</span>
            <input
              type="range"
              min="10"
              max="120"
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="w-24 sm:w-28 accent-amber-600 cursor-pointer"
            />
          </div>
        )}

        {/* Action Controls: Undo, Redo, Clear All */}
        <div className="flex items-center space-x-1.5 self-end md:self-auto">
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyStep <= 0}
            className="p-2 rounded-xl border border-stone-200 hover:bg-stone-100 text-stone-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyStep >= history.length - 1}
            className="p-2 rounded-xl border border-stone-200 hover:bg-stone-100 text-stone-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="p-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-700 transition-colors cursor-pointer"
            title="Clear All Selections"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Layered Canvas Editor Container */}
      <div
        ref={containerRef}
        className="relative rounded-2xl overflow-hidden border-2 border-stone-300 bg-stone-950 shadow-xl select-none touch-none w-full max-w-3xl max-h-[55vh] sm:max-h-[65vh] mx-auto"
        style={{ aspectRatio: `${imageAspect}` }}
      >
        <img
          src={wallImageUrl}
          alt="Wall Base"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          referrerPolicy="no-referrer"
        />
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="absolute inset-0 w-full h-full cursor-crosshair touch-none"
        />

        {/* Real-time dimension tooltip while dragging shapes */}
        {dragDimensions && (
          <div
            className="fixed z-50 pointer-events-none px-2.5 py-1 rounded-lg bg-stone-950/90 text-amber-300 text-xs font-mono font-bold border border-amber-500/50 shadow-xl transform -translate-x-1/2 -translate-y-12"
            style={{ left: dragDimensions.x, top: dragDimensions.y }}
          >
            {tool === 'square'
              ? `${dragDimensions.width} × ${dragDimensions.height} px (Square)`
              : tool === 'circle'
              ? `Ø ${dragDimensions.width} px (Circle)`
              : `${dragDimensions.width} × ${dragDimensions.height} px`}
          </div>
        )}
      </div>

      {/* Interactive Helper Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between text-xs text-stone-600 px-1 gap-2">
        <div className="flex items-center space-x-1.5">
          <HelpCircle className="w-4 h-4 text-amber-600" />
          <span>
            {tool === 'rectangle' && 'Click & drag anywhere on the wall to draw a rectangular section.'}
            {tool === 'square' && 'Click & drag to create an exact square wall accent section.'}
            {tool === 'circle' && 'Click & drag to create a round circular or oval feature section.'}
            {tool === 'brush' && 'Freehand brush mode: Paint smoothly over any wall contour.'}
            {tool === 'eraser' && 'Eraser mode: Rub over any amber mask to erase.'}
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="font-semibold text-stone-700">
            {hasDrawn ? '● Mask Active' : '○ No Selection Yet'}
          </span>
          <span className="text-stone-400">|</span>
          <span className="text-stone-500 font-mono text-[11px]">Shortcuts: R • S • C • B • E</span>
        </div>
      </div>

      {/* Navigation Footer */}
      <div className="mt-6 flex items-center justify-between pt-4 border-t border-stone-200">
        <button
          type="button"
          onClick={onBack}
          className="px-5 py-2.5 rounded-xl border border-stone-300 hover:bg-stone-100 text-stone-700 text-sm font-semibold transition-colors cursor-pointer"
        >
          ← Back
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          className="inline-flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold shadow-md transition-all group cursor-pointer"
        >
          <span>Confirm Custom Shape Selection</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1 text-amber-400" />
        </button>
      </div>
    </div>
  );
};
