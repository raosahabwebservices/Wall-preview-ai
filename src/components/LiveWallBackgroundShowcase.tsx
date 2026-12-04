import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Maximize2,
  Minimize2,
  Compass,
  ArrowRight,
  Layers,
  Eye,
  Sliders,
  RotateCw
} from 'lucide-react';
import { MATERIALS } from '../data/materials';
import { MaterialItem } from '../types';
import { generateCanvasPreview } from '../utils/previewComposite';
import { getPureBareWallRoomUrl } from '../utils/pureRoomBackdrop';
import { useAuth } from '../context/AuthContext';

export interface WallShowcaseItem {
  id: string;
  title: string;
  category: 'Wallpaper' | 'Marble Sheet' | 'Floral Damask' | 'Acoustic Louvers';
  badge: string;
  description: string;
  wallpaperMaterial: MaterialItem;
  louverMaterial: MaterialItem;
}

// 6 Luxury Wall Material Pairings (100% Furniture-Free Pure Wall & Floor)
export const SHOWCASE_WALL_DESIGNS: WallShowcaseItem[] = [
  {
    id: 'design-emerald-botanical',
    title: 'Emerald Gold Botanical + Charcoal Louvers',
    category: 'Wallpaper',
    badge: 'Trending Luxury',
    description: 'Deep rainforest emerald with metallic gold veins, flanked by acoustic vertical charcoal louvers.',
    wallpaperMaterial: MATERIALS[4], // Royal Gold Vein Emerald
    louverMaterial: MATERIALS[1],    // WPC Charcoal Louvers
  },
  {
    id: 'design-calacatta-gold',
    title: 'Book-Matched Calacatta Gold Marble Sheet',
    category: 'Marble Sheet',
    badge: '5-Star Penthouse',
    description: 'High-gloss UV PVC marble sheet with warm golden veins, framed by natural teak fluted louvers.',
    wallpaperMaterial: MATERIALS[9], // Calacatta Gold UV PVC Sheet
    louverMaterial: MATERIALS[0],    // Natural Teak Fluted Wood Louvers
  },
  {
    id: 'design-liquid-gold-wave',
    title: 'Abstract Liquid Gold Wave Silk Mural',
    category: 'Wallpaper',
    badge: 'Modern Statement',
    description: 'Flowing metallic gold silk waves with smoked walnut architectural battens.',
    wallpaperMaterial: MATERIALS[6], // Abstract Golden Wave Wallpaper
    louverMaterial: MATERIALS[3],    // Smoked Walnut Architectural Louvers
  },
  {
    id: 'design-floral-damask',
    title: 'Royal Embossed Floral Damask',
    category: 'Floral Damask',
    badge: 'Quiet Luxury',
    description: 'Champagne embossed damask with tactile relief, framed by bright Nordic oak fluted louvers.',
    wallpaperMaterial: MATERIALS[5], // Royal Embossed Floral
    louverMaterial: MATERIALS[2],    // Nordic Oak Fluted Louvers
  },
  {
    id: 'design-nero-marquina',
    title: 'Nero Marquina Black Marble + Dark Battens',
    category: 'Marble Sheet',
    badge: 'Ultra Premium',
    description: 'Dramatic black Spanish marble with striking white & gold lightning veins.',
    wallpaperMaterial: MATERIALS[7], // Modern Marble Texture Wallpaper
    louverMaterial: MATERIALS[1],    // WPC Charcoal Louvers
  },
  {
    id: 'design-geometric-deco',
    title: 'Art Deco Geometric Gold Wallpaper',
    category: 'Wallpaper',
    badge: 'High Fashion',
    description: 'Symmetrical geometric gold foil on deep midnight backdrop with dual-side louvers.',
    wallpaperMaterial: MATERIALS[8], // Geometric Art Deco Wallpaper
    louverMaterial: MATERIALS[0],    // Natural Teak Fluted Wood Louvers
  },
];

interface LiveWallBackgroundShowcaseProps {
  onSelectDesignAndStart?: (roomUrl: string, wallpaperMat: MaterialItem, louverMat: MaterialItem) => void;
  onExploreVisualizer?: () => void;
  isHeroMode?: boolean;
}

export const LiveWallBackgroundShowcase: React.FC<LiveWallBackgroundShowcaseProps> = ({
  onSelectDesignAndStart,
  onExploreVisualizer,
  isHeroMode = false,
}) => {
  const { isFullyRegistered, requireAuthForPreview } = useAuth();
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isCinemaMode, setIsCinemaMode] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [perspectiveTilt, setPerspectiveTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [renderedPreviews, setRenderedPreviews] = useState<Record<string, string>>({});
  const [is3DDriftActive, setIs3DDriftActive] = useState<boolean>(true);
  const [isScrolledPast, setIsScrolledPast] = useState<boolean>(false);
  const [isPipDismissed, setIsPipDismissed] = useState<boolean>(false);

  // Pure bare room backdrop (Zero furniture, pure wall & floor)
  const [pureRoomUrl, setPureRoomUrl] = useState<string>('');

  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<any>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  // Detect when user scrolls past main showcase
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsScrolledPast(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0.1 }
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Initialize pure room backdrop url
  useEffect(() => {
    const url = getPureBareWallRoomUrl();
    setPureRoomUrl(url);
  }, []);

  // Touch Swipe Handlers for Mobile & Tablet
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches && e.touches.length > 0) {
      touchStartXRef.current = e.touches[0].clientX;
      touchStartYRef.current = e.touches[0].clientY;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    if (e.changedTouches && e.changedTouches.length > 0) {
      const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
      const deltaY = e.changedTouches[0].clientY - touchStartYRef.current;

      // Check if horizontal swipe is dominant and exceeds 35px threshold
      if (Math.abs(deltaX) > 35 && Math.abs(deltaX) > Math.abs(deltaY)) {
        if (deltaX < 0) {
          handleNext();
        } else {
          handlePrev();
        }
      }
    }
    touchStartXRef.current = null;
    touchStartYRef.current = null;
  };

  // Pre-render wall design previews using pure room backdrop
  const renderDesign = useCallback(async (design: WallShowcaseItem, baseRoomUrl: string) => {
    if (renderedPreviews[design.id] || !baseRoomUrl) return;

    try {
      const preview = await generateCanvasPreview(
        baseRoomUrl,
        [
          {
            id: `bg-louver-${design.id}`,
            material: design.louverMaterial,
            area: 'Both Sides (Left & Right)',
          },
          {
            id: `bg-wallpaper-${design.id}`,
            material: design.wallpaperMaterial,
            area: 'Center Section',
          },
        ],
        1.0,
        null,
        'Both Sides & Center'
      );

      setRenderedPreviews((prev) => ({
        ...prev,
        [design.id]: preview,
      }));
    } catch (err) {
      console.warn('Could not generate live preview for design:', design.id, err);
    }
  }, [renderedPreviews]);

  // Load current and next designs ahead of time
  useEffect(() => {
    if (!pureRoomUrl) return;
    const current = SHOWCASE_WALL_DESIGNS[currentIndex];
    renderDesign(current, pureRoomUrl);

    // Pre-cache next design for seamless instant crossfade
    const nextIdx = (currentIndex + 1) % SHOWCASE_WALL_DESIGNS.length;
    renderDesign(SHOWCASE_WALL_DESIGNS[nextIdx], pureRoomUrl);
  }, [currentIndex, pureRoomUrl, renderDesign]);

  // Continuous auto-play video loop (5 seconds per design with smooth progress bar)
  const TRANSITION_DURATION = 5000;
  const STEP_INTERVAL = 50;

  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setProgress((prev) => {
        const next = prev + (STEP_INTERVAL / TRANSITION_DURATION) * 100;
        if (next >= 100) {
          setCurrentIndex((idx) => (idx + 1) % SHOWCASE_WALL_DESIGNS.length);
          return 0;
        }
        return next;
      });
    }, STEP_INTERVAL);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying]);

  // Subtle 3D perspective mouse movement (Desktop only to prevent mobile GPU rendering artifacts)
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) return;
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 8; // -4deg to +4deg tilt
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * -6; // -3deg to +3deg tilt
    setPerspectiveTilt({ x, y });
  };

  const handleMouseLeave = () => {
    setPerspectiveTilt({ x: 0, y: 0 });
  };

  const handleNext = () => {
    setProgress(0);
    setCurrentIndex((prev) => (prev + 1) % SHOWCASE_WALL_DESIGNS.length);
  };

  const handlePrev = () => {
    setProgress(0);
    setCurrentIndex((prev) => (prev - 1 + SHOWCASE_WALL_DESIGNS.length) % SHOWCASE_WALL_DESIGNS.length);
  };

  const handleApplyCurrent = () => {
    requireAuthForPreview(() => {
      const active = SHOWCASE_WALL_DESIGNS[currentIndex];
      if (onSelectDesignAndStart && pureRoomUrl) {
        onSelectDesignAndStart(pureRoomUrl, active.wallpaperMaterial, active.louverMaterial);
      } else if (onExploreVisualizer) {
        onExploreVisualizer();
      }
    });
  };

  const activeDesign = SHOWCASE_WALL_DESIGNS[currentIndex];
  const activeImage = renderedPreviews[activeDesign.id] || pureRoomUrl;

  const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`relative w-full overflow-hidden transition-all duration-700 select-none touch-pan-y ${
        isCinemaMode
          ? 'fixed inset-0 z-50 bg-black flex flex-col justify-center'
          : 'rounded-2xl sm:rounded-3xl border border-stone-800/80 shadow-2xl bg-stone-950 my-2 sm:my-4 lg:my-5'
      }`}
      style={{
        perspective: isDesktop ? '1200px' : 'none',
      }}
    >
      {/* 1. Live 3D Video Surface Container */}
      <div
        className={`relative w-full overflow-hidden transition-transform duration-500 ease-out ${
          isCinemaMode ? 'h-full max-h-screen' : 'h-[290px] sm:h-[390px] md:h-[470px] lg:h-[550px]'
        }`}
        style={{
          transform: isDesktop
            ? `rotateY(${perspectiveTilt.x}deg) rotateX(${perspectiveTilt.y}deg) scale(${is3DDriftActive ? 1.02 : 1.0})`
            : 'none',
          transformStyle: isDesktop ? 'preserve-3d' : 'flat',
        }}
      >
        {/* Continuous 3D Ambient Camera Drift & Lighting Sheen */}
        <div
          className={`absolute inset-0 w-full h-full ${
            isDesktop && isPlaying && is3DDriftActive
              ? 'transition-transform duration-[6000ms] ease-in-out scale-105 translate-x-1 translate-y-0.5'
              : 'scale-100'
          }`}
        >
          {/* Main Architectural Wall Image (Pure Room: Wall + Floor, Zero Furniture) */}
          {activeImage ? (
            <img
              src={activeImage}
              alt={activeDesign.title}
              className="w-full h-full object-cover pointer-events-none transition-opacity duration-1000"
            />
          ) : (
            <div className="w-full h-full bg-stone-900 flex items-center justify-center text-stone-500 text-xs">
              <RotateCw className="w-5 h-5 animate-spin mr-2 text-amber-500" />
              <span>Loading 3D wall video stream...</span>
            </div>
          )}

          {/* Dynamic 3D Moving Light Sheen Sweep (Replicates cinematic lighting across wallpaper veins) */}
          <div
            className={`absolute inset-0 pointer-events-none transition-opacity duration-1000 ${
              isPlaying ? 'opacity-40 animate-pulse' : 'opacity-20'
            }`}
            style={{
              background:
                'linear-gradient(115deg, transparent 20%, rgba(255, 230, 180, 0.18) 45%, rgba(255, 255, 255, 0.28) 50%, rgba(255, 230, 180, 0.18) 55%, transparent 80%)',
              mixBlendMode: 'overlay',
            }}
          />

          {/* Fluted Louver Slat Shadows (Framing dual-side louvers) */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 bottom-[32%] left-0 w-[18%] bg-gradient-to-r from-black/50 via-transparent to-black/30 border-r-2 border-amber-950/60" />
            <div className="absolute top-0 bottom-[32%] right-0 w-[18%] bg-gradient-to-l from-black/50 via-transparent to-black/30 border-l-2 border-amber-950/60" />
          </div>

          {/* Clean Floor Shadow Base (Highlights pure wooden floor) */}
          <div className="absolute bottom-0 left-0 right-0 h-[32%] pointer-events-none bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        </div>

        {/* 2. Top Status Header & Live Video Indicator */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20 pointer-events-auto">
          {/* Live 3D Stream Badge */}
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-stone-950/85 backdrop-blur-md border border-amber-500/40 text-stone-100 shadow-xl">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
            </span>
            <span className="text-[11px] font-black tracking-wider uppercase text-amber-300">
              Live Wall Showcase
            </span>
            <span className="text-[10px] text-stone-400 border-l border-stone-700 pl-2 hidden sm:inline">
              Pure Wall & Wood Floor • Zero Furniture
            </span>
          </div>

          {/* Control Actions: Drift Toggle & Cinema Mode */}
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setIs3DDriftActive(!is3DDriftActive)}
              title="Toggle 3D Cinematic Camera Drift"
              className={`p-2 rounded-xl backdrop-blur-md border transition-all text-xs font-semibold flex items-center space-x-1 cursor-pointer ${
                is3DDriftActive
                  ? 'bg-amber-500 text-stone-950 border-amber-300 shadow-lg shadow-amber-500/20'
                  : 'bg-stone-900/80 text-stone-300 border-stone-700 hover:bg-stone-800'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span className="hidden md:inline">3D Motion</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCinemaMode(!isCinemaMode)}
              title={isCinemaMode ? 'Exit Fullscreen' : 'Cinema Mode'}
              className="p-2 rounded-xl bg-stone-900/80 hover:bg-stone-800 backdrop-blur-md border border-stone-700 text-stone-200 transition-all cursor-pointer"
            >
              {isCinemaMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* 3. Bottom Overlay Card: Current Wallpaper/Marble Details + Actions */}
        <div className="absolute bottom-2.5 sm:bottom-4 left-2.5 sm:left-4 right-2.5 sm:right-4 z-20 pointer-events-auto">
          <div className="p-2.5 sm:p-5 rounded-xl sm:rounded-2xl bg-stone-950/90 backdrop-blur-xl border border-stone-800/90 shadow-2xl text-stone-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 sm:gap-4">
            {/* Design Info */}
            <div className="space-y-1 sm:space-y-1.5 max-w-xl">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  {activeDesign.badge}
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-stone-800 text-stone-300 border border-stone-700">
                  {activeDesign.category}
                </span>
                <span className="text-[11px] text-stone-400">
                  {currentIndex + 1} / {SHOWCASE_WALL_DESIGNS.length}
                </span>
                <span className="text-[10px] text-amber-300/80 font-medium sm:hidden ml-auto">
                  👈 Swipe wall 👉
                </span>
              </div>
              <h3 className="text-sm sm:text-base md:text-lg font-black text-white tracking-tight leading-snug">
                {activeDesign.title}
              </h3>
              <p className="text-[11px] sm:text-xs text-stone-300 line-clamp-1 sm:line-clamp-2">
                {activeDesign.description}
              </p>
              <div className="flex items-center space-x-2 pt-1 font-mono text-xs text-amber-300 font-bold">
                <span>Wallpaper: {activeDesign.wallpaperMaterial.price}</span>
                <span>•</span>
                <span>Louvers: {activeDesign.louverMaterial.price}</span>
              </div>
            </div>

            {/* Video Controls & CTA */}
            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-1 sm:pt-0">
              <div className="flex items-center space-x-1.5">
                {/* Previous */}
                <button
                  type="button"
                  onClick={handlePrev}
                  title="Previous Design"
                  className="p-2 sm:p-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 hover:text-white transition-all cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {/* Play / Pause */}
                <button
                  type="button"
                  onClick={() => setIsPlaying(!isPlaying)}
                  title={isPlaying ? 'Pause Loop' : 'Play Loop'}
                  className="p-2 sm:p-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-amber-400 hover:text-amber-300 transition-all cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>

                {/* Next */}
                <button
                  type="button"
                  onClick={handleNext}
                  title="Next Design"
                  className="p-2 sm:p-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 hover:text-white transition-all cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Try This Design on My Wall CTA */}
              <button
                type="button"
                onClick={handleApplyCurrent}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-stone-950 font-black text-xs shadow-lg shadow-amber-500/30 transition-all flex items-center justify-center space-x-1.5 cursor-pointer transform active:scale-95 border border-amber-300 min-h-[40px]"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap">Try on My Wall</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
              </button>
            </div>
          </div>

          {/* Progress Bar for Smooth Continuous Loop */}
          <div className="w-full bg-stone-800/80 h-1.5 rounded-full mt-2 overflow-hidden border border-stone-700/50">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-amber-300 transition-all duration-75 rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* 4. Mini Selector Thumbnail Strip */}
      <div className="p-2 sm:p-3 bg-stone-950/95 border-t border-stone-900 flex items-center space-x-2 overflow-x-auto scrollbar-none snap-x snap-mandatory">
        {SHOWCASE_WALL_DESIGNS.map((item, idx) => {
          const isSelected = idx === currentIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setProgress(0);
                setCurrentIndex(idx);
              }}
              className={`snap-start flex-shrink-0 flex items-center space-x-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer min-h-[44px] ${
                isSelected
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300 ring-2 ring-amber-500/20'
                  : 'bg-stone-900/60 border-stone-800 text-stone-400 hover:bg-stone-800 hover:text-stone-200'
              }`}
            >
              <img
                src={item.wallpaperMaterial.imageUrl}
                alt={item.title}
                className="w-5 h-5 rounded-md object-cover border border-stone-700 flex-shrink-0"
              />
              <span className="whitespace-nowrap">{item.title.split('+')[0].trim()}</span>
            </button>
          );
        })}
      </div>

      {/* 5. Sticky Floating 3D Video Stream When Scrolled Down */}
      {isScrolledPast && !isCinemaMode && !isPipDismissed && (
        <div className="fixed bottom-5 right-5 z-40 w-72 sm:w-80 rounded-2xl overflow-hidden bg-stone-950/95 backdrop-blur-lg border border-amber-500/50 shadow-2xl animate-fadeIn text-stone-100 p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <div className="flex items-center space-x-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-amber-300 uppercase tracking-wider">Live Wall Stream</span>
            </div>
            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={() => {
                  containerRef.current?.scrollIntoView({ behavior: 'smooth' });
                }}
                title="Scroll back to main wall"
                className="text-stone-400 hover:text-white p-1 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsPipDismissed(true)}
                title="Dismiss mini player"
                className="text-stone-400 hover:text-white p-1 text-xs cursor-pointer ml-1"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="relative aspect-video rounded-xl overflow-hidden border border-stone-800 bg-stone-900 group">
            {activeImage && (
              <img
                src={activeImage}
                alt={activeDesign.title}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent flex flex-col justify-end p-2 pointer-events-none">
              <span className="text-[10px] text-amber-300 font-bold uppercase">{activeDesign.category}</span>
              <span className="text-xs font-black truncate text-white">{activeDesign.title}</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setIsPlaying(!isPlaying)}
              className="py-1.5 px-2.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 text-xs flex items-center space-x-1 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3 h-3 text-amber-400" /> : <Play className="w-3 h-3 text-amber-400" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={handleApplyCurrent}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-black text-xs flex items-center justify-center space-x-1 cursor-pointer border border-amber-300 shadow-md"
            >
              <Sparkles className="w-3 h-3" />
              <span>Try on My Wall</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
