# Changelog

## 2026-12-17 — Initial AAS integration

- Registered all 21 AAS Recommended Specialized Plugin packs.
- Pinned the upstream reference to AAS v22.5.0.
- Added a machine-readable registry for the pack catalog.
- Added Gemini / Google AI Studio task-context adaptation guidance.
- Defined task-scoped activation rather than loading all skills into every prompt.
- Kept upstream skill content referenced and retrieved on demand; no full third-party catalog vendoring.
- No application source code, build configuration, runtime behavior, or existing architecture was changed.

## 2026-12-17 — Task-scoped runtime routing

- Added deterministic routing metadata for all 21 AAS packs in `server/skillActivation.ts`.
- Connected task-level pack selection to the existing orchestrator and prompt engine.
- Added selected pack IDs to orchestration traces and exposed the activation plan in the run result.
- Added routing tests for Android/design/QA selection, intent fallback, and short-token false positives.
- No individual upstream `SKILL.md` content is fetched or loaded in this increment; no new agents, tools, permissions, database schema, or OmniRoute behavior were added.
