import { auth, googleProvider } from '@/lib/firebaseClient';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
} from 'firebase/auth';

export const db = {
  auth: {
    isAuthenticated: async () => {
      return !!auth.currentUser || !!localStorage.getItem('poker_auth_user');
    },
    me: async () => {
      const fbUser = auth.currentUser;
      if (fbUser) {
        return {
          id: fbUser.uid,
          email: fbUser.email,
          full_name: fbUser.displayName || fbUser.email?.split('@')[0] || 'VIP Player',
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'VIP Player',
          photoURL: fbUser.photoURL,
          role: 'user',
          emailVerified: fbUser.emailVerified,
        };
      }
      const u = localStorage.getItem('poker_auth_user');
      if (!u) return null;
      try {
        return JSON.parse(u);
      } catch {
        return null;
      }
    },
    redirectToLogin: (url) => {
      const target = url || window.location.href;
      window.location.href = `/login?returnTo=${encodeURIComponent(target)}`;
    },
    loginViaEmailPassword: async (email, password) => {
      if (!email || !password) throw new Error('Email and password are required');
      let u;
      try {
        const res = await signInWithEmailAndPassword(auth, email, password);
        u = res.user;
      } catch (e) {
        const errCode = /** @type {{ code?: string }} */ (e)?.code;
        if (errCode === 'auth/user-not-found') {
          const res = await createUserWithEmailAndPassword(auth, email, password);
          u = res.user;
        } else {
          throw e;
        }
      }
      const userObj = {
        id: u.uid,
        email: u.email,
        full_name: u.displayName || u.email?.split('@')[0] || 'VIP Player',
        displayName: u.displayName || u.email?.split('@')[0] || 'VIP Player',
        role: 'user',
        emailVerified: u.emailVerified,
      };
      localStorage.setItem('poker_auth_user', JSON.stringify(userObj));
      localStorage.setItem('base44_access_token', await u.getIdToken());
      return userObj;
    },
    loginWithProvider: async (_provider, returnTo) => {
      const res = await signInWithPopup(auth, googleProvider);
      const u = res.user;
      const userObj = {
        id: u.uid,
        email: u.email,
        full_name: u.displayName || u.email?.split('@')[0] || 'VIP Player',
        displayName: u.displayName || u.email?.split('@')[0] || 'VIP Player',
        photoURL: u.photoURL,
        role: 'user',
        emailVerified: u.emailVerified,
      };
      localStorage.setItem('poker_auth_user', JSON.stringify(userObj));
      localStorage.setItem('base44_access_token', await u.getIdToken());
      if (returnTo) {
        window.location.href = returnTo;
      }
      return userObj;
    },
    resetPasswordRequest: async (email) => {
      if (email) {
        await sendPasswordResetEmail(auth, email).catch(() => {});
      }
      return true;
    },
    resetPassword: async (_token, _password) => true,
    logout: (redirectUrl) => {
      firebaseSignOut(auth).catch(() => {});
      localStorage.removeItem('poker_auth_user');
      localStorage.removeItem('base44_access_token');
      localStorage.removeItem('token');
      if (redirectUrl) {
        window.location.href = redirectUrl;
      }
    },
  },
  app: {
    getPublicSettings: async () => {
      return { id: 'live-casino', public_settings: {} };
    },
  },
};

export const base44 = db;
export default db;
