import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  browserPopupRedirectResolver,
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

// Pre-configure GoogleAuthProvider synchronously so signInWithPopup preserves the browser user-gesture token
const googleSheetsProvider = new GoogleAuthProvider();
GOOGLE_SHEETS_SCOPES.forEach((scope) => googleSheetsProvider.addScope(scope));
googleSheetsProvider.setCustomParameters({ prompt: 'select_account' });

// In-memory-only cache for Google Workspace OAuth access token (never stored in localStorage/sessionStorage)
let isSigningIn = false;
let cachedSheetsAccessToken = null;
let redirectCheckPromise = null;

// Clear cached access token automatically whenever Firebase auth signs out
onAuthStateChanged(auth, (user) => {
  if (!user) {
    cachedSheetsAccessToken = null;
  }
});

/**
 * Capture any pending OAuth token if the user returned from a top-level redirect sign-in.
 */
function ensureRedirectResultChecked() {
  if (!redirectCheckPromise) {
    redirectCheckPromise = getRedirectResult(auth, browserPopupRedirectResolver)
      .then((result) => {
        if (result) {
          const credential = GoogleAuthProvider.credentialFromResult(result);
          if (credential?.accessToken) {
            cachedSheetsAccessToken = credential.accessToken;
          }
          return result;
        }
        return null;
      })
      .catch((err) => {
        console.warn('[GoogleAuth] Redirect check skipped:', err?.code || err?.message);
        return null;
      });
  }
  return redirectCheckPromise;
}

/**
 * Initialize Workspace auth listener for Google Sheets Hub.
 * Calls onAuthSuccess only when both user and in-memory access token are available.
 */
export function initGoogleSheetsAuth(onAuthSuccess, onAuthFailure) {
  let active = true;
  let unsubscribe = () => {};

  ensureRedirectResultChecked().finally(() => {
    if (!active) return;
    unsubscribe = onAuthStateChanged(auth, (user) => {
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
  });

  return () => {
    active = false;
    unsubscribe();
  };
}

/**
 * Sign in with Google requesting Google Sheets scope and cache the OAuth access token in memory.
 */
export async function signInWithGoogleSheets() {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, googleSheetsProvider, browserPopupRedirectResolver);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Google Sign-In completed, but Google Sheets permission was not granted. Please check the Sheets permission box and try again.');
    }
    cachedSheetsAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedSheetsAccessToken };
  } catch (err) {
    // If popup is blocked AND we are in a top-level tab (not an iframe), fall back to full-page redirect
    const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
    if (err?.code === 'auth/popup-blocked' && !isInIframe) {
      await signInWithRedirect(auth, googleSheetsProvider, browserPopupRedirectResolver);
      return null;
    }
    throw err;
  } finally {
    isSigningIn = false;
  }
}

/**
 * Translate Firebase Auth error codes into clear, actionable guidance.
 */
export function formatGoogleAuthError(err) {
  const code = err?.code || '';
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  if (code === 'auth/popup-blocked') {
    return isInIframe
      ? 'Your browser blocked the Google Sign-In popup inside the preview frame. Click "Open in New Tab" below, or allow pop-ups in your browser address bar and try again.'
      : 'Your browser blocked the Google Sign-In popup. Please allow pop-ups for this site in your browser address bar and click Sign in with Google again.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'The Google Sign-In window was closed before completing sign-in. If Google shows "Google hasn\'t verified this app", click Advanced → Continue, and make sure you sign in with your authorized Google account.';
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Google Sign-In is not authorized on "${host}". Open the app from your primary AI Studio preview URL or add this domain under Firebase Authentication → Authorized domains.`;
  }
  if (code === 'auth/operation-not-supported-in-this-environment') {
    return 'Browser privacy settings blocked sign-in inside this embedded frame. Click "Open in New Tab" below to sign in with Google directly.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while contacting Google Sign-In. Please check your internet connection or disable strict tracker blockers for this site.';
  }

  return err?.message
    ? `Google Sign-In failed (${code || 'error'}): ${err.message}`
    : 'Google Sign-In could not be completed. Please try opening the app in a new browser tab and signing in again.';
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
  const result = await signInWithGoogleSheets();
  return result ? result.user : null;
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
