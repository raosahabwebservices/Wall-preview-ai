import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { UserProfile, SubscriptionPlanId } from '../types';
import { signInWithGoogle as firebaseGoogleSignIn, signOutUser as firebaseSignOut } from '../lib/firebase';

export type AuthModalTab = 'login' | 'register' | 'complete-phone';

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  isLoading: boolean;
  isFullyRegistered: boolean;
  remainingFreePreviews: number;
  hasPreviewsLeft: boolean;
  isAuthModalOpen: boolean;
  authModalTab: AuthModalTab;
  authPromptMessage: string | null;
  isSubscriptionModalOpen: boolean;
  openAuthModal: (tab?: AuthModalTab, pendingAction?: () => void, promptMsg?: string) => void;
  closeAuthModal: () => void;
  openSubscriptionModal: () => void;
  closeSubscriptionModal: () => void;
  requireAuthForPreview: (onAuthorized: () => void, promptMsg?: string) => void;
  consumePreview: () => Promise<boolean>;
  activateSubscription: (planId: SubscriptionPlanId) => Promise<{ success: boolean; error?: string }>;
  updatePhone: (phone: string) => Promise<{ success: boolean; error?: string }>;
  login: (identifier: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (params: {
    name: string;
    phone: string;
    email: string;
    password: string;
    location?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  uploadPdf: () => Promise<{ success: boolean; error?: string }>;
  addCatalogue: (params: {
    name: string;
    details: string;
    size: string;
    price: string;
    imageUrl: string;
  }) => Promise<{ success: boolean; error?: string }>;
  updateShopProfile: (params: {
    shopName?: string;
    location?: string;
    shopLogoUrl?: string;
    profilePhotoUrl?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ success: boolean; needsPhone?: boolean; error?: string }>;
  forgotPassword: (identifier: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'wallpreview_auth_token';
const USER_KEY = 'wallpreview_auth_user';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem(USER_KEY);
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      return {
        ...parsed,
        previewsUsed: typeof parsed.previewsUsed === 'number' ? parsed.previewsUsed : 0,
        freePreviewsLimit: typeof parsed.freePreviewsLimit === 'number' ? parsed.freePreviewsLimit : 5,
        isSubscribed: Boolean(parsed.isSubscribed),
        subscriptionPlan: parsed.subscriptionPlan || 'free',
      };
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<AuthModalTab>('login');
  const [authPromptMessage, setAuthPromptMessage] = useState<string | null>(null);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState<boolean>(false);

  const pendingActionRef = useRef<(() => void) | null>(null);

  const isFullyRegistered = Boolean(
    user &&
    user.email &&
    user.email.includes('@') &&
    user.phone &&
    user.phone.replace(/\D/g, '').length === 10
  );

  const limit = user ? (user.freePreviewsLimit ?? 3) : 3;
  const used = user ? (user.previewsUsed ?? 0) : 0;
  const remainingFreePreviews = user
    ? Math.max(0, limit - used)
    : 0;

  const hasPreviewsLeft = Boolean(
    isFullyRegistered &&
    user &&
    (user.isSubscribed || remainingFreePreviews > 0)
  );

  const saveUserSession = (u: UserProfile, t?: string) => {
    setUser(u);
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    if (t) {
      setToken(t);
      localStorage.setItem(TOKEN_KEY, t);
    }
  };

  // Validate session on boot
  useEffect(() => {
    const verifySession = async () => {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      if (!storedToken) {
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch('/api/auth/me', {
          headers: {
            Authorization: `Bearer ${storedToken}`,
          },
        });

        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            saveUserSession(data.user);
          }
        } else {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          setUser(null);
          setToken(null);
        }
      } catch (err) {
        console.warn('Session verification deferred, using cached session:', err);
      } finally {
        setIsLoading(false);
      }
    };

    verifySession();
  }, []);

  const runPendingActionIfEligible = (loggedUser: UserProfile) => {
    setIsAuthModalOpen(false);
    setAuthPromptMessage(null);

    const isOverLimit = !loggedUser.isSubscribed && (loggedUser.previewsUsed ?? 0) >= (loggedUser.freePreviewsLimit ?? 3);
    if (isOverLimit) {
      pendingActionRef.current = null;
      setIsSubscriptionModalOpen(true);
      return;
    }

    if (pendingActionRef.current) {
      const fn = pendingActionRef.current;
      pendingActionRef.current = null;
      setTimeout(() => fn(), 50);
    }
  };

  const openAuthModal = (
    tab: AuthModalTab = 'login',
    pendingAction?: () => void,
    promptMsg?: string
  ) => {
    if (pendingAction) {
      pendingActionRef.current = pendingAction;
    }
    setAuthModalTab(tab);
    setAuthPromptMessage(
      promptMsg ||
      'Wall Preview dekhne ke liye pehle Login karein!'
    );
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    pendingActionRef.current = null;
    setAuthPromptMessage(null);
    setIsAuthModalOpen(false);
  };

  const openSubscriptionModal = () => {
    setIsSubscriptionModalOpen(true);
  };

  const closeSubscriptionModal = () => {
    setIsSubscriptionModalOpen(false);
  };

  /**
   * Gatekeeper for any Wall Preview click or step:
   * 1. Not logged in -> Opens Login modal first, then runs action after login.
   * 2. Used all free previews & not subscribed -> Opens Subscription Page.
   * 3. Otherwise -> Immediately executes `onAuthorized()`.
   */
  const requireAuthForPreview = (onAuthorized: () => void, promptMsg?: string) => {
    if (!user || !token) {
      openAuthModal(
        'login',
        onAuthorized,
        promptMsg || 'Wall Preview dekhne ke liye pehle Login karein.'
      );
      return;
    }

    const usedCount = user.previewsUsed ?? 0;
    const maxFree = user.freePreviewsLimit ?? 3;
    if (!user.isSubscribed && usedCount >= maxFree) {
      setIsSubscriptionModalOpen(true);
      return;
    }

    onAuthorized();
  };

  /**
   * Consumes 1 preview from the user's 3 Free Previews quota (or verifies active subscription)
   */
  const consumePreview = async (): Promise<boolean> => {
    const activeToken = token || localStorage.getItem(TOKEN_KEY);
    if (!user || !activeToken) {
      openAuthModal(
        'register',
        undefined,
        'Wall Preview generate karne ke liye pehle Gmail aur Mobile Number se Login ya Register karein!'
      );
      return false;
    }

    if (!user.email || !user.phone || user.phone.replace(/\D/g, '').length !== 10) {
      openAuthModal(
        'complete-phone',
        undefined,
        '3 Free Previews paane ke liye Gmail aur 10-digit Mobile Number dono register hona zaroori hai!'
      );
      return false;
    }

    // Immediate client check before API call
    if (!user.isSubscribed && (user.previewsUsed ?? 0) >= (user.freePreviewsLimit ?? 3)) {
      setIsSubscriptionModalOpen(true);
      return false;
    }

    try {
      const res = await fetch('/api/user/consume-preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
      });

      const data = await res.json();

      if (data.user) {
        saveUserSession(data.user);
      }

      if (!res.ok || !data.allowed) {
        if (data.reason === 'not_logged_in') {
          openAuthModal('login');
        } else if (data.reason === 'missing_phone_or_email') {
          openAuthModal('complete-phone');
        } else {
          setIsSubscriptionModalOpen(true);
        }
        return false;
      }

      return true;
    } catch (err) {
      console.error('Failed to consume preview:', err);
      // Fallback local increment if offline
      const nextUsed = (user.previewsUsed ?? 0) + 1;
      if (!user.isSubscribed && nextUsed > (user.freePreviewsLimit ?? 3)) {
        setIsSubscriptionModalOpen(true);
        return false;
      }
      const updated: UserProfile = {
        ...user,
        previewsUsed: nextUsed,
      };
      saveUserSession(updated);
      return true;
    }
  };

  /**
   * Activate Subscription Plan
   */
  const activateSubscription = async (
    planId: SubscriptionPlanId
  ): Promise<{ success: boolean; error?: string }> => {
    const activeToken = token || localStorage.getItem(TOKEN_KEY);
    if (!activeToken || !user) {
      return { success: false, error: 'Please login first.' };
    }

    try {
      const res = await fetch('/api/user/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify({ planId }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Subscription activation failed.' };
      }

      if (data.user) {
        saveUserSession(data.user);
      }
      setIsSubscriptionModalOpen(false);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Connection error.' };
    }
  };

  /**
   * Complete phone registration for Google users
   */
  const updatePhone = async (phone: string): Promise<{ success: boolean; error?: string }> => {
    const activeToken = token || localStorage.getItem(TOKEN_KEY);
    if (!activeToken) {
      return { success: false, error: 'Not authenticated.' };
    }

    try {
      const res = await fetch('/api/auth/update-phone', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify({ phone }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Could not update mobile number.' };
      }

      if (data.user) {
        saveUserSession(data.user);
        runPendingActionIfEligible(data.user);
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Server connection error.' };
    }
  };

  // Register with unique phone & email check
  const register = async (params: {
    name: string;
    phone: string;
    email: string;
    password: string;
    location?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        return {
          success: false,
          error: data.error || 'Registration failed. Please ensure your phone number and email are not already registered.',
        };
      }

      saveUserSession(data.user, data.token);
      runPendingActionIfEligible(data.user);

      return { success: true };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Server connection error. Please try again.',
      };
    }
  };

  const uploadPdf = async (): Promise<{ success: boolean; error?: string }> => {
    const activeToken = token || localStorage.getItem(TOKEN_KEY);
    if (!activeToken || !user) {
      return { success: false, error: 'Please login first.' };
    }
    try {
      const res = await fetch('/api/user/upload-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to upload PDF.' };
      }
      if (data.user) {
        saveUserSession(data.user);
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Connection error.' };
    }
  };

  const addCatalogue = async (params: {
    name: string;
    details: string;
    size: string;
    price: string;
    imageUrl: string;
  }): Promise<{ success: boolean; error?: string }> => {
    const activeToken = token || localStorage.getItem(TOKEN_KEY);
    if (!activeToken || !user) {
      return { success: false, error: 'Please login first.' };
    }
    try {
      const res = await fetch('/api/user/catalogue', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to add catalogue item.' };
      }
      if (data.user) {
        saveUserSession(data.user);
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Connection error.' };
    }
  };

  const updateShopProfile = async (params: {
    shopName?: string;
    location?: string;
    shopLogoUrl?: string;
    profilePhotoUrl?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    const activeToken = token || localStorage.getItem(TOKEN_KEY);
    if (!activeToken || !user) {
      return { success: false, error: 'Please login first.' };
    }
    try {
      const res = await fetch('/api/user/update-shop', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to update shop profile.' };
      }
      if (data.user) {
        saveUserSession(data.user);
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Connection error.' };
    }
  };

  // Login with Email or Phone Number
  const login = async (identifier: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        return {
          success: false,
          error: data.error || 'Login failed. Please enter the correct mobile number or email and password.',
        };
      }

      saveUserSession(data.user, data.token);
      runPendingActionIfEligible(data.user);

      return { success: true };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Server connection error. Please try again.',
      };
    }
  };

  // Google Sign-In with mandatory mobile number verification check
  const loginWithGoogle = async (): Promise<{ success: boolean; needsPhone?: boolean; error?: string }> => {
    try {
      const gUser = await firebaseGoogleSignIn();
      if (!gUser || !gUser.email) {
        return { success: false, error: 'Google sign-in was cancelled or failed.' };
      }

      const res = await fetch('/api/auth/google-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: gUser.email,
          name: gUser.displayName || 'Google User',
          googleUid: gUser.uid,
          phone: gUser.phoneNumber || '',
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        return {
          success: false,
          error: data.error || 'Failed to sync Google account.',
        };
      }

      saveUserSession(data.user, data.token);

      if (data.needsPhone || !data.user.phone || data.user.phone.length !== 10) {
        setAuthModalTab('complete-phone');
        setAuthPromptMessage('Google Gmail verify ho gaya! Ab 3 Free Wall Previews unlock karne ke liye apna 10-digit Mobile Number darj karein:');
        return { success: true, needsPhone: true };
      }

      runPendingActionIfEligible(data.user);
      return { success: true, needsPhone: false };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Google login failed.',
      };
    }
  };

  // Logout
  const logout = async () => {
    try {
      const currentToken = token || localStorage.getItem(TOKEN_KEY);
      if (currentToken) {
        fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${currentToken}`,
          },
        }).catch(() => {});
      }
      await firebaseSignOut();
    } catch {
      // ignore
    } finally {
      setUser(null);
      setToken(null);
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  };

  // Forgot Password
  const forgotPassword = async (
    identifier: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Password reset failed.' };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Connection error.' };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isFullyRegistered,
        remainingFreePreviews,
        hasPreviewsLeft,
        isAuthModalOpen,
        authModalTab,
        authPromptMessage,
        isSubscriptionModalOpen,
        openAuthModal,
        closeAuthModal,
        openSubscriptionModal,
        closeSubscriptionModal,
        requireAuthForPreview,
        consumePreview,
        activateSubscription,
        updatePhone,
        login,
        register,
        uploadPdf,
        addCatalogue,
        updateShopProfile,
        loginWithGoogle,
        forgotPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
