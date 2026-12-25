/**
 * Firestore Security Rules Emulator Tests — NawakAi
 *
 * Prasyarat: JDK + Firebase CLI + @firebase/rules-unit-testing.
 * Jalankan:
 *   npm i -D @firebase/rules-unit-testing (di luar bundle client)
 *   firebase emulators:exec --only firestore "npx tsx --test firestore.rules.test.ts"
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

const PROJECT_ID = 'nawakai-rules-test';
let testEnv: RulesTestEnvironment;

function baseUserPayload(uid: string, overrides: Record<string, unknown> = {}) {
  return {
    uid,
    email: `${uid}@example.com`,
    emailVerified: true,
    displayName: 'Nawak User',
    username: null,
    usernameLower: null,
    photoURL: null,
    phoneNumber: null,
    phoneVerified: false,
    ageGroup: null,
    subscriptionPlan: 'free',
    subscriptionSource: 'firebase',
    providerIds: ['password'],
    role: 'user',
    onboardingCompleted: false,
    onboardingCompletedAt: null,
    language: 'id',
    colorTheme: 'burgundy_klasik',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    lastLoginAt: serverTimestamp(),
    ...overrides,
  };
}

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'firestore.rules'), 'utf8'),
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

after(async () => {
  await testEnv.cleanup();
});

test('tamu tidak bisa membaca atau menulis profil', async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'users/alice'), baseUserPayload('alice'));
  });
  const guestDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(guestDb, 'users/alice')));
  await assertFails(setDoc(doc(guestDb, 'users/alice'), baseUserPayload('alice')));
});

test('pengguna A tidak bisa membaca, mengubah, atau list profil B', async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'users/alice'), baseUserPayload('alice'));
    await setDoc(doc(ctx.firestore(), 'users/bob'), baseUserPayload('bob'));
  });
  const bobDb = testEnv
    .authenticatedContext('bob', { email: 'bob@example.com', email_verified: true })
    .firestore();
  await assertFails(getDoc(doc(bobDb, 'users/alice')));
  await assertFails(updateDoc(doc(bobDb, 'users/alice'), { displayName: 'Hack', updatedAt: serverTimestamp() }));
  await assertFails(getDocs(collection(bobDb, 'users')));
});

test('pengguna tidak bisa set role developer, premium, atau ghost field', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();
  await assertFails(setDoc(doc(aliceDb, 'users/alice'), baseUserPayload('alice', { role: 'developer' })));
  await assertFails(setDoc(doc(aliceDb, 'users/alice'), baseUserPayload('alice', { subscriptionPlan: 'premium' })));
  await assertFails(setDoc(doc(aliceDb, 'users/alice'), baseUserPayload('alice', { isAdmin: true })));
  await assertSucceeds(setDoc(doc(aliceDb, 'users/alice'), baseUserPayload('alice')));
  await assertFails(updateDoc(doc(aliceDb, 'users/alice'), { role: 'developer', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(aliceDb, 'users/alice'), { subscriptionPlan: 'premium', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(aliceDb, 'users/alice'), { isAdmin: true, updatedAt: serverTimestamp() }));
});

test('onboardingCompleted hanya boleh false -> true (tidak bisa diturunkan)', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();
  await assertSucceeds(setDoc(doc(aliceDb, 'users/alice'), baseUserPayload('alice')));
  await assertSucceeds(
    updateDoc(doc(aliceDb, 'users/alice'), {
      onboardingCompleted: true,
      onboardingCompletedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    updateDoc(doc(aliceDb, 'users/alice'), {
      onboardingCompleted: false,
      onboardingCompletedAt: null,
      updatedAt: serverTimestamp(),
    })
  );
});

test('developer claim terverifikasi bisa membaca profil dan list users', async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'users/alice'), baseUserPayload('alice'));
  });
  const devDb = testEnv
    .authenticatedContext('ferry', {
      email: 'fsurya1992@gmail.com',
      email_verified: true,
      role: 'developer',
    })
    .firestore();
  await assertSucceeds(getDoc(doc(devDb, 'users/alice')));
  await assertSucceeds(getDocs(collection(devDb, 'users')));
});

test('username valid atomik sekali; duplikat oleh uid lain ditolak; list usernames ditolak', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();
  await assertSucceeds(
    runTransaction(aliceDb, async (tx) => {
      tx.set(doc(aliceDb, 'usernames/alice_one'), {
        uid: 'alice',
        username: 'alice_one',
        createdAt: serverTimestamp(),
      });
      tx.set(
        doc(aliceDb, 'users/alice'),
        baseUserPayload('alice', { username: 'alice_one', usernameLower: 'alice_one' })
      );
    })
  );

  const bobDb = testEnv
    .authenticatedContext('bob', { email: 'bob@example.com', email_verified: true })
    .firestore();
  await assertFails(
    runTransaction(bobDb, async (tx) => {
      tx.set(doc(bobDb, 'usernames/alice_one'), {
        uid: 'bob',
        username: 'alice_one',
        createdAt: serverTimestamp(),
      });
      tx.set(
        doc(bobDb, 'users/bob'),
        baseUserPayload('bob', { username: 'alice_one', usernameLower: 'alice_one' })
      );
    })
  );
  await assertFails(getDocs(collection(bobDb, 'usernames')));
});

test('username itsmefsw hanya berhasil untuk fsurya1992@gmail.com terverifikasi', async () => {
  const otherDb = testEnv
    .authenticatedContext('other', { email: 'other@example.com', email_verified: true })
    .firestore();
  await assertFails(
    runTransaction(otherDb, async (tx) => {
      tx.set(doc(otherDb, 'usernames/itsmefsw'), {
        uid: 'other',
        username: 'itsmefsw',
        createdAt: serverTimestamp(),
      });
      tx.set(
        doc(otherDb, 'users/other'),
        baseUserPayload('other', {
          email: 'other@example.com',
          username: 'itsmefsw',
          usernameLower: 'itsmefsw',
        })
      );
    })
  );

  const unverifiedOwnerDb = testEnv
    .authenticatedContext('ferry', { email: 'fsurya1992@gmail.com', email_verified: false })
    .firestore();
  await assertFails(
    runTransaction(unverifiedOwnerDb, async (tx) => {
      tx.set(doc(unverifiedOwnerDb, 'usernames/itsmefsw'), {
        uid: 'ferry',
        username: 'itsmefsw',
        createdAt: serverTimestamp(),
      });
      tx.set(
        doc(unverifiedOwnerDb, 'users/ferry'),
        baseUserPayload('ferry', {
          email: 'fsurya1992@gmail.com',
          emailVerified: false,
          username: 'itsmefsw',
          usernameLower: 'itsmefsw',
        })
      );
    })
  );

  const ownerDb = testEnv
    .authenticatedContext('ferry', { email: 'fsurya1992@gmail.com', email_verified: true })
    .firestore();
  await assertSucceeds(
    runTransaction(ownerDb, async (tx) => {
      tx.set(doc(ownerDb, 'usernames/itsmefsw'), {
        uid: 'ferry',
        username: 'itsmefsw',
        createdAt: serverTimestamp(),
      });
      tx.set(
        doc(ownerDb, 'users/ferry'),
        baseUserPayload('ferry', {
          email: 'fsurya1992@gmail.com',
          emailVerified: true,
          username: 'itsmefsw',
          usernameLower: 'itsmefsw',
        })
      );
    })
  );
});
