import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { SubscriptionPlanId, CatalogueItem } from '../types.ts';

export const FREE_PREVIEWS_LIMIT = 5;

export interface StoredUser {
  uid: string;
  name: string;
  shopName?: string;
  shopLogoUrl?: string;
  profilePhotoUrl?: string;
  email: string; // normalized lowercase
  phone: string; // normalized 10 digits
  location: string;
  passwordHash: string;
  salt: string;
  previewsUsed: number;
  freePreviewsLimit: number;
  isSubscribed: boolean;
  subscriptionPlan: SubscriptionPlanId;
  subscriptionApprovalStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  pdfsUploaded: number;
  catalogues?: CatalogueItem[];
  createdAt: number;
}

export interface SanitizedUser {
  uid: string;
  name: string;
  shopName?: string;
  shopLogoUrl?: string;
  profilePhotoUrl?: string;
  email: string;
  phone: string;
  location: string;
  previewsUsed: number;
  freePreviewsLimit: number;
  isSubscribed: boolean;
  subscriptionPlan: SubscriptionPlanId;
  subscriptionApprovalStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  pdfsUploaded: number;
  catalogues?: CatalogueItem[];
  createdAt: number;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');

// In-memory cache for fast lookups
let usersCache: StoredUser[] = [];
let sessionsCache: Record<string, string> = {}; // token -> uid

function toSanitizedUser(user: StoredUser): SanitizedUser {
  const hasBothGmailAndPhone = Boolean(user.email && user.phone && user.phone.length === 10);
  const isApprovedSub = user.isSubscribed && user.subscriptionApprovalStatus === 'approved';
  const limit = isApprovedSub
    ? (user.subscriptionPlan === 'starter' ? 30 : 999999)
    : (hasBothGmailAndPhone ? (user.freePreviewsLimit ?? FREE_PREVIEWS_LIMIT) : 0);

  return {
    uid: user.uid,
    name: user.name,
    shopName: user.shopName || '',
    shopLogoUrl: user.shopLogoUrl || '',
    profilePhotoUrl: user.profilePhotoUrl || '',
    email: user.email,
    phone: user.phone || '',
    location: user.location || '',
    previewsUsed: typeof user.previewsUsed === 'number' ? user.previewsUsed : 0,
    freePreviewsLimit: limit,
    isSubscribed: isApprovedSub,
    subscriptionPlan: user.subscriptionPlan || 'free',
    subscriptionApprovalStatus: user.subscriptionApprovalStatus || (user.isSubscribed ? 'approved' : (user.subscriptionPlan && user.subscriptionPlan !== 'free' ? 'pending' : 'none')),
    pdfsUploaded: typeof user.pdfsUploaded === 'number' ? user.pdfsUploaded : 0,
    catalogues: Array.isArray(user.catalogues) ? user.catalogues : [],
    createdAt: user.createdAt || Date.now(),
  };
}

// Ensure data directory and files exist
function initStorage() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(USERS_FILE)) {
      const raw = fs.readFileSync(USERS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      usersCache = Array.isArray(parsed)
        ? parsed.map((u: any) => ({
            ...u,
            location: u.location || '',
            previewsUsed: typeof u.previewsUsed === 'number' ? u.previewsUsed : 0,
            freePreviewsLimit: typeof u.freePreviewsLimit === 'number' ? u.freePreviewsLimit : FREE_PREVIEWS_LIMIT,
            isSubscribed: Boolean(u.isSubscribed),
            subscriptionPlan: u.subscriptionPlan || 'free',
            subscriptionApprovalStatus: u.subscriptionApprovalStatus || (u.isSubscribed ? 'approved' : 'none'),
            pdfsUploaded: typeof u.pdfsUploaded === 'number' ? u.pdfsUploaded : 0,
          }))
        : [];
    } else {
      fs.writeFileSync(USERS_FILE, JSON.stringify([], null, 2));
      usersCache = [];
    }
    if (fs.existsSync(SESSIONS_FILE)) {
      const raw = fs.readFileSync(SESSIONS_FILE, 'utf-8');
      sessionsCache = JSON.parse(raw);
    } else {
      fs.writeFileSync(SESSIONS_FILE, JSON.stringify({}, null, 2));
      sessionsCache = {};
    }
  } catch (err) {
    console.error('Failed to initialize auth storage:', err);
    usersCache = [];
    sessionsCache = {};
  }
}

function persistUsers() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(USERS_FILE, JSON.stringify(usersCache, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist users:', err);
  }
}

function persistSessions() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessionsCache, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist sessions:', err);
  }
}

// Initialize on startup
initStorage();

/**
 * Normalizes phone number to standard 10 digits (India standard mobile format)
 * Handles "+91", "0", spaces, hyphens
 */
export function normalizePhone(phone: string): string {
  if (!phone) return '';
  let cleaned = phone.replace(/[\s\-\(\)\.]/g, '');
  if (cleaned.startsWith('+91')) {
    cleaned = cleaned.substring(3);
  } else if (cleaned.startsWith('91') && cleaned.length === 12) {
    cleaned = cleaned.substring(2);
  } else if (cleaned.startsWith('0') && cleaned.length === 11) {
    cleaned = cleaned.substring(1);
  }
  return cleaned;
}

/**
 * Normalizes email address
 */
export function normalizeEmail(email: string): string {
  if (!email) return '';
  return email.trim().toLowerCase();
}

/**
 * Cryptographic password hash with salt
 */
function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}

/**
 * Register a new user with strict uniqueness & mandatory Gmail + Mobile checks:
 * 1. Mobile number MUST be 10 digits and unique (cannot be registered twice)
 * 2. Gmail / Email MUST be provided and unique (cannot be registered twice)
 * 3. Grants exactly 3 Free Previews upon registering both Gmail and Mobile Number
 */
export function registerUser(params: {
  name: string;
  shopName?: string;
  shopLogoUrl?: string;
  profilePhotoUrl?: string;
  phone: string;
  email: string;
  password: string;
  location?: string;
}): { success: boolean; user?: SanitizedUser; token?: string; error?: string } {
  const { name, shopName, shopLogoUrl, profilePhotoUrl, phone, email, password, location } = params;

  const trimmedName = (name || '').trim();
  if (!trimmedName || trimmedName.length < 2) {
    return { success: false, error: 'Kripya apna poora naam darj karein (minimum 2 characters).' };
  }

  const cleanPhone = normalizePhone(phone);
  if (!cleanPhone || cleanPhone.length !== 10 || !/^\d{10}$/.test(cleanPhone)) {
    return { success: false, error: '5 Free Previews paane ke liye valid 10-digit Mobile Number darj karna zaroori hai.' };
  }

  const cleanEmail = normalizeEmail(email);
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!cleanEmail || !emailRegex.test(cleanEmail)) {
    return { success: false, error: '5 Free Previews paane ke liye valid Gmail / Email ID darj karna zaroori hai.' };
  }

  if (!password || password.length < 6) {
    return { success: false, error: 'Password kam se kam 6 characters ka hona chahiye.' };
  }

  // Strict Uniqueness Check for Mobile Number
  const existingPhoneUser = usersCache.find((u) => u.phone === cleanPhone);
  if (existingPhoneUser) {
    return {
      success: false,
      error: `Yeh mobile number (${cleanPhone}) pehle se registered hai. Kripya Sign In karein.`,
    };
  }

  // Strict Uniqueness Check for Email / Gmail
  const existingEmailUser = usersCache.find((u) => u.email === cleanEmail);
  if (existingEmailUser) {
    return {
      success: false,
      error: `Yeh Gmail/Email (${cleanEmail}) pehle se registered hai. Kripya Sign In karein.`,
    };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  const uid = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

  const newUser: StoredUser = {
    uid,
    name: trimmedName,
    shopName: (shopName || '').trim(),
    shopLogoUrl: shopLogoUrl || '',
    profilePhotoUrl: profilePhotoUrl || '',
    email: cleanEmail,
    phone: cleanPhone,
    location: (location || '').trim(),
    passwordHash,
    salt,
    previewsUsed: 0,
    freePreviewsLimit: FREE_PREVIEWS_LIMIT,
    isSubscribed: false,
    subscriptionPlan: 'free',
    pdfsUploaded: 0,
    createdAt: Date.now(),
  };

  usersCache.push(newUser);
  persistUsers();

  const token = crypto.randomBytes(32).toString('hex');
  sessionsCache[token] = uid;
  persistSessions();

  const sanitized = toSanitizedUser(newUser);

  console.log(`[AUTH] User registered with 3 Free Previews: ${sanitized.name} (Phone: ${sanitized.phone}, Email: ${sanitized.email})`);

  return {
    success: true,
    user: sanitized,
    token,
  };
}

/**
 * Login user using Email OR Mobile Number + Password
 */
export function loginUser(params: {
  identifier: string;
  password: string;
}): { success: boolean; user?: SanitizedUser; token?: string; error?: string } {
  const { identifier, password } = params;

  if (!identifier || !identifier.trim()) {
    return { success: false, error: 'Kripya apna registered Mobile Number ya Gmail darj karein.' };
  }
  if (!password) {
    return { success: false, error: 'Kripya apna password darj karein.' };
  }

  const rawIdent = identifier.trim();
  const cleanPhone = normalizePhone(rawIdent);
  const cleanEmail = normalizeEmail(rawIdent);

  const user = usersCache.find(
    (u) =>
      u.email === cleanEmail ||
      (cleanPhone.length === 10 && u.phone === cleanPhone)
  );

  if (!user) {
    return {
      success: false,
      error: 'Account nahi mila. Kripya pehle Gmail aur Mobile Number ke sath Sign Up (Register) karein.',
    };
  }

  const testHash = hashPassword(password, user.salt);
  if (testHash !== user.passwordHash) {
    return {
      success: false,
      error: 'Galat password. Kripya sahi password darj karein.',
    };
  }

  const token = crypto.randomBytes(32).toString('hex');
  sessionsCache[token] = user.uid;
  persistSessions();

  const sanitized = toSanitizedUser(user);

  console.log(`[AUTH] User logged in: ${sanitized.name} (${sanitized.phone}, Previews: ${sanitized.previewsUsed}/${sanitized.freePreviewsLimit})`);

  return {
    success: true,
    user: sanitized,
    token,
  };
}

/**
 * Verify session token and retrieve user
 */
export function getUserByToken(token: string): SanitizedUser | null {
  if (!token) return null;
  const uid = sessionsCache[token];
  if (!uid) return null;

  const user = usersCache.find((u) => u.uid === uid);
  if (!user) return null;

  return toSanitizedUser(user);
}

/**
 * Invalidate session token on logout
 */
export function logoutToken(token: string): boolean {
  if (token && sessionsCache[token]) {
    delete sessionsCache[token];
    persistSessions();
    return true;
  }
  return false;
}

/**
 * Handle Google Login / Sync user
 */
export function syncGoogleUser(params: {
  email: string;
  name: string;
  googleUid: string;
  phone?: string;
}): { success: boolean; user?: SanitizedUser; token?: string; needsPhone?: boolean; error?: string } {
  const cleanEmail = normalizeEmail(params.email);
  if (!cleanEmail) {
    return { success: false, error: 'Invalid Google email' };
  }

  let user = usersCache.find((u) => u.email === cleanEmail);
  const cleanPhone = params.phone ? normalizePhone(params.phone) : '';

  if (user) {
    if (cleanPhone && cleanPhone.length === 10 && !user.phone) {
      const existingPhone = usersCache.find((u) => u.phone === cleanPhone && u.uid !== user!.uid);
      if (existingPhone) {
        return {
          success: false,
          error: `Yeh mobile number (${cleanPhone}) kisi aur account me pehle se registered hai.`,
        };
      }
      user.phone = cleanPhone;
      persistUsers();
    }

    const token = crypto.randomBytes(32).toString('hex');
    sessionsCache[token] = user.uid;
    persistSessions();

    return {
      success: true,
      user: toSanitizedUser(user),
      token,
      needsPhone: !user.phone || user.phone.length !== 10,
    };
  }

  if (cleanPhone && cleanPhone.length === 10) {
    const existingPhone = usersCache.find((u) => u.phone === cleanPhone);
    if (existingPhone) {
      return {
        success: false,
        error: `Yeh mobile number (${cleanPhone}) pehle se kisi aur account ke sath registered hai.`,
      };
    }
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const dummyPassword = crypto.randomBytes(24).toString('hex');
  const passwordHash = hashPassword(dummyPassword, salt);
  const uid = `usr_g_${params.googleUid || Date.now()}`;

  const newUser: StoredUser = {
    uid,
    name: params.name || 'Google User',
    email: cleanEmail,
    phone: cleanPhone.length === 10 ? cleanPhone : '',
    location: '',
    passwordHash,
    salt,
    previewsUsed: 0,
    freePreviewsLimit: FREE_PREVIEWS_LIMIT,
    isSubscribed: false,
    subscriptionPlan: 'free',
    pdfsUploaded: 0,
    createdAt: Date.now(),
  };

  usersCache.push(newUser);
  persistUsers();

  const token = crypto.randomBytes(32).toString('hex');
  sessionsCache[token] = uid;
  persistSessions();

  return {
    success: true,
    user: toSanitizedUser(newUser),
    token,
    needsPhone: !newUser.phone || newUser.phone.length !== 10,
  };
}

/**
 * Complete profile by attaching a mandatory 10-digit unique mobile number
 */
export function updateUserPhoneByToken(
  token: string,
  phone: string
): { success: boolean; user?: SanitizedUser; error?: string } {
  const uid = sessionsCache[token];
  if (!uid) {
    return { success: false, error: 'Session expired. Please login again.' };
  }

  const user = usersCache.find((u) => u.uid === uid);
  if (!user) {
    return { success: false, error: 'User not found.' };
  }

  const cleanPhone = normalizePhone(phone);
  if (!cleanPhone || cleanPhone.length !== 10 || !/^\d{10}$/.test(cleanPhone)) {
    return { success: false, error: 'Kripya valid 10-digit Mobile Number darj karein.' };
  }

  const existingPhone = usersCache.find((u) => u.phone === cleanPhone && u.uid !== user.uid);
  if (existingPhone) {
    return {
      success: false,
      error: `Yeh mobile number (${cleanPhone}) pehle se registered hai. Har mobile number par sirf 1 baar 3 free previews milte hain.`,
    };
  }

  user.phone = cleanPhone;
  if (!user.freePreviewsLimit) {
    user.freePreviewsLimit = FREE_PREVIEWS_LIMIT;
  }
  persistUsers();

  return {
    success: true,
    user: toSanitizedUser(user),
  };
}

/**
 * Consume 1 wall preview for the authenticated user.
 * Enforces:
 * 1. User must have both Gmail/email AND 10-digit mobile number registered.
 * 2. Free users get strictly 3 previews (`FREE_PREVIEWS_LIMIT = 3`).
 * 3. After 3 previews, returns `limitReached: true` to trigger the Subscription Page.
 */
export function consumeUserPreviewByToken(token: string): {
  success: boolean;
  allowed: boolean;
  reason?: 'not_logged_in' | 'missing_phone_or_email' | 'limit_reached';
  error?: string;
  user?: SanitizedUser;
} {
  if (!token) {
    return {
      success: false,
      allowed: false,
      reason: 'not_logged_in',
      error: 'Wall preview dekhne ke liye pehle Login ya Register karein.',
    };
  }

  const uid = sessionsCache[token];
  const user = uid ? usersCache.find((u) => u.uid === uid) : undefined;
  if (!user) {
    return {
      success: false,
      allowed: false,
      reason: 'not_logged_in',
      error: 'Session samapt ho gaya hai. Kripya dubara Login karein.',
    };
  }

  // Must have both Gmail/email and 10-digit phone number
  if (!user.email || !user.phone || user.phone.length !== 10) {
    return {
      success: false,
      allowed: false,
      reason: 'missing_phone_or_email',
      error: '3 Free Previews paane ke liye Gmail aur 10-digit Mobile Number dono register hona zaroori hai.',
      user: toSanitizedUser(user),
    };
  }

  const sanitizedBefore = toSanitizedUser(user);

  // Check if user has reached the 3 free previews limit and is not subscribed
  if (!user.isSubscribed && sanitizedBefore.previewsUsed >= FREE_PREVIEWS_LIMIT) {
    return {
      success: false,
      allowed: false,
      reason: 'limit_reached',
      error: 'Aapke 3 Free Previews poore ho chuke hain! Aage wall preview dekhne ke liye Subscription Plan chunein.',
      user: sanitizedBefore,
    };
  }

  // Also check starter plan limit if applicable
  if (user.isSubscribed && user.subscriptionPlan === 'starter' && sanitizedBefore.previewsUsed >= 30) {
    return {
      success: false,
      allowed: false,
      reason: 'limit_reached',
      error: 'Aapke Starter Plan ke 30 previews poore ho gaye hain. Unlimited Pro Plan me upgrade karein.',
      user: sanitizedBefore,
    };
  }

  user.previewsUsed = (typeof user.previewsUsed === 'number' ? user.previewsUsed : 0) + 1;
  persistUsers();

  const updatedUser = toSanitizedUser(user);
  console.log(`[PREVIEW QUOTA] User ${updatedUser.email} (${updatedUser.phone}) used preview ${updatedUser.previewsUsed}/${updatedUser.freePreviewsLimit}`);

  return {
    success: true,
    allowed: true,
    user: updatedUser,
  };
}

/**
 * Activate a subscription plan for a user (sets approval status to pending until admin approves)
 */
export function activateUserSubscriptionByToken(
  token: string,
  planId: SubscriptionPlanId
): { success: boolean; user?: SanitizedUser; error?: string } {
  const uid = sessionsCache[token];
  const user = uid ? usersCache.find((u) => u.uid === uid) : undefined;
  if (!user) {
    return { success: false, error: 'Please login first to activate subscription.' };
  }

  user.subscriptionPlan = planId;
  user.subscriptionApprovalStatus = planId !== 'free' ? 'pending' : 'none';
  user.isSubscribed = false; // Requires admin approval in Admin Panel!
  persistUsers();

  console.log(`[SUBSCRIPTION] User ${user.email} requested ${planId} plan (Awaiting Admin Approval).`);

  return {
    success: true,
    user: toSanitizedUser(user),
  };
}

export function adminApproveUserSubscription(
  uid: string,
  approvalStatus: 'approved' | 'rejected'
): { success: boolean; user?: SanitizedUser; error?: string } {
  const user = usersCache.find((u) => u.uid === uid);
  if (!user) {
    return { success: false, error: 'User not found.' };
  }

  user.subscriptionApprovalStatus = approvalStatus;
  user.isSubscribed = approvalStatus === 'approved' && user.subscriptionPlan !== 'free';
  if (user.isSubscribed) {
    if (user.subscriptionPlan === 'starter') {
      user.freePreviewsLimit = 30;
    } else {
      user.freePreviewsLimit = 999999;
    }
  } else if (approvalStatus === 'rejected') {
    user.subscriptionPlan = 'free';
    user.isSubscribed = false;
  }
  persistUsers();

  console.log(`[ADMIN] User ${user.email} subscription approval status set to: ${approvalStatus}`);
  return {
    success: true,
    user: toSanitizedUser(user),
  };
}

export function adminUpdateUserQuota(params: {
  uid: string;
  subscriptionPlan: SubscriptionPlanId;
  freePreviewsLimit: number;
  pdfsUploaded: number;
  subscriptionApprovalStatus: 'none' | 'pending' | 'approved' | 'rejected';
}): { success: boolean; user?: SanitizedUser; error?: string } {
  const { uid, subscriptionPlan, freePreviewsLimit, pdfsUploaded, subscriptionApprovalStatus } = params;
  const user = usersCache.find((u) => u.uid === uid);
  if (!user) {
    return { success: false, error: 'User not found.' };
  }

  user.subscriptionPlan = subscriptionPlan || 'free';
  user.freePreviewsLimit = typeof freePreviewsLimit === 'number' ? freePreviewsLimit : 5;
  user.pdfsUploaded = typeof pdfsUploaded === 'number' ? pdfsUploaded : 0;
  user.subscriptionApprovalStatus = subscriptionApprovalStatus || 'approved';
  user.isSubscribed = subscriptionApprovalStatus === 'approved' && subscriptionPlan !== 'free';
  persistUsers();

  console.log(`[ADMIN MANUAL UPDATE] User ${user.email} updated: Plan=${subscriptionPlan}, Limit=${freePreviewsLimit}, PDFs=${pdfsUploaded}, Status=${subscriptionApprovalStatus}`);
  return {
    success: true,
    user: toSanitizedUser(user),
  };
}

export function getAllStoredUsers(): SanitizedUser[] {
  return usersCache.map((u) => toSanitizedUser(u));
}

export function uploadUserPdfByToken(token: string): { success: boolean; user?: SanitizedUser; error?: string } {
  const uid = sessionsCache[token];
  const user = uid ? usersCache.find((u) => u.uid === uid) : undefined;
  if (!user) {
    return { success: false, error: 'User not authenticated' };
  }
  user.pdfsUploaded = (typeof user.pdfsUploaded === 'number' ? user.pdfsUploaded : 0) + 1;
  persistUsers();
  return { success: true, user: toSanitizedUser(user) };
}

export function updateShopProfileByToken(
  token: string,
  params: { shopName?: string; location?: string; shopLogoUrl?: string; profilePhotoUrl?: string }
): { success: boolean; user?: SanitizedUser; error?: string } {
  const uid = sessionsCache[token];
  const user = uid ? usersCache.find((u) => u.uid === uid) : undefined;
  if (!user) {
    return { success: false, error: 'User not authenticated' };
  }
  if (params.shopName !== undefined) user.shopName = params.shopName.trim();
  if (params.location !== undefined) user.location = params.location.trim();
  if (params.shopLogoUrl !== undefined) user.shopLogoUrl = params.shopLogoUrl.trim();
  if (params.profilePhotoUrl !== undefined) user.profilePhotoUrl = params.profilePhotoUrl.trim();
  persistUsers();
  return { success: true, user: toSanitizedUser(user) };
}

export function resetUserPassword(params: {
  identifier: string;
  newPassword: string;
}): { success: boolean; error?: string } {
  const { identifier, newPassword } = params;
  if (!identifier || !identifier.trim()) {
    return { success: false, error: 'Kripya apna registered Mobile Number ya Gmail darj karein.' };
  }
  if (!newPassword || newPassword.length < 6) {
    return { success: false, error: 'New password kam se kam 6 characters ka hona chahiye.' };
  }

  const raw = identifier.trim();
  const cleanPhone = normalizePhone(raw);
  const cleanEmail = normalizeEmail(raw);

  const user = usersCache.find(
    (u) =>
      u.email === cleanEmail ||
      (cleanPhone.length === 10 && u.phone === cleanPhone)
  );

  if (!user) {
    return {
      success: false,
      error: 'Yeh mobile number ya Gmail registered nahi hai.',
    };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  user.salt = salt;
  user.passwordHash = hashPassword(newPassword, salt);
  persistUsers();

  console.log(`[PASSWORD RESET] Password updated successfully for user ${user.email} (${user.phone})`);
  return { success: true };
}

export function addCatalogueByToken(
  token: string,
  item: { name: string; details: string; size: string; price: string; imageUrl: string }
): { success: boolean; user?: SanitizedUser; error?: string } {
  const uid = sessionsCache[token];
  const user = uid ? usersCache.find((u) => u.uid === uid) : undefined;
  if (!user) {
    return { success: false, error: 'User not authenticated' };
  }
  if (!user.catalogues) {
    user.catalogues = [];
  }
  const newCat: CatalogueItem = {
    id: `cat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name: (item.name || '').trim(),
    details: (item.details || '').trim(),
    size: (item.size || '').trim(),
    price: (item.price || '').trim(),
    imageUrl: (item.imageUrl || '').trim() || 'https://images.unsplash.com/photo-1615529162924-f8605388461d?w=600&auto=format&fit=crop&q=80',
    createdAt: Date.now(),
  };
  user.catalogues.unshift(newCat);
  user.pdfsUploaded = (typeof user.pdfsUploaded === 'number' ? user.pdfsUploaded : 0) + 1;
  persistUsers();
  return { success: true, user: toSanitizedUser(user) };
}

export function getShowroomByUid(uid: string): {
  uid: string;
  name: string;
  shopName: string;
  shopLogoUrl: string;
  profilePhotoUrl: string;
  location: string;
  phone: string;
  catalogues: CatalogueItem[];
} | null {
  const user = usersCache.find((u) => u.uid === uid);
  if (!user) return null;
  return {
    uid: user.uid,
    name: user.name,
    shopName: user.shopName || `${user.name}'s Studio Shop`,
    shopLogoUrl: user.shopLogoUrl || '',
    profilePhotoUrl: user.profilePhotoUrl || '',
    location: user.location || '',
    phone: user.phone || '',
    catalogues: user.catalogues || [],
  };
}

export function verifyAdminCredentials(email: string, pass: string): boolean {
  const cleanEmail = normalizeEmail(email);
  return cleanEmail === 'hy399035@gmail.com' && pass === 'harsh@9034';
}
