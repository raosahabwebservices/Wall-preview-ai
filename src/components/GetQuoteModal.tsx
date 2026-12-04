import React, { useState } from 'react';
import { MaterialLayer } from '../types';
import { MessageCircle, X, ShieldCheck, Phone, User, Ruler, FileText, CheckCircle2 } from 'lucide-react';
import { saveInquiryToCloud } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';

interface GetQuoteModalProps {
  layers: MaterialLayer[];
  previewUrl: string | null;
  onClose: () => void;
}

export const GetQuoteModal: React.FC<GetQuoteModalProps> = ({
  layers,
  previewUrl,
  onClose,
}) => {
  const { user } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [wallSize, setWallSize] = useState('');
  const [message, setMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const materialSummary = layers.map(l => `- ${l.material.name} (${l.material.category}) for [${l.area}] (${l.material.price || 'Price on request'})`).join('\n');

    try {
      await saveInquiryToCloud({
        name: name || 'Valued Customer',
        phone: phone || 'Not provided',
        wallSize: wallSize || 'Standard room',
        message: message || '',
        materialSummary,
      });
    } catch (err) {
      console.warn('Could not save inquiry to Firestore:', err);
    }
    
    const text = `*Interior Design Quotation Inquiry — WallPreview*
--------------------------------------------
*Customer Name:* ${name || 'Valued Customer'}
*Phone Number:* ${phone || 'Not provided'}
*Approx. Wall Size:* ${wallSize || 'Standard room'}
*Additional Notes:* ${message || 'None'}

*Selected Material Combination:*
${materialSummary}
--------------------------------------------
Please share pricing, availability, and installation details.`;

    const encoded = encodeURIComponent(text);
    const whatsappUrl = `https://wa.me/?text=${encoded}`;
    window.open(whatsappUrl, '_blank');
    setIsSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-6 shadow-2xl border border-stone-200">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div className="flex items-center space-x-2">
            <MessageCircle className="w-5 h-5 text-emerald-600" />
            <h3 className="text-lg font-bold text-stone-900">Get Shop Quote & Consultation</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selected materials summary */}
        <div className="bg-stone-50 rounded-xl p-3.5 space-y-2 border border-stone-200 text-xs">
          <span className="font-bold uppercase tracking-wider text-stone-700 block">Selected Materials ({layers.length}):</span>
          <ul className="space-y-1">
            {layers.map((l, i) => (
              <li key={l.id} className="text-stone-600 flex items-center justify-between">
                <span>{i + 1}. {l.material.name} <strong className="text-stone-900">[{l.area}]</strong></span>
                <span className="font-mono">{l.material.price}</span>
              </li>
            ))}
          </ul>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
              Your Name *
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-3 w-4 h-4 text-stone-400" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
              Phone Number / WhatsApp *
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-3 w-4 h-4 text-stone-400" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
              Approximate Wall Size (e.g. 12ft × 10ft)
            </label>
            <div className="relative">
              <Ruler className="absolute left-3.5 top-3 w-4 h-4 text-stone-400" />
              <input
                type="text"
                value={wallSize}
                onChange={(e) => setWallSize(e.target.value)}
                placeholder="e.g. 120 sq.ft or 12ft x 10ft"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
              Additional Notes / Requirements
            </label>
            <div className="relative">
              <FileText className="absolute left-3.5 top-3 w-4 h-4 text-stone-400" />
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Any specific delivery timeline or installation questions..."
                rows={2}
                className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-stone-100 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 text-xs font-semibold hover:bg-stone-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors shadow-md"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send via WhatsApp</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
