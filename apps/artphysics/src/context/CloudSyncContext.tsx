import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import type { SimulatorId } from '../physics/curriculum';
import type { FitModelType } from '../physics/tracker';

export type ThemePreference = 'auto' | 'light' | 'dark';

export interface UserProfileDoc {
  uid: string;
  displayName: string;
  email: string;
  themePreference: ThemePreference;
  completedTopics: string[];
  exploredSimulators: string[];
  solvedProblemsCount: number;
}

export interface ProblemAttemptDoc {
  problemId: string;
  solved: boolean;
  attempts: number;
  lastAnswer: string;
}

export interface SavedExperimentPoint {
  t: number;
  x: number;
  y: number;
}

export interface ExperimentDoc {
  id: string;
  title: string;
  mediaType: 'photo' | 'video' | 'demo';
  scaleMetersPerPx: number;
  fps: number;
  pointCount: number;
  avgSpeed: number;
  maxSpeed: number;
  estimatedG: number;
  uncertaintyG?: number;
  rSquared: number;
  fitModel?: FitModelType;
  axisAngleDeg?: number;
  points: SavedExperimentPoint[];
  updatedAtLabel: string;
}

export interface SimPresetDoc {
  id: string;
  title: string;
  simType: SimulatorId;
  params: Record<string, number>;
}

export interface SharedSnapshotData {
  kind: 'simulator' | 'experiment';
  title: string;
  payload: unknown;
}

interface CloudSyncContextValue {
  user: User | null;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  isDark: boolean;
  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  completedTopics: string[];
  exploredSimulators: string[];
  problemAttempts: Record<string, ProblemAttemptDoc>;
  experiments: ExperimentDoc[];
  simPresets: SimPresetDoc[];
  toggleTopicMastery: (topicId: string) => Promise<void>;
  markSimulatorExplored: (simId: SimulatorId) => Promise<void>;
  recordProblemAttempt: (
    problemId: string,
    solved: boolean,
    normalizedAnswer: string
  ) => Promise<void>;
  saveExperiment: (input: {
    title: string;
    mediaType: 'photo' | 'video' | 'demo';
    scaleMetersPerPx: number;
    fps: number;
    avgSpeed: number;
    maxSpeed: number;
    estimatedG: number;
    uncertaintyG?: number;
    rSquared: number;
    fitModel?: FitModelType;
    axisAngleDeg?: number;
    points: SavedExperimentPoint[];
  }) => Promise<boolean>;
  deleteExperiment: (experimentId: string) => Promise<void>;
  saveSimPreset: (input: {
    title: string;
    simType: SimulatorId;
    params: Record<string, number>;
  }) => Promise<boolean>;
  deleteSimPreset: (presetId: string) => Promise<void>;
  createSharedSnapshot: (input: {
    kind: 'simulator' | 'experiment';
    title: string;
    payload: unknown;
  }) => Promise<string | null>;
  loadSharedSnapshot: (shareId: string) => Promise<SharedSnapshotData | null>;
  syncBanner: string | null;
  dismissSyncBanner: () => void;
}

const CloudSyncContext = createContext<CloudSyncContextValue | null>(null);

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return cleaned.length > 0 ? cleaned : `id_${Date.now()}`;
}

function clampFinite(val: number, min: number, max: number, fallback = 0): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function generateShareId(): string {
  const bytes = new Uint8Array(9);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `sh_${hex}`;
}

export function CloudSyncProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncBanner, setSyncBanner] = useState<string | null>(null);

  const [systemDark, setSystemDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const [themePreference, setThemePreferenceState] = useState<ThemePreference>('auto');
  const [completedTopics, setCompletedTopics] = useState<string[]>([]);
  const [exploredSimulators, setExploredSimulators] = useState<string[]>([]);
  const [problemAttempts, setProblemAttempts] = useState<Record<string, ProblemAttemptDoc>>({});
  const [experiments, setExperiments] = useState<ExperimentDoc[]>([]);
  const [simPresets, setSimPresets] = useState<SimPresetDoc[]>([]);
  const [profileBootstrapped, setProfileBootstrapped] = useState(false);

  const isDark = themePreference === 'auto' ? systemDark : themePreference === 'dark';

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';
  }, [isDark]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfileBootstrapped(false);
        setCompletedTopics([]);
        setExploredSimulators([]);
        setProblemAttempts({});
        setExperiments([]);
        setSimPresets([]);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid || !user) return;
    let active = true;

    const ensureProfile = async () => {
      const profilePath = `users/${uid}`;
      const profileRef = doc(db, 'users', uid);
      try {
        const snap = await getDoc(profileRef);
        if (!snap.exists()) {
          const safeDisplayName = (user.displayName?.trim() || 'Estudiante').slice(0, 120);
          const safeEmail = (user.email?.trim() || 'student@artemistudio.app').slice(0, 254);
          await setDoc(profileRef, {
            uid,
            displayName: safeDisplayName,
            email: safeEmail,
            themePreference: 'auto',
            completedTopics: [],
            exploredSimulators: [],
            solvedProblemsCount: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        if (active) setProfileBootstrapped(true);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, profilePath);
      }
    };

    void ensureProfile();
    return () => {
      active = false;
    };
  }, [authReady, uid, user]);

  useEffect(() => {
    if (!authReady || !uid || !profileBootstrapped) return;

    const profilePath = `users/${uid}`;
    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        if (data.themePreference === 'auto' || data.themePreference === 'light' || data.themePreference === 'dark') {
          setThemePreferenceState(data.themePreference);
        }
        setCompletedTopics(Array.isArray(data.completedTopics) ? data.completedTopics : []);
        setExploredSimulators(Array.isArray(data.exploredSimulators) ? data.exploredSimulators : []);
      },
      (error) => handleFirestoreError(error, OperationType.GET, profilePath)
    );

    const attemptsPath = `users/${uid}/problemAttempts`;
    const attemptsQuery = query(
      collection(db, 'users', uid, 'problemAttempts'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const unsubAttempts = onSnapshot(
      attemptsQuery,
      (snap) => {
        const next: Record<string, ProblemAttemptDoc> = {};
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          next[docSnap.id] = {
            problemId: String(d.problemId || docSnap.id),
            solved: Boolean(d.solved),
            attempts: Number(d.attempts || 1),
            lastAnswer: String(d.lastAnswer || ''),
          };
        });
        setProblemAttempts(next);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, attemptsPath)
    );

    const expPath = `users/${uid}/experiments`;
    const expQuery = query(
      collection(db, 'users', uid, 'experiments'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(30)
    );
    const unsubExperiments = onSnapshot(
      expQuery,
      (snap) => {
        const list: ExperimentDoc[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const ts = d.updatedAt?.toDate ? d.updatedAt.toDate() : null;
          const fitModel: FitModelType =
            d.fitModel === 'linear' || d.fitModel === 'sinusoidal' || d.fitModel === 'exponential'
              ? d.fitModel
              : 'quadratic';
          list.push({
            id: docSnap.id,
            title: String(d.title || 'Experimento'),
            mediaType: d.mediaType === 'photo' || d.mediaType === 'video' ? d.mediaType : 'demo',
            scaleMetersPerPx: Number(d.scaleMetersPerPx || 0.005),
            fps: Number(d.fps || 30),
            pointCount: Number(d.pointCount || 0),
            avgSpeed: Number(d.avgSpeed || 0),
            maxSpeed: Number(d.maxSpeed || 0),
            estimatedG: Number(d.estimatedG || 0),
            uncertaintyG: Number(d.uncertaintyG || 0),
            rSquared: Number(d.rSquared || 0),
            fitModel,
            axisAngleDeg: Number(d.axisAngleDeg || 0),
            points: Array.isArray(d.points) ? d.points : [],
            updatedAtLabel: ts
              ? ts.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })
              : 'Ahora',
          });
        });
        setExperiments(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, expPath)
    );

    const presetsPath = `users/${uid}/simPresets`;
    const presetsQuery = query(
      collection(db, 'users', uid, 'simPresets'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(30)
    );
    const unsubPresets = onSnapshot(
      presetsQuery,
      (snap) => {
        const list: SimPresetDoc[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const simType: SimulatorId =
            d.simType === 'pendulum' ||
            d.simType === 'orbit' ||
            d.simType === 'lorentz' ||
            d.simType === 'waves'
              ? d.simType
              : 'projectile';
          list.push({
            id: docSnap.id,
            title: String(d.title || 'Configuración'),
            simType,
            params: typeof d.params === 'object' && d.params !== null ? d.params : {},
          });
        });
        setSimPresets(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, presetsPath)
    );

    return () => {
      unsubProfile();
      unsubAttempts();
      unsubExperiments();
      unsubPresets();
    };
  }, [authReady, uid, profileBootstrapped]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setSyncBanner(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo iniciar sesión.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('No se pudo completar el acceso con Google.');
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthLoading(true);
    try {
      await firebaseSignOut(auth);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const setThemePreference = useCallback(
    async (pref: ThemePreference) => {
      setThemePreferenceState(pref);
      if (!uid || !profileBootstrapped) return;
      const path = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), {
          themePreference: pref,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid, profileBootstrapped]
  );

  const toggleTopicMastery = useCallback(
    async (topicId: string) => {
      const safeId = sanitizeId(topicId);
      const next = completedTopics.includes(safeId)
        ? completedTopics.filter((id) => id !== safeId)
        : [...completedTopics, safeId].slice(0, 30);

      setCompletedTopics(next);

      if (!uid || !profileBootstrapped) {
        setSyncBanner('Inicia sesión para guardar tu progreso.');
        return;
      }

      const path = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), {
          completedTopics: next,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [completedTopics, uid, profileBootstrapped]
  );

  const markSimulatorExplored = useCallback(
    async (simId: SimulatorId) => {
      if (exploredSimulators.includes(simId)) return;
      const next = [...exploredSimulators, simId].slice(0, 10);
      setExploredSimulators(next);

      if (!uid || !profileBootstrapped) return;
      const path = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), {
          exploredSimulators: next,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [exploredSimulators, uid, profileBootstrapped]
  );

  const recordProblemAttempt = useCallback(
    async (problemId: string, solved: boolean, normalizedAnswer: string) => {
      const safeId = sanitizeId(problemId);
      const prev = problemAttempts[safeId];
      const nextSolved = prev?.solved ? true : solved;
      const nextAttempts = Math.min(1000, (prev?.attempts ?? 0) + 1);
      const safeAnswer = normalizedAnswer.slice(0, 64);

      const updatedMap = {
        ...problemAttempts,
        [safeId]: {
          problemId: safeId,
          solved: nextSolved,
          attempts: nextAttempts,
          lastAnswer: safeAnswer,
        },
      };
      setProblemAttempts(updatedMap);

      if (!uid || !profileBootstrapped) {
        setSyncBanner('Inicia sesión para conservar tus problemas resueltos.');
        return;
      }

      const attemptPath = `users/${uid}/problemAttempts/${safeId}`;
      const attemptRef = doc(db, 'users', uid, 'problemAttempts', safeId);
      try {
        if (!prev) {
          await setDoc(attemptRef, {
            ownerId: uid,
            problemId: safeId,
            solved: nextSolved,
            attempts: nextAttempts,
            lastAnswer: safeAnswer,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(attemptRef, {
            solved: nextSolved,
            attempts: nextAttempts,
            lastAnswer: safeAnswer,
            updatedAt: serverTimestamp(),
          });
        }

        const totalSolved = Object.values(updatedMap).filter((a) => a.solved).length;
        await updateDoc(doc(db, 'users', uid), {
          solvedProblemsCount: clampFinite(totalSolved, 0, 500, 0),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, attemptPath);
      }
    },
    [problemAttempts, uid, profileBootstrapped]
  );

  const saveExperiment = useCallback(
    async (input: {
      title: string;
      mediaType: 'photo' | 'video' | 'demo';
      scaleMetersPerPx: number;
      fps: number;
      avgSpeed: number;
      maxSpeed: number;
      estimatedG: number;
      uncertaintyG?: number;
      rSquared: number;
      fitModel?: FitModelType;
      axisAngleDeg?: number;
      points: SavedExperimentPoint[];
    }): Promise<boolean> => {
      const safeTitle = input.title.trim().slice(0, 100) || 'Experimento cinemático';
      const boundedPoints = input.points.slice(0, 120).map((p) => ({
        t: Number(p.t.toFixed(4)),
        x: Number(p.x.toFixed(4)),
        y: Number(p.y.toFixed(4)),
      }));

      if (!uid || !profileBootstrapped) {
        setSyncBanner('Inicia sesión para guardar experimentos.');
        return false;
      }

      const expId = `exp_${Date.now()}`;
      const expPath = `users/${uid}/experiments/${expId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'experiments', expId), {
          ownerId: uid,
          title: safeTitle,
          mediaType: input.mediaType,
          scaleMetersPerPx: clampFinite(input.scaleMetersPerPx, 1e-6, 100, 0.005),
          fps: clampFinite(input.fps, 1, 2000, 30),
          pointCount: boundedPoints.length,
          avgSpeed: clampFinite(input.avgSpeed, 0, 100000, 0),
          maxSpeed: clampFinite(input.maxSpeed, 0, 100000, 0),
          estimatedG: clampFinite(input.estimatedG, -1000, 1000, 0),
          uncertaintyG: clampFinite(input.uncertaintyG ?? 0, 0, 1000, 0),
          rSquared: clampFinite(input.rSquared, 0, 1, 0),
          fitModel: input.fitModel ?? 'quadratic',
          axisAngleDeg: clampFinite(input.axisAngleDeg ?? 0, -180, 180, 0),
          points: boundedPoints,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, expPath);
      }
    },
    [uid, profileBootstrapped]
  );

  const deleteExperiment = useCallback(
    async (experimentId: string) => {
      if (!uid || !profileBootstrapped) return;
      const safeId = sanitizeId(experimentId);
      const expPath = `users/${uid}/experiments/${safeId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'experiments', safeId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, expPath);
      }
    },
    [uid, profileBootstrapped]
  );

  const saveSimPreset = useCallback(
    async (input: {
      title: string;
      simType: SimulatorId;
      params: Record<string, number>;
    }): Promise<boolean> => {
      const safeTitle = input.title.trim().slice(0, 80) || 'Configuración 3D';
      const entries = Object.entries(input.params).slice(0, 8);
      const cleanParams: Record<string, number> = {};
      for (const [k, v] of entries) {
        cleanParams[k] = Number.isFinite(v) ? Number(v.toFixed(3)) : 0;
      }

      if (!uid || !profileBootstrapped) {
        setSyncBanner('Inicia sesión para guardar configuraciones.');
        return false;
      }

      const presetId = `preset_${Date.now()}`;
      const path = `users/${uid}/simPresets/${presetId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'simPresets', presetId), {
          ownerId: uid,
          title: safeTitle,
          simType: input.simType,
          params: cleanParams,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [uid, profileBootstrapped]
  );

  const deleteSimPreset = useCallback(
    async (presetId: string) => {
      if (!uid || !profileBootstrapped) return;
      const safeId = sanitizeId(presetId);
      const path = `users/${uid}/simPresets/${safeId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'simPresets', safeId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [uid, profileBootstrapped]
  );

  const createSharedSnapshot = useCallback(
    async (input: {
      kind: 'simulator' | 'experiment';
      title: string;
      payload: unknown;
    }): Promise<string | null> => {
      if (!uid || !profileBootstrapped) {
        setSyncBanner('Inicia sesión con Google para generar enlaces compartibles.');
        return null;
      }
      const shareId = generateShareId();
      const payloadJson = JSON.stringify(input.payload).slice(0, 19500);
      const safeTitle = input.title.trim().slice(0, 100) || 'Enlace compartido';
      const path = `sharedSnapshots/${shareId}`;
      try {
        await setDoc(doc(db, 'sharedSnapshots', shareId), {
          ownerId: uid,
          kind: input.kind,
          title: safeTitle,
          payloadJson,
          createdAt: serverTimestamp(),
        });
        return shareId;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [uid, profileBootstrapped]
  );

  const loadSharedSnapshot = useCallback(
    async (shareId: string): Promise<SharedSnapshotData | null> => {
      const safeId = sanitizeId(shareId);
      try {
        const snap = await getDoc(doc(db, 'sharedSnapshots', safeId));
        if (!snap.exists()) return null;
        const d = snap.data();
        const kind = d.kind === 'experiment' ? 'experiment' : 'simulator';
        const payload = JSON.parse(String(d.payloadJson || '{}'));
        return {
          kind,
          title: String(d.title || 'Enlace compartido'),
          payload,
        };
      } catch {
        return null;
      }
    },
    []
  );

  const value = useMemo<CloudSyncContextValue>(
    () => ({
      user,
      authReady,
      authLoading,
      authError,
      isDark,
      themePreference,
      setThemePreference,
      signInWithGoogle,
      signOut,
      completedTopics,
      exploredSimulators,
      problemAttempts,
      experiments,
      simPresets,
      toggleTopicMastery,
      markSimulatorExplored,
      recordProblemAttempt,
      saveExperiment,
      deleteExperiment,
      saveSimPreset,
      deleteSimPreset,
      createSharedSnapshot,
      loadSharedSnapshot,
      syncBanner,
      dismissSyncBanner: () => setSyncBanner(null),
    }),
    [
      user,
      authReady,
      authLoading,
      authError,
      isDark,
      themePreference,
      setThemePreference,
      signInWithGoogle,
      signOut,
      completedTopics,
      exploredSimulators,
      problemAttempts,
      experiments,
      simPresets,
      toggleTopicMastery,
      markSimulatorExplored,
      recordProblemAttempt,
      saveExperiment,
      deleteExperiment,
      saveSimPreset,
      deleteSimPreset,
      createSharedSnapshot,
      loadSharedSnapshot,
      syncBanner,
    ]
  );

  return <CloudSyncContext.Provider value={value}>{children}</CloudSyncContext.Provider>;
}

export function useCloudSync(): CloudSyncContextValue {
  const ctx = useContext(CloudSyncContext);
  if (!ctx) {
    throw new Error('useCloudSync must be used inside CloudSyncProvider');
  }
  return ctx;
}
