import React, { useState, useEffect } from 'react';
import { MaterialItem } from '../types';
import { MATERIALS } from '../data/materials';
import { Check, ArrowRight, AlertCircle, Sparkles, Plus, Trash2, X, Image as ImageIcon } from 'lucide-react';

interface Step3MaterialsProps {
  selectedMaterial: MaterialItem | null;
  onSelectMaterial: (material: MaterialItem) => void;
  onGeneratePreview: () => void;
  onBack: () => void;
}

export const Step3Materials: React.FC<Step3MaterialsProps> = ({
  selectedMaterial,
  onSelectMaterial,
  onGeneratePreview,
  onBack,
}) => {
  const [customMaterials, setCustomMaterials] = useState<MaterialItem[]>(() => {
    try {
      const saved = localStorage.getItem('wall_studio_custom_materials');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [error, setError] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);

  // New Material Form State
  const [newName, setNewName] = useState<string>('');
  const [newCategory, setNewCategory] = useState<string>('Custom Material');
  const [newDescription, setNewDescription] = useState<string>('');
  const [newColor, setNewColor] = useState<string>('#D4AF37');
  const [newImageUrl, setNewImageUrl] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('wall_studio_custom_materials', JSON.stringify(customMaterials));
    } catch {
      // ignore
    }
  }, [customMaterials]);

  const allMaterials = [...MATERIALS, ...customMaterials];

  const handleGenerate = () => {
    if (!selectedMaterial) {
      setError('Please choose a material first.');
      return;
    }
    setError(null);
    onGeneratePreview();
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        setNewImageUrl(event.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setFormError('Please enter a material name.');
      return;
    }
    if (!newImageUrl.trim()) {
      setFormError('Please provide an image URL or upload an image.');
      return;
    }

    const newMat: MaterialItem = {
      id: `custom-${Date.now()}`,
      name: newName.trim(),
      category: newCategory.trim() || 'Custom',
      color: newColor,
      pattern: 'Custom Pattern',
      description: newDescription.trim() || 'Custom added material sample.',
      imageUrl: newImageUrl.trim(),
    };

    setCustomMaterials((prev) => [newMat, ...prev]);
    onSelectMaterial(newMat);
    setIsAddModalOpen(false);
    setNewName('');
    setNewDescription('');
    setNewImageUrl('');
    setFormError(null);
  };

  const handleDeleteCustomMaterial = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setCustomMaterials((prev) => prev.filter((m) => m.id !== id));
    if (selectedMaterial?.id === id) {
      onSelectMaterial(MATERIALS[0]);
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-6 px-4 sm:px-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
        <div className="text-center sm:text-left space-y-1">
          <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
            Choose Your Material
          </h2>
          <p className="text-sm sm:text-base text-stone-600">
            Pick a material to see how it looks on your wall, or add your own custom samples.
          </p>
        </div>

        <button
          onClick={() => {
            setFormError(null);
            setIsAddModalOpen(true);
          }}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Sample</span>
        </button>
      </div>

      {error && (
        <div className="max-w-md mx-auto mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center space-x-3 text-rose-800 text-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Material Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-6 mb-12">
        {allMaterials.map((material: MaterialItem) => {
          const isSelected = selectedMaterial?.id === material.id;
          const isCustom = material.id.startsWith('custom-');

          return (
            <div
              key={material.id}
              onClick={() => {
                setError(null);
                onSelectMaterial(material);
              }}
              className={`group relative rounded-2xl bg-white border cursor-pointer overflow-hidden transition-all duration-200 flex flex-col ${
                isSelected
                  ? 'border-stone-900 ring-2 ring-stone-900 shadow-lg scale-[1.02]'
                  : 'border-stone-200 hover:border-stone-400 hover:shadow-md'
              }`}
            >
              <div className="relative aspect-square w-full overflow-hidden bg-stone-100">
                <img
                  src={material.imageUrl}
                  alt={material.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-900/60 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />

                {isSelected && (
                  <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-stone-900 text-amber-400 flex items-center justify-center shadow-md">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                )}

                <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/50 backdrop-blur-md text-white text-[11px] font-medium tracking-wide">
                  {material.category}
                </span>

                {isCustom && (
                  <button
                    onClick={(e) => handleDeleteCustomMaterial(e, material.id)}
                    title="Delete custom sample"
                    className="absolute top-3 left-3 w-7 h-7 rounded-full bg-rose-600/90 hover:bg-rose-700 text-white flex items-center justify-center shadow-md transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-stone-900 line-clamp-1 mb-1">
                    {material.name}
                  </h3>
                  <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed">
                    {material.description}
                  </p>
                </div>

                <button
                  type="button"
                  className={`w-full py-2 px-3 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center space-x-1.5 ${
                    isSelected
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                  }`}
                >
                  <span>{isSelected ? 'Selected' : 'Select Material'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Custom Material Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-6 shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center space-x-2">
                <Plus className="w-5 h-5 text-amber-600" />
                <h3 className="text-lg font-bold text-stone-900">Add Custom Material Sample</h3>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center space-x-2 text-rose-800 text-xs">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleAddMaterial} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1.5">
                  Material Name *
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Velvet Charcoal Panel"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1.5">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
                  >
                    <option value="Metallic Finish">Metallic Finish</option>
                    <option value="Natural Stone">Natural Stone</option>
                    <option value="Wood & Slats">Wood & Slats</option>
                    <option value="Plaster & Texture">Plaster & Texture</option>
                    <option value="Custom Material">Custom Material</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1.5">
                    Tint Color
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={newColor}
                      onChange={(e) => setNewColor(e.target.value)}
                      className="w-10 h-10 rounded-lg border border-stone-300 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={newColor}
                      onChange={(e) => setNewColor(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-xs font-mono uppercase"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1.5">
                  Description
                </label>
                <textarea
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Brief description of the texture or finish..."
                  rows={2}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1.5">
                  Material Image (Upload or URL) *
                </label>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <input
                      type="url"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      className="flex-1 px-3.5 py-2 rounded-xl border border-stone-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <label className="cursor-pointer px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold transition-colors flex items-center space-x-1">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {newImageUrl && (
                    <div className="relative w-full h-24 rounded-lg overflow-hidden border border-stone-200 bg-stone-50 flex items-center justify-center">
                      <img
                        src={newImageUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-300 text-stone-700 text-xs font-semibold hover:bg-stone-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold transition-colors shadow-sm"
                >
                  Add Material
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Navigation Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-stone-200">
        <button
          onClick={onBack}
          className="px-5 py-2.5 rounded-xl border border-stone-300 hover:bg-stone-100 text-stone-700 text-sm font-semibold transition-colors"
        >
          ← Back to Wall Selection
        </button>
        <button
          onClick={handleGenerate}
          className="inline-flex items-center space-x-2 px-8 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm sm:text-base font-semibold shadow-lg shadow-stone-900/10 transition-all group"
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>Generate AI Preview</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </button>
      </div>
    </div>
  );
};
