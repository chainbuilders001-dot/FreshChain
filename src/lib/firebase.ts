import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';
import firebaseConfig from '../../firebase-applet-config.json';

const viteEnv = (import.meta as ImportMeta & {
  env: {
    VITE_FIREBASE_API_KEY?: string;
    VITE_FIREBASE_DATABASE_URL?: string;
  };
}).env;
const appletConfig = firebaseConfig as typeof firebaseConfig & { apiKey?: string };
const apiKey = (viteEnv.VITE_FIREBASE_API_KEY || appletConfig.apiKey || '').trim();

if (!apiKey) {
  throw new Error('Firebase API key is missing. Set VITE_FIREBASE_API_KEY or add apiKey to firebase-applet-config.json.');
}

const firebaseAppConfig = {
  ...firebaseConfig,
  apiKey,
};
const app = initializeApp(firebaseAppConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId); /* CRITICAL: The app will break without this line */
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Realtime Database for high-frequency low-cost GPS streams
const rtdbUrl = viteEnv.VITE_FIREBASE_DATABASE_URL || `https://${firebaseConfig.projectId}-default-rtdb.firebaseio.com`;
export const rtdb = getDatabase(app, rtdbUrl);

// Force local storage persistence to bypass iframe cross-origin network blocks
setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.warn("Auth persistence fallback mode active:", err);
});

// Skill requirement: Validate Connection to Firestore on startup
async function testConnection() {
  if (typeof window === 'undefined') return;
  try {
    // Only run connection verification if online
    if (navigator.onLine === false) {
      console.warn("Please check your Firebase configuration. Client is running in offline mode.");
      return;
    }
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn("Please check your Firebase configuration. Client is offline.");
    } else {
      console.debug("Firestore initial network response deferred or offline.");
    }
  }
}
testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
