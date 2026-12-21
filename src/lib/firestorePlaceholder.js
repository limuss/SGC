import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  supabase,
  isSupabaseAvailable,
  saveInquiryToSupabase,
  updateInquiryInSupabase,
  fetchSupabaseInquiries
} from './supabaseClient';

// Least-privilege Google Workspace scope for creating and updating SGC Gold Leads Google Sheets
export const GOOGLE_SHEETS_SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets'
];

// Reuse existing Firebase app instance if already initialized
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

// In-memory-only cache for Google Workspace OAuth access token (never stored in localStorage/sessionStorage)
let isSigningIn = false;
let cachedSheetsAccessToken = null;

// Clear cached access token automatically whenever Firebase auth signs out
onAuthStateChanged(auth, (user) => {
  if (!user) {
    cachedSheetsAccessToken = null;
  }
});

/**
 * Initialize Workspace auth listener for Google Sheets Hub.
 * Calls onAuthSuccess only when both user and in-memory access token are available.
 */
export function initGoogleSheetsAuth(onAuthSuccess, onAuthFailure) {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      if (cachedSheetsAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedSheetsAccessToken);
      } else if (!isSigningIn) {
        cachedSheetsAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedSheetsAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
}

/**
 * Sign in with Google requesting Google Sheets scope and cache the OAuth access token in memory.
 */
export async function signInWithGoogleSheets() {
  const provider = new GoogleAuthProvider();
  GOOGLE_SHEETS_SCOPES.forEach((scope) => provider.addScope(scope));

  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google Sheets access token from sign-in.');
    }
    cachedSheetsAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedSheetsAccessToken };
  } finally {
    isSigningIn = false;
  }
}

/**
 * Return the in-memory Google Sheets OAuth access token (or null if expired/not signed in).
 */
export function getGoogleSheetsAccessToken() {
  return cachedSheetsAccessToken;
}

/**
 * Clear the in-memory access token (e.g., on HTTP 401 unauthorized from Sheets API).
 */
export function clearGoogleSheetsAccessToken() {
  cachedSheetsAccessToken = null;
}

// Keep an in-memory list of subscribers for local storage updates
let subscribers = [];

// Helper to get local storage inquiries
const getLocalInquiries = () => {
  try {
    const raw = localStorage.getItem('sgc_customer_inquiries');
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Error reading sgc_customer_inquiries:', e);
    return [];
  }
};

// Helper to save local storage inquiries and notify subscribers
const saveLocalInquiries = (inquiries) => {
  try {
    localStorage.setItem('sgc_customer_inquiries', JSON.stringify(inquiries));
    subscribers.forEach((callback) => {
      try {
        callback([...inquiries]);
      } catch (err) {
        console.error('Subscriber callback error:', err);
      }
    });
  } catch (e) {
    console.error('Error saving sgc_customer_inquiries:', e);
  }
};

// Listen to local storage changes from other tabs as well
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === 'sgc_customer_inquiries') {
      const newInquiries = getLocalInquiries();
      subscribers.forEach((callback) => callback(newInquiries));
    }
  });
}

// 1. Subscribe to inquiries
export function subscribeToFirestoreInquiries(callback) {
  subscribers.push(callback);
  const currentInquiries = getLocalInquiries();
  callback(currentInquiries);

  return () => {
    subscribers = subscribers.filter((cb) => cb !== callback);
  };
}

// 2. Save inquiry to local cache + Supabase
export async function saveInquiryToFirestore(inquiryData) {
  const current = getLocalInquiries();

  const newInquiry = {
    ...inquiryData,
    id: inquiryData.id || `inq-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    createdAt: inquiryData.createdAt || { seconds: Math.floor(Date.now() / 1000) },
    date: inquiryData.date || new Date().toLocaleString()
  };

  // Avoid duplicate insertion if App.jsx already saved this ID locally
  const alreadyExists = current.some((item) => item && item.id === newInquiry.id);
  const updated = alreadyExists
    ? current.map((item) => (item.id === newInquiry.id ? { ...item, ...newInquiry } : item))
    : [newInquiry, ...current];

  saveLocalInquiries(updated);

  // Parallel sync to Supabase (non-blocking)
  try {
    await saveInquiryToSupabase(newInquiry);
  } catch (supErr) {
    console.warn('[Sync Engine] Supabase insert skipped:', supErr);
  }

  return newInquiry;
}

// 3. Update inquiry status/fields locally + Supabase
export async function updateInquiryInFirestore(id, updatedFields) {
  const current = getLocalInquiries();
  const updated = current.map((inq) => {
    if (inq.id === id) {
      return { ...inq, ...updatedFields };
    }
    return inq;
  });
  saveLocalInquiries(updated);

  try {
    await updateInquiryInSupabase(id, updatedFields);
  } catch (supErr) {
    console.warn('[Sync Engine] Supabase update skipped:', supErr);
  }

  return true;
}

/**
 * Fetch and synchronize data from Supabase to merge into local cache
 */
export async function syncWithSupabase() {
  try {
    const supabaseInquiries = await fetchSupabaseInquiries();
    if (!supabaseInquiries) {
      return getLocalInquiries();
    }

    const localInquiries = getLocalInquiries();
    const mergedMap = new Map();

    localInquiries.forEach((inq) => {
      if (inq && inq.id) {
        mergedMap.set(inq.id, inq);
      }
    });

    supabaseInquiries.forEach((supInq) => {
      if (!supInq || !supInq.id) return;
      const existing = mergedMap.get(supInq.id);
      if (existing) {
        mergedMap.set(supInq.id, {
          ...existing,
          ...supInq,
          status: supInq.status || existing.status || 'new',
          adminNotes: supInq.adminNotes || existing.adminNotes || '',
          syncedToSheets: Boolean(supInq.syncedToSheets || existing.syncedToSheets)
        });
      } else {
        mergedMap.set(supInq.id, supInq);
      }
    });

    const mergedList = Array.from(mergedMap.values());

    mergedList.sort((a, b) => {
      const getTimestamp = (inq) => {
        if (typeof inq.id === 'string' && inq.id.startsWith('inq-')) {
          const parts = inq.id.split('-');
          if (parts[1]) return parseInt(parts[1], 10) || 0;
        }
        if (inq.createdAt && typeof inq.createdAt.seconds === 'number') {
          return inq.createdAt.seconds * 1000;
        }
        return 0;
      };
      return getTimestamp(b) - getTimestamp(a);
    });

    saveLocalInquiries(mergedList);
    return mergedList;
  } catch (err) {
    console.warn('[Sync Engine] Supabase sync skipped:', err);
    return getLocalInquiries();
  }
}

/**
 * Setup a websocket listener for real-time Postgres insertions/updates on Supabase
 */
export function subscribeToSupabaseRealtime() {
  if (!isSupabaseAvailable()) {
    return () => {};
  }
  try {
    const channel = supabase
      .channel('public:inquiries')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inquiries' }, () => {
        syncWithSupabase();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  } catch (err) {
    console.warn('[Sync Engine] Supabase Realtime subscription skipped:', err);
    return () => {};
  }
}

// 4. Google Login for Admin Portal (uses real Firebase Auth + Sheets scope)
export async function loginWithGoogle() {
  const { user } = await signInWithGoogleSheets();
  return user;
}

// 5. Logout (clears in-memory OAuth access token and signs out of Firebase Auth)
export async function logoutUser() {
  cachedSheetsAccessToken = null;
  try {
    await signOut(auth);
  } catch (err) {
    console.error('Error signing out of Firebase:', err);
  }
}
