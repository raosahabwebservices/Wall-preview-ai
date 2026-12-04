import React, { useState, useRef, useEffect } from 'react';
import { MaterialLayer, SavedDesign, MaterialItem } from '../types';
import { Sparkles, Download, MessageCircle, RefreshCcw, CheckCircle2, Sliders, BookmarkPlus, Layers, Store, Zap, Image as ImageIcon, Check, Columns, FileText, Printer, X, Share2, Copy } from 'lucide-react';
import { GetQuoteModal } from './GetQuoteModal';
import { DesignCompareModal } from './DesignCompareModal';
import { generateHDDownload, generateCanvasPreview } from '../utils/previewComposite';
import { MATERIALS } from '../data/materials';
import { useAuth } from '../context/AuthContext';

interface Step3PreviewProps {
  wallImageUrl: string | null;
  generatedPreview: string | null;
  layers: MaterialLayer[];
  savedDesigns: SavedDesign[];
  wallMask?: string | null;
  designScope?: string;
  onUpdateLayers?: (layers: MaterialLayer[]) => void;
  onSaveDesign: (title: string, previewUrl: string, layers: MaterialLayer[]) => void;
  onEditMaterials: () => void;
  onRestart: () => void;
}

export const Step3Preview: React.FC<Step3PreviewProps> = ({
  wallImageUrl,
  generatedPreview,
  layers,
  savedDesigns,
  wallMask,
  designScope,
  onUpdateLayers,
  onSaveDesign,
  onEditMaterials,
  onRestart,
}) => {
  const { consumePreview } = useAuth();
  const [viewMode, setViewMode] = useState<'side-by-side' | 'full' | 'slider'>('side-by-side');
  const [sliderPosition, setSliderPosition] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isQuoteOpen, setIsQuoteOpen] = useState<boolean>(false);
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [isPdfReportOpen, setIsPdfReportOpen] = useState<boolean>(false);
  const [isSocialShareOpen, setIsSocialShareOpen] = useState<boolean>(false);
  const [notification, setNotification] = useState<string | null>(null);

  // Dynamic preview state so users can test every single sample in real time
  const [currentPreview, setCurrentPreview] = useState<string | null>(generatedPreview);
  const [isSwitching, setIsSwitching] = useState<boolean>(false);
  const [selectedQuickCategory, setSelectedQuickCategory] = useState<string>('All');

  // Project Cost & Square Footage Estimator State & Calculations
  const [wallWidthFt, setWallWidthFt] = useState<number>(12);
  const [wallHeightFt, setWallHeightFt] = useState<number>(10);
  const [includeInstallation, setIncludeInstallation] = useState<boolean>(true);

  const totalAreaSqFt = wallWidthFt * wallHeightFt;
  const totalAreaSqM = totalAreaSqFt / 10.764;

  const parseUnitPrice = (priceStr: string): number => {
    const match = priceStr.match(/[\d.]+/);
    if (!match) return 350;
    const val = parseFloat(match[0]);
    const isUSD = priceStr.includes('$');
    return isUSD ? val * 80 : val; // Convert $ to INR equivalent
  };

  const calculatedItems = layers.map((layer) => {
    const unitPriceINR = parseUnitPrice(layer.material.price);
    let proportion = 1.0;
    if (layers.length >= 2) {
      const isLouver = layer.material.category === 'Louvers' || layer.material.name.toLowerCase().includes('louver');
      proportion = isLouver ? 0.30 : 0.70;
    }
    const layerAreaSqFt = totalAreaSqFt * proportion;
    const layerAreaSqM = totalAreaSqM * proportion;
    const isPerSqM = layer.material.price.includes('sq.m');
    const layerCost = isPerSqM ? layerAreaSqM * unitPriceINR : layerAreaSqFt * (unitPriceINR / 10.764);

    return {
      ...layer,
      unitPriceINR,
      layerAreaSqFt: Math.round(layerAreaSqFt),
      layerCost: Math.round(layerCost),
    };
  });

  const materialsTotalCost = calculatedItems.reduce((acc, item) => acc + item.layerCost, 0);
  const installationCost = includeInstallation ? Math.round(totalAreaSqFt * 18) : 0;
  const grandTotalEstimate = materialsTotalCost + installationCost;

  useEffect(() => {
    setCurrentPreview(generatedPreview);
  }, [generatedPreview]);

  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = () => setIsDragging(true);
  const handleMouseUp = () => setIsDragging(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  };

  const handleQuickSwitchSample = async (mat: MaterialItem) => {
    if (!wallImageUrl) return;
    const allowed = await consumePreview();
    if (!allowed) return;
    setIsSwitching(true);
    setNotification(`Applying "${mat.name}" to your wall...`);

    try {
      const isLouver = mat.category === 'Louvers' || mat.category === 'Fluted' || mat.category === 'WPC' || mat.name.toLowerCase().includes('louver');
      let newLayers: MaterialLayer[];

      if (layers.length === 0) {
        newLayers = [{
          id: `layer-${Date.now()}`,
          material: mat,
          area: isLouver ? 'Both Sides (Left & Right)' : 'Full Wall',
        }];
      } else if (layers.length === 1) {
        const firstIsLouver = layers[0].material.category === 'Louvers' || layers[0].material.name.toLowerCase().includes('louver');
        if (isLouver && !firstIsLouver) {
          newLayers = [
            { ...layers[0], area: 'Center Section' },
            { id: `layer-lv-${Date.now()}`, material: mat, area: 'Both Sides (Left & Right)' },
          ];
        } else if (!isLouver && firstIsLouver) {
          newLayers = [
            { ...layers[0], area: 'Both Sides (Left & Right)' },
            { id: `layer-wp-${Date.now()}`, material: mat, area: 'Center Section' },
          ];
        } else {
          newLayers = [{ id: `layer-${Date.now()}`, material: mat, area: 'Center Section' }];
        }
      } else {
        // 2 layers active: smart swap
        const louverIdx = layers.findIndex(l => l.material.category === 'Louvers' || l.material.name.toLowerCase().includes('louver'));
        const nonLouverIdx = layers.findIndex(l => !(l.material.category === 'Louvers' || l.material.name.toLowerCase().includes('louver')));

        if (isLouver && louverIdx !== -1) {
          newLayers = [...layers];
          newLayers[louverIdx] = { ...newLayers[louverIdx], material: mat, area: 'Both Sides (Left & Right)' };
        } else if (!isLouver && nonLouverIdx !== -1) {
          newLayers = [...layers];
          newLayers[nonLouverIdx] = { ...newLayers[nonLouverIdx], material: mat, area: 'Center Section' };
          if (louverIdx !== -1) {
            newLayers[louverIdx] = { ...newLayers[louverIdx], area: 'Both Sides (Left & Right)' };
          }
        } else {
          newLayers = [...layers];
          newLayers[0] = { ...newLayers[0], material: mat };
        }
      }

      if (onUpdateLayers) {
        onUpdateLayers(newLayers);
      }

      const updatedPreviewUrl = await generateCanvasPreview(wallImageUrl, newLayers, 1.0, wallMask, designScope);
      setCurrentPreview(updatedPreviewUrl);
      setNotification(`✓ "${mat.name}" applied! Full design is 100% visible between louvers.`);
    } catch (err) {
      console.error('Quick switch error:', err);
    } finally {
      setIsSwitching(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleSave = () => {
    const previewToSave = currentPreview || generatedPreview;
    if (!previewToSave) return;
    const title = `Design ${savedDesigns.length + 1} (${layers.map(l => l.material.category).join(' + ')})`;
    onSaveDesign(title, previewToSave, layers);
    setNotification('Design saved successfully! You can compare it anytime.');
    setTimeout(() => setNotification(null), 3000);
  };

  const handleWhatsAppShare = () => {
    const previewToShare = currentPreview || generatedPreview;
    if (!previewToShare) return;
    const text = `Check out my custom interior wall design preview created with WallPreview! Selected materials: ${layers.map(l => `${l.material.name} (${l.area})`).join(', ')}`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const [isDownloadingHD, setIsDownloadingHD] = useState<boolean>(false);

  const handleDownload = async (resolution: 'HD' | '4K' = 'HD') => {
    if (!currentPreview && !generatedPreview && !wallImageUrl) return;
    setIsDownloadingHD(true);
    setNotification(resolution === '4K' ? 'Exporting Ultra-HD 4K photorealistic design...' : 'Exporting High-Definition (HD) design...');

    try {
      let downloadUrl = currentPreview || generatedPreview;

      if (wallImageUrl && layers.length > 0) {
        try {
          downloadUrl = await generateHDDownload(wallImageUrl, layers, resolution === '4K' ? '4K' : '2K', wallMask, designScope);
        } catch (e) {
          console.warn('High definition render fallback:', e);
        }
      }

      if (downloadUrl) {
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = `wallpreview-${resolution.toLowerCase()}-${Date.now()}.jpg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setNotification(`Successfully downloaded ${resolution} Image!`);
      }
    } catch (err) {
      console.error('Download error:', err);
    } finally {
      setIsDownloadingHD(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const displayImage = currentPreview || generatedPreview || wallImageUrl;

  const quickMaterials = selectedQuickCategory === 'All'
    ? MATERIALS
    : selectedQuickCategory === 'Wallpapers'
    ? MATERIALS.filter(m => m.category === 'Wallpaper')
    : selectedQuickCategory === 'Louvers'
    ? MATERIALS.filter(m => m.category === 'Louvers')
    : selectedQuickCategory === 'Marble & PVC'
    ? MATERIALS.filter(m => m.category === 'Marble' || m.category === 'PVC')
    : MATERIALS.filter(m => m.category === 'Sunmica' || m.category === 'Stone' || m.category === 'Acrylic');

  return (
    <div className="max-w-6xl mx-auto py-6 px-4 sm:px-6 space-y-8 animate-fadeIn">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-center sm:text-left space-y-1">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold mb-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>AI Interior Preview Ready</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
            Your Room Transformation
          </h2>
          <p className="text-sm sm:text-base text-stone-600">
            Realistically rendered with your selected material combination layers.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {savedDesigns.length > 0 && (
            <button
              onClick={() => setIsCompareOpen(true)}
              className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs sm:text-sm font-semibold transition-colors border border-amber-200"
            >
              <Layers className="w-4 h-4 text-amber-600" />
              <span>Compare Saved ({savedDesigns.length})</span>
            </button>
          )}
          <button
            onClick={handleSave}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm"
          >
            <BookmarkPlus className="w-4 h-4 text-amber-400" />
            <span>Save Design</span>
          </button>
        </div>
      </div>

      {notification && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center space-x-3 text-emerald-800 text-sm shadow-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Selected Materials Itemized Summary */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Store className="w-5 h-5 text-amber-600" />
            <h3 className="text-base font-bold text-stone-900">Shop Material Breakdown</h3>
          </div>
          <button
            onClick={onEditMaterials}
            className="text-xs font-semibold text-amber-700 hover:text-amber-900 underline"
          >
            Edit Materials
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {layers.map((layer, index) => (
            <div key={layer.id} className="rounded-xl border border-stone-200 bg-stone-50/60 p-4 flex items-center space-x-3">
              <img
                src={layer.material.imageUrl}
                alt={layer.material.name}
                className="w-12 h-12 rounded-lg object-cover border border-stone-200 flex-shrink-0"
                referrerPolicy="no-referrer"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-stone-500 uppercase font-mono">
                    {layer.material.sku || `SKU-0${index + 1}`}
                  </span>
                  <span className="text-xs font-bold text-stone-900 font-mono">
                    {layer.material.price}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-stone-900 truncate mt-0.5">
                  {layer.material.name}
                </h4>
                <p className="text-[11px] text-amber-800 font-medium">Area: {layer.area}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Project Cost & Square Footage Estimator Calculator */}
      <div className="bg-gradient-to-br from-stone-900 via-stone-900 to-amber-950 text-white rounded-2xl p-6 shadow-xl border border-amber-500/30 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-stone-800">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Live Project Cost Estimator</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">
              Square Footage & Price Calculator
            </h3>
            <p className="text-xs text-stone-300">
              Enter your exact wall dimensions to calculate total area and aggregate project estimate.
            </p>
          </div>

          <div className="text-right bg-stone-950/80 p-3 rounded-xl border border-amber-500/40 min-w-[180px]">
            <span className="text-[10px] text-stone-400 uppercase tracking-wider block">Grand Total Estimate</span>
            <span className="text-xl sm:text-2xl font-black text-amber-300 font-mono">
              ₹{grandTotalEstimate.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Dimension Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-stone-950/60 p-4 rounded-xl border border-stone-800">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-stone-300 flex items-center justify-between">
              <span>Wall Width (Feet):</span>
              <span className="text-amber-400 font-mono">{wallWidthFt} ft</span>
            </label>
            <input
              type="range"
              min="4"
              max="40"
              step="1"
              value={wallWidthFt}
              onChange={(e) => setWallWidthFt(parseInt(e.target.value) || 10)}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-stone-300 flex items-center justify-between">
              <span>Wall Height (Feet):</span>
              <span className="text-amber-400 font-mono">{wallHeightFt} ft</span>
            </label>
            <input
              type="range"
              min="6"
              max="20"
              step="1"
              value={wallHeightFt}
              onChange={(e) => setWallHeightFt(parseInt(e.target.value) || 10)}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="flex flex-col justify-between">
            <span className="text-xs font-bold text-stone-300">Total Wall Area:</span>
            <div className="flex items-center space-x-2 text-sm font-bold text-emerald-300 font-mono bg-emerald-950/40 px-3 py-1.5 rounded-lg border border-emerald-500/30">
              <span>{totalAreaSqFt} Sq. Ft</span>
              <span className="text-stone-400">({Math.round(totalAreaSqM)} Sq. M)</span>
            </div>
          </div>
        </div>

        {/* Itemized Calculation Breakdown Table */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Itemized Cost Breakdown ({totalAreaSqFt} Sq. Ft Total)
          </h4>

          <div className="space-y-2">
            {calculatedItems.map((item) => (
              <div key={item.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-stone-950/80 p-3.5 rounded-xl border border-stone-800 gap-2">
                <div className="flex items-center space-x-3">
                  <img src={item.material.imageUrl} alt={item.material.name} className="w-10 h-10 rounded-lg object-cover border border-stone-700" referrerPolicy="no-referrer" />
                  <div>
                    <h5 className="text-xs font-bold text-white">{item.material.name}</h5>
                    <p className="text-[11px] text-stone-400">
                      Area: <span className="text-amber-400 font-medium">{item.layerAreaSqFt} Sq. Ft</span> ({item.area}) • Rate: {item.material.price}
                    </p>
                  </div>
                </div>
                <div className="text-right sm:text-right self-end sm:self-center">
                  <span className="text-xs font-mono font-bold text-amber-300">
                    ₹{item.layerCost.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            ))}

            {/* Installation option */}
            <div className="flex items-center justify-between bg-stone-950/50 p-3 rounded-xl border border-stone-800/80 text-xs">
              <label className="flex items-center space-x-2 cursor-pointer text-stone-300">
                <input
                  type="checkbox"
                  checked={includeInstallation}
                  onChange={(e) => setIncludeInstallation(e.target.checked)}
                  className="rounded accent-amber-500 w-4 h-4 cursor-pointer"
                />
                <span>Professional Installation & Adhesive Service (₹18 / sq.ft)</span>
              </label>
              <span className="font-mono font-bold text-stone-200">
                ₹{installationCost.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Preview Container with View Toggle (Side-by-Side vs Full View vs Compare Slider) */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <ImageIcon className="w-5 h-5 text-stone-900" />
            <h3 className="text-base font-bold text-stone-900">
              {viewMode === 'side-by-side'
                ? 'Side-by-Side Evaluation'
                : viewMode === 'full'
                ? 'Full Design Preview'
                : 'Before & After Comparison Slider'}
            </h3>
          </div>
          
          {/* View Mode Switcher with Side-by-Side, Full Preview, and Slider Compare */}
          <div className="flex items-center bg-stone-100 p-1 rounded-xl border border-stone-200">
            <button
              onClick={() => setViewMode('side-by-side')}
              className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'side-by-side'
                  ? 'bg-white text-stone-900 shadow-2xs font-bold'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Columns className="w-3.5 h-3.5 text-amber-600" />
              <span>Side-by-Side</span>
            </button>
            <button
              onClick={() => setViewMode('full')}
              className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'full'
                  ? 'bg-white text-stone-900 shadow-2xs font-bold'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Full Preview</span>
            </button>
            <button
              onClick={() => setViewMode('slider')}
              className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'slider'
                  ? 'bg-white text-stone-900 shadow-2xs font-bold'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 text-stone-700" />
              <span>Slider Compare</span>
            </button>
          </div>
        </div>

        {viewMode === 'side-by-side' ? (
          /* 1. Side-by-Side Simultaneous Evaluation (Original Wall & Generated Material Preview) */
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
              {/* Left Column: Original Room Wall Photo */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-stone-400"></span>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                      Original Room (Before)
                    </h4>
                  </div>
                  <span className="text-[11px] font-semibold text-stone-600 bg-stone-100 px-2.5 py-0.5 rounded-full border border-stone-200">
                    Original Baseline
                  </span>
                </div>

                <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full rounded-2xl overflow-hidden bg-stone-950 border border-stone-200 shadow-md group">
                  <img
                    src={wallImageUrl || ''}
                    alt="Original Wall Room Photo"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-3 left-3 z-10 flex items-center space-x-1.5 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md text-white text-xs font-semibold shadow-xs">
                    <span className="w-2 h-2 rounded-full bg-stone-400"></span>
                    <span>Original Room Photo</span>
                  </div>
                  <div className="absolute bottom-3 left-3 z-10 px-2.5 py-1 rounded-lg bg-black/65 backdrop-blur-md text-stone-300 text-[11px] font-medium">
                    Bare wall photo
                  </div>
                </div>
              </div>

              {/* Right Column: Transformed Material Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
                      Transformed Interior (After)
                    </h4>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    Ultra HD • Full Materials
                  </span>
                </div>

                <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full rounded-2xl overflow-hidden bg-stone-950 border-2 border-amber-400/90 shadow-lg ring-4 ring-amber-400/10 group">
                  <img
                    src={displayImage || ''}
                    alt="Transformed Room Design Preview"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-3 left-3 z-10 flex items-center space-x-1.5 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md text-white text-xs font-semibold shadow-xs">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span>Ultra HD Preview</span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-lg bg-black/75 backdrop-blur-md text-amber-300 text-[11px] font-medium truncate max-w-[75%]">
                      ✨ {layers.map(l => l.material.name).join(' + ')}
                    </span>
                    <button
                      onClick={() => setViewMode('full')}
                      className="text-[10px] font-semibold text-white/90 bg-black/70 hover:bg-black/90 px-2.5 py-1 rounded-lg transition-colors shadow-xs"
                    >
                      View Fullscreen
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Side-by-Side Evaluation Helper Bar */}
            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-stone-600">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>
                  <strong>Simultaneous Side-by-Side Evaluation:</strong> Inspect the original bare wall alongside your new architectural wallpaper & louver transformation. Both stay in sync as you test other samples below.
                </span>
              </div>
              <div className="flex items-center space-x-2 flex-shrink-0 self-end sm:self-auto">
                <button
                  onClick={() => setViewMode('slider')}
                  className="text-amber-800 hover:text-amber-950 font-semibold underline text-xs"
                >
                  Switch to Slider ↔
                </button>
              </div>
            </div>
          </div>
        ) : viewMode === 'full' ? (
          /* 2. Pristine Full Design Preview View (Edge-to-Edge) */
          <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full rounded-2xl overflow-hidden bg-stone-950 border border-stone-200 max-h-[580px] mx-auto shadow-md">
            <img
              src={displayImage || ''}
              alt="Design Preview"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute top-3 left-3 z-20 flex items-center space-x-1.5 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md text-white text-xs font-semibold shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Ultra HD Preview • Full Scale Materials</span>
            </div>
            <div className="absolute bottom-3 right-3 z-20 flex items-center space-x-2">
              <button
                onClick={() => setViewMode('side-by-side')}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-black/75 hover:bg-black/90 backdrop-blur-md text-white text-xs font-semibold shadow-sm transition-colors"
              >
                <Columns className="w-3.5 h-3.5 text-amber-400" />
                <span>Side-by-Side</span>
              </button>
              <button
                onClick={() => setViewMode('slider')}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-black/75 hover:bg-black/90 backdrop-blur-md text-white text-xs font-semibold shadow-sm transition-colors"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Slider Compare</span>
              </button>
            </div>
          </div>
        ) : (
          /* 3. Before & After Interactive Draggable Comparison Slider */
          <div
            ref={containerRef}
            onMouseMove={handleMouseMove}
            onTouchMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onTouchEnd={handleMouseUp}
            className="relative aspect-[4/3] sm:aspect-[16/10] w-full rounded-2xl overflow-hidden bg-stone-950 border border-stone-200 select-none cursor-ew-resize max-h-[580px] mx-auto shadow-md"
          >
            {/* Quality Badge */}
            <div className="absolute top-3 left-3 z-20 flex items-center space-x-1.5 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md text-white text-xs font-semibold shadow-xs pointer-events-none">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Compare: Drag Slider ↔</span>
            </div>

            <div className="absolute top-3 right-3 z-20">
              <button
                onClick={() => setViewMode('side-by-side')}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-black/75 hover:bg-black/90 backdrop-blur-md text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Columns className="w-3.5 h-3.5 text-amber-400" />
                <span>View Side-by-Side</span>
              </button>
            </div>

            {/* After Image (Transformed Preview) */}
            <img
              src={displayImage || ''}
              alt="Transformed Preview"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              referrerPolicy="no-referrer"
            />

            {/* Before Image (Original Room) - Seamless CSS clip-path to prevent distortion or double rendering */}
            <img
              src={wallImageUrl || ''}
              alt="Original Room"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              style={{
                clipPath: `polygon(0 0, ${sliderPosition}% 0, ${sliderPosition}% 100%, 0 100%)`,
              }}
              referrerPolicy="no-referrer"
            />

            {/* Divider Line */}
            <div
              className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_12px_rgba(0,0,0,0.7)] cursor-ew-resize"
              style={{ left: `${sliderPosition}%` }}
              onMouseDown={handleMouseDown}
              onTouchStart={handleMouseDown}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white text-stone-900 shadow-xl flex items-center justify-center font-bold text-xs border border-stone-300">
                ↔
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 🎨 Live Design Switcher: Try Every Single Sample On Screen */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-amber-600" />
              <h3 className="text-base font-bold text-stone-900">
                Instant Design Switcher: Test Every Catalog Finish
              </h3>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Click any material below — watch the full pattern seamlessly appear on your wall framed with luxury fluted louvers in real time.
            </p>
          </div>

          {/* Quick Category Filter Chips */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 max-w-full">
            {['All', 'Wallpapers', 'Louvers', 'Marble & PVC'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedQuickCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  selectedQuickCategory === cat
                    ? 'bg-stone-900 text-white shadow-2xs font-bold'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Horizontal/Responsive Grid of All Samples */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {quickMaterials.map((mat) => {
            const isCurrentlySelected = layers.some(l => l.material.id === mat.id);
            return (
              <button
                key={mat.id}
                type="button"
                disabled={isSwitching}
                onClick={() => handleQuickSwitchSample(mat)}
                className={`group relative rounded-xl border text-left p-2.5 transition-all flex flex-col justify-between overflow-hidden ${
                  isCurrentlySelected
                    ? 'border-amber-500 bg-amber-50/60 ring-2 ring-amber-400 shadow-xs'
                    : 'border-stone-200 bg-white hover:border-amber-300 hover:shadow-md'
                }`}
              >
                <div className="space-y-1.5 w-full">
                  <div className="relative aspect-video w-full rounded-lg overflow-hidden bg-stone-100">
                    <img
                      src={mat.imageUrl}
                      alt={mat.name}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                    {isCurrentlySelected && (
                      <span className="absolute top-1 right-1 bg-amber-600 text-white rounded-full p-0.5 shadow-xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-semibold">
                      {mat.category}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-stone-900 line-clamp-1 leading-snug">
                    {mat.name}
                  </h4>
                </div>
                <div className="pt-2 w-full">
                  <span className={`block w-full text-center py-1 rounded-md text-[10px] font-bold transition-colors ${
                    isCurrentlySelected
                      ? 'bg-amber-600 text-white'
                      : 'bg-stone-100 text-stone-700 group-hover:bg-amber-100 group-hover:text-amber-900'
                  }`}>
                    {isCurrentlySelected ? 'Active On Wall ✓' : 'Click to Preview'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Action Buttons with HD Downloads & PDF Report */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
        <button
          onClick={onEditMaterials}
          className="inline-flex items-center justify-center space-x-2 px-4 py-3.5 rounded-xl border border-stone-300 hover:bg-stone-50 text-stone-700 text-xs sm:text-sm font-semibold transition-colors"
        >
          <RefreshCcw className="w-4 h-4 text-stone-600" />
          <span>Edit Materials</span>
        </button>

        <button
          onClick={() => handleDownload('HD')}
          disabled={isDownloadingHD}
          className="inline-flex items-center justify-center space-x-2 px-4 py-3.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm disabled:opacity-50"
        >
          <Download className="w-4 h-4 text-amber-400" />
          <span>{isDownloadingHD ? 'Exporting...' : 'Download HD (2K)'}</span>
        </button>

        <button
          onClick={() => handleDownload('4K')}
          disabled={isDownloadingHD}
          className="inline-flex items-center justify-center space-x-2 px-4 py-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm disabled:opacity-50"
        >
          <Zap className="w-4 h-4 text-amber-200" />
          <span>Download 4K Ultra HD</span>
        </button>

        <button
          onClick={() => setIsPdfReportOpen(true)}
          className="inline-flex items-center justify-center space-x-2 px-4 py-3.5 rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm"
        >
          <FileText className="w-4 h-4 text-amber-200" />
          <span>Download as PDF</span>
        </button>

        <button
          onClick={handleWhatsAppShare}
          className="inline-flex items-center justify-center space-x-2 px-4 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm"
        >
          <MessageCircle className="w-4 h-4" />
          <span>WhatsApp Share</span>
        </button>

        <button
          onClick={() => setIsSocialShareOpen(true)}
          className="inline-flex items-center justify-center space-x-2 px-4 py-3.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm"
        >
          <Share2 className="w-4 h-4" />
          <span>Share on Social</span>
        </button>

        <button
          onClick={() => setIsQuoteOpen(true)}
          className="inline-flex items-center justify-center space-x-2 px-4 py-3.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs sm:text-sm font-semibold transition-colors border border-stone-200"
        >
          <Sparkles className="w-4 h-4 text-amber-600" />
          <span>Get Quote</span>
        </button>
      </div>

      {/* Modals */}
      {isQuoteOpen && (
        <GetQuoteModal
          layers={layers}
          previewUrl={displayImage}
          onClose={() => setIsQuoteOpen(false)}
        />
      )}

      {isCompareOpen && (
        <DesignCompareModal
          savedDesigns={savedDesigns}
          onClose={() => setIsCompareOpen(false)}
        />
      )}

      {isPdfReportOpen && (
        <PdfReportModal
          layers={layers}
          wallImageUrl={wallImageUrl}
          generatedPreview={displayImage}
          designScope={designScope}
          onClose={() => setIsPdfReportOpen(false)}
        />
      )}

      {isSocialShareOpen && (
        <SocialShareModal
          previewUrl={displayImage}
          layers={layers}
          onClose={() => setIsSocialShareOpen(false)}
        />
      )}
    </div>
  );
};

interface SocialShareModalProps {
  previewUrl: string | null;
  layers: MaterialLayer[];
  onClose: () => void;
}

const SocialShareModal: React.FC<SocialShareModalProps> = ({ previewUrl, layers, onClose }) => {
  const [copied, setCopied] = useState(false);
  const shareText = `Check out my custom interior wall design preview created with WallPreview! Materials: ${layers.map(l => l.material.name).join(' + ')}`;

  const handleFacebookShare = () => {
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`;
    window.open(url, '_blank');
  };

  const handleTwitterShare = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
    window.open(url, '_blank');
  };

  const handleWhatsAppShare = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(url, '_blank');
  };

  const handleCopyLink = () => {
    if (previewUrl) {
      navigator.clipboard?.writeText(previewUrl).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-stone-200">
          <div className="flex items-center space-x-2">
            <Share2 className="w-5 h-5 text-amber-600" />
            <h3 className="text-base font-black text-stone-900">Share Design on Social Media</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {previewUrl && (
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-stone-200 bg-stone-100 shadow-inner">
            <img src={previewUrl} alt="Design Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleFacebookShare}
            className="py-3 px-4 rounded-xl bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-md transition-all cursor-pointer"
          >
            <span>Facebook Share</span>
          </button>
          <button
            onClick={handleTwitterShare}
            className="py-3 px-4 rounded-xl bg-[#000000] hover:bg-stone-800 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-md transition-all cursor-pointer"
          >
            <span>X / Twitter</span>
          </button>
          <button
            onClick={handleWhatsAppShare}
            className="py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-md transition-all cursor-pointer"
          >
            <span>WhatsApp Feed</span>
          </button>
          <button
            onClick={handleCopyLink}
            className="py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs flex items-center justify-center space-x-2 shadow-md transition-all cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Link Copied!' : 'Copy Image Link'}</span>
          </button>
        </div>

        <p className="text-[11px] text-stone-500 text-center leading-relaxed">
          Tip: Copy the image link to post directly on Instagram Stories or Facebook Feed!
        </p>
      </div>
    </div>
  );
};

interface PdfReportModalProps {
  layers: MaterialLayer[];
  wallImageUrl: string | null;
  generatedPreview: string | null;
  designScope?: string;
  onClose: () => void;
}

const PdfReportModal: React.FC<PdfReportModalProps> = ({
  layers,
  wallImageUrl,
  generatedPreview,
  designScope,
  onClose,
}) => {
  const { user } = useAuth();
  const reportDate = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const reportId = `WP-REP-${Math.floor(100000 + Math.random() * 900000)}`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-stone-200 flex flex-col">
        {/* Modal Header Actions (Hidden in Print) */}
        <div className="print:hidden flex items-center justify-between px-6 py-4 border-b border-stone-200 bg-stone-50">
          <div className="flex items-center space-x-2">
            <FileText className="w-5 h-5 text-amber-600" />
            <h3 className="text-base font-bold text-stone-900">Professional PDF Report Preview</h3>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handlePrint}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span>Print / Save as PDF</span>
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable PDF Report Container */}
        <div className="printable-pdf-report p-8 space-y-8 bg-white text-stone-900">
          {/* Report Header: Brand & Dealer Info */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-6 border-b-2 border-stone-900 gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-50 text-amber-900 text-xs font-bold border border-amber-200">
                <span>WallPreview™ Certified Quotation</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
                Interior Wall Design Specification
              </h1>
              <p className="text-xs text-stone-500 font-mono">
                Report ID: {reportId} • Date: {reportDate}
              </p>
            </div>

            {/* Shop Details Box */}
            <div className="text-right sm:text-right space-y-1 bg-stone-50 p-3.5 rounded-xl border border-stone-200 min-w-[240px]">
              <div className="flex items-center justify-end space-x-2">
                {user?.shopLogoUrl && (
                  <img src={user.shopLogoUrl} alt="Shop Logo" className="w-7 h-7 rounded-md object-cover border border-stone-300" />
                )}
                <h3 className="text-sm font-bold text-stone-900">
                  {user?.shopName || 'WallPreview Certified Dealer'}
                </h3>
              </div>
              <p className="text-xs text-stone-600 font-medium">{user?.name || 'Authorized Dealer'}</p>
              <p className="text-[11px] text-stone-500">📍 {user?.location || 'Store Location Not Specified'}</p>
              <p className="text-[11px] text-stone-500">📞 {user?.phone || 'Contact N/A'} • ✉️ {user?.email || 'N/A'}</p>
            </div>
          </div>

          {/* Design Scope & Visuals Comparison */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-stone-800 border-l-4 border-amber-600 pl-2">
              1. Room Transformation & Visual Preview
            </h2>
            <p className="text-xs text-stone-600">
              Design Scope: <strong className="text-stone-900">{designScope || 'Living Room Accent Wall & Luxury Fluted Louvers'}</strong>
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Before Wall */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-stone-700 block">Original Room (Before)</span>
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
                  {wallImageUrl ? (
                    <img src={wallImageUrl} alt="Original Room" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="flex items-center justify-center h-full text-xs text-stone-400">No Image</div>
                  )}
                </div>
              </div>

              {/* After Preview */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-emerald-800 block">AI Transformed Preview (After)</span>
                <div className="aspect-[4/3] rounded-xl overflow-hidden border-2 border-amber-500 bg-stone-900 shadow-sm">
                  {generatedPreview ? (
                    <img src={generatedPreview} alt="Transformed Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="flex items-center justify-center h-full text-xs text-stone-400">No Preview</div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Itemized Material Breakdown Table */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-stone-800 border-l-4 border-amber-600 pl-2">
              2. Selected Material Specifications & Layers
            </h2>

            <div className="rounded-xl border border-stone-200 overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-stone-900 text-white text-xs font-bold">
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">SKU / Code</th>
                    <th className="py-3 px-4">Material Name & Category</th>
                    <th className="py-3 px-4">Applied Wall Area</th>
                    <th className="py-3 px-4 text-right">Unit Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 text-xs text-stone-700">
                  {layers.map((layer, index) => (
                    <tr key={layer.id} className="hover:bg-stone-50">
                      <td className="py-3 px-4 font-mono font-bold text-stone-900">{index + 1}</td>
                      <td className="py-3 px-4 font-mono text-stone-600">{layer.material.sku || `SKU-0${index + 1}`}</td>
                      <td className="py-3 px-4 font-bold text-stone-900">
                        {layer.material.name}
                        <span className="block text-[10px] text-stone-500 font-normal">{layer.material.category}</span>
                      </td>
                      <td className="py-3 px-4 text-amber-800 font-semibold">{layer.area}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-stone-900">{layer.material.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quotation Terms & Footer */}
          <div className="pt-6 border-t border-stone-200 space-y-4 text-xs text-stone-600">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-stone-50 p-4 rounded-xl border border-stone-200">
              <div>
                <h4 className="font-bold text-stone-900 mb-1">Quotation Terms & Validity:</h4>
                <p className="text-[11px] text-stone-600 leading-relaxed">
                  This design report and quotation is valid for 30 days from the issue date. Material availability is subject to stock confirmation at the dealer showroom.
                </p>
              </div>
              <div>
                <h4 className="font-bold text-stone-900 mb-1">Installation Notes:</h4>
                <p className="text-[11px] text-stone-600 leading-relaxed">
                  Wall surface must be clean, dry, and properly primed before installing wallpaper and fluted louvers. Professional installation recommended.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 text-[11px] text-stone-500 font-medium">
              <span>Generated securely via WallPreview™ Dealer Portal</span>
              <span>www.wallpreview.ai</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
