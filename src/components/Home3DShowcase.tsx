import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Sliders,
  Sun,
  Sunset,
  Moon,
  ArrowRight,
  Shuffle,
  Layers,
  Compass,
  CheckCircle2,
  Palette,
  Maximize2,
  Upload,
  Lock
} from 'lucide-react';
import { generateCanvasPreview } from '../utils/previewComposite';
import { MATERIALS } from '../data/materials';
import { getPureBareWallRoomUrl } from '../utils/pureRoomBackdrop';
import { useAuth } from '../context/AuthContext';

export interface Home3DPreset {
  id: string;
  title: string;
  tagline: string;
  wallpaperMaterial: (typeof MATERIALS)[0];
  louverMaterial: (typeof MATERIALS)[0];
  badge: string;
}

// 4 Hand-Curated Luxury Architectural Presets
export const HOME_3D_PRESETS: Home3DPreset[] = [
  {
    id: 'preset-emerald-charcoal',
    title: 'Emerald Gold Botanical + Charcoal Fluted Louvers',
    tagline: 'Deep rainforest emerald with metallic veins, framed by acoustic matte black battens.',
    wallpaperMaterial: MATERIALS[4], // Royal Gold Vein Emerald
    louverMaterial: MATERIALS[1],    // WPC Charcoal Louvers
    badge: 'Trending Luxury',
  },
  {
    id: 'preset-calacatta-teak',
    title: 'Calacatta Gold Marble + Warm Teak Louvers',
    tagline: 'Book-matched Italian marble slab with natural vertical solid teak slats.',
    wallpaperMaterial: MATERIALS[9], // Calacatta Gold UV PVC Sheet
    louverMaterial: MATERIALS[0],    // Natural Teak Fluted Wood Louvers
    badge: '5-Star Penthouse',
  },
  {
    id: 'preset-floral-oak',
    title: 'Embossed Floral Damask + Nordic Oak Louvers',
    tagline: 'Tactile champagne embossed damask with bright Scandinavian fluted oak slats.',
    wallpaperMaterial: MATERIALS[5], // Royal Embossed Floral
    louverMaterial: MATERIALS[2],    // Nordic Oak Fluted Louvers
    badge: 'Quiet Luxury',
  },
  {
    id: 'preset-golden-walnut',
    title: 'Abstract Liquid Gold Wave + Smoked Walnut',
    tagline: 'Flowing metallic gold silk wave mural flanked by deep smoked walnut louvers.',
    wallpaperMaterial: MATERIALS[6], // Abstract Golden Wave Wallpaper
    louverMaterial: MATERIALS[3],    // Smoked Walnut Architectural Louvers
    badge: 'Modern Statement',
  },
];

// Witty, High-Fashion Interior Design Pickup Lines (100% English)
export const WALL_PICKUP_LINES: string[] = [
  "Transform your space, elevate your vibe.",
  "Are your walls single? Because they're about to meet their perfect match.",
  "Boring walls are so yesterday — give your room the main-character energy it deserves.",
  "Stop letting plain walls kill the vibe — dress them in five-star architectural couture.",
  "Love at first swatch: Luxury wallpapers and marble slabs that turn heads and drop jaws.",
  "Fluted louvers so gorgeous, even your ceiling will look down in admiration.",
  "Why settle for dull paint when your accent wall can make a high-fashion statement?",
  "From blank canvas to luxury penthouse suite in 10 seconds flat.",
  "Is it hot in here, or is that just your newly transformed accent wall?",
  "Walls without louvers are like espresso without caffeine — totally missing the kick.",
  "One look at this room transformation, and your guests won't ever want to leave.",
  "Swipe right on luxury: Give your bedroom the five-star suite treatment it deserves.",
  "Your room called — it wants to break up with plain white paint immediately.",
  "Warning: Sitting in this room may cause uncontrollable interior design compliments.",
];

interface Home3DShowcaseProps {
  onSelectPresetAndStart: (roomUrl: string, wallpaperMat: (typeof MATERIALS)[0], louverMat: (typeof MATERIALS)[0]) => void;
  onExploreVisualizer: () => void;
}

export const Home3DShowcase: React.FC<Home3DShowcaseProps> = ({
  onSelectPresetAndStart,
  onExploreVisualizer,
}) => {
  const { isFullyRegistered, requireAuthForPreview } = useAuth();
  // Baseline Bare Wall Room Photo: Pure architectural vertical wood panel wall with wooden plank floor (Zero furniture, zero scenery)
  const [roomImageUrl, setRoomImageUrl] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return getPureBareWallRoomUrl() || 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1600&q=90';
    }
    return 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1600&q=90';
  });

  useEffect(() => {
    const url = getPureBareWallRoomUrl();
    if (url) {
      setRoomImageUrl(url);
    }
  }, []);

  const [activePresetIndex, setActivePresetIndex] = useState<number>(0);
  const [sliderPos, setSliderPos] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [lightingMode, setLightingMode] = useState<'daylight' | 'golden' | 'night'>('daylight');
  const [is3DDepthActive, setIs3DDepthActive] = useState<boolean>(false);
  const [pickupLineIndex, setPickupLineIndex] = useState<number>(0);
  const [previewImages, setPreviewImages] = useState<Record<string, string>>({});
  const [isLoadingPreview, setIsLoadingPreview] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const activePreset = HOME_3D_PRESETS[activePresetIndex];

  // Rotate pickup line with a smooth shuffle
  const handleShufflePickupLine = () => {
    setPickupLineIndex((prev) => (prev + 1) % WALL_PICKUP_LINES.length);
  };

  // Generate HD preview for the selected preset
  const loadPresetPreview = useCallback(async (preset: Home3DPreset) => {
    if (previewImages[preset.id]) return;

    setIsLoadingPreview(true);
    try {
      const generated = await generateCanvasPreview(
        roomImageUrl,
        [
          {
            id: `showcase-louver-${preset.id}`,
            material: preset.louverMaterial,
            area: 'Both Sides (Left & Right)',
          },
          {
            id: `showcase-wallpaper-${preset.id}`,
            material: preset.wallpaperMaterial,
            area: 'Center Section',
          },
        ],
        1.0,
        null,
        'Both Sides & Center'
      );

      setPreviewImages((prev) => ({
        ...prev,
        [preset.id]: generated,
      }));
    } catch (err) {
      console.warn('Could not generate showcase preview:', err);
    } finally {
      setIsLoadingPreview(false);
    }
  }, [previewImages, roomImageUrl]);

  useEffect(() => {
    loadPresetPreview(activePreset);
  }, [activePreset, loadPresetPreview]);

  // Handle Dragging on the Before/After Wall
  const updateSliderFromEvent = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPos(Math.round(percentage));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    updateSliderFromEvent(e.clientX);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    updateSliderFromEvent(e.clientX);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    if (e.touches[0]) updateSliderFromEvent(e.touches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    if (e.touches[0]) updateSliderFromEvent(e.touches[0].clientX);
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Global mouse up safety listener
  useEffect(() => {
    const handleGlobalMouseUp = () => setIsDragging(false);
    window.addEventListener('mouseup', handleGlobalMouseUp);
    window.addEventListener('touchend', handleGlobalMouseUp);
    return () => {
      window.removeEventListener('mouseup', handleGlobalMouseUp);
      window.removeEventListener('touchend', handleGlobalMouseUp);
    };
  }, []);

  const activeTransformedImage = previewImages[activePreset.id] || roomImageUrl;

  return (
    <section className="w-full py-8 space-y-6">
      {/* 1. High-Fashion Interior Pickup Line Ticker */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white p-3 sm:p-4 border border-stone-800 shadow-xl">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-3 text-left">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 flex-shrink-0 animate-pulse">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-bold tracking-widest uppercase text-amber-400 block font-mono">
                WALL COUTURE • PICKUP LINE #{pickupLineIndex + 1}
              </span>
              <p className="text-xs sm:text-sm font-medium text-stone-100 italic transition-all duration-300">
                “{WALL_PICKUP_LINES[pickupLineIndex]}”
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleShufflePickupLine}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700/80 text-amber-300 text-xs font-semibold transition-all hover:scale-105 active:scale-95 shadow-sm cursor-pointer whitespace-nowrap self-end sm:self-auto"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Shuffle Pick-Up Line</span>
          </button>
        </div>
      </div>

      {/* 2. Main 3D Interactive Showcase Container */}
      <div className="bg-white rounded-3xl border border-stone-200/90 shadow-2xl p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Showcase Header with Mode Toggles */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-stone-100">
          <div className="space-y-1 text-left">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-900 text-xs font-bold tracking-wide uppercase">
              <Compass className="w-3.5 h-3.5 text-amber-600" />
              <span>Interactive Architectural Visualizer</span>
            </div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-stone-900 tracking-tight">
              Compare Original Wall vs. AI Preview
            </h2>
            <p className="text-xs sm:text-sm text-stone-600">
              Drag the interactive slider: Left reveals the plain bare wall • Right unveils luxury wallpaper flanked by fluted acoustic louvers.
            </p>
          </div>

          {/* Interactive Environment Controls & Quick Try on My Wall CTA */}
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
            {/* Quick Try on My Wall Header CTA */}
            <button
              type="button"
              onClick={() => onSelectPresetAndStart(roomImageUrl, activePreset.wallpaperMaterial, activePreset.louverMaterial)}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-stone-950 text-xs font-black shadow-md shadow-amber-500/20 transition-all hover:scale-105 active:scale-95 cursor-pointer border border-amber-300/80"
            >
              <Sparkles className="w-3.5 h-3.5 fill-stone-950" />
              <span>Try on My Wall</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>

            {/* Depth Perspective Toggle */}
            <button
              type="button"
              onClick={() => setIs3DDepthActive(!is3DDepthActive)}
              className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
                is3DDepthActive
                  ? 'bg-amber-500 text-stone-950 border-amber-400 shadow-md scale-105'
                  : 'bg-stone-100 text-stone-700 border-stone-200 hover:bg-stone-200'
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>{is3DDepthActive ? 'Perspective Tilt ON' : 'Perspective Depth'}</span>
            </button>

            {/* Room Lighting Environment Selector */}
            <div className="flex items-center bg-stone-100 p-1 rounded-xl border border-stone-200">
              <button
                type="button"
                onClick={() => setLightingMode('daylight')}
                title="Natural Daylight (5500K)"
                className={`p-1.5 rounded-lg text-xs font-semibold transition-all flex items-center space-x-1 ${
                  lightingMode === 'daylight'
                    ? 'bg-white text-stone-900 shadow-xs font-bold'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span className="hidden sm:inline">Day</span>
              </button>

              <button
                type="button"
                onClick={() => setLightingMode('golden')}
                title="Golden Sunset Warmth (3000K)"
                className={`p-1.5 rounded-lg text-xs font-semibold transition-all flex items-center space-x-1 ${
                  lightingMode === 'golden'
                    ? 'bg-white text-stone-900 shadow-xs font-bold'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Sunset className="w-3.5 h-3.5 text-orange-500" />
                <span className="hidden sm:inline">Sunset</span>
              </button>

              <button
                type="button"
                onClick={() => setLightingMode('night')}
                title="Luxury Cove LED Backlighting"
                className={`p-1.5 rounded-lg text-xs font-semibold transition-all flex items-center space-x-1 ${
                  lightingMode === 'night'
                    ? 'bg-white text-stone-900 shadow-xs font-bold'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-indigo-500" />
                <span className="hidden sm:inline">LED Glow</span>
              </button>
            </div>
          </div>
        </div>

        {/* 3. The Big High-Fidelity Interactive 3D Wall Before/After Stage */}
        <div
          style={{
            perspective: '1400px',
          }}
          className="w-full flex justify-center"
        >
          <div
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            style={{
              transform: is3DDepthActive
                ? 'rotateX(3.5deg) rotateY(-4.5deg) scale(0.985)'
                : 'rotateX(0deg) rotateY(0deg)',
              transition: isDragging ? 'none' : 'transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)',
            }}
            className={`relative w-full aspect-[4/3] sm:aspect-[16/10] lg:aspect-[16/9] max-h-[640px] rounded-3xl overflow-hidden select-none cursor-ew-resize border-2 border-stone-300 shadow-2xl transition-shadow ${
              is3DDepthActive ? 'shadow-amber-900/25 ring-8 ring-amber-500/15' : ''
            }`}
          >
            {/* Lighting Atmosphere Color Grade Overlay */}
            {lightingMode === 'golden' && (
              <div className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-tr from-amber-600/20 via-orange-400/10 to-transparent mix-blend-color-burn" />
            )}
            {lightingMode === 'night' && (
              <div className="absolute inset-0 z-10 pointer-events-none bg-indigo-950/25 mix-blend-multiply" />
            )}

            {/* AFTER IMAGE: Transformed Wall with Wallpaper in Center + Fluted Louvers on Both Sides */}
            <img
              src={activeTransformedImage}
              alt="Transformed Interior Design: Wallpaper with Fluted Louvers"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              referrerPolicy="no-referrer"
            />

            {/* Fluted Louver Dimensional Recessed Shadow Accents */}
            <div className="absolute inset-0 pointer-events-none z-10">
              {/* Left Louver Slat Bevel Highlights & Shadows */}
              <div className="absolute top-0 bottom-0 left-0 w-[18%] bg-gradient-to-r from-transparent via-white/5 to-black/35 pointer-events-none border-r-2 border-black/50" />
              {/* Right Louver Slat Bevel Highlights & Shadows */}
              <div className="absolute top-0 bottom-0 right-0 w-[18%] bg-gradient-to-l from-transparent via-white/5 to-black/35 pointer-events-none border-l-2 border-black/50" />
            </div>

            {/* BEFORE IMAGE: Bare Simple Plain Wall (Revealed by Slider, 100% Furniture-Free) */}
            <img
              src={roomImageUrl}
              alt="Original Bare Wall (Pure Wall & Wood Floor, Zero Furniture)"
              style={{
                clipPath: `polygon(0 0, ${sliderPos}% 0, ${sliderPos}% 100%, 0 100%)`,
              }}
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              referrerPolicy="no-referrer"
            />

            {/* Top Badges for Context */}
            <div className="absolute top-4 left-4 z-20 flex items-center space-x-2 pointer-events-none">
              <span className="px-3 py-1.5 rounded-full bg-stone-950/80 backdrop-blur-md text-white text-xs font-bold border border-white/15 shadow-xl flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-stone-400"></span>
                <span>ORIGINAL BARE WALL (ZERO FURNITURE)</span>
              </span>
            </div>

            <div className="absolute top-4 right-4 z-20 flex items-center space-x-2">
              <span className="px-3 py-1.5 rounded-full bg-stone-950/85 backdrop-blur-md text-amber-300 text-xs font-bold border border-amber-400/40 shadow-xl flex items-center space-x-1.5 pointer-events-none">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>AI PREVIEW: WALLPAPER + LOUVERS</span>
              </span>

              {/* Floating Try On My Wall CTA in corner of image */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPresetAndStart(roomImageUrl, activePreset.wallpaperMaterial, activePreset.louverMaterial);
                }}
                className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-black shadow-xl shadow-amber-500/30 transition-all hover:scale-105 active:scale-95 cursor-pointer pointer-events-auto border border-amber-300"
              >
                <Sparkles className="w-3.5 h-3.5 fill-stone-950" />
                <span>Try on My Wall</span>
              </button>
            </div>

            {/* Draggable Divider Line & 3D Interactive Handle */}
            <div
              style={{ left: `${sliderPos}%` }}
              className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_20px_rgba(0,0,0,0.9)] z-20 cursor-ew-resize"
            >
              {/* 3D Glowing Handle Pill */}
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-stone-950 border-2 border-white text-amber-400 shadow-2xl flex items-center justify-center font-bold text-sm select-none transition-transform hover:scale-110 active:scale-95 cursor-ew-resize ring-4 ring-amber-400/30">
                <span className="text-base font-black">↔</span>
              </div>

              {/* Top Hint Bubble */}
              <div className="absolute top-16 -translate-x-1/2 px-2.5 py-1 rounded-md bg-stone-950/95 text-white text-[10px] font-mono tracking-wider whitespace-nowrap shadow-md border border-white/20 pointer-events-none">
                {sliderPos}% REVEALED
              </div>
            </div>

            {/* Bottom Floating Material Tag with Direct Action */}
            <div className="absolute bottom-4 left-4 right-4 z-20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pointer-events-none">
              <div className="px-3.5 py-2 rounded-xl bg-stone-950/85 backdrop-blur-md text-white text-xs font-medium border border-white/15 shadow-xl max-w-[85%] truncate">
                <span className="text-amber-400 font-bold">Center:</span> {activePreset.wallpaperMaterial.name} • <span className="text-amber-400 font-bold">Sides:</span> {activePreset.louverMaterial.name}
              </div>

              <div className="flex items-center space-x-2 pointer-events-auto">
                <div className="hidden md:block px-2.5 py-1 rounded-lg bg-emerald-500/90 text-stone-950 text-[11px] font-bold shadow-md uppercase tracking-wider">
                  ✓ 100% Pattern Visible • Zero Louver Burial
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPresetAndStart(roomImageUrl, activePreset.wallpaperMaterial, activePreset.louverMaterial);
                  }}
                  className="inline-flex sm:hidden items-center space-x-1 px-3 py-1.5 rounded-lg bg-amber-500 text-stone-950 font-black text-xs shadow-md"
                >
                  <Sparkles className="w-3 h-3 fill-stone-950" />
                  <span>Try on My Wall</span>
                </button>
              </div>
            </div>

            {/* Loading Indicator */}
            {isLoadingPreview && (
              <div className="absolute inset-0 z-30 bg-black/50 backdrop-blur-xs flex items-center justify-center text-white text-xs font-bold space-x-2">
                <div className="w-5 h-5 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
                <span>Rendering High-Resolution Composite...</span>
              </div>
            )}
          </div>
        </div>

        {/* 4. Quick Jump Slider Positions & Split Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 font-medium px-1">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-stone-900">Quick Compare:</span>
            <button
              type="button"
              onClick={() => setSliderPos(100)}
              className={`px-2.5 py-1 rounded-lg transition-all border cursor-pointer ${
                sliderPos >= 95
                  ? 'bg-stone-900 text-white border-stone-900 font-bold'
                  : 'bg-stone-100 hover:bg-stone-200 border-stone-200 text-stone-700'
              }`}
            >
              Original Bare Wall
            </button>
            <button
              type="button"
              onClick={() => setSliderPos(50)}
              className={`px-2.5 py-1 rounded-lg transition-all border cursor-pointer ${
                sliderPos >= 40 && sliderPos <= 60
                  ? 'bg-stone-900 text-white border-stone-900 font-bold'
                  : 'bg-stone-100 hover:bg-stone-200 border-stone-200 text-stone-700'
              }`}
            >
              50 / 50 Split
            </button>
            <button
              type="button"
              onClick={() => setSliderPos(0)}
              className={`px-2.5 py-1 rounded-lg transition-all border cursor-pointer ${
                sliderPos <= 5
                  ? 'bg-stone-900 text-white border-stone-900 font-bold'
                  : 'bg-stone-100 hover:bg-stone-200 border-stone-200 text-stone-700'
              }`}
            >
              Full AI Preview
            </button>
          </div>

          <span className="font-mono text-stone-400 hidden sm:inline">
            Drag the handle ↔ to inspect edge-to-edge details
          </span>
        </div>

        {/* 5. Curated Material Preset Selector Cards */}
        <div className="space-y-3 pt-2 text-left">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Palette className="w-4 h-4 text-amber-700" />
              <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider">
                Select Material Combination
              </h3>
            </div>
            <span className="text-xs text-stone-500">
              Click any style to update the wall live
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {HOME_3D_PRESETS.map((preset, idx) => {
              const isSelected = idx === activePresetIndex;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    requireAuthForPreview(() => {
                      setActivePresetIndex(idx);
                      setSliderPos(50);
                    });
                  }}
                  className={`group relative rounded-2xl p-3 text-left transition-all border flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-amber-50/70 border-amber-500 shadow-md ring-2 ring-amber-400/30'
                      : 'bg-white hover:bg-stone-50 border-stone-200 hover:border-stone-300 shadow-2xs'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          isSelected
                            ? 'bg-amber-200/80 text-amber-900'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {preset.badge}
                      </span>
                      {isSelected && (
                        <CheckCircle2 className="w-4 h-4 text-amber-600" />
                      )}
                    </div>

                    {/* Dual Swatch Thumbnail Preview */}
                    <div className="flex items-center space-x-1.5 h-14 rounded-xl overflow-hidden border border-stone-200">
                      {/* Louver side swatch */}
                      <img
                        src={preset.louverMaterial.imageUrl}
                        alt={preset.louverMaterial.name}
                        className="w-1/3 h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      {/* Wallpaper center swatch */}
                      <img
                        src={preset.wallpaperMaterial.imageUrl}
                        alt={preset.wallpaperMaterial.name}
                        className="w-2/3 h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    <h4 className="text-xs font-bold text-stone-900 leading-snug group-hover:text-amber-800 transition-colors">
                      {preset.title}
                    </h4>
                    <p className="text-[11px] text-stone-500 line-clamp-2 leading-relaxed">
                      {preset.tagline}
                    </p>
                  </div>

                  <div className="pt-2 mt-2 border-t border-stone-100 flex items-center justify-between text-[11px]">
                    <div>
                      <span className="font-mono text-amber-700 font-bold block">
                        {preset.wallpaperMaterial.price}
                      </span>
                      <span className="font-mono text-stone-500 text-[10px]">
                        + {preset.louverMaterial.price}
                      </span>
                    </div>
                    <span className={`font-bold ${isSelected ? 'text-amber-800 bg-amber-100 px-2 py-0.5 rounded' : 'text-stone-500'}`}>
                      {isSelected ? 'Active ✓' : 'Click ➔'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 6. Action Call-To-Action Ribbon */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
          <div className="space-y-1 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <h4 className="text-sm font-bold text-white tracking-wide">
                Loved this {activePreset.title} look?
              </h4>
            </div>
            <p className="text-xs text-stone-300">
              Customize it with your own room photo, or test it on sample spaces with instant AI visualization.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onSelectPresetAndStart(roomImageUrl, activePreset.wallpaperMaterial, activePreset.louverMaterial)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center space-x-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-stone-950 font-black text-sm shadow-xl shadow-amber-500/25 transition-all hover:scale-105 active:scale-95 cursor-pointer whitespace-nowrap border border-amber-300"
            >
              <Sparkles className="w-4 h-4 fill-stone-950" />
              <span>Try on My Wall</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
            <button
              type="button"
              onClick={onExploreVisualizer}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center space-x-2 px-5 py-3.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-semibold text-xs sm:text-sm border border-stone-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4 text-amber-400" />
              <span>Upload Custom Room Photo</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
