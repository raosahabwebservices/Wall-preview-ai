import React, { useState, useEffect } from 'react';
import {
  Store,
  MapPin,
  Phone,
  MessageCircle,
  ExternalLink,
  FileText,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Layers,
  Eye
} from 'lucide-react';
import { CatalogueItem } from '../types';
import { MATERIALS } from '../data/materials';

interface PublicShowroomViewProps {
  showroomUid: string;
  onExit: () => void;
  onTryMaterial?: (materialName: string, materialImageUrl: string, category: string, price?: string) => void;
}

interface ShowroomData {
  uid: string;
  name: string;
  shopName: string;
  shopLogoUrl: string;
  profilePhotoUrl: string;
  location: string;
  phone: string;
  catalogues: CatalogueItem[];
}

export const PublicShowroomView: React.FC<PublicShowroomViewProps> = ({ showroomUid, onExit, onTryMaterial }) => {
  const [showroom, setShowroom] = useState<ShowroomData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchShowroom = async () => {
      try {
        const res = await fetch(`/api/showroom/${showroomUid}`);
        const data = await res.json();
        if (!res.ok || !data.success) {
          setError(data.error || 'Showroom not found.');
        } else {
          setShowroom(data.showroom);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load showroom.');
      } finally {
        setIsLoading(false);
      }
    };
    if (showroomUid) {
      fetchShowroom();
    }
  }, [showroomUid]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-stone-950 flex items-center justify-center text-white">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-stone-400 font-bold uppercase tracking-widest">Loading Digital Showroom...</p>
        </div>
      </div>
    );
  }

  if (error || !showroom) {
    return (
      <div className="min-h-screen bg-stone-950 flex items-center justify-center p-4 text-stone-100">
        <div className="bg-stone-900 border border-stone-800 rounded-3xl p-8 max-w-md w-full text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-red-500/20 text-red-400 flex items-center justify-center mx-auto">
            <Store className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-white">Showroom Not Found</h2>
          <p className="text-xs text-stone-400">{error || 'This digital showroom link is invalid or expired.'}</p>
          <button
            onClick={onExit}
            className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-stone-950 font-black rounded-xl text-xs transition-colors cursor-pointer"
          >
            ← Explore WallPreview
          </button>
        </div>
      </div>
    );
  }

  const shopPhoneIntl = showroom.phone ? `91${showroom.phone.replace(/\D/g, '')}` : '919034675743';

  const handleGeneralEnquiry = () => {
    const msg = `Hello ${showroom.shopName}, I visited your digital showroom and would like to enquire about your wall decor and wallpaper catalogues. Please connect with me.`;
    window.open(`https://wa.me/${shopPhoneIntl}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleItemEnquiry = (name: string, details: string, size: string, price: string) => {
    const msg = `Hello ${showroom.shopName}, I am interested in this item from your showroom:\n• *Name:* ${name}\n• *Details:* ${details}\n• *Size:* ${size}\n• *Price:* ${price}\n\nPlease share more details and availability.`;
    window.open(`https://wa.me/${shopPhoneIntl}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleTryInPreview = (name: string, imageUrl: string, category: string, price: string) => {
    if (onTryMaterial) {
      onTryMaterial(name, imageUrl, category, price);
    } else {
      onExit();
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col font-sans selection:bg-amber-200">
      {/* Top Customer Header Bar */}
      <header className="bg-stone-900 text-white px-6 py-4 sticky top-0 z-30 shadow-md flex items-center justify-between">
        <div className="flex items-center space-x-3">
          {showroom.shopLogoUrl || showroom.profilePhotoUrl ? (
            <img
              src={showroom.shopLogoUrl || showroom.profilePhotoUrl}
              alt={showroom.shopName}
              className="w-10 h-10 rounded-xl object-cover border border-amber-400/40"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-stone-950 font-black flex items-center justify-center text-base">
              {showroom.shopName.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-sm sm:text-base font-black text-white tracking-tight leading-tight">
              {showroom.shopName}
            </h1>
            <p className="text-[11px] text-amber-400 font-semibold flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              <span>{showroom.location || 'Verified Interior Showroom'}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={handleGeneralEnquiry}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-black text-xs rounded-xl shadow-md transition-all flex items-center space-x-2 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 fill-stone-950" />
            <span>Enquire on WhatsApp</span>
          </button>
        </div>
      </header>

      {/* Hero Banner Section */}
      <section className="bg-stone-900 text-white px-6 py-12 sm:py-16 text-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#d97706_1px,transparent_1px)] [background-size:16px_16px]" />
        
        <div className="max-w-3xl mx-auto space-y-4 relative z-10">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            <span>Verified Partner Showroom</span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            {showroom.shopName} — Exclusive Wallpapers & Decor Catalogues
          </h2>

          <p className="text-xs sm:text-sm text-stone-300 max-w-xl mx-auto">
            Browse our PDF catalogues and sample products. Click <strong className="text-amber-400">"Try in Wall Preview"</strong> to visualize them on your own room wall instantly, or enquire directly via WhatsApp!
          </p>

          <div className="pt-2 flex items-center justify-center gap-4 flex-wrap text-xs font-semibold text-stone-400">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-amber-400" />
              <span>{showroom.location || 'Showroom'}</span>
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 font-mono text-emerald-400">
              <Phone className="w-3.5 h-3.5" />
              <span>+91 {showroom.phone || 'Contact Available'}</span>
            </span>
          </div>
        </div>
      </section>

      {/* Main Catalogues Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8 space-y-10">
        <div className="space-y-2">
          <div className="flex items-center justify-between border-b border-stone-200 pb-4">
            <div>
              <h3 className="text-lg sm:text-xl font-black text-stone-900 tracking-tight">
                Featured PDF Catalogues & Products ({showroom.catalogues.length})
              </h3>
              <p className="text-xs text-stone-500 font-medium">
                Try on your wall or click WhatsApp Enquire for instant pricing & details.
              </p>
            </div>
          </div>

          {showroom.catalogues.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-stone-200 shadow-xs space-y-3">
              <FileText className="w-10 h-10 text-stone-300 mx-auto" />
              <h4 className="text-base font-bold text-stone-900">No Catalogues Published Yet</h4>
              <p className="text-xs text-stone-500">
                Browse our default sample collection below or contact the store owner directly.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
              {showroom.catalogues.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-3xl overflow-hidden border border-stone-200 shadow-md hover:shadow-xl transition-all flex flex-col justify-between group"
                >
                  <div className="relative h-52 overflow-hidden bg-stone-100">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-3 right-3 bg-stone-900/90 backdrop-blur-xs text-white px-3 py-1 rounded-xl text-xs font-black shadow-md">
                      {item.price || 'Price on Request'}
                    </div>
                    {item.size && (
                      <div className="absolute bottom-3 left-3 bg-amber-500 text-stone-950 px-2.5 py-0.5 rounded-lg text-[11px] font-black shadow">
                        Size: {item.size}
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex flex-col flex-1 justify-between space-y-4">
                    <div className="space-y-1.5">
                      <h4 className="text-base font-black text-stone-900 group-hover:text-amber-700 transition-colors">
                        {item.name}
                      </h4>
                      <p className="text-xs text-stone-600 line-clamp-3 leading-relaxed">
                        {item.details || 'High quality interior decor material sample.'}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-stone-100 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-black text-amber-600">
                          {item.price || 'Contact for Price'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          onClick={() => handleTryInPreview(item.name, item.imageUrl, 'PDF Catalogue', item.price)}
                          className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-black text-xs shadow-md transition-all flex items-center justify-center space-x-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Try Wall Preview</span>
                        </button>
                        <button
                          onClick={() => handleItemEnquiry(item.name, item.details, item.size, item.price)}
                          className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md transition-all flex items-center justify-center space-x-1 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5 fill-white" />
                          <span>WhatsApp Enquire</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Default Showroom Sample Collection */}
        <div className="space-y-4 pt-6">
          <div className="flex items-center justify-between border-b border-stone-200 pb-4">
            <div>
              <h3 className="text-lg sm:text-xl font-black text-stone-900 tracking-tight">
                Recommended Showroom Sample Products
              </h3>
              <p className="text-xs text-stone-500 font-medium">
                Standard designer samples available for immediate room visualization and WhatsApp enquiry.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
            {MATERIALS.slice(0, 6).map((sample) => (
              <div
                key={sample.id}
                className="bg-white rounded-3xl overflow-hidden border border-stone-200 shadow-md hover:shadow-xl transition-all flex flex-col justify-between group"
              >
                <div className="relative h-52 overflow-hidden bg-stone-100">
                  <img
                    src={sample.imageUrl}
                    alt={sample.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-3 right-3 bg-stone-900/90 backdrop-blur-xs text-white px-3 py-1 rounded-xl text-xs font-black shadow-md">
                    {sample.price || '₹1,999 / Roll'}
                  </div>
                  <div className="absolute bottom-3 left-3 bg-amber-500 text-stone-950 px-2.5 py-0.5 rounded-lg text-[11px] font-black shadow">
                    {sample.category}
                  </div>
                </div>

                <div className="p-5 flex flex-col flex-1 justify-between space-y-4">
                  <div className="space-y-1.5">
                    <h4 className="text-base font-black text-stone-900 group-hover:text-amber-700 transition-colors">
                      {sample.name}
                    </h4>
                    <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                      {sample.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-stone-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-black text-amber-600">
                        {sample.price || '₹1,999 / Roll'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={() => handleTryInPreview(sample.name, sample.imageUrl, sample.category, sample.price || '₹1,999 / Roll')}
                        className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-black text-xs shadow-md transition-all flex items-center justify-center space-x-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Try Wall Preview</span>
                      </button>
                      <button
                        onClick={() => handleItemEnquiry(sample.name, sample.description, 'Standard Roll', sample.price || '₹1,999 / Roll')}
                        className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md transition-all flex items-center justify-center space-x-1 cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5 fill-white" />
                        <span>WhatsApp Enquire</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-stone-900 text-stone-400 py-8 px-6 text-center text-xs border-t border-stone-800 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} {showroom.shopName}. Powered by WallPreview AI Showroom.</p>
          <button
            onClick={onExit}
            className="text-amber-400 hover:text-amber-300 font-bold transition-colors cursor-pointer"
          >
            Create Your Own Showroom →
          </button>
        </div>
      </footer>
    </div>
  );
};
