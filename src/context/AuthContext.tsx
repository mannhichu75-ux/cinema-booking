import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  firebaseSendPasswordReset,
  firebaseSignIn,
  firebaseSignUp,
  isFirebaseConfigured,
} from '../firebase/config';
import { cinemaService } from '../services/cinemaService';
import type { UserProfile } from '../types';

const SESSION_KEY = 'cinema_booking_session_v1';
const USERS_KEY = 'cinema_booking_accounts_v1';

interface StoredAccount extends UserProfile {
  passwordHash: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  idToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  hasAdminAccount: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    city?: string;
  }) => Promise<UserProfile>;
  bootstrapAdmin: (payload: {
    fullName: string;
    email: string;
    password: string;
  }) => Promise<UserProfile>;
  updateProfile: (
    patch: Partial<Pick<UserProfile, 'fullName' | 'phone' | 'city'>>
  ) => Promise<UserProfile>;
  requestPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hashPasswordPbkdf2(password: string, saltHex?: string): Promise<string> {
  const saltBytes = saltHex ? hexToBytes(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const usedSaltHex = saltHex ?? bytesToHex(saltBytes);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return `pbkdf2_sha256$100000$${usedSaltHex}$${bytesToHex(new Uint8Array(derived))}`;
}

function legacyDigest(raw: string): string {
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash << 5) - hash + raw.charCodeAt(i);
    hash |= 0;
  }
  return `ph1_${Math.abs(hash).toString(16)}_${raw.length}`;
}

async function verifyStoredPassword(password: string, storedHash: string): Promise<{
  valid: boolean;
  needsUpgrade: boolean;
}> {
  if (storedHash.startsWith('pbkdf2_sha256$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 4) return { valid: false, needsUpgrade: false };
    const [, , saltHex] = parts;
    const candidate = await hashPasswordPbkdf2(password, saltHex);
    return {
      valid: constantTimeEqualHex(candidate, storedHash),
      needsUpgrade: false,
    };
  }
  // Support migrating legacy records transparently on next sign-in
  return {
    valid: constantTimeEqualHex(legacyDigest(password), storedHash),
    needsUpgrade: true,
  };
}

function getAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts: StoredAccount[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(accounts));
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  // Keep bearer ID token strictly in React memory (never persisted to localStorage)
  const [idToken, setIdToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasAdminAccount, setHasAdminAccount] = useState<boolean>(() =>
    getAccounts().some((a) => a.role === 'admin')
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as UserProfile;
        if (parsed?.uid && parsed?.email) {
          setUser(parsed);
        }
      }
    } catch {
      localStorage.removeItem(SESSION_KEY);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const persistSession = useCallback((profile: UserProfile | null, token: string | null = null) => {
    if (profile) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(profile));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
    setUser(profile);
    setIdToken(token);
  }, []);

  const register = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
      city?: string;
    }): Promise<UserProfile> => {
      const email = payload.email.trim().toLowerCase();
      const fullName = payload.fullName.trim();
      const phone = payload.phone.trim();

      if (fullName.length < 2) throw new Error('Họ tên phải có ít nhất 2 ký tự.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Email không hợp lệ.');
      if (payload.password.length < 8) throw new Error('Mật khẩu phải có tối thiểu 8 ký tự.');

      if (isFirebaseConfigured()) {
        const fbUser = await firebaseSignUp({
          email,
          password: payload.password,
          displayName: fullName,
        });
        // Public registration always creates 'customer' role (never 'admin')
        const profile: UserProfile = {
          uid: fbUser.localId,
          email: fbUser.email || email,
          fullName,
          phone,
          role: 'customer',
          city: payload.city || 'TP. Hồ Chí Minh',
          createdAt: new Date().toISOString(),
        };
        await cinemaService.registerCustomerRecord(profile);
        persistSession(profile, fbUser.idToken);
        return profile;
      }

      const accounts = getAccounts();
      if (accounts.some((a) => a.email.toLowerCase() === email)) {
        throw new Error('Email này đã được đăng ký tài khoản.');
      }

      // Public registration always creates 'customer' role (never 'admin')
      const profile: UserProfile = {
        uid: `usr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        email,
        fullName,
        phone,
        role: 'customer',
        city: payload.city || 'TP. Hồ Chí Minh',
        createdAt: new Date().toISOString(),
      };

      const stored: StoredAccount = {
        ...profile,
        passwordHash: await hashPasswordPbkdf2(payload.password),
      };

      saveAccounts([stored, ...accounts]);
      await cinemaService.registerCustomerRecord(profile);
      persistSession(profile, null);
      return profile;
    },
    [persistSession]
  );

  const bootstrapAdmin = useCallback(
    async (payload: { fullName: string; email: string; password: string }): Promise<UserProfile> => {
      const accounts = getAccounts();
      if (accounts.some((a) => a.role === 'admin')) {
        throw new Error('Tài khoản quản trị viên đã được thiết lập trước đó.');
      }
      const email = payload.email.trim().toLowerCase();
      const fullName = payload.fullName.trim();
      if (
        fullName.length < 2 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        payload.password.length < 8
      ) {
        throw new Error('Vui lòng nhập họ tên, email hợp lệ và mật khẩu tối thiểu 8 ký tự.');
      }

      let uid = `adm-${Date.now().toString(36)}`;
      let token: string | null = null;
      if (isFirebaseConfigured()) {
        const fbAdmin = await firebaseSignUp({
          email,
          password: payload.password,
          displayName: fullName,
        });
        uid = fbAdmin.localId;
        token = fbAdmin.idToken;
      }

      const adminProfile: UserProfile = {
        uid,
        email,
        fullName,
        phone: '1900 6886',
        role: 'admin',
        city: 'TP. Hồ Chí Minh',
        createdAt: new Date().toISOString(),
      };
      saveAccounts([
        { ...adminProfile, passwordHash: await hashPasswordPbkdf2(payload.password) },
        ...accounts,
      ]);
      setHasAdminAccount(true);
      persistSession(adminProfile, token);
      return adminProfile;
    },
    [persistSession]
  );

  const login = useCallback(
    async (emailInput: string, password: string): Promise<UserProfile> => {
      const email = emailInput.trim().toLowerCase();
      const accounts = getAccounts();

      if (isFirebaseConfigured()) {
        const fbSession = await firebaseSignIn({ email, password });
        const existingLocal = accounts.find(
          (a) => a.uid === fbSession.localId || a.email.toLowerCase() === email
        );
        const profile: UserProfile = {
          uid: fbSession.localId,
          email: fbSession.email || email,
          fullName: existingLocal?.fullName || fbSession.displayName || 'Thành viên',
          phone: existingLocal?.phone || '',
          role: existingLocal?.role === 'admin' ? 'admin' : 'customer',
          city: existingLocal?.city || 'TP. Hồ Chí Minh',
          createdAt: existingLocal?.createdAt || new Date().toISOString(),
        };
        persistSession(profile, fbSession.idToken);
        return profile;
      }

      const matched = accounts.find((a) => a.email.toLowerCase() === email);
      if (!matched) {
        throw new Error('Email hoặc mật khẩu không chính xác.');
      }
      const verified = await verifyStoredPassword(password, matched.passwordHash);
      if (!verified.valid) {
        throw new Error('Email hoặc mật khẩu không chính xác.');
      }
      if (verified.needsUpgrade) {
        matched.passwordHash = await hashPasswordPbkdf2(password);
        saveAccounts(accounts);
      }

      const { passwordHash: _omit, ...profile } = matched;
      persistSession(profile, null);
      return profile;
    },
    [persistSession]
  );

  const updateProfile = useCallback(
    async (
      patch: Partial<Pick<UserProfile, 'fullName' | 'phone' | 'city'>>
    ): Promise<UserProfile> => {
      if (!user) throw new Error('Vui lòng đăng nhập.');
      const next: UserProfile = {
        ...user,
        fullName: patch.fullName?.trim() || user.fullName,
        phone: patch.phone?.trim() ?? user.phone,
        city: patch.city?.trim() || user.city,
      };
      const accounts = getAccounts().map((a) => (a.uid === user.uid ? { ...a, ...next } : a));
      saveAccounts(accounts);
      persistSession(next, idToken);
      return next;
    },
    [user, idToken, persistSession]
  );

  const requestPasswordReset = useCallback(async (emailInput: string): Promise<void> => {
    const email = emailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Vui lòng nhập địa chỉ email hợp lệ.');
    }
    if (isFirebaseConfigured()) {
      await firebaseSendPasswordReset(email);
      return;
    }
    await new Promise((res) => setTimeout(res, 250));
  }, []);

  const logout = useCallback(async () => {
    persistSession(null, null);
  }, [persistSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        idToken,
        isLoading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        hasAdminAccount,
        login,
        register,
        bootstrapAdmin,
        updateProfile,
        requestPasswordReset,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
