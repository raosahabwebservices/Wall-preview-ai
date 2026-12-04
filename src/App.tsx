import { useState, useEffect } from 'react';
import { AppState, Step, MaterialLayer, SavedDesign } from './types';
import { Navbar } from './components/Navbar';
import { LandingHero } from './components/LandingHero';
import { StepIndicator } from './components/StepIndicator';
import { Step1Upload } from './components/Step1Upload';
import { Step2WallEditor } from './components/Step2WallEditor';
import { Step2Materials } from './components/Step2Materials';
import { Step3Preview } from './components/Step3Preview';
import { LoadingModal } from './components/LoadingModal';
import { AuthModal } from './components/AuthModal';
import { SubscriptionModal } from './components/SubscriptionModal';
import { AdminDashboard } from './components/AdminDashboard';
import { ShopDashboard } from './components/ShopDashboard';
import { PublicShowroomView } from './components/PublicShowroomView';
import { MATERIALS } from './data/materials';
import { generateCanvasPreview } from './utils/previewComposite';
import { loadDesignsFromCloud, saveDesignToCloud } from './lib/firebase';
import { useAuth } from './context/AuthContext';

export default function App() {
  const {
    isFullyRegistered,
    requireAuthForPreview,
    consumePreview,
    openAuthModal,
  } = useAuth();

  const [state, setState] = useState<AppState & { layers: MaterialLayer[]; savedDesigns: SavedDesign[]; designScope: string }>({
    currentStep: 'home',
    wallImage: null,
    wallImageUrl: null,
    imageDimensions: null,
    wallMask: null,
    selectedMaterial: null,
    isGenerating: false,
    generatedPreview: null,
    generationError: null,
    designScope: 'Full Wall',
    layers: [
      {
        id: 'default-layer-1',
        material: MATERIALS[1], // WPC Charcoal Louvers
        area: 'Both Sides (Left & Right)',
      },
      {
        id: 'default-layer-2',
        material: MATERIALS[4], // Botanical Wallpaper
        area: 'Center Section',
      },
    ],
    savedDesigns: [],
  });

  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => {
    return window.location.pathname === '/admin' || window.location.hash === '#admin';
  });

  const [showroomUid, setShowroomUid] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('showroom');
  });

  const [isWallEditorOpen, setIsWallEditorOpen] = useState<boolean>(false);

  useEffect(() => {
    const handleRouteCheck = () => {
      setIsAdminRoute(window.location.pathname === '/admin' || window.location.hash === '#admin');
      const params = new URLSearchParams(window.location.search);
      setShowroomUid(params.get('showroom'));
    };
    window.addEventListener('popstate', handleRouteCheck);
    window.addEventListener('hashchange', handleRouteCheck);
    return () => {
      window.removeEventListener('popstate', handleRouteCheck);
      window.removeEventListener('hashchange', handleRouteCheck);
    };
  }, []);

  // Load saved designs from Firestore on initial mount
  useEffect(() => {
    async function fetchSavedDesigns() {
      try {
        const cloudDesigns = await loadDesignsFromCloud();
        if (cloudDesigns && cloudDesigns.length > 0) {
          setState((prev) => ({
            ...prev,
            savedDesigns: cloudDesigns,
          }));
        }
      } catch (err) {
        console.warn('Could not fetch designs from Firestore:', err);
      }
    }
    fetchSavedDesigns();
  }, []);

  // Ensure user cannot stay in visualizer steps if they log out
  useEffect(() => {
    if (state.currentStep !== 'home' && !isFullyRegistered) {
      setState((prev) => ({ ...prev, currentStep: 'home' }));
      openAuthModal('register');
    }
  }, [state.currentStep, isFullyRegistered]);

  const handleStartFromHome = (presetUrl?: string) => {
    requireAuthForPreview(() => {
      if (presetUrl) {
        setState((prev) => ({
          ...prev,
          wallImageUrl: presetUrl,
          wallImage: null,
          imageDimensions: { width: 1200, height: 800 },
          currentStep: 1,
        }));
      } else {
        setState((prev) => ({ ...prev, currentStep: 1 }));
      }
    });
  };

  const handleStartWithPreset = (
    roomUrl: string,
    wallpaperMat: (typeof MATERIALS)[0],
    louverMat: (typeof MATERIALS)[0]
  ) => {
    requireAuthForPreview(() => {
      setState((prev) => ({
        ...prev,
        wallImageUrl: roomUrl,
        wallImage: null,
        imageDimensions: { width: 1600, height: 1000 },
        layers: [
          {
            id: `preset-layer-${louverMat.id}`,
            material: louverMat,
            area: 'Both Sides (Left & Right)',
          },
          {
            id: `preset-layer-${wallpaperMat.id}`,
            material: wallpaperMat,
            area: 'Center Section',
          },
        ],
        currentStep: 2,
      }));
    });
  };

  const handlePhotoUploaded = (
    file: File | null,
    url: string,
    dimensions: { width: number; height: number }
  ) => {
    setState((prev) => ({
      ...prev,
      wallImage: file,
      wallImageUrl: url,
      imageDimensions: dimensions,
    }));
  };

  const handleDesignScopeChange = (designScope: string) => {
    setState((prev) => ({ ...prev, designScope }));
  };

  const handleUpdateLayers = (layers: MaterialLayer[]) => {
    setState((prev) => ({ ...prev, layers }));
  };

  const urlToBase64 = async (url: string): Promise<string> => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch {
      return url;
    }
  };

  const handleConfirmWallMask = (maskDataUrl: string) => {
    setState((prev) => ({
      ...prev,
      wallMask: maskDataUrl,
    }));
    setIsWallEditorOpen(false);
  };

  const handleClearWallMask = () => {
    setState((prev) => ({
      ...prev,
      wallMask: null,
    }));
  };

  const handleGeneratePreview = async () => {
    if (!state.wallImageUrl || state.layers.length === 0) return;

    const allowed = await consumePreview();
    if (!allowed) return;

    setState((prev) => ({ ...prev, isGenerating: true, generationError: null }));

    try {
      let previewUrl: string | null = null;

      try {
        const wallImageBase64 = await urlToBase64(state.wallImageUrl);
        const res = await fetch('/api/generate-preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            wallImageBase64,
            maskBase64: state.wallMask || undefined,
            layers: state.layers,
            designScope: state.designScope,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success && data.previewUrl && data.previewUrl !== wallImageBase64) {
          previewUrl = data.previewUrl;
        }
      } catch (apiErr) {
        console.log('AI generation fallback:', apiErr);
      }

      if (!previewUrl || previewUrl === state.wallImageUrl) {
        previewUrl = await generateCanvasPreview(
          state.wallImageUrl,
          state.layers,
          1.0,
          state.wallMask,
          state.designScope
        );
      }

      setState((prev) => ({
        ...prev,
        isGenerating: false,
        generatedPreview: previewUrl!,
        generationError: null,
        currentStep: 3,
      }));
    } catch (error: any) {
      console.error('Preview Generation error:', error);
      setState((prev) => ({
        ...prev,
        isGenerating: false,
        generationError: error.message || "Failed to generate preview. Please try again.",
        currentStep: 2,
      }));
    }
  };

  const handleSaveDesign = (title: string, previewUrl: string, layers: MaterialLayer[]) => {
    const newDesign: SavedDesign = {
      id: `design-${Date.now()}`,
      title,
      previewUrl,
      layers,
      roomImageUrl: state.wallImageUrl || '',
      createdAt: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      savedDesigns: [newDesign, ...prev.savedDesigns],
    }));
    saveDesignToCloud(newDesign).catch((err) => {
      console.warn('Could not save design to Firestore:', err);
    });
  };

  const handleReset = () => {
    setState((prev) => ({
      ...prev,
      currentStep: 'home',
      wallImage: null,
      wallImageUrl: null,
      imageDimensions: null,
      isGenerating: false,
      generatedPreview: null,
      generationError: null,
    }));
  };

  const canNavigateTo = (targetStep: 1 | 2 | 3): boolean => {
    if (targetStep === 1) return true;
    if (targetStep === 2) return !!state.wallImageUrl;
    if (targetStep === 3) return !!state.wallImageUrl && state.layers.length > 0;
    return false;
  };

  if (showroomUid) {
    return (
      <PublicShowroomView
        showroomUid={showroomUid}
        onExit={() => {
          window.location.search = '';
          setShowroomUid(null);
        }}
        onTryMaterial={(name, imageUrl, category, price) => {
          const customMat = {
            id: `custom-sample-${Date.now()}`,
            name,
            imageUrl,
            category,
            color: 'Custom',
            pattern: 'Designer',
            description: 'Custom selected sample from digital showroom',
            price: price || '₹1,999 / Roll',
          };
          setState((prev) => ({
            ...prev,
            currentStep: 1,
            layers: [
              {
                id: `layer-${Date.now()}`,
                material: customMat,
                area: 'Full Wall',
              },
            ],
          }));
          window.location.search = '';
          setShowroomUid(null);
        }}
      />
    );
  }

  if (isAdminRoute) {
    return (
      <AdminDashboard
        onExit={() => {
          window.location.hash = '';
          window.history.pushState({}, '', '/');
          setIsAdminRoute(false);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col font-sans text-stone-900 selection:bg-amber-200">
      <Navbar
        currentStep={state.currentStep}
        onGoHome={() => setState((p) => ({ ...p, currentStep: 'home' }))}
        onReset={handleReset}
      />

      <StepIndicator
        currentStep={state.currentStep}
        onStepClick={(s) => requireAuthForPreview(() => setState((p) => ({ ...p, currentStep: s })))}
        canNavigateTo={canNavigateTo}
      />

      <main className="flex-1 flex flex-col">
        {state.currentStep === 'home' ? (
          isFullyRegistered ? (
            <ShopDashboard onLaunchVisualizer={() => handleStartFromHome()} />
          ) : (
            <LandingHero
              onStart={handleStartFromHome}
              onStartWithPreset={handleStartWithPreset}
            />
          )
        ) : null}

        {state.currentStep === 1 && (
          <Step1Upload
            wallImageUrl={state.wallImageUrl}
            designScope={state.designScope}
            wallMask={state.wallMask}
            onPhotoUploaded={handlePhotoUploaded}
            onDesignScopeChange={handleDesignScopeChange}
            onOpenWallEditor={() => setIsWallEditorOpen(true)}
            onClearWallMask={handleClearWallMask}
            onContinue={() => setState((p) => ({ ...p, currentStep: 2 }))}
          />
        )}

        {state.currentStep === 2 && (
          <Step2Materials
            layers={state.layers}
            generationError={state.generationError}
            isGenerating={state.isGenerating}
            wallImageUrl={state.wallImageUrl}
            designScope={state.designScope}
            hasWallMask={!!state.wallMask}
            onOpenWallEditor={() => setIsWallEditorOpen(true)}
            onUpdateLayers={handleUpdateLayers}
            onGeneratePreview={handleGeneratePreview}
            onClearError={() => setState((p) => ({ ...p, generationError: null }))}
            onBack={() => setState((p) => ({ ...p, currentStep: 1 }))}
          />
        )}

        {state.currentStep === 3 && (
          <Step3Preview
            wallImageUrl={state.wallImageUrl}
            generatedPreview={state.generatedPreview}
            layers={state.layers}
            savedDesigns={state.savedDesigns}
            wallMask={state.wallMask}
            designScope={state.designScope}
            onUpdateLayers={handleUpdateLayers}
            onSaveDesign={handleSaveDesign}
            onEditMaterials={() => setState((p) => ({ ...p, currentStep: 2 }))}
            onRestart={handleReset}
          />
        )}
      </main>

      {/* Wall Identification Editor Modal */}
      {isWallEditorOpen && state.wallImageUrl && (
        <div className="fixed inset-0 z-50 bg-stone-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl border border-stone-200 my-auto">
            <Step2WallEditor
              wallImageUrl={state.wallImageUrl}
              initialMask={state.wallMask || null}
              onConfirmMask={handleConfirmWallMask}
              onBack={() => setIsWallEditorOpen(false)}
            />
          </div>
        </div>
      )}

      {state.isGenerating && (
        <LoadingModal message="Generating your multi-material AI interior preview..." />
      )}

      <AuthModal />
      <SubscriptionModal />
    </div>
  );
};
