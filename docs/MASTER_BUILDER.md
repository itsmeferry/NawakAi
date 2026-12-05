# NawakAi — Master Builder

**Standalone Personal AI Assistant | Web PWA + Android**

| Field | Value |
|---|---|
| Project | NawakAi |
| Application ID | `com.nawakai.fsw` |
| Initial version | `0.1.0-beta` |
| Version code | `1` |
| Platforms | Web PWA and Android |
| Android target | API 36 for the current preview module; Android 17 / API 37 is a future revisit after SDK/device validation |
| AI engine | Google Gemini API |
| Development workspace | Google AI Studio |
| Backend | Firebase Authentication and Cloud Firestore |
| Local cache | IndexedDB |
| Owner | itsmefsw |
| Repository | https://github.com/itsmeferry/NawakAi |

## 1. Product vision

NawakAi is an independent personal AI assistant. It evolves from the embedded assistant previously associated with WargaKITA-17 into a standalone product with its own application identity, interface, data layer, AI orchestration, and release lifecycle.

The intended experience is a modern unified assistant interface with a modular Skills architecture. The product must remain extensible without coupling its core interface to any single skill.

## 2. Reference repositories

### WargaKITA-17
https://github.com/itsmeferry/WargaKITA-17

Use as a reference for the former embedded NawakAi implementation, behavior, and visual context. Do not retain runtime dependency on WargaKITA-17.

### agent-itsmefsw
https://github.com/itsmeferry/agent-itsmefsw

Use as the source for a later Skills inventory and compatibility audit. Do not bulk-migrate or activate skills during the initial UI/UX phases.

## 3. Official launcher asset policy

The Owner has supplied an official launcher asset package named `NawakAi-Launcher-W.zip`.

**The supplied launcher package is the authoritative visual source. Do not redraw, regenerate, redesign, or replace the character or launcher icon.**

The integration phase must inspect and reuse the supplied adaptive foreground/background, monochrome layer, density resources, theme variants, manifest aliases, and icon-switching code where technically compatible. Preserve the artwork. Document any incompatibility and request Owner approval before altering official assets.

The archive must be available in the active project workspace before its contents can be audited or copied. A filename or prior description is not proof that its contents have been integrated.

## 4. Product principles

- UI/UX first; production AI and Skills execution later.
- Independent application and data ownership.
- Modular, replaceable implementation boundaries.
- Mobile-first, responsive, accessible interface.
- Consistent Web and Android experience with platform-appropriate behavior.
- Document decisions and validation evidence.
- Distinguish verified, estimated, mock, and planned behavior.
- No unapproved destructive changes.
- No phase is COMPLETE without evidence and Owner approval.

## 5. Planned architecture

The intended logical layers are:

1. **Presentation:** screens, design system, navigation, responsive layouts.
2. **Application:** use cases, state, validation, user workflows.
3. **AI orchestration:** Gemini integration, context assembly, routing, task lifecycle.
4. **Skills:** registry, metadata, permission checks, execution adapters.
5. **Data:** Firebase services, repositories, IndexedDB cache and synchronization.
6. **Platform:** PWA and Android-specific integration.

The final technology choices and folder structure must be validated during project foundation work rather than assumed from this logical model.

## 6. Data and AI direction

Planned services:
- Gemini API for language understanding and response generation.
- Firebase Authentication for identity.
- Cloud Firestore for user profiles, conversations, messages, memory records, task history, and skill configuration.
- IndexedDB for local cache, drafts, offline-aware UI, and synchronization support.

Security requirements:
- Do not embed privileged API secrets in client bundles.
- Define Firestore security rules before production data access.
- Scope user data by authenticated identity.
- Validate permissions before any tool or skill execution.
- Provide user-visible controls for stored memory and conversation data.

## 7. Skills direction

Audit `agent-itsmefsw` and produce a catalog before integration. Each skill should eventually document its identifier, name, description, version, category, capabilities, dependencies, permissions, configuration schema, execution contract, status, and validation.

Initial statuses: Planned, Available, Disabled, Coming Soon, Requires Configuration, Deprecated.

## 8. Development phases

| Phase | Scope | Gate |
|---|---|---|
| 00 | Repository and project governance | Audit and baseline approved |
| 01 | Design System and UI Foundation | Design system reviewed and approved |
| 02 | Splash and authentication UX | Phase 01 approved |
| 03 | Unified Chat and Command Hub UX | Previous phase approved |
| 04 | Skill Drawer / Bottom Sheet UX | Previous phase approved |
| 05 | Memory Management UX | Previous phase approved |
| 06 | Settings and personalization UX | Previous phase approved |
| 07 | UI/UX audit | Owner approval |
| 08+ | App foundation, Firebase, Gemini, router, skills, platform, CI/CD | Individually authorized |

The current authorization is Phase 01. A preview-only Android Compose module is explicitly authorized for Phase 01 validation. Later phases remain planned and are not implicitly approved for implementation.

## 9. Phase 01 scope

Phase 01 establishes:
- Design principles and visual identity rules.
- Dynamic Color strategy and semantic color roles.
- Typography and iconography rules.
- Spacing, shape, elevation, and surface hierarchy.
- Reusable component foundations.
- Motion and interaction principles.
- Responsive and platform foundation for Web and Android.

Phase 01 is design-system work. It does not authorize implementation of authentication, production chat, Firebase, Gemini, or Skills execution.

## 10. Documentation governance

- Keep the master builder at `docs/MASTER_BUILDER.md`.
- Keep phase specifications under `docs/phases/`.
- Keep design-system specifications under `docs/design-system/`.
- Keep decision records under `docs/decisions/`.
- Keep audit evidence under `docs/audits/`.
- Keep Gemini AI Studio reports under `docs/GEMINI/` (independent report and interactive review).
- Keep ChatGPT review reports separately under `docs/reports/chatgpt-reviews/`.

Each report should identify phase, report ID, date, scope, changed files, implementation/design details, validation evidence, known issues, pending decisions, and approval status.

## 11. Phase lifecycle

Use these statuses consistently:
- DRAFT
- PROPOSED
- PENDING_OWNER_APPROVAL
- APPROVED
- IN_PROGRESS
- READY_FOR_AUDIT
- COMPLETE
- BLOCKED
- DEFERRED

A phase may be marked COMPLETE only after its deliverables are reviewed, validation evidence is recorded, and the Owner explicitly approves the result.

## 12. Owner approval rule

Do not infer approval from silence or from approval of a different phase. Any material change to an approved decision requires a documented proposal and Owner approval.

**Master rule:** Design First. Document Everything. Validate Every Phase. Owner Approval Before Progression.


## 13. Owner-approved Phase 01 decisions

- Repository initialization: approved.
- Android Dynamic Color: primary theme strategy.
- Brand fallback direction: Aurora Signature from official launcher #01.
- Default anchors: Aurora Ink `#181622`, Aurora Pink `#F472B6`, Aurora Pearl `#FAF5FF`, Aurora Rose `#EC4899`.
- Earlier Indigo Blue + Soft Violet / Cool Neutral proposal is superseded; retained for historical traceability.
- Detailed token values remain subject to visual and accessibility audit.
- Phase 01 is currently IN_PROGRESS; no implementation or later-phase authorization is implied.

See `docs/decisions/ADR-001-DYNAMIC-COLOR-AND-BRAND-FALLBACK.md` and `docs/phases/PHASE-01-DESIGN-SYSTEM.md` for the recorded decision and current work status.


## 14. Owner authorization addendum — Phase 01 Android preview harness (2026-12-04)

This addendum supersedes any earlier sentence that Phase 01 prohibits creation of an Android module. The Owner has explicitly authorized an Android app module **only as a visual and component-validation harness for Phase 01 Final Audit**.

The authorized module uses Kotlin, Jetpack Compose, and Material 3 under `app/`, with application ID `com.nawakai.fsw`. It may demonstrate design-system components and local-only UI states. It must not connect Gemini API, Firebase, authentication, persistent memory, production chat, or Skills execution. It does not authorize Phase 02.

The module is source-added but build/runtime verification is still required. See `app/README.md`.

The official Owner-provided launcher pack remains authoritative and must be integrated unchanged. If its original binary archive is not present in the repository workspace, leave launcher integration blocked; do not generate substitute artwork or claim integration.
