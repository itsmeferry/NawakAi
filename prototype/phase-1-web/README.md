# NawakAi vNext — Phase 1 Interactive Prototype

UI/UX foundation prototype for **NawakAi vNext**, combining **NawakNgobrol**, **NawakStudio**, and **NawakVoice** with a shared local task context and deterministic preview router.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Verify Typecheck & Production Build

```bash
npm run lint
npm run build
```

## Phase 1 Scope Notes

- All responses, builds, and voice flows run in **local preview/demo mode** (`localStorage` persistence).
- No live LLM gateway, shell execution, APK signing, or always-on microphone capture is enabled in Phase 1.
