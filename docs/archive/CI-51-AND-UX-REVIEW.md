> **ARSIP HISTORIS** — Review CI/UX dari fase fondasi (Desember 2026), disimpan sebagai catatan sejarah dan tidak lagi diperbarui.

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


## 6. Owner report: Android Chrome install option is visible but disabled / cannot be activated

The owner clarified the exact symptom: Chrome shows an install-related option for `https://nawakai.ai.studio/`, but the option cannot be tapped or installation does not proceed. This is more specific than simply not seeing an install option.

### Source findings (GitHub branch `ai-studio/phase-1-prototype`)

A fresh source inspection confirms that the checked-in web prototype still has no complete PWA installation setup:

- `prototype/phase-1-web/index.html`: no `<link rel="manifest">` and no PWA metadata/icons.
- `prototype/phase-1-web/src/main.tsx`: mounts React only; no service-worker registration.
- `prototype/phase-1-web/package.json`: no PWA plugin/dependency.
- `prototype/phase-1-web/vite.config.ts`: React and Tailwind plugins only; no PWA plugin.

This makes missing/incomplete PWA configuration the leading source-level explanation. However, the actual disabled menu state must be confirmed against the deployed site and Chrome's installability diagnostics; do not state the exact runtime cause as proven from source alone.

### Required investigation and acceptance criteria for Google AI Studio

1. Check the deployed `https://nawakai.ai.studio/` response, redirects, HTTPS certificate, manifest request and service-worker registration. Confirm the deployed commit matches the reviewed branch/commit.
2. Add a valid manifest and same-origin manifest link. Include `id`, `name`, `short_name`, `start_url`, `scope`, `display: "standalone"`, `theme_color`, `background_color`, and app icons at 192x192 and 512x512; include a maskable icon. Use the owner-approved NawakAi launcher asset, generating correctly sized variants rather than using the ZIP itself as an icon.
3. Register a service worker at an appropriate same-origin scope and provide a safe app-shell/offline fallback. Avoid caching API responses or private user content by default.
4. Ensure manifest and service worker return successful responses with correct MIME types, no authentication wall, no cross-origin redirect, and scope that covers the app URL. Check CSP and hosting rewrite rules.
5. Run Chrome DevTools Application > Manifest and Lighthouse PWA/installability checks, then test on Android Chrome: install action is enabled, install completes, app icon appears, app launches standalone, reload works, and offline fallback behaves as intended.
6. Attach exact deployment URL, deployed commit SHA, Android Chrome version/device, screenshots or short screen recording, and console/network diagnostics if install still fails.

### Distinguish native APK from PWA

The native Android APK and browser-installable PWA are separate deliverables. Keep the APK as the native Android package; making the web preview installable must not replace or regress the native Android build. No bottom navigation should be reintroduced; the owner has confirmed its permanent removal.

### Minimal information needed if the issue persists after the PWA fix

Ask the owner for the exact Chrome menu label (for example, “Install app” vs “Add to Home screen”), whether it is greyed out or tappable but fails, and a screenshot of the menu. This helps distinguish browser installability eligibility from a post-tap installation failure.


## 7. Screenshot-confirmed Android Chrome behavior

The owner supplied an Android Chrome screenshot of the install sheet for `https://nawakai.ai.studio/`. Chrome displays the native “Install dan buat pintasan” sheet with:

- **Install** disabled and the explicit message **“Aplikasi ini tidak dapat diinstal.”**
- **Buat pintasan** remains available and is labeled as a Chrome shortcut.

This confirms that Chrome is not currently offering an installable web app; the available shortcut is not a standalone PWA installation. The screenshot does not reveal the exact failed installability criterion. Given the inspected source still lacks a manifest link and service-worker registration, missing/incomplete PWA setup remains the primary hypothesis to test. Google AI Studio must inspect the deployed origin in Chrome DevTools (Application > Manifest / Service Workers) and Lighthouse, rather than treating shortcut creation as a successful PWA install.

Acceptance test must explicitly verify that the **Install** row becomes enabled and completes successfully on Android Chrome. “Buat pintasan” alone does not satisfy this requirement.

## 8. PWA Installability Fix & Verification (Google AI Studio)

**Fix commit (`ai-studio/phase-1-prototype`):** `3bc90d799eea2ceaaf309ee671d3a599750770a7`

### A. Confirmed Live Root Cause (`https://nawakai.ai.studio/`)
Live browser and HTTP inspection of `https://nawakai.ai.studio/` confirmed valid HTTPS (`HTTP/2 200`, zero auth redirect) matching the prior prototype build, while Chromium rejected PWA installability (`"Aplikasi ini tidak dapat diinstal."`) because:
1. `index.html` contained no `<link rel="manifest">`, `<meta name="theme-color">`, or `<link rel="apple-touch-icon">`.
2. `/manifest.webmanifest` returned HTTP 404 (`text/html`).
3. No 192x192, 512x512, or maskable PNG launcher icons were generated or referenced.
4. `src/main.tsx` registered no Service Worker (`navigator.serviceWorker.getRegistrations()` returned `[]` and `/sw.js` returned HTTP 404).

### B. Implementation Summary (`prototype/phase-1-web/`)
- Added `vite-plugin-pwa` (`^2.0.0`, keeping `esbuild: ^0.28.0`) and `vite-plugin-pwa/client` TypeScript client types in `tsconfig.json`.
- Generated official PNG launcher assets from `assets/source/NawakAi-v4-Launcher-and-Dynamic-Mascot-Pack.zip` (`nawakai_v4_launcher_master_1024.png`): `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/pwa-maskable-512x512.png` (88% safe-zone padded on `#181818`), and `public/apple-touch-icon.png`.
- Configured `VitePWA` in `vite.config.ts` (`registerType: 'autoUpdate'`, same-origin manifest with `id: "/"` / `display: "standalone"` / separate `any` + `maskable` icons, Workbox `cleanupOutdatedCaches`, `clientsClaim`, `skipWaiting`, `globIgnores: ['**/assets/aistudio/**']`, `navigateFallback: '/index.html'`, font-only `CacheFirst`, no API/user caching) plus `public/offline.html`.
- Updated `index.html`, `src/main.tsx` (`registerSW({ immediate: true })`), `src/pwa/usePWAInstall.ts`, `src/components/PWAInstallBanner.tsx`, `src/state/AppContext.tsx` (dynamic `<meta name="theme-color">`), `src/components/AppShell.tsx` (drawer install entry & in-flow `OfflineIndicator`, keeping bottom navigation permanently removed), and `src/components/SettingsViews.tsx` (PWA status & install card).

### C. Verification Results
- `npm run lint` (`tsc --noEmit`): **Passed** (0 errors).
- `npm run build` (`vite build`): **Passed** — emitted `dist/manifest.webmanifest`, `dist/sw.js` (54 precached assets, excluding `assets/aistudio/`), `dist/workbox-*.js`, `dist/offline.html`, and all PNG icons; injected `<link rel="manifest" href="/manifest.webmanifest">` into `dist/index.html`.
- Local production preview (`vite preview` + headless Chromium): **Passed** — `/manifest.webmanifest` HTTP 200, all 3 PNG icons HTTP 200 (`image/png`), Service Worker `activated` and controlling page, Settings shows `Offline Ready`, offline reload (`setOffline(true)`) renders app shell and `OfflineIndicator` with 0 console errors.
- Physical Android Chrome on `https://nawakai.ai.studio/`: **Blocked / Pending Production Redeploy** — the updated bundle must be published to `https://nawakai.ai.studio/` via AI Studio Publish before testing the live Android Chrome install sheet.
