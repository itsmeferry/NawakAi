# Phase 1 — CI #51 and UX Source Review

**Review date:** 2026-12-10  
**Repository:** `itsmeferry/NawakAi`  
**Reviewed branch:** `ai-studio/phase-1-prototype`  
**Reviewed commit:** `7c01e46613210bfdd5a89012d524da8130631b7c`

## 1. CI result: PASS

Android CI #51 completed successfully on the AI Studio branch.

| Job / step | Result |
|---|---|
| Android `:app:assembleDebug` | PASS |
| Android APK artifact upload | PASS |
| Web dependency installation | PASS |
| TypeScript check (`npm run lint`) | PASS |
| Vite production build (`npm run build`) | PASS |

Run: https://github.com/itsmeferry/NawakAi/actions/runs/48375921342  
Commit: https://github.com/itsmeferry/NawakAi/commit/7c01e46613210bfdd5a89012d524da8130631b7c

The `NawakAi-debug-apk` artifact is available in the run. CI success proves the configured compile/type-check/build tasks passed; it does not prove device UX, accessibility, backend connectivity, or feature completeness.

## 2. Dependency follow-up

The previous npm `ERESOLVE` conflict was resolved by changing `devDependencies.esbuild` from `^0.25.0` to `^0.28.0`, compatible with the Vite 8 peer range observed in the failed run.

At the reviewed commit, `prototype/phase-1-web/package-lock.json` is absent and the workflow uses `npm install`. Follow-up recommendation: commit a generated lockfile from the AI Studio web workspace and then change CI to `npm ci` for deterministic installs. Do not create a hand-written lockfile.

## 3. Source-level UX review

Files inspected at the reviewed commit include:

- `prototype/phase-1-web/src/components/AppShell.tsx`
- `prototype/phase-1-web/src/theme/tokens.ts`
- `prototype/phase-1-web/src/index.css`
- `prototype/phase-1-web/src/state/AppContext.tsx`
- `prototype/phase-1-web/src/components/VoiceOrb.tsx`
- `prototype/phase-1-web/src/components/VoiceView.tsx`
- Home, Ngobrol, Studio, Skills, Onboarding and Settings views

### Improvements observed

- The web prototype now has a broad semantic token set in `theme/tokens.ts`.
- AppContext resolves the selected palette and light/dark mode, persists onboarding preferences, and applies token variables.
- The orb and Voice UI consume palette-driven CSS variables.
- Main shell surfaces, navigation drawer, cards and controls use semantic `--md-*` variables.
- A targeted scan of the inspected screen files found no obvious hard-coded Tailwind blue/lime/purple/pink accent utility classes in those files. Theme definition hex values are expected in the token catalogue.

### Navigation decision — owner confirmed

The owner has explicitly confirmed that **bottom navigation is intentionally and permanently removed**. This is an approved product decision, not a bug. Keep the app-drawer-based navigation and do not restore bottom navigation on phone or expanded layouts unless the owner changes this decision.

The previous review incorrectly requested its restoration; that request is withdrawn.

### Runtime validation still required

Source inspection and CI do not establish that palette changes visually recolor every screen, that keyboard/composer insets behave on real devices, or that animations are smooth under load. AI Studio should attach Live Preview screenshots/video or a screen-by-screen QA checklist for light/dark and each palette, plus narrow-phone and expanded-width layouts.

## 4. Ownership boundary

Google AI Studio owns the user-facing Compose/web UI and Live Preview implementation. ChatGPT owns CI, coordination documentation, build troubleshooting and review. This report makes no product UI source changes. The draft PR remains open; no merge to `main` is authorized.

## 5. Web preview installability — separate follow-up

The owner reports that the published web preview at https://nawakai.ai.studio/ opens in a browser but cannot be installed on Android. The web app source inspected at commit `7c01e46613210bfdd5a89012d524da8130631b7c` currently has no visible PWA setup: `index.html` has no Web App Manifest link, `main.tsx` only mounts React and imports CSS (no service-worker registration), and `package.json` does not include a PWA plugin. Therefore this web preview is currently a normal Vite web app, not yet a complete installable PWA. This source finding explains why the browser may not offer installation; it does not establish the exact behavior of the live hosted deployment, which should be checked in Chrome DevTools / Android Chrome.

If the owner wants install-from-browser, Google AI Studio should implement PWA support as a separate deliverable: valid `manifest.webmanifest` with app name/short name, `start_url`, `scope`, `display: standalone`, theme/background colors, 192x192 and 512x512 icons (including maskable icon), HTTPS hosting, and a service worker with an appropriate offline/app-shell strategy. Confirm correct MIME types and that manifest/service worker are served at the site origin. Test Chrome Android installability and launch behavior. Do not confuse this PWA deliverable with the native Android APK build; APK remains the primary native install package.

The exact install failure message and device/browser are not yet supplied, so this is a source-based diagnosis rather than a confirmed runtime diagnosis.
