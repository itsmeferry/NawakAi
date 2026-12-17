## Skill Intelligence & Quality Layer

- Added task-stack detection for native Android, React Native, Flutter, React web, Python, multi-stack and unknown tasks.
- Added compatibility filtering before upstream retrieval; React Native/Expo-only and Python-only guidance is excluded from incompatible tasks.
- Added detection for contradictory mandatory package-manager and frontend-framework directives. Conflicting skill context is withheld from model injection.
- Added a quality report with stack, relevance percentage, exclusions, conflict count and pass/warning/degraded status.
- Added privacy-minimal usage telemetry containing skill IDs and counts only; no prompt body or raw skill text is stored.
- Added deterministic backtest cases for Android-native, React Native, Python mismatch, instruction conflicts, graceful upstream failure and telemetry privacy.
- Added Planner and QA Reviewer diagnostics to orchestrator traces. No new agent, permission, database table, provider route or persistent telemetry store was introduced.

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

## 2026-12-17 — Individual AAS skill resolution

- Generated a pinned metadata snapshot for all 301 skill entries across the 21 registered packs, sourced from AAS v22.5.0 `docs/users/bundles.md` and `skills_index.json`.
- Added `server/aasSkillResolver.ts` to rank individual skills within selected packs and fetch at most three relevant `SKILL.md` entrypoints.
- Restricted retrieval to `raw.githubusercontent.com/sickn33/agentic-awesome-skills/v22.5.0`, validated catalog paths, rejected redirects, added timeout/streaming-size limits, per-skill and aggregate prompt budgets, and in-memory caching.
- Marked retrieved content as untrusted third-party guidance; skill text does not grant tools, permissions or authorization.
- Linked resolver into the existing orchestrator; reports loaded skill IDs, source URLs, risk labels and fetch failures in `skillActivation`.
- Upstream failures degrade gracefully; linked resources, scripts, binaries and dependencies are not fetched or executed.
- Added resolver tests for pinned source URLs, bounded selection, untrusted-content boundaries, upstream failure and no-match behavior.
- No new agents, permissions, database schema, or OmniRoute behavior.
