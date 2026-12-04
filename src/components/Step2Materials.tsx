import React, { useState, useEffect } from 'react';
import { MaterialItem, MaterialLayer } from '../types';
import { MATERIALS } from '../data/materials';
import { Check, ArrowRight, AlertCircle, Plus, Trash2, X, Layers, PlusCircle, Edit3, Upload, Search, Zap, Lock, Crown, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface Step2MaterialsProps {
  layers: MaterialLayer[];
  generationError?: string | null;
  isGenerating?: boolean;
  wallImageUrl?: string | null;
  designScope?: string;
  hasWallMask?: boolean;
  onOpenWallEditor?: () => void;
  onUpdateLayers: (layers: MaterialLayer[]) => void;
  onGeneratePreview: () => void;
  onClearError?: () => void;
  onBack: () => void;
}

export const Step2Materials: React.FC<Step2MaterialsProps> = ({
  layers,
  generationError,
  isGenerating,
  wallImageUrl,
  designScope,
  hasWallMask,
  onOpenWallEditor,
  onUpdateLayers,
  onGeneratePreview,
  onClearError,
  onBack,
}) => {
  const { user, remainingFreePreviews, openSubscriptionModal, uploadPdf } = useAuth();
  const [pdfUploadMsg, setPdfUploadMsg] = useState<string | null>(null);

  const handlePdfFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        setError('Please select a valid PDF file (.pdf).');
        return;
      }
      const res = await uploadPdf();
      if (res.success) {
        setPdfUploadMsg(`PDF Catalogue "${file.name}" uploaded successfully! (Total PDFs uploaded: ${user?.pdfsUploaded ? user.pdfsUploaded + 1 : 1})`);
        setTimeout(() => setPdfUploadMsg(null), 5000);
      } else {
        setError(res.error || 'Failed to record PDF upload.');
      }
    }
  };
  const [customMaterials, setCustomMaterials] = useState<MaterialItem[]>(() => {
    try {
      const saved = localStorage.getItem('wall_custom_materials');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form state for custom sample
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [category, setCategory] = useState<string>('Custom Shop');
  const [imageUrl, setImageUrl] = useState<string>('https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=600&q=80');

  useEffect(() => {
    try {
      localStorage.setItem('wall_custom_materials', JSON.stringify(customMaterials));
    } catch (e) {
      console.error(e);
    }
  }, [customMaterials]);

  const handleOpenAddModal = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setCategory('Custom Shop');
    setImageUrl('https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=600&q=80');
    setIsModalOpen(true);
    setError(null);
  };

  const handleOpenEditModal = (item: MaterialItem) => {
    setEditingId(item.id);
    setName(item.name);
    setDescription(item.description);
    setCategory(item.category);
    setImageUrl(item.imageUrl);
    setIsModalOpen(true);
    setError(null);
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImageUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveCustomMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter sample name.');
      return;
    }

    if (editingId) {
      // Edit existing
      setCustomMaterials(prev => prev.map(m => {
        if (m.id === editingId) {
          return {
            ...m,
            name: name.trim(),
            description: description.trim() || 'Custom sample material.',
            category,
            imageUrl,
          };
        }
        return m;
      }));

      // Also update in layers if currently selected
      onUpdateLayers(layers.map(l => {
        if (l.material.id === editingId) {
          return {
            ...l,
            material: {
              ...l.material,
              name: name.trim(),
              description: description.trim(),
              category,
              imageUrl,
            },
          };
        }
        return l;
      }));
    } else {
      // Add new
      const newMaterial: MaterialItem = {
        id: `custom-${Date.now()}`,
        name: name.trim(),
        category,
        color: '#A0522D',
        pattern: 'Custom',
        description: description.trim() || 'Custom user added sample material.',
        imageUrl,
        sku: 'CUSTOM-01',
        price: 'Custom',
      };

      setCustomMaterials(prev => [newMaterial, ...prev]);

      // Automatically add to layers if less than 2
      if (layers.length < 2) {
        const defaultArea = layers.length === 0 ? 'Full Wall' : 'Center Section';
        const newLayer: MaterialLayer = {
          id: `layer-${Date.now()}`,
          material: newMaterial,
          area: defaultArea,
        };
        onUpdateLayers([...layers, newLayer]);
      }
    }

    setIsModalOpen(false);
    setName('');
    setDescription('');
    setError(null);
  };

  const handleDeleteCustomMaterial = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this custom sample?')) {
      setCustomMaterials(prev => prev.filter(m => m.id !== id));
      onUpdateLayers(layers.filter(l => l.material.id !== id));
    }
  };

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const allMaterials = [...MATERIALS, ...customMaterials];

  const categoryFiltered = selectedCategory === 'All'
    ? allMaterials
    : selectedCategory === 'Louvers & Fluted'
    ? allMaterials.filter(m => m.category === 'Louvers' || m.category === 'Fluted' || m.name.toLowerCase().includes('louver'))
    : selectedCategory === 'Wallpaper'
    ? allMaterials.filter(m => m.category === 'Wallpaper')
    : selectedCategory === 'Marble & PVC'
    ? allMaterials.filter(m => m.category === 'Marble' || m.category === 'PVC')
    : allMaterials.filter(m => m.category === selectedCategory);

  const cleanQuery = searchQuery.trim().toLowerCase();
  const filteredMaterials = cleanQuery
    ? categoryFiltered.filter(m =>
        m.name.toLowerCase().includes(cleanQuery) ||
        (m.category && m.category.toLowerCase().includes(cleanQuery)) ||
        (m.description && m.description.toLowerCase().includes(cleanQuery))
      )
    : categoryFiltered;

  const isLouverMaterial = (mat: MaterialItem) => {
    const c = (mat.category || '').toLowerCase();
    const n = (mat.name || '').toLowerCase();
    return c.includes('louver') || c.includes('fluted') || n.includes('louver') || n.includes('fluted');
  };

  const handleApplyPreset = (presetName: string) => {
    if (presetName === 'wallpaper-louvers') {
      const wallpaper = allMaterials.find(m => m.id === 'mat-05') || allMaterials.find(m => m.category === 'Wallpaper');
      const louvers = allMaterials.find(m => m.id === 'mat-02') || allMaterials.find(m => m.category === 'Louvers');
      if (wallpaper && louvers) {
        onUpdateLayers([
          { id: `layer-wp-${Date.now()}`, material: wallpaper, area: 'Center Section' },
          { id: `layer-lv-${Date.now() + 1}`, material: louvers, area: 'Both Sides (Left & Right)' },
        ]);
        setError(null);
      }
    } else if (presetName === 'marble-louvers') {
      const marble = allMaterials.find(m => m.id === 'mat-09') || allMaterials.find(m => m.category === 'Marble');
      const louvers = allMaterials.find(m => m.id === 'mat-01') || allMaterials.find(m => m.category === 'Louvers');
      if (marble && louvers) {
        onUpdateLayers([
          { id: `layer-mb-${Date.now()}`, material: marble, area: 'Center Section' },
          { id: `layer-lv-${Date.now() + 1}`, material: louvers, area: 'Both Sides (Left & Right)' },
        ]);
        setError(null);
      }
    } else if (presetName === 'floral-louvers') {
      const floral = allMaterials.find(m => m.id === 'mat-06') || allMaterials.find(m => m.category === 'Wallpaper');
      const walnut = allMaterials.find(m => m.id === 'mat-04') || allMaterials.find(m => m.category === 'Louvers');
      if (floral && walnut) {
        onUpdateLayers([
          { id: `layer-fl-${Date.now()}`, material: floral, area: 'Center Section' },
          { id: `layer-lv-${Date.now() + 1}`, material: walnut, area: 'Both Sides (Left & Right)' },
        ]);
        setError(null);
      }
    } else if (presetName === 'wave-louvers') {
      const wave = allMaterials.find(m => m.id === 'mat-07') || allMaterials.find(m => m.category === 'Wallpaper');
      const oak = allMaterials.find(m => m.id === 'mat-03') || allMaterials.find(m => m.category === 'Louvers');
      if (wave && oak) {
        onUpdateLayers([
          { id: `layer-wv-${Date.now()}`, material: wave, area: 'Center Section' },
          { id: `layer-lv-${Date.now() + 1}`, material: oak, area: 'Both Sides (Left & Right)' },
        ]);
        setError(null);
      }
    } else if (presetName === 'tropical-louvers') {
      const tropical = allMaterials.find(m => m.id === 'mat-08') || allMaterials.find(m => m.category === 'Wallpaper');
      const teak = allMaterials.find(m => m.id === 'mat-01') || allMaterials.find(m => m.category === 'Louvers');
      if (tropical && teak) {
        onUpdateLayers([
          { id: `layer-tr-${Date.now()}`, material: tropical, area: 'Center Section' },
          { id: `layer-lv-${Date.now() + 1}`, material: teak, area: 'Both Sides (Left & Right)' },
        ]);
        setError(null);
      }
    } else if (presetName === 'pvc-louvers') {
      const pvc = allMaterials.find(m => m.id === 'mat-10') || allMaterials.find(m => m.category === 'PVC');
      const charcoal = allMaterials.find(m => m.id === 'mat-02') || allMaterials.find(m => m.category === 'Louvers');
      if (pvc && charcoal) {
        onUpdateLayers([
          { id: `layer-pvc-${Date.now()}`, material: pvc, area: 'Center Section' },
          { id: `layer-lv-${Date.now() + 1}`, material: charcoal, area: 'Both Sides (Left & Right)' },
        ]);
        setError(null);
      }
    } else if (presetName === 'japandi-louvers') {
      const japandi = allMaterials.find(m => m.id === 'mat-14') || allMaterials.find(m => m.category === 'Wallpaper');
      const oak = allMaterials.find(m => m.id === 'mat-03') || allMaterials.find(m => m.category === 'Louvers');
      if (japandi && oak) {
        onUpdateLayers([
          { id: `layer-jp-${Date.now()}`, material: japandi, area: 'Center Section' },
          { id: `layer-lv-${Date.now() + 1}`, material: oak, area: 'Both Sides (Left & Right)' },
        ]);
        setError(null);
      }
    } else if (presetName === 'full-wallpaper') {
      const wp = allMaterials.find(m => m.id === 'mat-05') || allMaterials.find(m => m.category === 'Wallpaper');
      if (wp) {
        onUpdateLayers([{ id: `layer-wp-${Date.now()}`, material: wp, area: 'Full Wall' }]);
        setError(null);
      }
    } else if (presetName === 'full-louvers') {
      const lv = allMaterials.find(m => m.id === 'mat-01') || allMaterials.find(m => m.category === 'Louvers');
      if (lv) {
        onUpdateLayers([{ id: `layer-lv-${Date.now()}`, material: lv, area: 'Full Wall' }]);
        setError(null);
      }
    }
  };

  const handleAddMaterial = (material: MaterialItem) => {
    const isLouver = isLouverMaterial(material);

    if (layers.some(l => l.material.id === material.id)) {
      setError(`"${material.name}" is already added to your wall selection.`);
      return;
    }

    if (layers.length === 0) {
      // First material
      const defaultArea = isLouver ? 'Both Sides (Left & Right)' : 'Full Wall';
      onUpdateLayers([{
        id: `layer-${Date.now()}`,
        material,
        area: defaultArea,
      }]);
    } else if (layers.length === 1) {
      // Second material - smart auto-pairing
      const firstIsLouver = isLouverMaterial(layers[0].material);

      if (isLouver && !firstIsLouver) {
        // Adding louvers to existing wallpaper/marble
        onUpdateLayers([
          { ...layers[0], area: 'Center Section' },
          { id: `layer-${Date.now()}`, material, area: 'Both Sides (Left & Right)' },
        ]);
      } else if (!isLouver && firstIsLouver) {
        // Adding wallpaper/marble to existing louvers
        onUpdateLayers([
          { ...layers[0], area: 'Both Sides (Left & Right)' },
          { id: `layer-${Date.now()}`, material, area: 'Center Section' },
        ]);
      } else {
        onUpdateLayers([
          ...layers,
          { id: `layer-${Date.now()}`, material, area: 'Center Section' },
        ]);
      }
    } else {
      // 2 materials already selected: smart swap instead of blocking error!
      // Clicking ANY wallpaper/sheet replaces the center wallpaper.
      // Clicking ANY louver replaces the side louver.
      const louverIdx = layers.findIndex(l => isLouverMaterial(l.material));
      const nonLouverIdx = layers.findIndex(l => !isLouverMaterial(l.material));

      if (isLouver && louverIdx !== -1) {
        const next = [...layers];
        next[louverIdx] = { ...next[louverIdx], material, area: 'Both Sides (Left & Right)' };
        onUpdateLayers(next);
      } else if (!isLouver && nonLouverIdx !== -1) {
        const next = [...layers];
        next[nonLouverIdx] = { ...next[nonLouverIdx], material, area: 'Center Section' };
        if (louverIdx !== -1) {
          next[louverIdx] = { ...next[louverIdx], area: 'Both Sides (Left & Right)' };
        }
        onUpdateLayers(next);
      } else {
        const next = [...layers];
        next[1] = { ...next[1], material };
        onUpdateLayers(next);
      }
    }

    setError(null);
  };

  const handlePairSampleWithLouvers = (material: MaterialItem) => {
    const isLouver = isLouverMaterial(material);
    if (isLouver) {
      // Pair with wallpaper
      const wallpaper = layers.find(l => !isLouverMaterial(l.material))?.material || allMaterials.find(m => m.id === 'mat-05') || allMaterials.find(m => m.category === 'Wallpaper')!;
      onUpdateLayers([
        { id: `layer-center-${Date.now()}`, material: wallpaper, area: 'Center Section' },
        { id: `layer-lv-${Date.now() + 1}`, material, area: 'Both Sides (Left & Right)' },
      ]);
    } else {
      // Pair this wallpaper/sheet as Center Section with existing or default Louvers
      const louvers = layers.find(l => isLouverMaterial(l.material))?.material || allMaterials.find(m => m.id === 'mat-02') || allMaterials.find(m => m.category === 'Louvers')!;
      onUpdateLayers([
        { id: `layer-center-${Date.now()}`, material, area: 'Center Section' },
        { id: `layer-lv-${Date.now() + 1}`, material: louvers, area: 'Both Sides (Left & Right)' },
      ]);
    }
    setError(null);
  };

  const handleRemoveLayer = (layerId: string) => {
    onUpdateLayers(layers.filter(l => l.id !== layerId));
  };

  const handleUpdateArea = (layerId: string, area: string) => {
    onUpdateLayers(layers.map(l => l.id === layerId ? { ...l, area } : l));
  };

  const handleGenerate = () => {
    if (layers.length === 0) {
      setError('Please select at least 1 material to show on the wall.');
      return;
    }
    setError(null);
    onGeneratePreview();
  };

  return (
    <div className="max-w-5xl mx-auto py-6 px-4 sm:px-6 space-y-8">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-center sm:text-left space-y-1">
          <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
            Select Material Samples for Wall (1 or 2)
          </h2>
          <p className="text-sm text-stone-600">
            Add, edit, and save your custom samples with photos and details on screen.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center space-x-2 px-4 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold shadow-md transition-all cursor-pointer">
            <Upload className="w-4 h-4 text-amber-400" />
            <span>Upload Catalogue PDF</span>
            <input
              type="file"
              accept="application/pdf"
              onChange={handlePdfFileChange}
              className="hidden"
            />
          </label>
          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center space-x-2 px-5 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold shadow-md transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ Add Custom Sample</span>
          </button>
        </div>
      </div>

      {pdfUploadMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center space-x-3 text-emerald-800 text-sm animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>{pdfUploadMsg}</span>
        </div>
      )}

      {generationError && (
        <div className="p-5 rounded-2xl bg-rose-50 border-2 border-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-fadeIn">
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center flex-shrink-0 text-rose-600">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-rose-900">AI Generation Failed</h4>
              <p className="text-xs text-rose-700 mt-0.5 leading-relaxed">{generationError}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2 self-end sm:self-center">
            <button
              onClick={onGeneratePreview}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition-all"
            >
              Try Again
            </button>
            {onClearError && (
              <button
                onClick={onClearError}
                className="px-3 py-2 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-100/50 text-xs font-semibold"
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center space-x-3 text-rose-800 text-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Wall Identification Status Bar */}
      {wallImageUrl && (
        <div className="bg-white rounded-2xl border border-stone-200 px-5 py-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3.5 min-w-0">
            <img
              src={wallImageUrl}
              alt="Identified Wall"
              className="w-12 h-12 rounded-xl object-cover border border-stone-200 flex-shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <h4 className="text-xs font-bold text-stone-900 truncate">
                  Target Wall Surface: {hasWallMask ? 'Custom Selected Zone (Rectangle / Square / Circle / Brush)' : designScope === 'Full Wall' ? '100% Full Wall (Edge-to-Edge)' : designScope || 'Full Wall'}
                </h4>
              </div>
              <p className="text-[11px] text-stone-500 truncate mt-0.5">
                Wall identified ✓ Materials will be rendered with ambient room lighting, shadows, and true wall perspective.
              </p>
            </div>
          </div>

          {onOpenWallEditor && (
            <button
              type="button"
              onClick={onOpenWallEditor}
              className="inline-flex items-center space-x-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl border border-stone-300 hover:bg-stone-50 text-stone-700 transition-colors whitespace-nowrap self-start sm:self-auto shadow-2xs cursor-pointer"
            >
              <span>Adjust Shapes / Wall Area</span>
            </button>
          )}
        </div>
      )}

      {/* 1-Click Popular Presets Bar */}
      <div className="bg-gradient-to-r from-amber-500/10 via-amber-600/5 to-transparent rounded-2xl border border-amber-200/80 p-5 space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              ✨ Recommended Combinations (1-Click Apply)
            </span>
            <p className="text-xs text-stone-600">
              Instant match: Center Wallpaper/Marble with Fluted Louvers on both sides.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => handleApplyPreset('wallpaper-louvers')}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 border border-amber-200 text-stone-900 text-xs font-semibold shadow-2xs hover:shadow-xs transition-all flex items-center space-x-1.5"
          >
            <span>🌿</span>
            <span>Emerald Wallpaper + Charcoal Louvers</span>
          </button>

          <button
            type="button"
            onClick={() => handleApplyPreset('marble-louvers')}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 border border-amber-200 text-stone-900 text-xs font-semibold shadow-2xs hover:shadow-xs transition-all flex items-center space-x-1.5"
          >
            <span>🏛️</span>
            <span>Italian Marble + Teak Wood Louvers</span>
          </button>

          <button
            type="button"
            onClick={() => handleApplyPreset('floral-louvers')}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 border border-amber-200 text-stone-900 text-xs font-semibold shadow-2xs hover:shadow-xs transition-all flex items-center space-x-1.5"
          >
            <span>🌸</span>
            <span>Floral Damask Wallpaper + Walnut Louvers</span>
          </button>

          <button
            type="button"
            onClick={() => handleApplyPreset('wave-louvers')}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 border border-amber-200 text-stone-900 text-xs font-semibold shadow-2xs hover:shadow-xs transition-all flex items-center space-x-1.5"
          >
            <span>🌊</span>
            <span>Golden Wave + Nordic Oak Louvers</span>
          </button>

          <button
            type="button"
            onClick={() => handleApplyPreset('pvc-louvers')}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 border border-amber-200 text-stone-900 text-xs font-semibold shadow-2xs hover:shadow-xs transition-all flex items-center space-x-1.5"
          >
            <span>✨</span>
            <span>UV PVC Marble Sheet + Charcoal Louvers</span>
          </button>

          <button
            type="button"
            onClick={() => handleApplyPreset('tropical-louvers')}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 border border-amber-200 text-stone-900 text-xs font-semibold shadow-2xs hover:shadow-xs transition-all flex items-center space-x-1.5"
          >
            <span>🌴</span>
            <span>Tropical Botanical + Teak Louvers</span>
          </button>

          <button
            type="button"
            onClick={() => handleApplyPreset('full-wallpaper')}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 border border-stone-200 text-stone-700 text-xs font-semibold hover:shadow-xs transition-all"
          >
            Full Wall Wallpaper
          </button>

          <button
            type="button"
            onClick={() => handleApplyPreset('full-louvers')}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 border border-stone-200 text-stone-700 text-xs font-semibold hover:shadow-xs transition-all"
          >
            Full Wall Fluted Louvers
          </button>
        </div>
      </div>

      {/* Universal Zero-Burial Guarantee Banner */}
      <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-200/90 rounded-2xl p-4 flex items-center space-x-3 text-emerald-900 shadow-sm">
        <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0 text-emerald-700 shadow-inner">
          <Check className="w-5 h-5 text-emerald-700 stroke-[3]" />
        </div>
        <div className="text-xs">
          <p className="font-bold text-emerald-950 flex items-center space-x-1.5">
            <span>✓ 100% Full Design Visibility (Zero Louver Burial):</span>
          </p>
          <p className="text-emerald-800 mt-0.5 leading-relaxed">
            All wallpapers, marble slabs, UV PVC sheets, and embossed floral designs are displayed in complete edge-to-edge clarity in the center, framed symmetrically by fluted louvers on both sides.
          </p>
        </div>
      </div>

      {/* Selected 1 or 2 Materials on Wall */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Layers className="w-5 h-5 text-stone-900" />
            <h3 className="text-base font-bold text-stone-900">
              Selected on Wall ({layers.length} / 2 max)
            </h3>
          </div>
          <span className="text-xs text-stone-500">
            {layers.length === 0 ? 'Select 1 or 2 materials below' : `${layers.length} material selected`}
          </span>
        </div>

        {layers.length === 0 ? (
          <div className="text-center py-8 border-2 border-dashed border-stone-200 rounded-xl bg-stone-50/50">
            <p className="text-sm text-stone-500 mb-1">No materials selected for wall yet.</p>
            <p className="text-xs text-stone-400">Click 'Add to Wall' on any sample below or select a recommended combination.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {layers.map((layer, index) => (
              <div
                key={layer.id}
                className="rounded-xl border border-stone-200 bg-stone-50/60 p-4 relative flex items-center justify-between space-x-4 shadow-2xs"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <img
                    src={layer.material.imageUrl}
                    alt={layer.material.name}
                    className="w-14 h-14 rounded-lg object-cover border border-stone-200 flex-shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                      Sample {index + 1} • {layer.material.category}
                    </span>
                    <h4 className="text-sm font-bold text-stone-900 truncate mt-1">
                      {layer.material.name}
                    </h4>
                    <p className="text-xs text-stone-500 truncate">
                      {layer.material.description}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end space-y-2 flex-shrink-0">
                  <select
                    value={layer.area}
                    onChange={(e) => handleUpdateArea(layer.id, e.target.value)}
                    className="font-semibold text-stone-900 bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none shadow-2xs"
                  >
                    <option value="Both Sides (Left & Right)">Both Sides (Left & Right Louvers)</option>
                    <option value="Center Section">Center Section (Wallpaper / Accent)</option>
                    <option value="Full Wall">Full Wall (Entire Room)</option>
                    <option value="Left Corner Louver">Left Corner Louver Only</option>
                    <option value="Right Corner Louver">Right Corner Louver Only</option>
                    <option value="TV Panel">TV Unit Feature Panel</option>
                  </select>
                  <button
                    onClick={() => handleRemoveLayer(layer.id)}
                    className="text-rose-600 hover:text-rose-800 text-xs font-semibold flex items-center space-x-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Material Samples Catalog & Custom Saved Samples */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-stone-900">Available Samples & Catalog</h3>
            <span className="text-xs text-stone-500">
              {filteredMaterials.length} {filteredMaterials.length === 1 ? 'sample' : 'samples'} available
              {cleanQuery && ` matching "${searchQuery.trim()}"`}
            </span>
          </div>

          {/* Search bar & Category filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or category..."
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-stone-300 bg-white text-xs text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5 rounded-md transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Category Tabs */}
            <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 max-w-full">
              {['All', 'Wallpaper', 'Louvers & Fluted', 'Marble & PVC'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-stone-900 text-white shadow-2xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredMaterials.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-2xl border-2 border-dashed border-stone-200 bg-stone-50/50 space-y-3">
            <div className="w-12 h-12 rounded-full bg-stone-100 text-stone-400 mx-auto flex items-center justify-center">
              <Search className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-stone-900">No matching materials found</h4>
              <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
                No materials matched &ldquo;{searchQuery}&rdquo;{selectedCategory !== 'All' ? ` in category "${selectedCategory}"` : ''}.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="px-3.5 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 transition-colors"
                >
                  Clear search
                </button>
              )}
              {selectedCategory !== 'All' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className="px-3.5 py-1.5 rounded-xl border border-stone-300 text-stone-700 text-xs font-semibold hover:bg-stone-100 transition-colors"
                >
                  Show in all categories
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredMaterials.map((material) => {
              const isAdded = layers.some(l => l.material.id === material.id);
              const isCustom = material.id.startsWith('custom-');

              return (
                <div
                  key={material.id}
                  className="group rounded-2xl bg-white border border-stone-200 hover:border-stone-400 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-video w-full overflow-hidden bg-stone-100">
                      <img
                        src={material.imageUrl}
                        alt={material.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-semibold">
                        {material.category}
                      </span>
                      {isCustom && (
                        <div className="absolute top-2 right-2 flex items-center space-x-1 bg-white/90 backdrop-blur-md rounded-lg p-1 shadow-xs">
                          <button
                            onClick={() => handleOpenEditModal(material)}
                            className="p-1 hover:bg-stone-100 rounded text-stone-700"
                            title="Edit sample"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => handleDeleteCustomMaterial(material.id, e)}
                            className="p-1 hover:bg-rose-50 rounded text-rose-600"
                            title="Delete sample"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="p-4 space-y-1.5">
                      <h4 className="text-sm font-bold text-stone-900 truncate">
                        {material.name}
                      </h4>
                      <p className="text-xs text-stone-500 line-clamp-2">
                        {material.description}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 pt-0 space-y-2">
                    <button
                      type="button"
                      onClick={() => handleAddMaterial(material)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-semibold transition-all flex items-center justify-center space-x-1 ${
                        isAdded
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold hover:bg-emerald-200'
                          : 'bg-stone-900 hover:bg-stone-800 text-white shadow-xs'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700 stroke-[3]" />
                          <span>Selected on Wall ✓</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>{layers.length >= 2 ? 'Select / Replace on Wall' : 'Add to Wall'}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePairSampleWithLouvers(material)}
                      className="w-full py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 transition-colors flex items-center justify-center space-x-1"
                    >
                      <span>✨</span>
                      <span>
                        {isLouverMaterial(material)
                          ? 'Set as Side Louvers'
                          : 'Pair with Louvers'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Custom Sample Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-6 shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <h3 className="text-lg font-bold text-stone-900">
                {editingId ? 'Edit Custom Sample' : 'Add Custom Sample'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomMaterial} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
                  Sample Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Golden Oak Fluted Panel"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
                  Details / Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Write sample details, color, pattern, finish..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
                  Sample Photo
                </label>
                <div className="space-y-2">
                  <div className="flex items-center space-x-3">
                    <img
                      src={imageUrl}
                      alt="Preview"
                      className="w-16 h-16 rounded-xl object-cover border border-stone-200 flex-shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1">
                      <label className="cursor-pointer inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Photo File</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageFileChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Or paste image URL here..."
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-stone-100 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-300 text-stone-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold shadow-md"
                >
                  {editingId ? 'Save Changes' : 'Save & Add Sample'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Navigation Footer with Free Preview Quota Status */}
      <div className="pt-6 border-t border-stone-200 space-y-4">
        {user && (
          <div className="p-3.5 rounded-2xl bg-stone-900 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-2.5 text-xs sm:text-sm">
              {user.isSubscribed ? (
                <>
                  <Crown className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>
                    <strong>Pro Subscription Active:</strong> Enjoy Unlimited Wall Previews!
                  </span>
                </>
              ) : remainingFreePreviews > 0 ? (
                <>
                  <Zap className="w-5 h-5 text-amber-400 fill-amber-400 shrink-0" />
                  <span>
                    Aapke paas <strong>{remainingFreePreviews} / 3 Free Wall Previews</strong> bache hain (Registered: {user.email} • +91 {user.phone})
                  </span>
                </>
              ) : (
                <>
                  <Lock className="w-5 h-5 text-red-400 shrink-0" />
                  <span className="text-red-200">
                    <strong>0 / 3 Free Previews Bache Hain!</strong> Aage preview dekhne ke liye Subscription Plan chunein.
                  </span>
                </>
              )}
            </div>
            {!user.isSubscribed && (
              <button
                type="button"
                onClick={openSubscriptionModal}
                className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-black text-xs shrink-0 cursor-pointer transition-colors"
              >
                View Subscription Plans →
              </button>
            )}
          </div>
        )}

        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="px-5 py-2.5 rounded-xl border border-stone-300 hover:bg-stone-100 text-stone-700 text-sm font-semibold transition-colors cursor-pointer"
          >
            ← Back
          </button>
          <button
            onClick={handleGenerate}
            disabled={layers.length === 0 || isGenerating}
            className={`inline-flex items-center space-x-2 px-8 py-3.5 rounded-xl font-semibold text-base shadow-lg transition-all active:scale-95 ${
              layers.length > 0 && !isGenerating
                ? 'bg-stone-900 hover:bg-stone-800 text-white cursor-pointer'
                : 'bg-stone-300 text-stone-500 cursor-not-allowed'
            }`}
          >
            {isGenerating ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Generating AI Preview...</span>
              </>
            ) : !user?.isSubscribed && remainingFreePreviews <= 0 ? (
              <>
                <Lock className="w-4 h-4 text-amber-400" />
                <span>Unlock Subscription to Preview</span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                <span>Generate AI Preview ({layers.length} on wall)</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
