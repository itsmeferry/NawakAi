/**
 * Adapter Firebase Auth + Firestore -> LoginClientLike
 *
 * Memungkinkan LoginView (port ACC) tetap menggunakan kontrak LoginClientLike
 * sambil menjalankan Firebase Auth, transaksi username atomik, dan rollback aman.
 */
import type { FirebaseBundle } from './firebaseClient';
import {
  sendResetPasswordFirebase,
  signInWithEmailFirebase,
  signInWithGoogleFirebase,
  signUpWithEmailFirebase,
} from './firebaseAuth';
import type { LoginClientLike } from './loginFlow';
import { checkUsernameAvailableFirestore } from './userProfile';

export function createFirebaseLoginAdapter(
  bundle: FirebaseBundle,
  opts?: {
    getLanguage?: () => string | null;
    getColorTheme?: () => string | null;
    onSignedIn?: (result: {
      uid: string;
      isNew: boolean;
      emailVerified: boolean;
      isDeveloperClaim: boolean;
      onboardingCompleted: boolean;
      slotId: string;
    }) => void;
  }
): LoginClientLike {
  return {
    auth: {
      async signInWithPassword({ email, password }) {
        const res = await signInWithEmailFirebase(bundle.auth, bundle.db, email, password);
        if (!res.ok) {
          return { data: { user: null }, error: { message: res.error } };
        }
        opts?.onSignedIn?.({
          uid: res.uid,
          isNew: res.isNew,
          emailVerified: res.emailVerified,
          isDeveloperClaim: res.isDeveloperClaim,
          onboardingCompleted: res.onboardingCompleted,
          slotId: bundle.slotId,
        });
        return { data: { user: { id: res.uid } }, error: null };
      },

      async signUp({ email, password, options }) {
        const meta = options?.data ?? {};
        const res = await signUpWithEmailFirebase(bundle.auth, bundle.db, email, password, {
          nickname: typeof meta.nickname === 'string' ? meta.nickname : undefined,
          username: typeof meta.username === 'string' ? meta.username : undefined,
          language: opts?.getLanguage?.() ?? undefined,
          colorTheme: opts?.getColorTheme?.() ?? undefined,
        });
        if (!res.ok) {
          return { data: { user: null, session: null }, error: { message: res.error } };
        }
        opts?.onSignedIn?.({
          uid: res.uid,
          isNew: res.isNew,
          emailVerified: res.emailVerified,
          isDeveloperClaim: res.isDeveloperClaim,
          onboardingCompleted: res.onboardingCompleted,
          slotId: bundle.slotId,
        });
        return {
          data: {
            user: { id: res.uid },
            session: res.user,
          },
          error: null,
        };
      },

      async signInWithOAuth({ provider }) {
        if (provider !== 'google') {
          return { error: { message: 'Provider tidak didukung.' } };
        }
        const res = await signInWithGoogleFirebase(bundle.auth, bundle.db);
        if (!res.ok) {
          return { error: { message: res.error } };
        }
        opts?.onSignedIn?.({
          uid: res.uid,
          isNew: res.isNew,
          emailVerified: res.emailVerified,
          isDeveloperClaim: res.isDeveloperClaim,
          onboardingCompleted: res.onboardingCompleted,
          slotId: bundle.slotId,
        });
        return { error: null };
      },

      async resetPasswordForEmail(email) {
        const res = await sendResetPasswordFirebase(bundle.auth, email);
        if (!res.ok) {
          return { error: { message: res.error } };
        }
        return { error: null };
      },
    },

    async checkUsername(candidate: string) {
      const current = bundle.auth.currentUser;
      const state = await checkUsernameAvailableFirestore(bundle.db, candidate, {
        email: current?.email ?? null,
        emailVerified: current?.emailVerified ?? false,
      });
      return state;
    },
  };
}
