# NawakAi Firestore Security Spec (Phase 0 & Red Team Audit)

## Data Invariants
1. Setiap `users/{uid}` hanya dapat dibaca oleh pemilik (`request.auth.uid == uid`) atau Developer terverifikasi (`request.auth.token.role == 'developer' && request.auth.token.email_verified == true`).
2. `users/{uid}` tidak dapat di-`list` oleh pengguna biasa, dan tidak dapat dihapus (`delete: false`).
3. Client tidak dapat mengubah `uid`, `createdAt`, `role`, `subscriptionPlan`, `subscriptionSource`, atau menurunkan `onboardingCompleted` dari `true` ke `false`.
4. `usernames/{usernameLower}` tidak menyimpan email/PII (`uid`, `username`, `createdAt` saja), tidak dapat di-`list`, dan harus dibuat atomik bersama `users/{uid}` (`existsAfter` + `getAfter`).
5. Username `itsmefsw` hanya boleh diklaim oleh token dengan `email == 'fsurya1992@gmail.com'` dan `email_verified == true`.
6. Timestamp `createdAt`, `updatedAt`, `lastLoginAt`, dan `onboardingCompletedAt` wajib memakai `request.time`.

## Dirty Dozen Payloads (harus `PERMISSION_DENIED`)
1. Tamu membaca `users/userA`.
2. Pengguna B membaca `users/userA`.
3. Pengguna B mengubah `users/userA.displayName`.
4. Pengguna A melakukan `list` pada koleksi `users`.
5. Pengguna A membuat `users/userA` dengan `role: "developer"`.
6. Pengguna A mengupdate `users/userA` dengan `role: "developer"` atau `subscriptionPlan: "premium"`.
7. Pengguna A menyisipkan ghost field (`isAdmin: true`) pada `users/userA`.
8. Pengguna A menurunkan `onboardingCompleted` dari `true` ke `false`.
9. Pengguna A mengisi `displayName` sepanjang > 60 karakter atau `photoURL` non-HTTPS.
10. Pengguna A mengklaim `usernames/itsmefsw` dengan email lain.
11. Email `fsurya1992@gmail.com` dengan `email_verified: false` mencoba mengklaim `usernames/itsmefsw`.
12. Pengguna B membuat `usernames/alice` padahal dokumen sudah dimiliki Pengguna A, atau melakukan `list` pada `usernames`.

## Test Runner
Jalankan dengan Java + Firebase Emulator:
```bash
firebase emulators:exec --only firestore "node --test firestore.rules.test.ts"
```
(Lihat `firestore.rules.test.ts` — memerlukan `@firebase/rules-unit-testing` dan JDK lokal/CI.)
