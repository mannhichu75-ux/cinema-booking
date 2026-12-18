// Firebase client adapter module
// Reads VITE_FIREBASE_* environment variables when provisioned via Firebase Console / .env.

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export function getFirebaseClientConfig(): FirebaseClientConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
  const appId = import.meta.env.VITE_FIREBASE_APP_ID;

  if (!apiKey || !projectId || !authDomain || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId,
  };
}

export function isFirebaseConfigured(): boolean {
  return getFirebaseClientConfig() !== null;
}

interface FirebaseAuthSuccess {
  localId: string;
  email: string;
  displayName?: string;
  idToken: string;
}

function mapFirebaseErrorMessage(code: string): string {
  switch (code) {
    case 'EMAIL_EXISTS':
      return 'Email này đã được đăng ký tài khoản.';
    case 'INVALID_LOGIN_CREDENTIALS':
    case 'EMAIL_NOT_FOUND':
    case 'INVALID_PASSWORD':
      return 'Email hoặc mật khẩu không chính xác.';
    case 'USER_DISABLED':
      return 'Tài khoản này đã bị tạm khóa.';
    case 'TOO_MANY_ATTEMPTS_TRY_LATER':
      return 'Quá nhiều lần thử. Vui lòng thử lại sau ít phút.';
    case 'WEAK_PASSWORD':
      return 'Mật khẩu cần tối thiểu 8 ký tự.';
    default:
      return 'Không thể xác thực qua Firebase Authentication. Vui lòng kiểm tra lại.';
  }
}

async function callIdentityToolkit<T>(endpoint: string, body: Record<string, unknown>): Promise<T> {
  const cfg = getFirebaseClientConfig();
  if (!cfg) {
    throw new Error('Firebase client chưa được cấu hình biến môi trường.');
  }

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/${endpoint}?key=${encodeURIComponent(cfg.apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );

  const data = (await res.json().catch(() => ({}))) as T & {
    error?: { message?: string };
  };

  if (!res.ok) {
    const rawCode = data?.error?.message?.split(':')[0]?.trim() || '';
    throw new Error(mapFirebaseErrorMessage(rawCode));
  }
  return data;
}

export async function firebaseSignUp(payload: {
  email: string;
  password: string;
  displayName: string;
}): Promise<FirebaseAuthSuccess> {
  const signed = await callIdentityToolkit<FirebaseAuthSuccess>('accounts:signUp', {
    email: payload.email,
    password: payload.password,
    returnSecureToken: true,
  });

  if (payload.displayName) {
    await callIdentityToolkit('accounts:update', {
      idToken: signed.idToken,
      displayName: payload.displayName,
      returnSecureToken: false,
    }).catch(() => undefined);
  }

  return signed;
}

export async function firebaseSignIn(payload: {
  email: string;
  password: string;
}): Promise<FirebaseAuthSuccess> {
  return callIdentityToolkit<FirebaseAuthSuccess>('accounts:signInWithPassword', {
    email: payload.email,
    password: payload.password,
    returnSecureToken: true,
  });
}

export async function firebaseSendPasswordReset(email: string): Promise<void> {
  await callIdentityToolkit('accounts:sendOobCode', {
    requestType: 'PASSWORD_RESET',
    email,
  });
}
