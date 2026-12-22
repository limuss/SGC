import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const ADMIN_EMAILS = [
  'salafimubashirlone@gmail.com',
  'salafiyagroupodcompanies@gmail.com',
  'salafiyagroupofcompanies@gmail.com',
  'muslimnazirlonekmr@gmail.com'
];

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
};

// Initialize Firebase App, Auth, and named Enterprise Cloud Firestore database
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

// Standard Firebase Google Sign-In provider (identity only — NO Workspace/Sheets OAuth scopes)
const googleAdminProvider = new GoogleAuthProvider();
googleAdminProvider.setCustomParameters({ prompt: 'select_account' });

// Structured Firestore error handler
export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup connectivity test against Cloud Firestore
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('[Firestore] Please check your Firebase configuration — client is offline.');
    }
  }
}
testConnection();

/**
 * Verify that the Firebase user has a verified email matching the approved SGC Admin allowlist.
 */
export function isAuthorizedAdmin(user) {
  if (!user || !user.email) return false;
  return Boolean(user.emailVerified) && ADMIN_EMAILS.includes(user.email.toLowerCase());
}

/**
 * Sign in to the SGC Admin Portal using standard Firebase Google Sign-In (popup).
 */
export async function loginWithGoogle() {
  const result = await signInWithPopup(auth, googleAdminProvider, browserPopupRedirectResolver);
  return result ? result.user : null;
}

/**
 * Sign out of Firebase Authentication.
 */
export async function logoutUser() {
  try {
    await signOut(auth);
  } catch (err) {
    console.error('[Firebase Auth] Error signing out:', err);
  }
}

/**
 * Translate Firebase Auth error codes into clear, plain-language guidance.
 */
export function formatGoogleAuthError(err) {
  const code = err?.code || '';
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  if (code === 'auth/popup-blocked') {
    return isInIframe
      ? 'Your browser blocked the Google Sign-In pop-up inside this preview frame. Click "Open in New Tab to Sign In" below, or allow pop-ups in your browser bar.'
      : 'Your browser blocked the Google Sign-In pop-up. Please allow pop-ups for this site and click Sign in with Google again.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'The Google Sign-In window was closed before completing sign-in. Click "Sign in with Google" to try again.';
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Google Sign-In is not authorized on "${host}". Open the app using your primary preview or deployed URL.`;
  }
  if (code === 'auth/operation-not-supported-in-this-environment') {
    return 'Browser privacy settings blocked sign-in inside this embedded frame. Click "Open in New Tab to Sign In" below.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error contacting Google Sign-In. Check your internet connection or disable strict tracker blockers for this site.';
  }

  return err?.message
    ? `Google Sign-In failed (${code || 'error'}): ${err.message}`
    : 'Google Sign-In could not be completed. Please try opening the app in a new tab and signing in again.';
}

// ============================================================================
// LOCAL CACHE HELPERS (For public visitors' own "My Inquiries" inbox)
// ============================================================================

const LOCAL_STORAGE_KEY = 'sgc_customer_inquiries';

export const getLocalInquiries = () => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Error reading local inquiries cache:', e);
    return [];
  }
};

export const saveLocalInquiries = (inquiries) => {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(inquiries));
  } catch (e) {
    console.error('Error writing local inquiries cache:', e);
  }
};

// ============================================================================
// FIRESTORE VALIDATION & PAYLOAD SANITIZERS (Synchronized with firestore.rules)
// ============================================================================

const VALID_SECTIONS = new Set(['gold', 'catering', 'real_estate', 'general']);
const VALID_STATUSES = new Set(['new', 'contacted', 'processed', 'declined']);

function trimStr(val, maxLen, fallback = '') {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function sanitizeId(rawId) {
  const cleaned = String(rawId || `inq-${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 128);
  return cleaned.length >= 3 ? cleaned : `inq-${Date.now()}`;
}

function buildInquiryCreatePayload(inquiryData) {
  const id = sanitizeId(inquiryData.id);
  const businessSection = VALID_SECTIONS.has(inquiryData.businessSection)
    ? inquiryData.businessSection
    : 'general';

  const name = trimStr(inquiryData.name, 120) || 'Website Visitor';
  const phone = trimStr(inquiryData.phone, 40) || 'Not Provided';
  const message = trimStr(inquiryData.message, 3000) || 'Customer requested consultation.';
  const date =
    trimStr(inquiryData.date, 80) ||
    new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

  const payload = {
    id,
    name,
    phone,
    businessSection,
    message,
    date,
    status: 'new',
    adminNotes: '',
    syncedToSheets: Boolean(inquiryData.syncedToSheets),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  const optionalStringLimits = [
    ['email', 160],
    ['service', 160],
    ['source', 100],
    ['goldWeight', 40],
    ['lender', 100],
    ['loanAmount', 40],
    ['city', 80],
    ['location', 120],
    ['notes', 1000]
  ];

  optionalStringLimits.forEach(([key, maxLen]) => {
    if (typeof inquiryData[key] === 'string' && inquiryData[key].trim()) {
      payload[key] = inquiryData[key].trim().slice(0, maxLen);
    }
  });

  return payload;
}

// ============================================================================
// FIRESTORE INQUIRIES CRUD & REAL-TIME SUBSCRIPTION
// ============================================================================

/**
 * Save a new customer inquiry directly to Cloud Firestore (public validated create)
 * and cache locally for the visitor's session.
 */
export async function saveInquiryToFirestore(inquiryData) {
  const payload = buildInquiryCreatePayload(inquiryData);
  const path = `inquiries/${payload.id}`;

  // Update local browser cache immediately for visitor's own inbox
  const current = getLocalInquiries();
  const localCopy = {
    ...payload,
    createdAt: { seconds: Math.floor(Date.now() / 1000) },
    updatedAt: { seconds: Math.floor(Date.now() / 1000) }
  };
  const existsLocally = current.some((item) => item && item.id === payload.id);
  const updatedLocal = existsLocally
    ? current.map((item) => (item.id === payload.id ? { ...item, ...localCopy } : item))
    : [localCopy, ...current];
  saveLocalInquiries(updatedLocal);

  try {
    await setDoc(doc(db, 'inquiries', payload.id), payload);
    return localCopy;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Subscribe in real time to Cloud Firestore inquiries (strictly for verified SGC admins).
 */
export function subscribeToFirestoreInquiries(callback, onError) {
  if (!isAuthorizedAdmin(auth.currentUser)) {
    return () => {};
  }

  const path = 'inquiries';
  const liveQuery = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(200)
  );

  return onSnapshot(
    liveQuery,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data()
      }));
      callback(items);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (logged) {
        // Error already structured & logged
      }
    }
  );
}

/**
 * Update allowed admin fields (status, adminNotes, syncedToSheets) on an inquiry in Firestore.
 */
export async function updateInquiryInFirestore(id, updatedFields) {
  const cleanId = sanitizeId(id);
  const current = getLocalInquiries();
  const updatedLocal = current.map((inq) =>
    inq.id === cleanId ? { ...inq, ...updatedFields } : inq
  );
  saveLocalInquiries(updatedLocal);

  // Only verified admins are permitted to mutate inquiry documents in Firestore
  if (!isAuthorizedAdmin(auth.currentUser)) {
    return false;
  }

  const patch = {
    updatedAt: serverTimestamp()
  };

  if (typeof updatedFields.status === 'string' && VALID_STATUSES.has(updatedFields.status)) {
    patch.status = updatedFields.status;
  }
  if (typeof updatedFields.adminNotes === 'string') {
    patch.adminNotes = updatedFields.adminNotes.slice(0, 2000);
  }
  if (typeof updatedFields.syncedToSheets === 'boolean') {
    patch.syncedToSheets = updatedFields.syncedToSheets;
  }

  const path = `inquiries/${cleanId}`;
  try {
    await updateDoc(doc(db, 'inquiries', cleanId), patch);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Permanently delete an inquiry from Cloud Firestore (verified SGC admins only).
 */
export async function deleteInquiryFromFirestore(id) {
  const cleanId = sanitizeId(id);
  const current = getLocalInquiries();
  saveLocalInquiries(current.filter((inq) => inq.id !== cleanId));

  if (!isAuthorizedAdmin(auth.currentUser)) {
    return false;
  }

  const path = `inquiries/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'inquiries', cleanId));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// ONE-TIME GOOGLE SHEETS AUTO-SAVE WEBHOOK SETTING (settings/sheetsWebhook)
// ============================================================================

const SHEETS_SETTING_DOC_PATH = 'settings/sheetsWebhook';
const SHEETS_SETTING_CACHE_KEY = 'sgc_gold_sheets_webhook_cache';

let cachedWebhookSetting = null;

function readCachedWebhookSetting() {
  if (cachedWebhookSetting) return cachedWebhookSetting;
  try {
    const raw = localStorage.getItem(SHEETS_SETTING_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.webhookUrl === 'string') {
        cachedWebhookSetting = {
          webhookUrl: parsed.webhookUrl.trim(),
          enabled: Boolean(parsed.enabled)
        };
        return cachedWebhookSetting;
      }
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeCachedWebhookSetting(setting) {
  cachedWebhookSetting = {
    webhookUrl: (setting?.webhookUrl || '').trim(),
    enabled: Boolean(setting?.enabled),
    updatedBy: setting?.updatedBy || ''
  };
  try {
    localStorage.setItem(SHEETS_SETTING_CACHE_KEY, JSON.stringify(cachedWebhookSetting));
  } catch {
    // ignore storage errors
  }
}

/**
 * Load the global one-time Google Sheets Auto-Save URL from Cloud Firestore.
 * Publicly readable so any website visitor's form submission pushes automatically.
 */
export async function getSheetsWebhookSetting(forceRefresh = false) {
  if (!forceRefresh && cachedWebhookSetting) {
    return cachedWebhookSetting;
  }

  try {
    const snap = await getDoc(doc(db, 'settings', 'sheetsWebhook'));
    if (snap.exists()) {
      const data = snap.data();
      const result = {
        webhookUrl: typeof data.webhookUrl === 'string' ? data.webhookUrl.trim() : '',
        enabled: Boolean(data.enabled),
        updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : ''
      };
      writeCachedWebhookSetting(result);
      return result;
    }

    const envFallback = (import.meta.env.VITE_GOOGLE_SHEETS_WEBHOOK_URL || '').trim();
    const emptySetting = {
      webhookUrl: envFallback,
      enabled: Boolean(envFallback),
      updatedBy: ''
    };
    writeCachedWebhookSetting(emptySetting);
    return emptySetting;
  } catch (error) {
    console.warn('[Firestore] Could not read sheetsWebhook setting, using local fallback:', error?.message);
    return (
      readCachedWebhookSetting() || {
        webhookUrl: (import.meta.env.VITE_GOOGLE_SHEETS_WEBHOOK_URL || '').trim(),
        enabled: Boolean(import.meta.env.VITE_GOOGLE_SHEETS_WEBHOOK_URL),
        updatedBy: ''
      }
    );
  }
}

/**
 * Persist the one-time Google Sheets Auto-Save URL to Cloud Firestore (verified SGC admins only).
 */
export async function saveSheetsWebhookSetting({ webhookUrl, enabled }) {
  if (!isAuthorizedAdmin(auth.currentUser)) {
    throw new Error('Only authorized SGC administrators can update Auto-Save settings.');
  }

  const cleanUrl = (webhookUrl || '').trim();
  const payload = {
    webhookUrl: cleanUrl,
    enabled: Boolean(enabled && cleanUrl),
    updatedBy: auth.currentUser.email,
    updatedAt: serverTimestamp()
  };

  try {
    await setDoc(doc(db, 'settings', 'sheetsWebhook'), payload);
    writeCachedWebhookSetting({
      webhookUrl: payload.webhookUrl,
      enabled: payload.enabled,
      updatedBy: payload.updatedBy
    });
    return {
      webhookUrl: payload.webhookUrl,
      enabled: payload.enabled,
      updatedBy: payload.updatedBy
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SHEETS_SETTING_DOC_PATH);
  }
}

// Keep onAuthStateChanged export convenient for components
export { onAuthStateChanged };
