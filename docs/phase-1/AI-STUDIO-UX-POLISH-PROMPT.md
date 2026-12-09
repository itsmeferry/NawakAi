# Google AI Studio — Phase 1 UX Polish & Android 17 Design-System Prompt

**Project:** NawakAi vNext  
**Target implementation branch:** `ai-studio/phase-1-prototype`  
**Current reviewed commit:** `af401413f0e213e55b866f6eac40493d83d3d0af`  
**Owner:** NawakAi project owner  
**Implementation owner:** Google AI Studio  
**Review / CI owner:** ChatGPT

---

## 1. Mission

Improve the existing Phase 1 prototype so it feels exceptionally smooth, responsive, coherent, polished, and native to the **Android 17 / Material 3 Expressive** design direction.

This is a refinement task, not a product rewrite. Preserve the approved NawakAi vNext concept, feature map, navigation hierarchy, onboarding flow, and the separation of responsibilities between NawakNgobrol, NawakStudio, NawakVoice, and Skills.

Do not remove existing screens or interactions to make the UI look simpler. Do not replace working flows with static mockups. Improve the visual system and interaction quality while preserving the feature scope.

## 2. Non-negotiable design direction

- Full Android 17-inspired visual language, using Material 3 Expressive principles and native-feeling Android patterns.
- Consistent adaptive layouts for compact phones, large phones, foldables/tablets, and desktop/web preview.
- Clean, modern, friendly, minimal, and elegant. Avoid excessive futuristic effects, neon overload, or heavy glassmorphism.
- Rounded but disciplined geometry, expressive yet readable typography, clear hierarchy, meaningful whitespace, subtle tonal surfaces, and predictable interaction states.
- Maintain the NawakAi identity, existing approved launcher/mascot assets, and the supplied visual references.
- Keep the NawakVoice orb visually aligned with the supplied reference: a premium, luminous, soft-gradient orb with depth and restrained glow. Do not replace it with an unrelated waveform or generic microphone illustration.
- Preserve the chat visual direction: clean Gemini-like conversation composition, readable message hierarchy, user messages in rounded accent bubbles, assistant responses with open/free-form layout, and a compact persistent composer.

## 3. Global dynamic color system — critical

The selected color theme must recolor the **entire application**, not just a few buttons or highlights.

Implement one semantic token system and make every screen consume it. Do not scatter hard-coded blue, lime, purple, pink, or hex values through screen components.

Create complete semantic tokens for both light and dark modes, including at minimum:

- primary, on-primary, primary-container, on-primary-container
- secondary, on-secondary, secondary-container, on-secondary-container
- tertiary, on-tertiary, tertiary-container, on-tertiary-container
- background, on-background
- surface, on-surface, surface-variant, on-surface-variant
- surface-container-lowest, surface-container-low, surface-container, surface-container-high, surface-container-highest
- outline, outline-variant
- error, on-error, error-container, on-error-container
- inverse-surface, inverse-on-surface, inverse-primary
- scrim, selected, focus, pressed, disabled, success, warning, info
- chat-user-bubble, chat-assistant-surface, composer-surface
- navigation-container, navigation-selected, divider, overlay
- voice-orb base/highlight/glow colors and Studio status colors

Requirements:

1. Changing the selected palette must update all screens immediately and consistently: onboarding, Home, drawer, Ngobrol, Studio, Voice, Skills, Tasks, History, Library, Profile, Settings, dialogs, menus, cards, chips, buttons, input fields, icons, charts/status indicators, selection states, and empty/loading/error states.
2. Light and dark variants must be designed as a matched pair for every palette. Do not simply invert colors.
3. Use Android system dynamic color where supported if the product setting is set to System/Dynamic; retain the selected NawakAi palette as a user-selectable option. Explain precedence clearly in Settings.
4. Persist the user's selected theme and palette across app restarts and apply them before the first rendered screen to avoid a flash of the default palette.
5. Ensure foreground/background contrast and focus visibility. Aim for WCAG 2.2 AA contrast for text and controls.
6. Remove hard-coded utility colors used as semantic accents (for example fixed blue or lime classes) and replace them with tokens. Neutral grayscale values may remain only where they are genuinely neutral and do not encode a state or brand accent.
7. Include a theme preview in Settings that previews real components (button, card, chip, chat bubble, composer, navigation selection), not just color swatches.
8. Add a test/checklist proving that changing each palette updates every major screen.

## 4. Motion, smoothness, and interaction quality

Use motion to clarify state changes, not as decoration.

- Use short, consistent transitions for navigation, drawer, modal, bottom sheet, tabs, cards, and selection.
- Use spring-based or eased motion with restrained overshoot; avoid abrupt jumps and excessive bounce.
- Animate list insertion/removal and loading states without shifting content unexpectedly.
- Use skeletons or meaningful progress states for loading; avoid blank screens and layout flashes.
- Provide clear pressed, focused, selected, disabled, loading, success, and error states.
- Respect Android system animation scale and `prefers-reduced-motion`; provide a reduced-motion path for every decorative animation.
- Avoid expensive blur, giant shadows, excessive animated gradients, and continuously repainting large surfaces.
- Avoid updating React/Compose UI state on every audio animation frame. Throttle visual audio-level updates to a sensible rate (for example 20–30 updates/second), cancel animation frames when hidden/unmounted, and close audio resources on exit.
- Ensure all animations stop when the screen is not active and do not leak timers, listeners, media streams, or audio contexts.
- Provide haptic feedback only for meaningful actions and only where supported.

## 5. Responsive layout and Android ergonomics

Validate at narrow phone widths (320–360 dp), common phones (390–432 dp), large phones, landscape, tablet/foldable expanded widths, and web preview.

- Respect status bar, navigation bar, display cutouts, IME/keyboard, and safe drawing insets.
- No horizontal overflow, clipped text, overlapping buttons, or controls hidden behind the keyboard.
- Use adaptive navigation: bottom navigation on compact layouts and navigation rail / drawer on expanded layouts.
- Restore a clear, accessible primary bottom navigation on compact phone layouts, consistent with the supplied chat UI reference. Do not remove bottom navigation globally. It may be contextually hidden only in a deliberate immersive task/voice workspace, with an obvious back/navigation affordance.
- Keep the chat composer anchored above the keyboard and system navigation area. Attachment sheets and suggestion chips must remain reachable and scroll correctly.
- Use touch targets of at least 48 dp where practical; maintain readable type and adequate spacing.
- Studio workspace must adapt: stack panels on phones, use a purposeful multi-pane layout on tablets/desktop, and provide a clear mobile panel switcher.
- Avoid fixed heights where content can grow due to localization, font scaling, or keyboard visibility.

## 6. Screen-by-screen refinement

### Onboarding
- Refine progress, transitions, typography, selection cards, and previews.
- Ensure skip/back/continue paths work and state persists.
- Preview theme and palette choices using the actual global token system.
- Do not ask for permissions prematurely; explain why and request only at point of use.

### Home and app drawer
- Improve spacing, quick actions, suggested prompts, recent work, and empty/loading states.
- Drawer search must filter the correct items and have clear empty states.
- Keep navigation labels consistent with product naming: **NawakNgobrol, NawakStudio, NawakVoice, Skills**.
- Avoid duplicating navigation controls or showing dead-end destinations.

### NawakNgobrol
- Preserve the clean Gemini-like conversation layout and the supplied chat reference.
- User messages: rounded, theme-aware bubbles. Assistant messages: open layout with strong readable hierarchy.
- Composer stays anchored, expands appropriately, handles keyboard/IME insets, and supports attachment, image/file, voice entry, and send states.
- Provide clear streaming, cancel, retry, copy, regenerate, feedback, and error states where supported.
- Clearly label demo-only responses/actions. Do not imply a live LLM is connected if it is not.

### NawakStudio
- Keep project creation and workspace flows understandable on phones and expanded screens.
- Make project type, template, plan, files, preview, build, and activity states visually distinct.
- Clearly label simulated build output. Do not claim an APK, website, or game was actually built unless a real build pipeline produced it.
- Avoid controls that appear actionable but have no handler.

### NawakVoice
- Use the approved orb visual and meaningful IDLE, LISTENING, TRANSCRIBING, ROUTING, WORKING, SPEAKING, PAUSED, CANCELLED, and ERROR states.
- State changes must be obvious through orb motion, labels, subtle color, and accessible text—not animation alone.
- Make keyboard fallback, cancel, mute/speaker, and route-to-Ngobrol/Studio actions clear.
- Handle microphone permission denial, unavailable microphone, browser incompatibility, and interrupted sessions gracefully.
- Distinguish live microphone visualization from actual speech recognition, live LLM responses, and speech synthesis. Never present a simulated interaction as real-time AI voice functionality.

### Skills, Tasks, Library, History, Profile, Settings
- Apply the same global tokens and responsive rules.
- Make search, filters, selection, confirmations, empty states, and feedback consistent.
- Settings must include theme mode, palette selection, language, voice preferences, notifications, privacy/data controls, and app information as already scoped.
- Any updater or connectivity check must report real results; if it is only a prototype, label it as a simulation instead of showing a fake successful update.

## 7. Android native and web-preview parity

The repository contains both a native Android Kotlin/Jetpack Compose scaffold and a React/Vite Phase 1 web preview.

- Treat the web preview as a visual/interaction review surface, not proof that the native APK has identical behavior.
- Keep screen names, route intent, design tokens, navigation semantics, and interaction outcomes aligned between React and Compose.
- Implement theme tokens in both platforms using their native systems (Compose MaterialTheme color schemes and web CSS variables/design tokens).
- Do not assume a web-only CSS fix changes the Android APK.
- Do not claim native Android functionality is complete based only on a Vite preview.

## 8. Functional integrity and honest prototype boundaries

The current Phase 1 is a prototype. Keep demo data and simulated actions explicit.

- Preserve the existing route intent preview and demo task/project state unless an approved specification change is made.
- Do not introduce API keys, secrets, paid services, production databases, or external deployments.
- Do not invent working AI agent, image generation, file export, speech recognition, TTS, or build capabilities. Mark unimplemented actions as Preview/Coming soon or disable them with an explanation.
- Every visible interactive control must have a meaningful action, or be clearly disabled with a reason.
- Add error boundaries and safe fallbacks for malformed persisted local state, unavailable browser APIs, and denied permissions.
- Avoid data loss when updating local-storage schemas; add a versioned migration or safe fallback.

## 9. Required verification before handoff

Google AI Studio must complete and report:

1. TypeScript type check: `npm run lint`.
2. Production web build: `npm run build`.
3. Native Android debug build: `gradle --no-daemon --max-workers=2 :app:assembleDebug` (or the repository's configured Gradle wrapper).
4. A screen-by-screen responsive check at the widths listed above.
5. Light/dark plus every palette check across all major screens.
6. Reduced-motion check.
7. Keyboard/IME and safe-inset check on chat and Studio.
8. Voice permission denied / unavailable microphone check.
9. Navigation and back-stack check, including drawer and bottom navigation.
10. A list of known bugs, incomplete actions, and explicitly simulated features.

Do not report a check as passed unless it was actually run. Attach screenshots or short recordings from the live preview/emulator for Home, Ngobrol, Studio, Voice, Settings (palette selection), and at least one compact and one expanded layout.

## 10. GitHub collaboration rules

- Work only on `ai-studio/phase-1-prototype` for Google AI Studio implementation.
- Commit in small, descriptive units and push all work to GitHub so the owner and ChatGPT can inspect the exact source.
- Do not commit to `main`.
- Do not edit ChatGPT-owned CI/coordination documents unless a change is coordinated first.
- In each handoff, report: branch, commit SHA, changed files, implemented behavior, checks actually run, preview evidence, known issues, and next steps.
- Do not merge the branch or close the review PR; owner approval is required.
- ChatGPT owns repository/CI quality checks and review. Google AI Studio owns UI/UX and product implementation. Avoid editing the same files concurrently.

## 11. Definition of done

The refinement is ready for owner review only when:
- The full app consistently reflects the selected palette on every screen and in both light/dark modes.
- Android 17 / Material 3 Expressive visual language is consistent across native Android and web preview.
- Bottom navigation, drawer, chat composer, and immersive Voice/Studio transitions behave intentionally.
- Layouts remain usable on compact and expanded devices with no overflow or keyboard obstruction.
- Motion is smooth, restrained, interruptible, and respects reduced-motion settings.
- No visible control is misleading or dead.
- Type check, web production build, native Android build, and the listed manual checks have real evidence.
- All remaining prototype limitations are clearly documented.

**Instruction:** First inspect the current code and produce a concise implementation plan. Then implement the refinement in small commits. Do not perform a greenfield rewrite or delete existing features.
