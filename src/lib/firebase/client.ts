import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  reauthenticateWithPopup,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Auth,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export function isFirebaseClientConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseClientConfigured()) return null;
  if (getApps().length > 0) return getApp();
  return initializeApp(firebaseConfig);
}

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;
  return getAuth(app);
}

function buildGoogleProvider() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
}

export async function signInWithFirebaseGoogle() {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase Client SDK is not configured.");
  }
  const result = await signInWithPopup(auth, buildGoogleProvider());
  const idToken = await result.user.getIdToken(true);
  return { user: result.user, idToken };
}

export async function signInWithFirebaseEmail(email: string, password: string) {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase Client SDK is not configured.");
  }
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  const idToken = await result.user.getIdToken(true);
  return { user: result.user, idToken };
}

export async function signUpWithFirebaseEmail(
  email: string,
  password: string,
  displayName?: string
) {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase Client SDK is not configured.");
  }
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName?.trim()) {
    await updateProfile(result.user, { displayName: displayName.trim() });
  }
  const idToken = await result.user.getIdToken(true);
  return { user: result.user, idToken };
}

export async function reauthenticateWithFirebaseGoogle(): Promise<string> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase Client SDK is not configured.");
  }
  const provider = buildGoogleProvider();
  if (auth.currentUser) {
    const cred = await reauthenticateWithPopup(auth.currentUser, provider);
    return cred.user.getIdToken(true);
  }
  const cred = await signInWithPopup(auth, provider);
  return cred.user.getIdToken(true);
}

export async function signOutFirebase() {
  const auth = getFirebaseAuth();
  if (!auth) return;
  try {
    await signOut(auth);
  } catch {
    // Ignore client sign-out errors if no active Firebase session exists
  }
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Please sign in instead.";
    case "auth/weak-password":
      return "Password must be at least 6 characters (SEPARA recommends 8+ characters).";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/popup-closed-by-user":
      return "Google sign-in popup was closed before completing authentication.";
    case "auth/popup-blocked":
      return "Browser blocked the Google sign-in popup. Please allow popups for this site.";
    case "auth/account-exists-with-different-credential":
      return "An account already exists with the same email using another sign-in method.";
    case "auth/too-many-requests":
      return "Too many authentication attempts. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return "Network error communicating with Firebase Authentication.";
    default:
      return error instanceof Error ? error.message : "Firebase authentication failed.";
  }
}
