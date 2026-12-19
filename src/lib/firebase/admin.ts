import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";
import {
  isFirebaseAdminConfigured,
  parseFirebaseServiceAccountFromEnv,
  verifyFirebasePasswordWithIdentityToolkit,
} from "@/lib/firebase/env";

export { isFirebaseAdminConfigured, verifyFirebasePasswordWithIdentityToolkit };

function getFirebaseAdminApp(): App | null {
  if (getApps().length > 0) {
    return getApp();
  }
  const serviceAccount = parseFirebaseServiceAccountFromEnv();
  if (!serviceAccount) return null;

  return initializeApp({
    credential: cert(serviceAccount),
    projectId: serviceAccount.projectId,
  });
}

export interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  picture?: string;
  signInProvider?: string;
  authTime: number;
  decoded: DecodedIdToken;
}

/**
 * Verifies a Firebase ID token securely on the backend via Firebase Admin SDK.
 */
export async function verifyFirebaseIdToken(
  idToken: string,
  checkRevoked = false
): Promise<VerifiedFirebaseToken> {
  const app = getFirebaseAdminApp();
  if (!app) {
    throw new Error("Firebase Admin SDK credentials are not configured on the server.");
  }

  const auth = getAuth(app);
  const decoded = await auth.verifyIdToken(idToken, checkRevoked);
  if (!decoded.email) {
    throw new Error("Firebase account must provide a verified email address.");
  }

  return {
    uid: decoded.uid,
    email: decoded.email.toLowerCase().trim(),
    emailVerified: Boolean(decoded.email_verified),
    name: typeof decoded.name === "string" ? decoded.name : undefined,
    picture: typeof decoded.picture === "string" ? decoded.picture : undefined,
    signInProvider: decoded.firebase?.sign_in_provider,
    authTime: typeof decoded.auth_time === "number" ? decoded.auth_time : 0,
    decoded,
  };
}
