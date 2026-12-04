import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { SubscriptionPlanId } from '../types';
import {
  Crown,
  CheckCircle2,
  X,
  Zap,
  Lock,
  Phone,
  Mail,
  MessageCircle,
  Copy,
  Check,
  ExternalLink,
  PlusCircle,
  Clock
} from 'lucide-react';

const WHATSAPP_NUMBER_DISPLAY = '9034675743';
const WHATSAPP_NUMBER_INTL = '919034675743';

interface PlanOption {
  id: SubscriptionPlanId;
  name: string;
  hindiSubtitle: string;
  price: string;
  duration: string;
  badge?: string;
  popular?: boolean;
  previewsText: string;
  features: string[];
}

const SUBSCRIPTION_PLANS: PlanOption[] = [
  {
    id: 'starter',
    name: 'BASIC',
    hindiSubtitle: 'Small interior shops ke liye',
    price: '₹999',
    duration: '/ month',
    previewsText: '20 AI previews/month',
    features: [
      '50 products/samples',
      '20 AI previews/month',
      'Digital showroom',
      'Shop QR code',
      'WhatsApp enquiries',
    ],
  },
  {
    id: 'pro',
    name: 'PRO',
    hindiSubtitle: 'Growing interior shops ke liye',
    price: '₹1,999',
    duration: '/ month',
    badge: 'MOST POPULAR',
    popular: true,
    previewsText: '100 AI previews/month',
    features: [
      '150 products/samples',
      '100 AI previews/month',
      'Digital showroom + custom branding',
      'WhatsApp enquiries',
      'Customer leads dashboard',
      'Basic analytics',
    ],
  },
  {
    id: 'enterprise',
    name: 'ENTERPRISE',
    hindiSubtitle: 'Large showrooms, chains & manufacturers',
    price: '₹4,999',
    duration: '/ month',
    badge: 'BEST VALUE',
    previewsText: '500 AI previews/month',
    features: [
      'Multiple branches & staff accounts',
      'Large product catalogue (1,000+ products)',
      'Custom branding & white-label solution',
      '500 AI previews/month (Fair usage)',
      'Priority support & onboarding',
    ],
  },
];

const EXTRA_PREVIEWS = [
  { count: 20, price: '₹299' },
  { count: 50, price: '₹599' },
  { count: 100, price: '₹999' },
];

export const SubscriptionModal: React.FC = () => {
  const {
    user,
    isSubscriptionModalOpen,
    closeSubscriptionModal,
    remainingFreePreviews,
  } = useAuth();

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanId>('pro');
  const [copied, setCopied] = useState(false);

  if (!isSubscriptionModalOpen) return null;

  const activePlanObj = SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlan) || SUBSCRIPTION_PLANS[1];
  const isQuotaExhausted = !user?.isSubscribed && remainingFreePreviews <= 0;

  const buildWhatsAppUrl = (plan: PlanOption) => {
    const message = [
      `Hello! Mujhe *WallPreview AI Subscription* activate karni hai.`,
      ``,
      `*Selected Plan:* ${plan.name} (${plan.price}${plan.duration})`,
      `*Previews:* ${plan.previewsText}`,
      user?.name ? `*Name:* ${user.name}` : '',
      user?.phone ? `*Registered Mobile:* +91 ${user.phone}` : '',
      user?.email ? `*Registered Gmail:* ${user.email}` : '',
      ``,
      `Kripya mera yeh subscription plan activate kar dein.`,
    ]
      .filter(Boolean)
      .join('\n');

    return `https://wa.me/${WHATSAPP_NUMBER_INTL}?text=${encodeURIComponent(message)}`;
  };

  const buildExtraWhatsAppUrl = (count: number, price: string) => {
    const message = [
      `Hello! Mujhe *WallPreview AI Extra Previews* top-up kharidna hai.`,
      ``,
      `*Top-Up:* ${count} previews (${price})`,
      user?.name ? `*Name:* ${user.name}` : '',
      user?.phone ? `*Registered Mobile:* +91 ${user.phone}` : '',
      ``,
      `Kripya extra previews mere account me add kar dein.`,
    ]
      .filter(Boolean)
      .join('\n');

    return `https://wa.me/${WHATSAPP_NUMBER_INTL}?text=${encodeURIComponent(message)}`;
  };

  const handleCopyNumber = () => {
    navigator.clipboard?.writeText(WHATSAPP_NUMBER_DISPLAY).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-stone-950/85 backdrop-blur-md overflow-y-auto animate-fadeIn">
      <div
        className="bg-stone-900 text-stone-100 w-full max-w-4xl rounded-3xl shadow-2xl border border-amber-500/30 overflow-hidden my-auto max-h-[94vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Banner Header */}
        <div className="relative px-5 sm:px-8 py-5 sm:py-6 bg-gradient-to-r from-stone-950 via-amber-950/60 to-stone-950 border-b border-stone-800 flex items-start sm:items-center justify-between gap-4 shrink-0">
          <div className="space-y-1.5">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-black uppercase tracking-wider">
              {isQuotaExhausted ? (
                <>
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                  <span>3 / 3 Free Previews Used — Limit Reached</span>
                </>
              ) : (
                <>
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  <span>WallPreview AI — Subscription Plans</span>
                </>
              )}
            </div>

            <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight">
              {isQuotaExhausted
                ? 'Aapke 3 Free Wall Previews Poore Ho Gaye Hain!'
                : 'Upgrade to WallPreview AI Shop Plans'}
            </h2>

            <p className="text-xs sm:text-sm text-stone-300 max-w-2xl">
              Subscription lene ke liye apna plan chunein aur seedha{' '}
              <strong className="text-emerald-400 font-mono">+91 {WHATSAPP_NUMBER_DISPLAY}</strong> par WhatsApp karein.
            </p>
          </div>

          <button
            type="button"
            onClick={closeSubscriptionModal}
            className="w-9 h-9 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            aria-label="Close Subscription Page"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Scrollable Content */}
        <div className="p-5 sm:p-8 overflow-y-auto space-y-6">
          {/* Prominent WhatsApp Subscription Banner */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-950/90 via-stone-950 to-emerald-950/80 border-2 border-emerald-500/50 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center space-x-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-stone-950 flex items-center justify-center shadow-lg shadow-emerald-500/30 shrink-0">
                <MessageCircle className="w-6 h-6 fill-stone-950" />
              </div>
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400 block">
                  Official Subscription WhatsApp Number
                </span>
                <h3 className="text-lg sm:text-2xl font-black text-white tracking-tight font-mono">
                  Subscription ke liye <span className="text-amber-400">{WHATSAPP_NUMBER_DISPLAY}</span> par WhatsApp karein
                </h3>
                <p className="text-xs text-stone-300 mt-0.5">
                  Niche apna plan select karke WhatsApp button dabayein — aapka account turant activate kar diya jayega!
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={handleCopyNumber}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center space-x-1.5 px-3.5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-xs font-bold transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Copied {WHATSAPP_NUMBER_DISPLAY}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-amber-400" />
                    <span>Copy No: {WHATSAPP_NUMBER_DISPLAY}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* User Registered Account Status Strip */}
          {user && (
            <div className="p-3.5 sm:p-4 rounded-2xl bg-stone-950/90 border border-stone-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-3 sm:gap-5">
                <div className="flex items-center space-x-2">
                  <span className="text-stone-400">Account:</span>
                  <span className="font-bold text-white">{user.name}</span>
                </div>
                <div className="flex items-center space-x-1.5 text-stone-300">
                  <Mail className="w-3.5 h-3.5 text-amber-400" />
                  <span>{user.email}</span>
                </div>
                <div className="flex items-center space-x-1.5 text-stone-300 font-mono">
                  <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>+91 {user.phone}</span>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {user.subscriptionApprovalStatus === 'pending' ? (
                  <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 font-black animate-pulse flex items-center space-x-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Approval State: Pending Admin Review</span>
                  </span>
                ) : user.subscriptionApprovalStatus === 'approved' ? (
                  <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-black flex items-center space-x-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approval State: Approved ({user.subscriptionPlan.toUpperCase()})</span>
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full bg-red-500/20 border border-red-500/40 text-red-300 font-black">
                    Free Quota: {Math.min(user.previewsUsed || 0, 3)} / 3 Used
                  </span>
                )}
              </div>
            </div>
          )}

          {/* 2 Subscription Plan Cards (BASIC & PRO) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 max-w-3xl mx-auto">
            {SUBSCRIPTION_PLANS.map((plan) => {
              const isSelected = selectedPlan === plan.id;
              return (
                <div
                  key={plan.id}
                  onClick={() => setSelectedPlan(plan.id)}
                  className={`relative rounded-2xl p-6 transition-all cursor-pointer flex flex-col justify-between border-2 ${
                    isSelected
                      ? 'bg-gradient-to-b from-amber-500/15 via-stone-900 to-stone-950 border-amber-400 shadow-xl shadow-amber-500/10 scale-[1.01]'
                      : 'bg-stone-950/70 border-stone-800 hover:border-stone-700'
                  }`}
                >
                  {plan.badge && (
                    <div className="absolute -top-3 right-4 px-3 py-0.5 rounded-full bg-amber-400 text-stone-950 text-[10px] font-black tracking-wider uppercase shadow-md">
                      {plan.badge}
                    </div>
                  )}

                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg sm:text-xl font-black text-white tracking-wide">
                        {plan.name}
                      </h3>
                      <p className="text-xs text-stone-400 mt-0.5">{plan.hindiSubtitle}</p>
                    </div>

                    <div className="flex items-baseline space-x-1">
                      <span className="text-3xl sm:text-4xl font-black text-amber-400">
                        {plan.price}
                      </span>
                      <span className="text-xs font-semibold text-stone-400">
                        {plan.duration}
                      </span>
                    </div>

                    <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-lg bg-stone-800 text-amber-300 text-xs font-bold">
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      <span>{plan.previewsText}</span>
                    </div>

                    <ul className="space-y-2.5 pt-2 border-t border-stone-800/80">
                      {plan.features.map((feat, i) => (
                        <li key={i} className="flex items-start space-x-2 text-xs text-stone-300">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <a
                    href={buildWhatsAppUrl(plan)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPlan(plan.id);
                    }}
                    className={`mt-6 w-full py-3 px-4 rounded-xl font-black text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-center space-x-2 ${
                      isSelected
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-stone-950 shadow-md'
                        : 'bg-stone-800 text-stone-200 hover:bg-stone-700'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4 fill-stone-950" />
                    <span>WhatsApp {WHATSAPP_NUMBER_DISPLAY} for {plan.name}</span>
                  </a>
                </div>
              );
            })}
          </div>

          {/* Extra Previews Price Add-on Section */}
          <div className="p-5 sm:p-6 rounded-2xl bg-stone-950 border border-stone-800 space-y-4">
            <div className="flex items-center space-x-2">
              <PlusCircle className="w-5 h-5 text-amber-400" />
              <h4 className="text-sm sm:text-base font-black text-white uppercase tracking-wider">
                Extra Previews Price (Top-Up Packs)
              </h4>
            </div>
            <p className="text-xs text-stone-400">
              Need additional AI previews beyond your monthly quota? Top up instantly via WhatsApp:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {EXTRA_PREVIEWS.map((item, idx) => (
                <a
                  key={idx}
                  href={buildExtraWhatsAppUrl(item.count, item.price)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3.5 rounded-xl bg-stone-900 hover:bg-stone-850 border border-stone-800 hover:border-emerald-500/50 transition-all flex items-center justify-between group cursor-pointer"
                >
                  <div>
                    <span className="text-xs font-bold text-white block group-hover:text-amber-300">
                      {item.count} previews
                    </span>
                    <span className="text-base font-black text-amber-400">
                      {item.price}
                    </span>
                  </div>
                  <span className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-[11px] font-black group-hover:bg-emerald-500 group-hover:text-stone-950 transition-colors">
                    <MessageCircle className="w-3 h-3" />
                    <span>Buy</span>
                  </span>
                </a>
              ))}
            </div>
          </div>

          {/* Direct WhatsApp CTA Footer Box */}
          <div className="p-5 sm:p-6 rounded-2xl bg-stone-950 border border-stone-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <MessageCircle className="w-5 h-5 text-emerald-400" />
                <span className="text-sm sm:text-base font-black text-white">
                  Selected Plan: {activePlanObj.name} ({activePlanObj.price}{activePlanObj.duration})
                </span>
              </div>
              <p className="text-xs text-stone-400">
                WhatsApp Number:{' '}
                <strong className="text-emerald-400 font-mono text-sm">
                  +91 {WHATSAPP_NUMBER_DISPLAY}
                </strong>{' '}
                par message bhejkar apna subscription turant chalu karwayein.
              </p>
            </div>

            <a
              href={buildWhatsAppUrl(activePlanObj)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-6 py-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-emerald-400 to-emerald-500 hover:from-emerald-400 hover:to-emerald-300 text-stone-950 font-black text-xs sm:text-sm shadow-xl shadow-emerald-500/25 transition-all transform hover:scale-[1.02] cursor-pointer shrink-0 border border-emerald-300"
            >
              <MessageCircle className="w-5 h-5 mr-2 fill-stone-950" />
              <span>
                WhatsApp on {WHATSAPP_NUMBER_DISPLAY} for Subscription
              </span>
              <ExternalLink className="w-4 h-4 ml-2 stroke-[2.5]" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
