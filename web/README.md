# NawakAi — Web Client

Unified web client for **NawakAi**: a single codebase that powers the Web PWA and, wrapped by Capacitor, the Android app. It combines **NawakNgobrol**, **NawakStudio**, and **NawakVoice** with shared conversation/task state, the client-side intent/workflow routers, and the skill registry.

Text chat, Mode Berpikir (`thinking_agent`), image, research, PDF, and Studio requests go through the production BFF (`https://nawakai.onrender.com`); no provider API keys live in this client. Local state (conversations, settings, library) persists on-device via `localStorage` + IndexedDB.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. `npm run dev`/`npm run start` run the canonical repository-root `server.ts` BFF (the script links `web/node_modules` at the repository root first when needed). Server environment variables belong in the repository-root `.env` (see root `.env.example`); client `VITE_*` variables for local Vite builds belong in `web/.env.local`.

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
