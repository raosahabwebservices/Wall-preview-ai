import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { MATERIALS } from '../data/materials';
import {
  Store,
  MapPin,
  Phone,
  Mail,
  FileText,
  Sparkles,
  Upload,
  CheckCircle2,
  Clock,
  LogOut,
  Image as ImageIcon,
  ShieldAlert,
  ArrowRight,
  User,
  Building2,
  Layers,
  Check,
  Copy,
  ExternalLink,
  PlusCircle,
  Tag
} from 'lucide-react';

interface ShopDashboardProps {
  onLaunchVisualizer: () => void;
}

export const ShopDashboard: React.FC<ShopDashboardProps> = ({ onLaunchVisualizer }) => {
  const { user, logout, uploadPdf, addCatalogue, updateShopProfile, openSubscriptionModal } = useAuth();

  const [isEditingShop, setIsEditingShop] = useState(false);
  const [shopNameInput, setShopNameInput] = useState(user?.shopName || '');
  const [locationInput, setLocationInput] = useState(user?.location || '');
  const [logoInput, setLogoInput] = useState(user?.shopLogoUrl || '');
  const [profileInput, setProfileInput] = useState(user?.profilePhotoUrl || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Catalogue item form state
  const [isAddingCatalogue, setIsAddingCatalogue] = useState(false);
  const [catName, setCatName] = useState('');
  const [catDetails, setCatDetails] = useState('');
  const [catSize, setCatSize] = useState('');
  const [catPrice, setCatPrice] = useState('');
  const [catImageUrl, setCatImageUrl] = useState('');
  const [copiedShowroomLink, setCopiedShowroomLink] = useState(false);

  const previewsLimit = user?.freePreviewsLimit ?? 5;
  const previewsUsed = user?.previewsUsed ?? 0;
  const remainingPreviews = Math.max(0, previewsLimit - previewsUsed);

  const pdfsLimit = user?.pdfsLimit ?? (user?.subscriptionPlan === 'enterprise' ? 100 : user?.subscriptionPlan === 'pro' ? 50 : user?.subscriptionPlan === 'starter' ? 20 : 5);
  const pdfsUploaded = user?.pdfsUploaded ?? 0;

  const approvalStatus = user?.subscriptionApprovalStatus || 'none';
  const isApproved = approvalStatus === 'approved';
  const isPending = approvalStatus === 'pending';

  const showroomUrl = `${window.location.origin}?showroom=${user?.uid || ''}`;

  const handleCopyShowroomLink = () => {
    navigator.clipboard?.writeText(showroomUrl).catch(() => {});
    setCopiedShowroomLink(true);
    setTimeout(() => setCopiedShowroomLink(false), 2500);
  };

  const handleSaveShopDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const res = await updateShopProfile({
      shopName: shopNameInput,
      location: locationInput,
      shopLogoUrl: logoInput,
      profilePhotoUrl: profileInput,
    });

    setIsSaving(false);
    if (!res.success) {
      setErrorMessage(res.error || 'Failed to update shop profile.');
    } else {
      setSuccessMessage('Shop profile details successfully saved!');
      setIsEditingShop(false);
      setTimeout(() => setSuccessMessage(null), 4000);
    }
  };

  const handleAddCatalogue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      setErrorMessage('Kripya catalogue ya product ka naam darj karein.');
      return;
    }
    if (pdfsUploaded >= pdfsLimit) {
      setErrorMessage(`Aapke plan ke anusaar PDF catalogue upload limit (${pdfsLimit}) poori ho chuki hai.`);
      return;
    }

    setIsUploadingPdf(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const res = await addCatalogue({
      name: catName.trim(),
      details: catDetails.trim(),
      size: catSize.trim(),
      price: catPrice.trim(),
      imageUrl: catImageUrl.trim() || 'https://images.unsplash.com/photo-1615529162924-f8605388461d?w=600&auto=format&fit=crop&q=80',
    });

    setIsUploadingPdf(false);
    if (!res.success) {
      setErrorMessage(res.error || 'Failed to add catalogue item.');
    } else {
      setSuccessMessage('PDF Catalogue successfully published to your digital showroom!');
      setCatName('');
      setCatDetails('');
      setCatSize('');
      setCatPrice('');
      setCatImageUrl('');
      setIsAddingCatalogue(false);
      setTimeout(() => setSuccessMessage(null), 4000);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col font-sans text-stone-900 selection:bg-amber-200">
      {/* Top Navbar Header */}
      <header className="bg-stone-900 text-white px-6 py-4 flex items-center justify-between border-b border-stone-800 shadow-md">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center text-stone-950 font-black shadow-lg">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black tracking-tight text-white">
              {user?.shopName || user?.name ? `${user?.shopName || user?.name}'s Merchant Portal` : 'Merchant Shop Portal'}
            </h1>
            <p className="text-[11px] text-amber-400 font-semibold flex items-center gap-1.5">
              <MapPin className="w-3 h-3" />
              <span>{user?.location || 'Location not added'}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={onLaunchVisualizer}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 text-stone-950 font-black text-xs shadow-md hover:from-amber-400 hover:to-amber-300 transition-all flex items-center space-x-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 fill-stone-950" />
            <span>Launch Wall Preview →</span>
          </button>
          <button
            onClick={logout}
            className="px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white font-bold text-xs transition-colors flex items-center space-x-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8 space-y-8">
        {/* Success / Error Banners */}
        {successMessage && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl flex items-center space-x-3 shadow-xs animate-fadeIn">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="text-xs sm:text-sm font-bold">{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-900 rounded-2xl flex items-center space-x-3 shadow-xs animate-fadeIn">
            <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />
            <span className="text-xs sm:text-sm font-bold">{errorMessage}</span>
          </div>
        )}

        {/* Shareable Public Showroom URL Banner */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-stone-900 via-amber-950 to-stone-900 text-white rounded-3xl border border-amber-500/40 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-black uppercase tracking-wider">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>Customer Showroom Link</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">
              Share this Showroom URL with your Customers
            </h3>
            <p className="text-xs text-stone-300">
              Customers can view your logo, shop photos, PDF catalogues, and enquire on WhatsApp directly without seeing your internal plan or admin tools.
            </p>
          </div>

          <div className="flex items-center space-x-2 w-full md:w-auto shrink-0">
            <button
              onClick={handleCopyShowroomLink}
              className="flex-1 md:flex-initial px-4 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-black text-xs transition-all shadow-lg flex items-center justify-center space-x-2 cursor-pointer"
            >
              {copiedShowroomLink ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Showroom Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Showroom URL</span>
                </>
              )}
            </button>
            <a
              href={`?showroom=${user?.uid || ''}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-bold text-xs transition-colors flex items-center space-x-1.5 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4 text-amber-400" />
              <span>Preview</span>
            </a>
          </div>
        </div>

        {/* Hero Merchant Profile Card */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-amber-100/50 via-transparent to-transparent rounded-bl-full pointer-events-none" />

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
            <div className="flex items-center space-x-5">
              {/* Profile Photo / Logo Display */}
              <div className="relative">
                {user?.profilePhotoUrl || user?.shopLogoUrl ? (
                  <img
                    src={user.profilePhotoUrl || user.shopLogoUrl}
                    alt={user.shopName || user.name}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-stone-200 shadow-md"
                  />
                ) : (
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-stone-900 text-amber-400 flex items-center justify-center font-black text-2xl shadow-md border-2 border-amber-400/30">
                    {user?.name ? user.name.charAt(0).toUpperCase() : 'M'}
                  </div>
                )}
                {user?.shopLogoUrl && (
                  <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-lg bg-amber-500 text-stone-950 flex items-center justify-center border-2 border-white shadow">
                    <Store className="w-4 h-4" />
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
                    {user?.shopName || `${user?.name}'s Studio Shop`}
                  </h2>
                  {isApproved ? (
                    <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-black flex items-center gap-1.5 shadow-2xs">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approved ({user?.subscriptionPlan?.toUpperCase() || 'PRO'})
                    </span>
                  ) : isPending ? (
                    <span className="px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-black flex items-center gap-1.5 shadow-2xs">
                      <Clock className="w-3.5 h-3.5 animate-spin" />
                      Subscription Pending Approval
                    </span>
                  ) : (
                    <span className="px-3 py-1 bg-stone-100 text-stone-700 rounded-full text-xs font-black flex items-center gap-1.5 shadow-2xs">
                      <span>Free Merchant Tier</span>
                    </span>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs font-semibold text-stone-600">
                  <span className="flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-stone-400" />
                    <span>Owner: {user?.name}</span>
                  </span>
                  <span className="text-stone-300">•</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-stone-400" />
                    <span>{user?.location || 'Location not specified'}</span>
                  </span>
                  <span className="text-stone-300">•</span>
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-stone-400" />
                    <span className="font-mono">+91 {user?.phone}</span>
                  </span>
                  <span className="text-stone-300">•</span>
                  <span className="flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-stone-400" />
                    <span>{user?.email}</span>
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsEditingShop(!isEditingShop)}
              className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 font-bold text-xs transition-colors flex items-center space-x-2 cursor-pointer border border-stone-200"
            >
              <Store className="w-4 h-4" />
              <span>{isEditingShop ? 'Close Editor' : 'Edit Shop & Location Details'}</span>
            </button>
          </div>

          {/* Inline Shop Profile Editor */}
          {isEditingShop && (
            <form onSubmit={handleSaveShopDetails} className="mt-6 pt-6 border-t border-stone-200 space-y-4 animate-fadeIn">
              <h3 className="text-sm font-black text-stone-900 uppercase tracking-wider">
                Update Shop Name, Location & Logo URLs
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Shop Name</label>
                  <input
                    type="text"
                    value={shopNameInput}
                    onChange={(e) => setShopNameInput(e.target.value)}
                    placeholder="e.g. Royal Decor & Wallpapers"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-amber-500 bg-white font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Shop Location / City</label>
                  <input
                    type="text"
                    value={locationInput}
                    onChange={(e) => setLocationInput(e.target.value)}
                    placeholder="e.g. Connaught Place, New Delhi"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-amber-500 bg-white font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Shop Logo URL</label>
                  <input
                    type="url"
                    value={logoInput}
                    onChange={(e) => setLogoInput(e.target.value)}
                    placeholder="https://example.com/logo.jpg"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-amber-500 bg-white font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Profile Photo URL</label>
                  <input
                    type="url"
                    value={profileInput}
                    onChange={(e) => setProfileInput(e.target.value)}
                    placeholder="https://example.com/profile.jpg"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-amber-500 bg-white font-medium"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingShop(false)}
                  className="px-4 py-2 rounded-xl bg-stone-100 text-stone-700 font-bold text-xs hover:bg-stone-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl bg-stone-900 text-amber-400 font-black text-xs hover:bg-stone-800 transition-all cursor-pointer shadow-md"
                >
                  {isSaving ? 'Saving...' : 'Save Shop Profile'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Quota & Action Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Remaining Previews */}
          <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-md flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                  Free Wall Previews
                </span>
                <span className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-black text-xs">
                  5 max
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black text-stone-900 tabular-nums">
                  {remainingPreviews}
                </span>
                <span className="text-sm font-bold text-stone-500">remaining / 5 free</span>
              </div>
              <p className="text-xs text-stone-600 mt-2">
                Aapke paas {remainingPreviews} free wall preview bache hain. Aap apne room photo par material apply karke preview generate kar sakte hain.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-stone-100">
              <button
                onClick={onLaunchVisualizer}
                className="w-full py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-black text-xs shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Start Wall Preview Now →</span>
              </button>
            </div>
          </div>

          {/* Card 2: PDF Catalogue Uploads with Details, Size, Price */}
          <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-md flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                  PDF Catalogues & Products
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-800 font-black text-xs">
                  {pdfsUploaded} / {pdfsLimit}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black text-stone-900 tabular-nums">
                  {user?.catalogues?.length || 0}
                </span>
                <span className="text-sm font-bold text-stone-500">active catalogues</span>
              </div>
              <p className="text-xs text-stone-600 mt-2">
                Apne PDF catalogues ya product samples me Name, Details, Size aur Price jodhkar customer showroom me publish karein.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-stone-100">
              <button
                onClick={() => setIsAddingCatalogue(!isAddingCatalogue)}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{isAddingCatalogue ? 'Close Form' : '+ Add PDF Catalogue / Product'}</span>
              </button>
            </div>
          </div>

          {/* Card 3: Subscription Status & Plans */}
          <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-md flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                  Subscription Status
                </span>
                <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-black ${isApproved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>
                  {isApproved ? 'Active' : isPending ? 'Pending Approval' : 'Free Tier'}
                </span>
              </div>
              <div className="text-lg font-black text-stone-900 capitalize">
                {user?.subscriptionPlan || 'Free Plan'}
              </div>
              <p className="text-xs text-stone-600 mt-2">
                {isApproved
                  ? 'Aapka subscription admin dwara approve ho chuka hai.'
                  : isPending
                  ? 'Aapka subscription request admin approval ke liye pending hai.'
                  : 'Unlimited previews aur catalog limits ke liye Pro plan activate karein.'}
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-stone-100">
              <button
                onClick={openSubscriptionModal}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-black text-xs shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                <span>View Plans & Upgrade →</span>
              </button>
            </div>
          </div>
        </section>

        {/* Add Catalogue Modal / Form Drawer */}
        {isAddingCatalogue && (
          <section className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-blue-500/50 shadow-xl space-y-6 animate-fadeIn">
            <div className="flex items-center justify-between pb-4 border-b border-stone-200">
              <div>
                <h3 className="text-base sm:text-lg font-black text-stone-900">
                  Add PDF Catalogue / Product Sample with Details & Price
                </h3>
                <p className="text-xs text-stone-500">
                  This item will appear instantly on your public customer digital showroom page.
                </p>
              </div>
              <button
                onClick={() => setIsAddingCatalogue(false)}
                className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCatalogue} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Catalogue / Product Name *</label>
                  <input
                    type="text"
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="e.g. Royal Damask Wallpaper Vol. 4"
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2.5 text-stone-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">Size / Dimensions</label>
                  <input
                    type="text"
                    value={catSize}
                    onChange={(e) => setCatSize(e.target.value)}
                    placeholder="e.g. 10m x 0.53m / Roll"
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2.5 text-stone-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">Price</label>
                  <input
                    type="text"
                    value={catPrice}
                    onChange={(e) => setCatPrice(e.target.value)}
                    placeholder="e.g. ₹2,499 / Roll"
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2.5 text-stone-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">Catalogue Image / Thumbnail URL</label>
                <input
                  type="url"
                  value={catImageUrl}
                  onChange={(e) => setCatImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/... (leave blank for default wallpaper photo)"
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2.5 text-stone-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">Detailed Description & Specifications</label>
                <textarea
                  rows={3}
                  value={catDetails}
                  onChange={(e) => setCatDetails(e.target.value)}
                  placeholder="e.g. Premium washable vinyl wallpaper with embossed golden damask pattern. Suitable for living room accent walls."
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl p-3 text-stone-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsAddingCatalogue(false)}
                  className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploadingPdf}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-2"
                >
                  {isUploadingPdf ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Publishing...</span>
                    </>
                  ) : (
                    <span>Publish Catalogue to Showroom</span>
                  )}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Uploaded Catalogues Display Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg sm:text-xl font-black text-stone-900 tracking-tight">
                Your Published PDF Catalogues ({user?.catalogues?.length || 0})
              </h3>
              <p className="text-xs text-stone-500 font-semibold">
                These items are visible on your shareable public customer showroom link.
              </p>
            </div>
          </div>

          {!user?.catalogues || user.catalogues.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-stone-200 shadow-xs space-y-2">
              <FileText className="w-10 h-10 text-stone-300 mx-auto" />
              <h4 className="text-sm font-bold text-stone-800">No Catalogues Published Yet</h4>
              <p className="text-xs text-stone-500">
                Click "+ Add PDF Catalogue / Product" above to upload your first catalogue with name, size, and price.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {user.catalogues.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-3xl overflow-hidden border border-stone-200 shadow-md flex flex-col justify-between group"
                >
                  <div className="relative h-48 overflow-hidden bg-stone-100">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-3 right-3 bg-amber-500 text-stone-950 px-2.5 py-1 rounded-xl text-xs font-black shadow">
                      {item.price || 'Price on Request'}
                    </div>
                    {item.size && (
                      <div className="absolute bottom-3 left-3 bg-stone-900/80 backdrop-blur-xs text-white px-2.5 py-0.5 rounded-lg text-[11px] font-black">
                        Size: {item.size}
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex flex-col flex-1 justify-between space-y-3">
                    <div>
                      <h4 className="text-sm font-black text-stone-900">
                        {item.name}
                      </h4>
                      <p className="text-xs text-stone-600 line-clamp-2 mt-1 leading-relaxed">
                        {item.details || 'No additional details.'}
                      </p>
                    </div>
                    <div className="text-[11px] text-stone-400 font-mono">
                      Added: {new Date(item.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Exactly 5 Free Samples Section */}
        <section className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg sm:text-xl font-black text-stone-900 tracking-tight">
                5 Free Sample Products Collection
              </h3>
              <p className="text-xs text-stone-500 font-semibold">
                Aapke merchant dashboard par ye 5 default sample products available hain jo wall preview me use ho sakte hain.
              </p>
            </div>
            <span className="text-xs font-bold text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
              5 Samples Total
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {MATERIALS.slice(0, 5).map((sample, idx) => (
              <div
                key={sample.id}
                className="bg-white rounded-2xl overflow-hidden border border-stone-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div className="relative h-40 overflow-hidden bg-stone-100">
                  <img
                    src={sample.imageUrl}
                    alt={sample.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-2 left-2 bg-stone-900/80 backdrop-blur-xs text-white px-2 py-0.5 rounded-md text-[10px] font-black">
                    0{idx + 1}. {sample.category}
                  </div>
                  {sample.price && (
                    <div className="absolute bottom-2 right-2 bg-amber-500 text-stone-950 px-2 py-0.5 rounded-md text-[10px] font-black shadow">
                      {sample.price}
                    </div>
                  )}
                </div>
                <div className="p-3.5 flex flex-col flex-1 justify-between space-y-2">
                  <div>
                    <h4 className="text-xs font-black text-stone-900 line-clamp-1">
                      {sample.name}
                    </h4>
                    <p className="text-[11px] text-stone-500 line-clamp-2 mt-0.5">
                      {sample.description}
                    </p>
                  </div>
                  <button
                    onClick={onLaunchVisualizer}
                    className="w-full py-1.5 rounded-lg bg-stone-100 hover:bg-stone-900 hover:text-white text-stone-900 font-bold text-xs transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <span>Try in Preview</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Admin Panel Quick Access Footer */}
        {user?.email?.toLowerCase() === 'hy399035@gmail.com' && (
          <div className="pt-6 text-center border-t border-stone-200 mt-8">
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
      </main>
    </div>
  );
};
