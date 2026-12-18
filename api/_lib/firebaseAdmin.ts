import crypto from 'node:crypto';
import { cert, getApp, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { ApiError, extractBearerToken, type ApiRequest } from './http';

export interface AuthenticatedCaller {
  uid: string;
  email: string;
  fullName: string;
  role: 'customer' | 'admin';
  authProvider: 'firebase' | 'local-session';
}

function resolveServiceAccount(): ServiceAccount | null {
  const jsonRaw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (jsonRaw) {
    try {
      return JSON.parse(jsonRaw) as ServiceAccount;
    } catch {
      return null;
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n').trim();

  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }
  return null;
}

export function isFirebaseAdminConfigured(): boolean {
  return resolveServiceAccount() !== null;
}

export function getFirebaseAdminApp() {
  if (getApps().length > 0) return getApp();

  const serviceAccount = resolveServiceAccount();
  if (!serviceAccount) {
    throw new ApiError(
      503,
      'FIREBASE_ADMIN_UNCONFIGURED',
      'Firebase Admin SDK chưa được cấu hình biến môi trường (FIREBASE_SERVICE_ACCOUNT_JSON hoặc FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY).'
    );
  }

  return initializeApp({
    credential: cert(serviceAccount),
    projectId: serviceAccount.projectId,
  });
}

export function getAdminFirestore(): Firestore {
  const app = getFirebaseAdminApp();
  const databaseId = process.env.FIREBASE_DATABASE_ID?.trim();
  if (databaseId && databaseId !== '(default)') {
    return getFirestore(app, databaseId);
  }
  return getFirestore(app);
}

// Local HMAC fallback token helper strictly for non-Firebase local dev mode
const LOCAL_DEV_SECRET =
  process.env.SESSION_SECRET?.trim() ||
  crypto.createHash('sha256').update(process.cwd()).digest('hex');

export function signLocalDevToken(caller: Omit<AuthenticatedCaller, 'authProvider'>): string {
  const payloadB64 = Buffer.from(
    JSON.stringify({ ...caller, exp: Date.now() + 86400_000 }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', LOCAL_DEV_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `local.${payloadB64}.${sig}`;
}

export function verifyLocalDevToken(token: string): AuthenticatedCaller | null {
  if (!token.startsWith('local.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payloadB64, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', LOCAL_DEV_SECRET)
    .update(payloadB64)
    .digest('base64url');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      uid: string;
      email: string;
      fullName: string;
      role: 'customer' | 'admin';
      exp: number;
    };
    if (!parsed.uid || parsed.exp < Date.now()) return null;
    return {
      uid: parsed.uid,
      email: parsed.email,
      fullName: parsed.fullName,
      role: parsed.role === 'admin' ? 'admin' : 'customer',
      authProvider: 'local-session',
    };
  } catch {
    return null;
  }
}

export async function verifyBookingCaller(req: ApiRequest): Promise<AuthenticatedCaller> {
  const token = extractBearerToken(req);
  if (!token) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập (thiếu Bearer token).');
  }

  if (isFirebaseAdminConfigured()) {
    try {
      const app = getFirebaseAdminApp();
      const decoded = await getAuth(app).verifyIdToken(token);
      const db = getAdminFirestore();
      const userSnap = await db.collection('users').doc(decoded.uid).get();
      const userData = userSnap.data();

      return {
        uid: decoded.uid,
        email: decoded.email || String(userData?.email || ''),
        fullName: String(userData?.fullName || decoded.name || 'Khách hàng'),
        role: userData?.role === 'admin' ? 'admin' : 'customer',
        authProvider: 'firebase',
      };
    } catch {
      throw new ApiError(
        401,
        'INVALID_FIREBASE_TOKEN',
        'Firebase ID Token không hợp lệ hoặc đã hết hạn.'
      );
    }
  }

  if (process.env.NODE_ENV === 'production') {
    throw new ApiError(
      503,
      'FIREBASE_ADMIN_UNCONFIGURED',
      'Hệ thống chưa cấu hình Firebase Admin SDK cho môi trường production.'
    );
  }

  const localCaller = verifyLocalDevToken(token);
  if (!localCaller) {
    throw new ApiError(401, 'INVALID_TOKEN', 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.');
  }
  return localCaller;
}
