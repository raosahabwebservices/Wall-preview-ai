import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged, 
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDocFromServer, 
  collection, 
  setDoc, 
  getDocs, 
  deleteDoc, 
  query, 
  orderBy 
} from 'firebase/firestore';
import type { SavedDesign } from '../types';
import firebaseConfig from '../../firebase-applet-config.json';

const LOCAL_STORAGE_DESIGNS_KEY = 'wallpreview_saved_designs';
const LOCAL_STORAGE_INQUIRIES_KEY = 'wallpreview_inquiries';

// Initialize Firebase App
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Auth
export const auth = getAuth(app);

// Initialize Firestore with custom databaseId if configured
export const db = firebaseConfig.firestoreDatabaseId 
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

// Test connection on boot as mandated by Firebase skill
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    // Gracefully handle offline mode or connectivity timeouts without throwing
    console.log("Firestore running in offline/cached mode.");
  }
}
testConnection();

// Local Storage Helpers for resilient persistence
function getLocalDesigns(): SavedDesign[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_DESIGNS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setLocalDesigns(designs: SavedDesign[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_DESIGNS_KEY, JSON.stringify(designs));
  } catch (e) {
    console.warn('Local storage save failed:', e);
  }
}

/**
 * Ensures the user is authenticated if supported.
 * If Anonymous Sign-in is not enabled in Firebase console (auth/admin-restricted-operation),
 * it returns null gracefully without throwing, allowing seamless local storage fallback.
 */
export function ensureAuth(): Promise<User | null> {
  return new Promise((resolve) => {
    // If already authenticated
    if (auth.currentUser) {
      resolve(auth.currentUser);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        unsubscribe();
        resolve(user);
      } else {
        try {
          const userCredential = await signInAnonymously(auth);
          unsubscribe();
          resolve(userCredential.user);
        } catch (err: unknown) {
          unsubscribe();
          // If Anonymous auth is restricted in Firebase console or not enabled,
          // resolve null and let the app use durable local storage
          resolve(null);
        }
      }
    }, () => {
      resolve(null);
    });
  });
}

/**
 * Optional Google Sign-In for cloud synchronization.
 */
export async function signInWithGoogle(): Promise<User | null> {
  try {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    if (result.user) {
      const token = await result.user.getIdToken();
      fetch('/api/auth/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      }).catch((err) => console.warn('User sync to Cloud SQL deferred:', err));
    }
    return result.user;
  } catch (err) {
    console.warn('Google sign-in cancelled or failed:', err);
    return null;
  }
}

export async function signOutUser(): Promise<void> {
  try {
    await signOut(auth);
  } catch (err) {
    console.warn('Sign-out error:', err);
  }
}

/**
 * Save a wall design.
 * Always saves to local storage immediately, and syncs to Firestore & Cloud SQL if authenticated.
 */
export async function saveDesignToCloud(design: SavedDesign): Promise<void> {
  // 1. Instant local persistence
  const localList = getLocalDesigns().filter((d) => d.id !== design.id);
  setLocalDesigns([design, ...localList]);

  // 2. Cloud persistence if authenticated
  try {
    const user = await ensureAuth();
    if (!user) return;

    // Sync to Cloud SQL PostgreSQL
    user.getIdToken().then((token) => {
      fetch('/api/designs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: design.id,
          title: design.title,
          previewUrl: design.previewUrl,
          roomImageUrl: design.roomImageUrl,
          layers: JSON.stringify(design.layers),
        }),
      }).catch((err) => console.warn('Cloud SQL design sync deferred:', err));
    }).catch(() => {});

    // Sync to Firestore
    const designRef = doc(db, 'users', user.uid, 'designs', design.id);
    await setDoc(designRef, {
      id: design.id,
      userId: user.uid,
      title: design.title,
      previewUrl: design.previewUrl,
      roomImageUrl: design.roomImageUrl,
      layers: JSON.stringify(design.layers),
      createdAt: design.createdAt || Date.now(),
    });
  } catch (err) {
    console.warn('Cloud sync deferred, design safely saved locally:', err);
  }
}

/**
 * Load all saved designs.
 * Returns designs from Cloud SQL / Firestore if authenticated, or from local storage.
 */
export async function loadDesignsFromCloud(): Promise<SavedDesign[]> {
  const localDesigns = getLocalDesigns();

  try {
    const user = await ensureAuth();
    if (!user) {
      return localDesigns;
    }

    // Try fetching from Cloud SQL backend first
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/designs', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.designs && Array.isArray(data.designs) && data.designs.length > 0) {
          const sqlDesigns: SavedDesign[] = data.designs.map((d: any) => ({
            id: d.id,
            title: d.title,
            previewUrl: d.previewUrl,
            roomImageUrl: d.roomImageUrl || '',
            layers: typeof d.layers === 'string' ? JSON.parse(d.layers) : (d.layers || []),
            createdAt: d.createdAt ? new Date(d.createdAt).getTime() : Date.now(),
          }));
          setLocalDesigns(sqlDesigns);
          return sqlDesigns;
        }
      }
    } catch {
      // Fallback to Firestore
    }

    const designsCol = collection(db, 'users', user.uid, 'designs');
    const q = query(designsCol, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);

    const cloudDesigns: SavedDesign[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      let parsedLayers = [];
      try {
        parsedLayers = typeof data.layers === 'string' ? JSON.parse(data.layers) : (data.layers || []);
      } catch {
        parsedLayers = [];
      }

      cloudDesigns.push({
        id: data.id || docSnap.id,
        title: data.title || 'Untitled Design',
        previewUrl: data.previewUrl || '',
        roomImageUrl: data.roomImageUrl || '',
        layers: parsedLayers,
        createdAt: data.createdAt || Date.now(),
      });
    });

    if (cloudDesigns.length > 0) {
      setLocalDesigns(cloudDesigns);
      return cloudDesigns;
    }

    return localDesigns;
  } catch {
    return localDesigns;
  }
}

/**
 * Delete a design from Cloud SQL, Firestore, and local storage.
 */
export async function deleteDesignFromCloud(designId: string): Promise<void> {
  // Update local storage
  const remaining = getLocalDesigns().filter((d) => d.id !== designId);
  setLocalDesigns(remaining);

  try {
    const user = await ensureAuth();
    if (!user) return;

    // Delete from Cloud SQL
    user.getIdToken().then((token) => {
      fetch(`/api/designs/${designId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }).catch((err) => console.warn('Cloud SQL delete deferred:', err));
    }).catch(() => {});

    // Delete from Firestore
    const designRef = doc(db, 'users', user.uid, 'designs', designId);
    await deleteDoc(designRef);
  } catch (err) {
    console.warn('Cloud delete deferred, removed locally:', err);
  }
}

/**
 * Save quotation inquiry to Cloud SQL, Firestore & local storage.
 */
export async function saveInquiryToCloud(inquiry: {
  name: string;
  phone: string;
  wallSize: string;
  message: string;
  materialSummary: string;
}): Promise<void> {
  const inquiryId = `inq-${Date.now()}`;
  const record = {
    id: inquiryId,
    name: inquiry.name,
    phone: inquiry.phone,
    wallSize: inquiry.wallSize || '',
    message: inquiry.message || '',
    materialSummary: inquiry.materialSummary || '',
    createdAt: Date.now(),
  };

  // Local storage backup
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_INQUIRIES_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift(record);
    localStorage.setItem(LOCAL_STORAGE_INQUIRIES_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn('Local inquiry save notice:', e);
  }

  // Cloud sync if authenticated
  try {
    const user = await ensureAuth();

    // Sync to Cloud SQL
    const token = user ? await user.getIdToken() : null;
    fetch('/api/inquiries', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(record),
    }).catch((err) => console.warn('Cloud SQL inquiry deferred:', err));

    if (!user) return;

    const inqRef = doc(db, 'users', user.uid, 'inquiries', inquiryId);
    await setDoc(inqRef, {
      ...record,
      userId: user.uid,
    });
  } catch (err) {
    console.warn('Cloud inquiry deferred, saved locally:', err);
  }
}
