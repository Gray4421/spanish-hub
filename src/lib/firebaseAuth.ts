import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = [
  'https://www.googleapis.com/auth/classroom.courses.readonly',
  'https://www.googleapis.com/auth/classroom.coursework.me.readonly',
  'https://www.googleapis.com/auth/classroom.courseworkmaterials.readonly',
  'https://www.googleapis.com/auth/classroom.announcements.readonly',
  'https://www.googleapis.com/auth/classroom.topics.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
];

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Keep signed-in students automatically logged in across page reloads and browser restarts
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Fallback to default persistence if storage is restricted
});

function buildGoogleProvider(options?: { loginHint?: string | null; selectAccount?: boolean }) {
  const prov = new GoogleAuthProvider();
  for (const scope of SCOPES) {
    prov.addScope(scope);
  }
  const params: Record<string, string> = {};
  if (options?.loginHint) {
    params.login_hint = options.loginHint;
  } else if (options?.selectAccount) {
    params.prompt = 'select_account';
  }
  if (Object.keys(params).length > 0) {
    prov.setCustomParameters(params);
  }
  return prov;
}

// Strict in-memory token cache (never stored in localStorage, sessionStorage, or Firestore)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string | null) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthSuccess) {
          onAuthSuccess(user, null);
        }
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

function mapFirebaseAuthError(err: any): Error {
  const code = err?.code || '';
  if (code === 'auth/popup-blocked') {
    return new Error('Google sign-in popup was blocked by your browser. Please allow popups for this site and try again.');
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return new Error('Google sign-in popup was closed before completing sign-in.');
  }
  if (code === 'auth/unauthorized-domain') {
    return new Error(`This domain (${window.location.hostname}) is not authorized in Firebase Authentication settings.`);
  }
  return err instanceof Error ? err : new Error(String(err || 'Google sign-in failed.'));
}

export const googleSignIn = async (loginHint?: string | null): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const prov = buildGoogleProvider(
      loginHint ? { loginHint } : { selectAccount: true }
    );
    const result = await signInWithPopup(auth, prov);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google Classroom access token. Please try signing in again.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err: any) {
    throw mapFirebaseAuthError(err);
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => cachedAccessToken;

export const clearAccessToken = () => {
  cachedAccessToken = null;
};

export const logout = async () => {
  cachedAccessToken = null;
  await auth.signOut();
};
