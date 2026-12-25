#!/usr/bin/env node
/**
 * Bootstrap Developer Role untuk pemilik NawakAi (idempotent).
 *
 * TIDAK PERNAH di-bundle ke client web/ atau app/.
 * Jalankan secara lokal oleh Ferry setelah login + verifikasi email:
 *
 *   npm --prefix /tmp/admin-tools install firebase-admin
 *   GOOGLE_APPLICATION_CREDENTIALS=/path/di-luar-repo/service-account.json \
 *   FIREBASE_PROJECT_ID=prismatic-quarter-h4cnq \
 *   FIREBASE_DATABASE_ID=ai-studio-nawakaivnext-1514059f-6987-4d2c-a8d8-bdc98e6a6f3c \
 *   node scripts/bootstrap-developer.mjs
 *
 * DILARANG menaruh service-account.json di dalam repo atau mengirimkannya lewat chat.
 */
import { initializeApp, applicationDefault, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const OWNER_EMAIL = 'fsurya1992@gmail.com';
const OWNER_USERNAME = 'itsmefsw';

async function main() {
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.error(
      'ERROR: GOOGLE_APPLICATION_CREDENTIALS belum diatur. Arahkan ke file service account JSON di LUAR repo.'
    );
    process.exit(1);
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim() || undefined;
  const databaseId = process.env.FIREBASE_DATABASE_ID?.trim() || '(default)';

  if (!getApps().length) {
    initializeApp({
      credential: applicationDefault(),
      ...(projectId ? { projectId } : {}),
    });
  }

  const auth = getAuth();
  const db = databaseId === '(default)' ? getFirestore() : getFirestore(databaseId);

  let user;
  try {
    user = await auth.getUserByEmail(OWNER_EMAIL);
  } catch (err) {
    console.error(
      `ERROR: Akun ${OWNER_EMAIL} belum terdaftar di Firebase Auth. Silakan login/daftar dulu di aplikasi.`,
      err instanceof Error ? err.message : err
    );
    process.exit(1);
  }

  if (!user.emailVerified) {
    console.error(
      `ERROR: Email ${OWNER_EMAIL} belum terverifikasi. Verifikasi email terlebih dahulu (atau login via Google).`
    );
    process.exit(1);
  }

  const existingClaims = user.customClaims || {};
  await auth.setCustomUserClaims(user.uid, {
    ...existingClaims,
    role: 'developer',
  });
  console.log(`OK: Custom claim role="developer" diterapkan untuk UID ${user.uid}.`);

  const userRef = db.collection('users').doc(user.uid);
  const usernameRef = db.collection('usernames').doc(OWNER_USERNAME);

  await db.runTransaction(async (tx) => {
    const usernameSnap = await tx.get(usernameRef);
    if (usernameSnap.exists && usernameSnap.data()?.uid !== user.uid) {
      throw new Error(
        `Username @${OWNER_USERNAME} sedang dipegang UID lain (${usernameSnap.data()?.uid}). Batalkan untuk pemeriksaan manual.`
      );
    }

    const userSnap = await tx.get(userRef);
    const now = FieldValue.serverTimestamp();

    if (!usernameSnap.exists) {
      tx.set(usernameRef, {
        uid: user.uid,
        username: OWNER_USERNAME,
        createdAt: now,
      });
    }

    if (!userSnap.exists) {
      tx.set(userRef, {
        uid: user.uid,
        email: OWNER_EMAIL,
        emailVerified: true,
        displayName: user.displayName || 'Ferry Surya Windy',
        username: OWNER_USERNAME,
        usernameLower: OWNER_USERNAME,
        photoURL: user.photoURL || null,
        phoneNumber: user.phoneNumber || null,
        phoneVerified: Boolean(user.phoneNumber),
        ageGroup: null,
        subscriptionPlan: 'developer',
        subscriptionSource: 'firebase',
        providerIds: user.providerData.map((p) => p.providerId),
        role: 'developer',
        onboardingCompleted: false,
        onboardingCompletedAt: null,
        language: 'id',
        colorTheme: 'burgundy_klasik',
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
      });
    } else {
      tx.update(userRef, {
        email: OWNER_EMAIL,
        emailVerified: true,
        username: OWNER_USERNAME,
        usernameLower: OWNER_USERNAME,
        role: 'developer',
        subscriptionPlan: 'developer',
        subscriptionSource: 'firebase',
        updatedAt: now,
      });
    }
  });

  console.log(
    `OK: Profil users/${user.uid} dan usernames/${OWNER_USERNAME} tersinkron sebagai Developer.`
  );
  console.log(
    'Langkah berikutnya: logout-login atau ketuk Segarkan Status Akun di menu Profil agar ID token baru (getIdToken(true)) terbaca.'
  );
}

main().catch((err) => {
  console.error('BOOTSTRAP GAGAL:', err instanceof Error ? err.message : err);
  process.exit(1);
});
