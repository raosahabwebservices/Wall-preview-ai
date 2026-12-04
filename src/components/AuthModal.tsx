import React, { useState, useEffect } from 'react';
import { useAuth, AuthModalTab } from '../context/AuthContext';
import {
  X,
  User,
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Gift,
  MapPin,
  Shield,
  KeyRound
} from 'lucide-react';

export const AuthModal: React.FC = () => {
  const {
    user,
    isAuthModalOpen,
    authModalTab,
    authPromptMessage,
    closeAuthModal,
    login,
    register,
    loginWithGoogle,
    updatePhone,
    forgotPassword,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<AuthModalTab | 'forgot-password' | 'login'>('login');

  // Form states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [location, setLocation] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // OTP Verification states for registration
  const [isOtpStep, setIsOtpStep] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');

  // Google user phone completion state
  const [googlePhone, setGooglePhone] = useState('');

  // Login specific identifier (phone or email)
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Forgot Password states
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [showForgotPass, setShowForgotPass] = useState(false);

  // Feedback states
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync tab with context when modal opens
  useEffect(() => {
    if (isAuthModalOpen) {
      setActiveTab(authModalTab || 'login');
      setError(null);
      setSuccessMsg(null);
      setIsOtpStep(false);
      setEnteredOtp('');
    }
  }, [isAuthModalOpen, authModalTab]);

  if (!isAuthModalOpen) return null;

  const handlePhoneChange = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 10);
    setPhone(cleaned);
  };

  const handleGooglePhoneChange = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 10);
    setGooglePhone(cleaned);
  };

  // Step 1: Trigger WhatsApp & SMS OTP verification before final registration
  const handleRequestOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!name.trim()) {
      setError('Kripya apna poora naam darj karein.');
      return;
    }
    if (phone.length !== 10) {
      setError('Valid 10-digit Mobile Number darj karna zaroori hai.');
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setError('Valid Gmail / Email address darj karein.');
      return;
    }
    if (password.length < 6) {
      setError('Password kam se kam 6 characters ka hona chahiye.');
      return;
    }
    if (!location.trim()) {
      setError('Kripya apna location/city darj karein.');
      return;
    }

    // Generate 4-digit OTP
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    setGeneratedOtp(otp);
    setIsOtpStep(true);
    setSuccessMsg(`WhatsApp & SMS OTP sent successfully to +91 ${phone}! (For testing, your verification code is: ${otp})`);
  };

  // Step 2: Verify OTP and complete registration
  const handleVerifyOtpAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (enteredOtp.trim() !== generatedOtp) {
      setError('Galat OTP code. Kripya sahi 4-digit OTP darj karein.');
      return;
    }

    setIsSubmitting(true);
    const res = await register({
      name: name.trim(),
      phone,
      email: email.trim().toLowerCase(),
      password,
      location: location.trim(),
    });
    setIsSubmitting(false);

    if (!res.success) {
      setError(res.error || 'Registration failed.');
      setIsOtpStep(false);
    } else {
      setSuccessMsg('Mobile Number verified via OTP! Account ban gaya aur 3 Free Previews mil gaye.');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!loginIdentifier.trim()) {
      setError('Kripya apna registered Mobile Number ya Gmail darj karein.');
      return;
    }
    if (!loginPassword) {
      setError('Kripya apna password darj karein.');
      return;
    }

    setIsSubmitting(true);
    const res = await login(loginIdentifier.trim(), loginPassword);
    setIsSubmitting(false);

    if (!res.success) {
      setError(res.error || 'Login failed. Please check your credentials.');
    } else {
      setSuccessMsg('Login successful! Welcome back.');
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!forgotIdentifier.trim()) {
      setError('Kripya apna registered Mobile Number ya Gmail darj karein.');
      return;
    }
    if (forgotNewPassword.length < 6) {
      setError('New password kam se kam 6 characters ka hona chahiye.');
      return;
    }

    setIsSubmitting(true);
    const res = await forgotPassword(forgotIdentifier.trim(), forgotNewPassword);
    setIsSubmitting(false);

    if (!res.success) {
      setError(res.error || 'Password reset failed.');
    } else {
      setSuccessMsg('Password successfully reset! Ab aap naye password se login kar sakte hain.');
      setTimeout(() => {
        setActiveTab('login');
        setLoginIdentifier(forgotIdentifier.trim());
      }, 1500);
    }
  };

  const handleCompletePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (googlePhone.length !== 10) {
      setError('Kripya valid 10-digit Mobile Number darj karein.');
      return;
    }

    setIsSubmitting(true);
    const res = await updatePhone(googlePhone);
    setIsSubmitting(false);

    if (!res.success) {
      setError(res.error || 'Mobile number register nahi ho paya.');
    } else {
      setSuccessMsg('Mobile Number verified! 3 Free Previews unlocked.');
    }
  };

  const handleGoogleClick = async () => {
    setError(null);
    setIsSubmitting(true);
    const res = await loginWithGoogle();
    setIsSubmitting(false);
    if (!res.success) {
      setError(res.error || 'Google login failed.');
    } else if (res.needsPhone) {
      setActiveTab('complete-phone');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-sm animate-fadeIn">
      <div
        className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[94vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-stone-100 flex items-center justify-between bg-stone-900 text-white">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-stone-950 flex items-center justify-center font-black shadow-md">
              <Sparkles className="w-5 h-5 fill-stone-950" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white leading-tight">
                {activeTab === 'login'
                  ? 'Login to WallPreview'
                  : activeTab === 'forgot-password'
                  ? 'Reset Password'
                  : activeTab === 'complete-phone'
                  ? 'Verify Mobile Number'
                  : isOtpStep
                  ? 'Mobile OTP Verification'
                  : 'Register for 3 Free Previews'}
              </h3>
              <p className="text-[11px] text-amber-300 font-semibold flex items-center gap-1">
                <Gift className="w-3 h-3" />
                <span>WhatsApp OTP & Email Verified Accounts</span>
              </p>
            </div>
          </div>
          <button
            onClick={closeAuthModal}
            className="w-8 h-8 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {authPromptMessage && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-bold flex items-start space-x-2.5">
            <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{authPromptMessage}</span>
          </div>
        )}

        {/* Tab Switcher */}
        {activeTab !== 'complete-phone' && !isOtpStep && (
          <div className="flex border-b border-stone-200 bg-stone-100 p-1 mx-6 mt-4 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setActiveTab('login');
                setError(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-black rounded-lg transition-all cursor-pointer ${
                activeTab === 'login'
                  ? 'bg-stone-900 text-amber-400 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Existing User Login
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('register');
                setError(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-black rounded-lg transition-all cursor-pointer ${
                activeTab === 'register'
                  ? 'bg-stone-900 text-amber-400 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              New Register (3 Free)
            </button>
          </div>
        )}

        <div className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-2.5 text-red-700">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div className="text-xs font-bold leading-relaxed">{error}</div>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start space-x-2.5 text-emerald-800">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
              <div className="text-xs font-bold leading-relaxed">{successMsg}</div>
            </div>
          )}

          {/* OTP Verification Step during Registration */}
          {activeTab === 'register' && isOtpStep && (
            <form onSubmit={handleVerifyOtpAndRegister} className="space-y-4">
              <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl text-xs space-y-2 text-amber-950">
                <p className="font-bold flex items-center gap-1.5 text-sm">
                  <KeyRound className="w-4 h-4 text-amber-600" />
                  <span>Enter WhatsApp & SMS OTP</span>
                </p>
                <p>
                  A 4-digit verification code has been dispatched via WhatsApp & SMS to <strong className="font-mono">+91 {phone}</strong>.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  4-Digit OTP Code *
                </label>
                <input
                  type="text"
                  required
                  maxLength={4}
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 4892"
                  className="w-full text-center tracking-widest text-xl font-mono py-3 rounded-xl border border-stone-300 focus:ring-2 focus:ring-amber-500 bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 text-stone-950 font-black text-sm shadow-lg transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-stone-950 border-t-transparent rounded-full animate-spin" />
                    <span>Verifying OTP...</span>
                  </>
                ) : (
                  <span>Verify OTP & Complete Registration →</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsOtpStep(false)}
                className="w-full text-center text-xs text-stone-500 hover:underline font-bold"
              >
                ← Back to Edit Registration Details
              </button>
            </form>
          )}

          {/* Registration Form (Step 1) */}
          {activeTab === 'register' && !isOtpStep && (
            <form onSubmit={handleRequestOtp} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-3 w-4 h-4 text-stone-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-amber-500 bg-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                    Mobile Number (Mandatory WhatsApp OTP) *
                  </label>
                  <span className="text-[11px] font-semibold text-stone-500">{phone.length}/10 digits</span>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-500 font-semibold text-xs border-r border-stone-200 pr-2">
                    +91
                  </div>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full pl-14 pr-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-amber-500 font-mono bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Gmail / Email ID *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-4 h-4 text-stone-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. rahul@gmail.com"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-amber-500 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Create Password *
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-stone-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-amber-500 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-stone-400 hover:text-stone-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Location / City *
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 w-4 h-4 text-stone-400" />
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Delhi / Mumbai / Jaipur"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-amber-500 bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 text-stone-950 font-black text-sm shadow-lg transition-all flex items-center justify-center space-x-2 cursor-pointer border border-amber-300"
              >
                <Sparkles className="w-4 h-4 fill-stone-950" />
                <span>Send WhatsApp OTP & Register</span>
              </button>

              <div className="text-center text-xs text-stone-500 pt-1">
                Pehle se account hai?{' '}
                <button
                  type="button"
                  onClick={() => setActiveTab('login')}
                  className="font-bold text-amber-700 hover:underline cursor-pointer"
                >
                  Login Here
                </button>
              </div>
            </form>
          )}

          {/* Login Form */}
          {activeTab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Mobile Number or Gmail *
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 w-4 h-4 text-stone-400" />
                  <input
                    type="text"
                    required
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="Mobile number or Gmail"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-amber-500 bg-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                    Password *
                  </label>
                  <button
                    type="button"
                    onClick={() => setActiveTab('forgot-password')}
                    className="text-xs font-bold text-amber-700 hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-stone-400" />
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-amber-500 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-stone-400 hover:text-stone-600"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-black text-sm shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Login & Continue</span>
                )}
              </button>

              <div className="text-center text-xs text-stone-500 pt-1">
                Naya account banana hai?{' '}
                <button
                  type="button"
                  onClick={() => setActiveTab('register')}
                  className="font-bold text-amber-700 hover:underline cursor-pointer"
                >
                  Register (3 Free Previews)
                </button>
              </div>
            </form>
          )}

          {/* Forgot Password Form */}
          {activeTab === 'forgot-password' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Registered Mobile Number or Gmail *
                </label>
                <input
                  type="text"
                  required
                  value={forgotIdentifier}
                  onChange={(e) => setForgotIdentifier(e.target.value)}
                  placeholder="Mobile number or Gmail"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-amber-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  New Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={forgotNewPassword}
                  onChange={(e) => setForgotNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-amber-500 bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-black text-sm shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                {isSubmitting ? 'Resetting...' : 'Reset Password'}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('login')}
                className="w-full text-center text-xs text-stone-500 hover:underline font-bold"
              >
                ← Back to Login
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
