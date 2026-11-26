import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  auth,
  firestoreDb,
  googleAuthProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type {LanguageMode} from '../types/prompt';

export type ClientPlatform = 'mobile' | 'desktop' | 'pwa';

interface VaultMetricsInput {
  language: LanguageMode;
  promptsCount: number;
  projectsCount: number;
}

interface FirebaseAuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signingIn: boolean;
  myVisitCount: number | null;
  signInWithGoogle: () => Promise<'ok' | 'cancelled' | 'error'>;
  signOutUser: () => Promise<void>;
  syncVaultMetrics: (metrics: VaultMetricsInput) => void;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

function detectClientPlatform(): ClientPlatform {
  if (typeof window === 'undefined') return 'desktop';
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    Boolean((window.navigator as Navigator & {standalone?: boolean}).standalone);
  if (isStandalone) return 'pwa';
  const isMobile =
    /Android|iPhone|iPad|iPod|Mobile/i.test(window.navigator.userAgent) ||
    window.innerWidth < 768;
  return isMobile ? 'mobile' : 'desktop';
}

function sanitizeText(value: string | null | undefined, maxLen: number): string {
  return (value || '').trim().slice(0, maxLen);
}

function clampInt(value: number, min: number, max: number): number {
  const n = Math.floor(Number.isFinite(value) ? value : min);
  return Math.max(min, Math.min(max, n));
}

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildSafeSessionId(uid: string): string {
  const cleanPrefix = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'u';
  const rand = Math.random().toString(36).slice(2, 10);
  return `${cleanPrefix}_${Date.now()}_${rand}`.slice(0, 128);
}

export const FirebaseAuthProvider: React.FC<{children: React.ReactNode}> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [myVisitCount, setMyVisitCount] = useState<number | null>(null);

  const metricsRef = useRef<VaultMetricsInput>({
    language: 'ar',
    promptsCount: 0,
    projectsCount: 0,
  });

  const recordedUidRef = useRef<string | null>(null);
  const currentVisitCountRef = useRef<number>(1);
  const syncTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        recordedUidRef.current = null;
        setMyVisitCount(null);
      }
    });
    return () => unsubscribe();
  }, []);

  const isAdmin = useMemo(() => {
    if (!user || !user.emailVerified || !user.email) return false;
    return user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  }, [user]);

  // Record user visit & session once per signed-in session
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    if (recordedUidRef.current === user.uid) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    let cancelled = false;
    recordedUidRef.current = user.uid;

    const recordSession = async () => {
      const userPath = `app_users/${user.uid}`;
      const userRef = doc(firestoreDb, 'app_users', user.uid);
      const platform = detectClientPlatform();
      const {language, promptsCount, projectsCount} = metricsRef.current;

      const safeDisplayName = sanitizeText(user.displayName, 120);
      const safeEmail = sanitizeText(user.email, 200);
      const safePhoto = sanitizeText(user.photoURL, 500);
      const safePrompts = clampInt(promptsCount, 0, 100000);
      const safeProjects = clampInt(projectsCount, 0, 10000);

      let nextVisitCount = 1;
      try {
        const snap = await getDoc(userRef);
        if (cancelled) return;

        if (!snap.exists()) {
          nextVisitCount = 1;
          await setDoc(userRef, {
            uid: user.uid,
            displayName: safeDisplayName,
            email: safeEmail,
            photoURL: safePhoto,
            language,
            platform,
            visitCount: 1,
            promptsCount: safePrompts,
            projectsCount: safeProjects,
            createdAt: serverTimestamp(),
            lastSeenAt: serverTimestamp(),
          });
        } else {
          const data = snap.data();
          const prevCount =
            typeof data.visitCount === 'number' && data.visitCount >= 1
              ? Math.floor(data.visitCount)
              : 1;
          nextVisitCount = Math.min(1000000, prevCount + 1);
          await updateDoc(userRef, {
            displayName: safeDisplayName,
            email: safeEmail,
            photoURL: safePhoto,
            language,
            platform,
            visitCount: nextVisitCount,
            promptsCount: safePrompts,
            projectsCount: safeProjects,
            lastSeenAt: serverTimestamp(),
          });
        }

        if (cancelled) return;
        currentVisitCountRef.current = nextVisitCount;
        setMyVisitCount(nextVisitCount);
      } catch (err) {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          recordedUidRef.current = null;
          return;
        }
        try {
          handleFirestoreError(err, OperationType.WRITE, userPath);
        } catch {
          // Error logged in structured JSON format; keep local-first vault functional
        }
        return;
      }

      const sessionId = buildSafeSessionId(user.uid);
      const sessionPath = `usage_sessions/${sessionId}`;
      try {
        await setDoc(doc(firestoreDb, 'usage_sessions', sessionId), {
          uid: user.uid,
          dateKey: getUtcDateKey(),
          language,
          platform,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        if (typeof navigator !== 'undefined' && !navigator.onLine) return;
        try {
          handleFirestoreError(err, OperationType.CREATE, sessionPath);
        } catch {
          // Structured error logged without interrupting user vault
        }
      }
    };

    void recordSession();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const syncVaultMetrics = useCallback(
    (metrics: VaultMetricsInput) => {
      const prev = metricsRef.current;
      const changed =
        prev.language !== metrics.language ||
        prev.promptsCount !== metrics.promptsCount ||
        prev.projectsCount !== metrics.projectsCount;

      metricsRef.current = metrics;

      if (!changed) return;
      if (!authReady || !user || !user.emailVerified) return;
      if (recordedUidRef.current !== user.uid) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;

      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }

      syncTimerRef.current = window.setTimeout(async () => {
        const userPath = `app_users/${user.uid}`;
        try {
          await updateDoc(doc(firestoreDb, 'app_users', user.uid), {
            language: metricsRef.current.language,
            platform: detectClientPlatform(),
            promptsCount: clampInt(metricsRef.current.promptsCount, 0, 100000),
            projectsCount: clampInt(metricsRef.current.projectsCount, 0, 10000),
            visitCount: currentVisitCountRef.current,
            lastSeenAt: serverTimestamp(),
          });
        } catch (err) {
          if (typeof navigator !== 'undefined' && !navigator.onLine) return;
          try {
            handleFirestoreError(err, OperationType.UPDATE, userPath);
          } catch {
            // Structured error logged
          }
        }
      }, 2500);
    },
    [authReady, user]
  );

  useEffect(() => {
    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<'ok' | 'cancelled' | 'error'> => {
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
      return 'ok';
    } catch (err) {
      const code = (err as {code?: string})?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return 'cancelled';
      }
      return 'error';
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const value = useMemo<FirebaseAuthContextValue>(
    () => ({
      user,
      authReady,
      isAdmin,
      signingIn,
      myVisitCount,
      signInWithGoogle,
      signOutUser,
      syncVaultMetrics,
    }),
    [user, authReady, isAdmin, signingIn, myVisitCount, signInWithGoogle, signOutUser, syncVaultMetrics]
  );

  return (
    <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>
  );
};

export function useFirebaseAuth(): FirebaseAuthContextValue {
  const ctx = useContext(FirebaseAuthContext);
  if (!ctx) {
    throw new Error('useFirebaseAuth must be used inside FirebaseAuthProvider');
  }
  return ctx;
}
