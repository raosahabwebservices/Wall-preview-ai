import React, { useState } from 'react';
import { Step } from '../types';
import {
  Sparkles,
  RotateCcw,
  User,
  LogIn,
  LogOut,
  ChevronDown,
  Phone,
  Mail,
  Crown,
  Zap,
  Lock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  currentStep: Step;
  onGoHome: () => void;
  onReset: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentStep, onGoHome, onReset }) => {
  const {
    user,
    remainingFreePreviews,
    openAuthModal,
    openSubscriptionModal,
    logout,
  } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        <button
          onClick={onGoHome}
          className="flex items-center space-x-2 text-left group focus:outline-none cursor-pointer shrink-0"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-stone-900 flex items-center justify-center text-white font-bold shadow-sm transition-transform group-hover:scale-105">
            <Sparkles className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <span className="text-base sm:text-lg font-bold tracking-tight text-stone-900 block leading-none">
              WallPreview
            </span>
            <span className="text-[10px] sm:text-xs text-stone-500 font-medium tracking-wide hidden xs:block">
              See It On Your Wall Before You Buy
            </span>
          </div>
        </button>

        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Preview Quota & Subscription Status Pill */}
          {user ? (
            <button
              type="button"
              onClick={openSubscriptionModal}
              className={`inline-flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-black transition-all cursor-pointer border shadow-2xs ${
                user.isSubscribed
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                  : remainingFreePreviews > 0
                  ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                  : 'bg-red-50 border-red-300 text-red-700 hover:bg-red-100 animate-pulse'
              }`}
              title="Click to view Subscription Plans"
            >
              {user.isSubscribed ? (
                <>
                  <Crown className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    {user.subscriptionPlan === 'starter'
                      ? `${remainingFreePreviews} Previews Left`
                      : 'Pro Unlimited'}
                  </span>
                </>
              ) : remainingFreePreviews > 0 ? (
                <>
                  <Zap className="w-3.5 h-3.5 text-amber-600 shrink-0 fill-amber-500" />
                  <span>{remainingFreePreviews} / 3 Free Previews</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  <span>0/3 Left • Subscribe</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('register')}
              className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold hover:bg-amber-100 transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
              <span>Register for 3 Free Previews</span>
            </button>
          )}

          {currentStep !== 'home' && (
            <button
              onClick={onReset}
              className="inline-flex items-center space-x-1 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors cursor-pointer"
              title="Start Over"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Start Over</span>
            </button>
          )}

          {/* User Authentication Badge / Button */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="flex items-center space-x-2 px-2.5 sm:px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 transition-colors text-stone-800 text-xs font-semibold cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-stone-900 text-amber-400 flex items-center justify-center font-bold text-xs shadow-xs">
                  {user.name ? user.name.charAt(0).toUpperCase() : <User className="w-3.5 h-3.5" />}
                </div>
                <div className="text-left hidden sm:block">
                  <span className="block truncate max-w-[110px] font-bold text-stone-900 leading-tight">
                    {user.name || 'Account'}
                  </span>
                  <span className="block text-[10px] text-stone-500 leading-none">
                    {user.phone ? `+91 ${user.phone}` : user.email}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
              </button>

              {/* User Dropdown */}
              {isDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-68 bg-white rounded-2xl shadow-xl border border-stone-200 py-3 px-4 z-50 animate-fadeIn space-y-2.5">
                    <div className="pb-2.5 border-b border-stone-100">
                      <p className="text-xs font-bold text-stone-900 truncate">
                        {user.name} {user.location && <span className="text-[11px] text-stone-500 font-normal">({user.location})</span>}
                      </p>
                      {user.phone && (
                        <p className="text-[11px] text-stone-600 flex items-center space-x-1.5 mt-1 font-mono">
                          <Phone className="w-3 h-3 text-emerald-600" />
                          <span>+91 {user.phone}</span>
                        </p>
                      )}
                      {user.email && (
                        <p className="text-[11px] text-stone-600 flex items-center space-x-1.5 mt-0.5 truncate">
                          <Mail className="w-3 h-3 text-amber-600" />
                          <span className="truncate">{user.email}</span>
                        </p>
                      )}
                    </div>

                    {/* Quota & Approval Info in Dropdown */}
                    <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/80 text-xs space-y-2">
                      <div className="flex items-center justify-between font-bold text-stone-800">
                        <span>Free Previews Used:</span>
                        <span className="text-amber-700 font-mono">
                          {user.previewsUsed || 0} used
                        </span>
                      </div>
                      <div className="flex items-center justify-between font-bold text-stone-800">
                        <span>PDFs Uploaded:</span>
                        <span className="text-emerald-700 font-mono">
                          {user.pdfsUploaded || 0} PDFs
                        </span>
                      </div>

                      {user.subscriptionApprovalStatus && user.subscriptionApprovalStatus !== 'none' && (
                        <div className="flex items-center justify-between pt-1 border-t border-stone-200">
                          <span className="text-stone-600 font-semibold">Approval State:</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              user.subscriptionApprovalStatus === 'approved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800 animate-pulse'
                            }`}
                          >
                            {user.subscriptionApprovalStatus}
                          </span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setIsDropdownOpen(false);
                          openSubscriptionModal();
                        }}
                        className="w-full py-1.5 px-3 rounded-lg bg-gradient-to-r from-amber-500 to-amber-400 text-stone-950 font-black text-[11px] flex items-center justify-center space-x-1.5 shadow-2xs cursor-pointer"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        <span>
                          {user.isSubscribed ? 'Manage Subscription Plan' : user.subscriptionApprovalStatus === 'pending' ? 'Pending Approval (View)' : 'Upgrade to Pro Plan'}
                        </span>
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        setIsDropdownOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center space-x-2 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Log Out (Account se bahar niklein)</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <button
              onClick={() => openAuthModal('register')}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-amber-400" />
              <span>Login / Register</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
