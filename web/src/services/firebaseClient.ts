/**
 * Firebase Client Initialization & Structured Error Handling — NawakAi
 *
 * Env publik (Vite):
 *   VITE_FIREBASE_API_KEY
 *   VITE_FIREBASE_AUTH_DOMAIN
 *   VITE_FIREBASE_PROJECT_ID
 *   VITE_FIREBASE_STORAGE_BUCKET
 *   VITE_FIREBASE_MESSAGING_SENDER_ID
 *   VITE_FIREBASE_APP_ID
 *   VITE_FIREBASE_FIRESTORE_DATABASE_ID  (wajib untuk database Enterprise bernama!)
 *
 * Service account / private key DILARANG masuk client atau env VITE_*.
 */
import { deleteApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { browserLocalPersistence, getAuth, setPersistence, type Auth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';

export interface FirebaseClientConfig extends FirebaseOptions {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  firestoreDatabaseId?: string;
}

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
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export interface FirebaseBundle {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage;
  config: FirebaseClientConfig;
  slotId: string;
}

export function readFirebaseClientConfig(
  env: Record<string, string | undefined>
): FirebaseClientConfig | null {
  const apiKey = (env.VITE_FIREBASE_API_KEY ?? '').trim();
  const authDomain = (env.VITE_FIREBASE_AUTH_DOMAIN ?? '').trim();
  const projectId = (env.VITE_FIREBASE_PROJECT_ID ?? '').trim();
  const appId = (env.VITE_FIREBASE_APP_ID ?? '').trim();
  if (!apiKey || !authDomain || !projectId || !appId) return null;

  const storageBucket = (env.VITE_FIREBASE_STORAGE_BUCKET ?? '').trim() || undefined;
  const messagingSenderId = (env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '').trim() || undefined;
  const firestoreDatabaseId =
    (env.VITE_FIREBASE_FIRESTORE_DATABASE_ID ?? '').trim() || undefined;

  return {
    apiKey,
    authDomain,
    projectId,
    appId,
    ...(storageBucket ? { storageBucket } : {}),
    ...(messagingSenderId ? { messagingSenderId } : {}),
    ...(firestoreDatabaseId ? { firestoreDatabaseId } : {}),
  };
}

export function isFirebaseConfigured(env: Record<string, string | undefined>): boolean {
  return readFirebaseClientConfig(env) !== null;
}

const bundles = new Map<string, FirebaseBundle>();
let connectionTested = false;

export const DEFAULT_APP_SLOT = 'primary';

export function appNameForSlot(slotId: string): string {
  return slotId === DEFAULT_APP_SLOT ? '[DEFAULT]' : `nawakai-acct-${slotId}`;
}

export function getOrCreateFirebaseBundle(
  config: FirebaseClientConfig,
  slotId: string = DEFAULT_APP_SLOT
): FirebaseBundle {
  const cached = bundles.get(slotId);
  if (cached) return cached;

  const name = appNameForSlot(slotId);
  const existing = getApps().find((a) => a.name === name);
  const app = existing ?? initializeApp(config, name === '[DEFAULT]' ? undefined : name);

  const auth = getAuth(app);
  void setPersistence(auth, browserLocalPersistence).catch(() => {
    // WebView/private mode may reject explicit persistence; SDK keeps default in-memory/IDB fallback.
  });

  // CRITICAL: pass explicit firestoreDatabaseId for named Enterprise Firestore databases.
  const db = config.firestoreDatabaseId
    ? getFirestore(app, config.firestoreDatabaseId)
    : getFirestore(app);

  const storage = getStorage(app);

  const bundle: FirebaseBundle = { app, auth, db, storage, config, slotId };
  bundles.set(slotId, bundle);

  if (slotId === DEFAULT_APP_SLOT && !connectionTested) {
    connectionTested = true;
    void testFirestoreConnection(db);
  }

  return bundle;
}

export async function disposeFirebaseSlot(slotId: string): Promise<void> {
  if (slotId === DEFAULT_APP_SLOT) return;
  const bundle = bundles.get(slotId);
  bundles.delete(slotId);
  if (bundle) {
    try {
      await deleteApp(bundle.app);
    } catch {
      // Ignore cleanup errors for already-deleted app instances.
    }
  }
}

export async function testFirestoreConnection(db: Firestore): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('the client is offline')) {
      console.error('Firestore client is offline. Periksa konfigurasi VITE_FIREBASE_*.');
    }
    // Permission denied on default-deny test/connection confirms server connectivity is live.
  }
}

/**
 * Pesan error Firestore yang aman ditampilkan ke UI: singkat, bahasa
 * Indonesia, tanpa JSON mentah / uid / email / provider.
 */
export function friendlyFirestoreErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const haystack = `${code} ${raw}`.toLowerCase();
  if (
    haystack.includes('permission-denied') ||
    haystack.includes('missing or insufficient permissions')
  ) {
    return 'Perubahan disimpan di perangkat. Sinkronisasi cloud belum berhasil.';
  }
  if (haystack.includes('unavailable') || haystack.includes('offline') || haystack.includes('network')) {
    return 'Perubahan disimpan di perangkat. Koneksi belum tersedia untuk sinkronisasi.';
  }
  if (haystack.includes('unauthenticated') || haystack.includes('auth/')) {
    return 'Sesi akun belum aktif. Masuk lagi untuk menyinkronkan perubahan.';
  }
  // Pesan validasi lokal bahasa Indonesia yang sudah ramah boleh diteruskan,
  // asal bukan JSON/objek mentah.
  if (raw && !raw.trim().startsWith('{') && !raw.trim().startsWith('[') && raw.length <= 160) {
    return raw;
  }
  return 'Perubahan disimpan di perangkat. Sinkronisasi cloud belum berhasil.';
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
  authInstance?: Auth | null
): never {
  const user = authInstance?.currentUser ?? null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: user?.uid ?? null,
      email: user?.email ?? null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId ?? null,
      providerInfo:
        user?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
  };
  // Detail teknis hanya untuk log konsol, tidak pernah ke toast UI.
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(friendlyFirestoreErrorMessage(error));
}
