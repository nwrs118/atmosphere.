import { initializeApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  Auth,
  GoogleAuthProvider,
  GithubAuthProvider,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  Firestore,
  doc,
  getDoc,
  setDoc,
  getDocFromServer,
} from 'firebase/firestore';

const env = import.meta.env as Record<string, string | undefined>;

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: env.VITE_FIREBASE_APP_ID || '',
};

const firestoreDatabaseId = env.VITE_FIREBASE_DATABASE_ID || '';

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    firestoreDatabaseId
);

const app: FirebaseApp | null = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;

export const db: Firestore | null = app ? getFirestore(app, firestoreDatabaseId) : null;

export const auth: Auth | null = app ? getAuth(app) : null;

// Auth Providers
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const githubProvider = new GithubAuthProvider();

// Error handling types and helper for Firestore operations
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
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
  };
  console.error('Firestore Error:', errInfo.operationType, errInfo.path);
  throw new Error(errInfo.error);
}

// Optional connectivity check for Firestore
export async function testFirestoreConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Vérifiez la connectivité Firebase Firestore.');
    }
  }
}

export interface SavedUserProfile {
  id: string;
  name: string;
  email: string;
  photoURL?: string;
  provider: string;
  createdAt: string;
  lastLoginAt: string;
}

/**
 * Saves or updates user document in the Firestore `users/{userId}` collection.
 */
export async function syncUserToDatabase(
  firebaseUser: FirebaseUser,
  providerOverride?: string
): Promise<SavedUserProfile> {
  if (!db) {
    throw new Error('Firebase n’est pas configuré dans cet environnement.');
  }
  const userId = firebaseUser.uid;
  const path = `users/${userId}`;
  const now = new Date().toISOString();

  let existingData: SavedUserProfile | null = null;
  try {
    const userDocRef = doc(db, 'users', userId);
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      existingData = snap.data() as SavedUserProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const provider = providerOverride || firebaseUser.providerData[0]?.providerId || 'google.com';

  const userProfile: SavedUserProfile = {
    id: userId,
    name: (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Utilisateur').slice(
      0,
      100
    ),
    email: (firebaseUser.email || `${userId}@atmosphere.local`).slice(0, 150),
    provider: provider.slice(0, 50),
    createdAt: existingData?.createdAt || now,
    lastLoginAt: now,
  };

  if (firebaseUser.photoURL) {
    userProfile.photoURL = firebaseUser.photoURL.slice(0, 500);
  }

  try {
    const userDocRef = doc(db, 'users', userId);
    await setDoc(userDocRef, userProfile, { merge: true });
    return userProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Sign in with Google Popup and save user to Firestore database
 */
export async function loginWithGoogle(): Promise<SavedUserProfile> {
  if (!auth) {
    throw new Error('Firebase Auth n’est pas configuré dans cet environnement.');
  }
  const result = await signInWithPopup(auth, googleProvider);
  return await syncUserToDatabase(result.user, 'google.com');
}

/**
 * Sign in with GitHub Popup and save user to Firestore database
 */
export async function loginWithGithub(): Promise<SavedUserProfile> {
  if (!auth) {
    throw new Error('Firebase Auth n’est pas configuré dans cet environnement.');
  }
  const result = await signInWithPopup(auth, githubProvider);
  return await syncUserToDatabase(result.user, 'github.com');
}

/**
 * Logout from Firebase
 */
export async function logoutFirebase(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}
