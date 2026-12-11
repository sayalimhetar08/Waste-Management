import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, initializeFirestore, Firestore } from 'firebase/firestore';
import { getAI, GoogleAIBackend, AI } from 'firebase/ai';
import { initializeAppCheck, ReCaptchaV3Provider, AppCheck } from 'firebase/app-check';

/**
 * Single centralized Firebase configuration used by the production build (Spark Free Plan).
 * All values come from VITE_FIREBASE_* environment variables; no secrets or local URLs embedded.
 */
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const appCheckSiteKey = (import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY || '').trim();

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.apiKey !== 'your_firebase_api_key' &&
    firebaseConfig.projectId &&
    firebaseConfig.projectId !== 'your_project_id'
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let ai: AI | null = null;
let appCheck: AppCheck | null = null;

if (isFirebaseConfigured) {
  try {
    const existingApps = getApps();
    app = existingApps.length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);

    try {
      db = initializeFirestore(app, { ignoreUndefinedProperties: true });
    } catch {
      db = getFirestore(app);
    }

    ai = getAI(app, { backend: new GoogleAIBackend() });

    // Enable App Check with reCAPTCHA v3 when site key is configured (recommended for Firebase AI Logic)
    if (
      typeof window !== 'undefined' &&
      appCheckSiteKey &&
      appCheckSiteKey !== 'your_recaptcha_v3_site_key'
    ) {
      try {
        appCheck = initializeAppCheck(app, {
          provider: new ReCaptchaV3Provider(appCheckSiteKey),
          isTokenAutoRefreshEnabled: true,
        });
      } catch (appCheckErr) {
        console.warn('App Check initialization notice:', appCheckErr);
      }
    }

    console.info('Firebase Auth, Firestore & AI Logic initialized for production cloud.');
  } catch (err) {
    console.warn('Firebase initialization failed, running in offline-first fallback mode:', err);
  }
} else {
  console.info('Firebase env not configured yet — running in local preview mode until Part D keys are added.');
}

export { app, auth, db, ai, appCheck };
