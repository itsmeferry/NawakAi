# NawakAi — Web Client

Unified web client for **NawakAi**: a single codebase that powers the Web PWA and, wrapped by Capacitor, the Android app. It combines **NawakNgobrol**, **NawakStudio**, and **NawakVoice** with shared conversation/task state, the client-side intent/workflow routers, and the skill registry.

Text chat, Mode Berpikir (`thinking_agent`), image, research, PDF, and Studio requests go through the production BFF (`https://nawakai.onrender.com`); no provider API keys live in this client. Local state (conversations, settings, library) persists on-device via `localStorage` + IndexedDB.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Note: `npm run dev`/`npm run start` run the legacy local preview server (`server.ts` in this folder); the canonical production BFF is the repository-root `server.ts`.

## Verify Typecheck, Tests & Production Build

```bash
npm run lint
npm test
npm run build
```

## Sync to Android

```bash
npm run cap:sync
```

Then build the Android app via Android Studio or Gradle (`:app:assembleDebug` / `:app:assembleRelease`), or let GitHub Actions (`android-ci.yml`) build and publish the APK on push to `main`.
