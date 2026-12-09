# Phase 1.1 — Functional UI Foundation Backlog

**Branch:** `rebuild/nawakai-vnext-foundation`  
**Status:** In progress  
**Scope:** Native Android UI and local interaction only. No production AI/backend capability is implied.

## Delivered in this increment

- Android CI green on the foundation branch (see latest successful workflow run).
- Preserved the owner-provided v4 launcher/mascot ZIP at `assets/source/`.
- Added an explicit local routing preview to the chat conversation:
  - lightweight writing/conversation requests are suggested for NawakNgobrol;
  - app/site/game/build/project requests are suggested for NawakStudio;
  - the reason for the suggestion is visible;
  - Studio handoff button is available for Studio-routed turns.
- Marked the routing result as a local preview so users are not led to believe an LLM provider or task executor is connected.

## Next implementation sequence

### P1.1 — UI interaction completion
- [ ] Make onboarding choices persistent (language, display name, memory consent).
- [ ] Add real navigation actions to all drawer entries and suggestion cards.
- [ ] Replace hard-coded recent chats with local conversation storage.
- [ ] Add conversation rename, pin, archive, export and delete flows.
- [ ] Add attachment picker and selected-file preview with size/type validation.
- [ ] Make Skills searchable, inspectable and selectable; clearly mark unavailable execution.
- [ ] Make Settings controls stateful and persist appearance/language preferences.
- [ ] Add Voice interaction states with an explicit permission gate; do not simulate live audio.

### P1.2 — Brand and visual QA
- [ ] Inventory original ZIP contents and record checksums.
- [ ] Integrate verified launcher/adaptive/monochrome resources.
- [ ] Use the original mascot in the app where appropriate.
- [ ] Validate dark, light and system themes; edge-to-edge and accessibility.
- [ ] Capture phone screenshots for onboarding, drawer, chat, Studio, Voice and Settings.

### P1 exit criteria
- All visible primary controls have a real action or are explicitly disabled with an explanation.
- No fake AI response is presented as generated content.
- Chat layout follows approved direction: blue rounded user bubbles, free-flowing assistant content and floating pill composer.
- Ngobrol, Studio and Voice remain connected through one shared task/conversation context model.
- Android CI builds a debug APK; relevant UI/unit tests pass.
- Owner reviews screenshots and approves the UI foundation before backend provisioning.

## Explicitly out of scope until separately approved
- Production model/provider credentials and paid inference.
- Firebase/Firestore or production database provisioning.
- Remote Studio workers, shell execution, APK signing infrastructure or deployment.
- Always-on microphone/background listening.
- Autonomous GitHub push, deployment, publishing or destructive operations.
