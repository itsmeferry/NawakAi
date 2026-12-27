# CI Server Tests — Tahap 6 Optimasi Engine

## Masalah

Workflow `android-ci.yml` hanya terpicu perubahan `web/**`, `app/**`, dan file
Android/Firebase. PR yang hanya menyentuh `server/**` (tahap 1–5 optimasi
engine, backtest, memory, verifier, video) tidak menjalankan CI sama sekali,
dan `npm test` di `web/` hanya mencakup test web — test server
(`server/__tests__/*.test.ts`) tidak pernah jalan otomatis.

## Solusi

Workflow baru `.github/workflows/server-ci.yml` khusus perubahan
`server/**` (+ `web/package.json`/`package-lock.json`): `npm ci`, type check,
`npm test`, lalu test server dengan
`NODE_PATH=${{ github.workspace }}/web/node_modules` (wajib: test server
mengimpor paket dari `web/node_modules`, mis. `dotenv` via `server/config.ts`;
tanpa itu gagal `Cannot find module` — terverifikasi lokal, dengan
`NODE_PATH` test server lulus semua).

## Kenapa belum diterapkan langsung

GitHub App Muse tidak punya izin menulis `.github/workflows/*`
(403 `Resource not accessible by integration`, dicoba 2026-12-27 pada branch
`ci/server-tests-tahap6` basis main `fe0f9f0` v0.11.97-beta). Penerapan lewat
AI Studio/Ferry dengan prompt sederhana di bawah; merge menunggu ACC Ferry.
Workflow/docs saja: tanpa bump versi.

---

# Prompt AI Studio — CI Server Tests NawakAi (Tahap 6)

Salin-tempel prompt di bawah ini ke AI Studio.

---

Sync dulu ke `main` terbaru repo NawakAi dan catat basisnya (commit + versi). Kalau basis sudah berubah dari yang kusebut, berhenti dan laporkan dulu.

Tugasmu satu saja: buat file baru `.github/workflows/server-ci.yml` persis seperti YAML di bawah, commit ke branch `ci/server-tests-tahap6` (sudah ada, basis main `fe0f9f0`, v0.11.97-beta), lalu buka PR ke `main`. Jangan ubah file lain, jangan bump versi, jangan merge — merge menunggu ACC Ferry.

Alasan: CI Android hanya terpicu perubahan `web/**`/`app/**`, jadi PR server tidak pernah menjalankan test. Workflow baru ini menjalankan `npm test` + test server khusus untuk perubahan `server/**`.

```yaml
name: Server CI

on:
  push:
    branches:
      - main
    paths:
      - "server/**"
      - "web/package.json"
      - "web/package-lock.json"
      - ".github/workflows/server-ci.yml"
  pull_request:
    branches:
      - main
    paths:
      - "server/**"
      - "web/package.json"
      - "web/package-lock.json"
      - ".github/workflows/server-ci.yml"
  workflow_dispatch:

permissions:
  contents: read

jobs:
  server-tests:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: web
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "24"
          cache: "npm"
          cache-dependency-path: web/package-lock.json

      - name: Install dependencies
        run: npm ci --no-audit --no-fund

      - name: Type check
        run: npm run lint

      - name: Run web unit tests
        run: npm test

      - name: Run server tests
        env:
          NODE_PATH: ${{ github.workspace }}/web/node_modules
        run: npx tsx --test ../server/__tests__/*.test.ts
```

Catatan penting: `NODE_PATH` wajib ada — test server mengimpor paket dari `web/node_modules` (mis. `dotenv` lewat `server/config.ts`), tanpa itu test gagal `Cannot find module`. Sudah diverifikasi lokal: dengan `NODE_PATH` test server lulus semua.

Setelah PR terbuka, laporkan link PR + apakah workflow terpicu dan hijau. Jangan merge.
