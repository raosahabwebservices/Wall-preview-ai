import React, { useState } from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Upload,
  Layers,
  Sparkles,
  CheckCircle2,
  Heart,
  TrendingUp,
  MessageCircle,
  Eye,
  Shuffle,
  Zap,
  Flame
} from 'lucide-react';
import { PRESET_ROOMS, PresetRoom } from '../data/presetRooms';
import { LiveWallBackgroundShowcase } from './LiveWallBackgroundShowcase';
import { Home3DShowcase } from './Home3DShowcase';
import { MATERIALS } from '../data/materials';
import { useAuth } from '../context/AuthContext';

interface LandingHeroProps {
  onStart: (presetUrl?: string) => void;
  onStartWithPreset?: (roomUrl: string, wallpaperMat: (typeof MATERIALS)[0], louverMat: (typeof MATERIALS)[0]) => void;
}

const MARKETING_HOOKS = [
  {
    quote: "Transform your space, elevate your vibe.",
    author: "The Designer's Golden Rule",
    tag: "Trending Vibe",
    icon: Sparkles,
  },
  {
    quote: "Boring walls are so yesterday — give your room the main-character energy it deserves.",
    author: "Room Glow-Up Manifesto",
    tag: "High Impact",
    icon: Flame,
  },
  {
    quote: "Love at first swatch: Luxury wallpapers and fluted louvers that turn heads.",
    author: "Wall Couture Series",
    tag: "5-Star Luxury",
    icon: Heart,
  },
  {
    quote: "From blank canvas to boutique hotel suite in 10 seconds flat.",
    author: "Architectural AI Preview",
    tag: "Zero Regrets",
    icon: Zap,
  },
];

export const LandingHero: React.FC<LandingHeroProps> = ({ onStart, onStartWithPreset }) => {
  const { user } = useAuth();
  const [activeHookIndex, setActiveHookIndex] = useState(0);

  const handleNextHook = () => {
    setActiveHookIndex((prev) => (prev + 1) % MARKETING_HOOKS.length);
  };

  const handlePresetSelect = (
    roomUrl: string,
    wallpaperMat: (typeof MATERIALS)[0],
    louverMat: (typeof MATERIALS)[0]
  ) => {
    if (onStartWithPreset) {
      onStartWithPreset(roomUrl, wallpaperMat, louverMat);
    } else {
      onStart(roomUrl);
    }
  };

  const currentHook = MARKETING_HOOKS[activeHookIndex];
  const HookIcon = currentHook.icon;

  return (
    <div className="landing-hero-container w-full max-w-7xl mx-auto flex flex-col animate-fadeIn">
      {/* 
        ========================================================================
        EXPLICIT CSS MEDIA QUERIES FOR MOBILE, TABLET, AND DESKTOP VIEWPORTS
        Ensures 3D-style architectural wall aesthetics scale and fit flawlessly
        ========================================================================
      */}
      <style>{`
        .landing-hero-container {
          box-sizing: border-box;
          width: 100%;
          overflow-x: hidden;
        }

        .landing-3d-spatial-stage {
          position: relative;
          width: 100%;
          transform-style: preserve-3d;
        }

        /* Mobile Viewport (< 640px) */
        @media (max-width: 639px) {
          .landing-hero-container {
            padding: 12px 10px 32px 10px;
            gap: 20px;
          }
          .landing-hero-title {
            font-size: 1.75rem;
            line-height: 1.15;
            letter-spacing: -0.025em;
          }
          .landing-hero-subtitle {
            font-size: 0.85rem;
            line-height: 1.4;
            padding: 0 4px;
          }
          .landing-action-btn {
            min-height: 48px;
            padding: 12px 16px;
            font-size: 0.875rem;
          }
          .landing-section-title {
            font-size: 1.15rem;
            line-height: 1.25;
          }
        }

        /* Tablet Viewport (640px - 1023px) */
        @media (min-width: 640px) and (max-width: 1023px) {
          .landing-hero-container {
            padding: 20px 20px 40px 20px;
            gap: 28px;
          }
          .landing-hero-title {
            font-size: 2.75rem;
            line-height: 1.1;
          }
          .landing-hero-subtitle {
            font-size: 1rem;
            line-height: 1.5;
          }
          .landing-action-btn {
            min-height: 52px;
            padding: 14px 24px;
            font-size: 0.95rem;
          }
          .landing-section-title {
            font-size: 1.4rem;
          }
        }

        /* Desktop Viewport (>= 1024px) */
        @media (min-width: 1024px) {
          .landing-hero-container {
            padding: 24px 32px 48px 32px;
            gap: 36px;
          }
          .landing-hero-title {
            font-size: 3.75rem;
            line-height: 1.08;
            letter-spacing: -0.03em;
          }
          .landing-hero-subtitle {
            font-size: 1.125rem;
            line-height: 1.6;
          }
          .landing-action-btn {
            min-height: 56px;
            padding: 16px 32px;
            font-size: 1rem;
          }
          .landing-section-title {
            font-size: 1.75rem;
          }
        }
      `}</style>

      {/* 1. Main Hero Intro Header with 3D Spatial Aesthetics */}
      <div className="relative text-center max-w-4xl mx-auto space-y-4 sm:space-y-6 pt-2 sm:pt-4">
        {/* Subtle Ambient Radial Lighting Sheen */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 sm:w-96 h-72 sm:h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

        {/* Flagship Rotating Pickup Line Pill */}
        <div
          onClick={handleNextHook}
          className="inline-flex items-center space-x-2 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-gradient-to-r from-stone-900 via-amber-950 to-stone-900 text-amber-300 text-xs font-bold tracking-wide shadow-xl border border-amber-500/30 group hover:border-amber-400/60 transition-all cursor-pointer max-w-full"
        >
          <HookIcon className="w-3.5 h-3.5 text-amber-400 animate-pulse shrink-0" />
          <span className="font-semibold text-stone-100 truncate max-w-[220px] sm:max-w-none">
            “{currentHook.quote}”
          </span>
          <span className="ml-1 pl-1.5 border-l border-amber-500/40 text-amber-400 flex items-center space-x-1 shrink-0">
            <Shuffle className="w-3 h-3" />
            <span className="text-[10px] uppercase tracking-wider hidden sm:inline">Next</span>
          </span>
        </div>

        {/* Main Bold Hero Headline */}
        <h1 className="landing-hero-title font-black text-stone-900 tracking-tight">
          Transform Your Space. <br />
          <span className="text-amber-700">
            Elevate Your Room & Vibe.
          </span>
        </h1>

        {/* Persuasive Hook Copy */}
        <p className="landing-hero-subtitle font-medium text-stone-700 max-w-2xl mx-auto leading-relaxed">
          Why guess from tiny paper swatches? Upload a photo of your room to test luxury wallpapers, book-matched marble slabs, and fluted acoustic louvers on your actual walls — with zero mess and zero regrets.
        </p>

        {/* Trust Badges Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-[11px] sm:text-xs font-bold text-stone-700 pt-1">
          <span className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-stone-100 border border-stone-200 shadow-2xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Pure Wall & Floor (Zero Furniture Clutter)</span>
          </span>
          <span className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-stone-100 border border-stone-200 shadow-2xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>Dual-Side Fluted Louvers</span>
          </span>
          <span className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-stone-100 border border-stone-200 shadow-2xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>Continuous Live Wall Stream</span>
          </span>
        </div>

        {/* Action Buttons Section */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2 w-full max-w-md sm:max-w-none mx-auto">
          <button
            type="button"
            onClick={() => onStart()}
            className="landing-action-btn w-full sm:w-auto inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-stone-950 font-black shadow-xl shadow-amber-500/25 transition-all transform hover:scale-105 active:scale-95 group cursor-pointer border border-amber-300"
          >
            <Sparkles className="w-5 h-5 mr-2 text-stone-950 fill-stone-950 animate-pulse shrink-0" />
            <span className="whitespace-nowrap">Try on My Wall — Instant AI Preview</span>
            <ArrowRight className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1 text-stone-950 stroke-[2.5] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onStart(PRESET_ROOMS[0].url)}
            className="landing-action-btn w-full sm:w-auto inline-flex items-center justify-center rounded-2xl bg-stone-900 hover:bg-stone-800 text-stone-100 font-bold border border-stone-700 transition-all shadow-md hover:border-stone-600 cursor-pointer"
          >
            <Eye className="w-4 h-4 mr-2 text-amber-400 shrink-0" />
            <span className="whitespace-nowrap">Test Sample Room (1-Click)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-stone-600 text-[11px] sm:text-xs font-bold pt-1">
          <span className="flex items-center space-x-1.5 text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>Register Gmail + Mobile No. = Get 3 Free Wall Previews</span>
          </span>
          <span className="hidden sm:inline">•</span>
          <span>Login Required to Preview</span>
          <span className="hidden sm:inline">•</span>
          <span>Works On Phone, Tablet & PC</span>
        </div>
      </div>

      {/* 2. Flagship Continuous Live Wall Video Showcase (3D Style Background Sequence) */}
      <div className="landing-3d-spatial-stage space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-800 text-xs font-bold tracking-wide uppercase">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
              <span>Continuous 3D Live Wall Stream</span>
            </div>
            <h2 className="landing-section-title font-black text-stone-900 mt-1">
              Watch Real Luxury Wallpapers & Marble Slabs Live
            </h2>
            <p className="text-xs sm:text-sm text-stone-600">
              Continuously transitioning on pure architectural walls with natural wood floors — zero furniture, pure wall clarity.
            </p>
          </div>
          <span className="text-xs font-bold text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200 shrink-0 self-start sm:self-center">
            ● Auto-Playing 3D Video Loop
          </span>
        </div>

        <div className="rounded-3xl border border-stone-800/80 shadow-2xl overflow-hidden bg-stone-950">
          <LiveWallBackgroundShowcase
            onSelectDesignAndStart={handlePresetSelect}
            onExploreVisualizer={() => onStart()}
          />
        </div>
      </div>

      {/* 3. Interactive Wall Transformation Showcase */}
      <div className="pt-2">
        <Home3DShowcase
          onSelectPresetAndStart={handlePresetSelect}
          onExploreVisualizer={() => onStart()}
        />
      </div>

      {/* 4. Preset Room Quick Launcher (Pure Wall & Wood Floor, Zero Furniture) */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-stone-200/90 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center space-x-1 text-amber-700 text-xs font-bold uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Instant Test Drive</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-stone-900">
              No Room Photo Ready? Pick a Space & Fall In Love
            </h3>
            <p className="text-xs text-stone-500">
              Click any architecture preset below to launch the visualizer in under 2 seconds.
            </p>
          </div>
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            ✓ 1-Click Interactive Test
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {PRESET_ROOMS.map((room: PresetRoom) => (
            <button
              key={room.id}
              type="button"
              onClick={() => onStart(room.url)}
              className="group relative rounded-2xl overflow-hidden border border-stone-200 hover:border-amber-400 transition-all shadow-sm hover:shadow-xl text-left cursor-pointer bg-stone-900"
            >
              <div className="aspect-[16/9] w-full overflow-hidden">
                <img
                  src={room.url}
                  alt={room.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 opacity-90 group-hover:opacity-100"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="p-3 bg-stone-950 flex items-center justify-between">
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                    {room.name}
                  </h4>
                  <p className="text-[11px] text-stone-400 truncate max-w-[200px]">{room.description}</p>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 group-hover:bg-amber-500 group-hover:text-stone-950 transition-colors shrink-0">
                  Launch →
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Admin Panel Quick Access Footer (Strictly for hy399035@gmail.com) */}
      {user?.email?.toLowerCase() === 'hy399035@gmail.com' && (
        <div className="pt-8 text-center border-t border-stone-200 mt-10">
          <button
            onClick={() => {
              window.location.hash = 'admin';
              window.location.reload();
            }}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-400 text-xs font-bold transition-colors shadow-md cursor-pointer"
          >
            <span>🔒 Open Dealer Admin Panel</span>
          </button>
        </div>
      )}
    </div>
  );
};
