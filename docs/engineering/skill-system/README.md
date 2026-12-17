# NawakAi Engineering Skill System

**Status:** Runtime pack routing + on-demand individual skill loading
**Source:** [Agentic Awesome Skills](https://github.com/sickn33/agentic-awesome-skills)  
**Pinned catalog release:** `v22.5.0`  
**Catalog snapshot:** 3,823 skills (AAS registry marker: 2026-12-16)  
**Scope:** All 21 AAS Recommended Specialized Plugin packs

## Purpose

This directory connects the complete AAS specialized-pack catalog to NawakAi's engineering workflow. It is a lightweight registry and Gemini adaptation layer—not a fork of AAS and not a claim that every AAS skill is natively executable inside Google AI Studio.

The AAS catalog remains the source of truth for skill contents. NawakAi stores a compact, version-pinned metadata snapshot for the 301 entries belonging to the 21 selected packs. At runtime, it selects a small relevant subset and retrieves only those upstream `SKILL.md` files from the pinned release.

## What's included

- [PACK-CATALOG.md](./PACK-CATALOG.md): all 21 specialized packs and their intended NawakAi use.
- [AGENT-SKILL-MAPPING.md](./AGENT-SKILL-MAPPING.md): mapping of all 21 packs to the existing nine NawakAi agents, including primary/support roles and activation workflow.
- [SKILL-REGISTRY.json](./SKILL-REGISTRY.json): machine-readable pack registry pinned to AAS v22.5.0.
- [AAS-SKILL-CATALOG.json](./AAS-SKILL-CATALOG.json): pinned metadata and exact upstream paths for the 301 individual skill entries across all 21 packs.
- [GEMINI-AI-STUDIO.md](./GEMINI-AI-STUDIO.md): instructions for adapting and activating AAS skills in the Google AI Studio workflow.
- [CHANGELOG.md](./CHANGELOG.md): integration history.

## Operating model

1. Discover the task and identify the relevant domain.
2. Intent Analyst classifies the task and suggests skill domains.
3. Planner selects the smallest useful set of individual skills and assigns them to existing agents.
4. Runtime resolves the most relevant individual skills from the selected pack metadata, then retrieves their `SKILL.md` files from the pinned AAS release.
5. The resolver injects a bounded amount of third-party guidance into the active model context, with source attribution and explicit untrusted-content boundaries.
6. Adapt the selected guidance to NawakAi's actual stack and existing project decisions.
7. Orchestrator enforces scope, budgets, approvals and task lifecycle.
8. QA Reviewer independently validates important outputs and reports evidence.
9. Record useful additions or incompatibilities as they are discovered during real work.

## Runtime activation (implemented)

- `server/skillActivation.ts` scores task text against the 21 registered pack domains and selects up to four relevant packs (bounded to six by the helper).
- The activation plan records each selected pack's primary and supporting roles from the existing nine-agent map.
- `server/orchestrator.ts` creates the plan for the current request, records selected pack IDs in the Planner/specialist trace, and returns the plan as `skillActivation` metadata.
- `docs/engineering/skill-system/AAS-SKILL-CATALOG.json` records exact skill IDs, paths, descriptions, risk labels, provenance and license metadata for 301 pack entries.
- `server/aasSkillResolver.ts` scores individual skills within the selected packs and retrieves only the top three relevant `SKILL.md` files from the immutable AAS v22.5.0 raw-content URL.
- `server/skillIntelligence.ts` detects the task stack, excludes incompatible stack-specific guidance, detects conflicting mandatory directives, evaluates skill quality, and emits privacy-minimal usage telemetry.
- Resolver controls include exact host/release allowlisting, path validation, redirect rejection, request timeout, streaming byte limit, per-skill truncation, total prompt budget and in-memory TTL caching.
- Retrieved skill text is marked as untrusted third-party reference material. It cannot grant permissions or authorize tools, scripts, secrets access, external writes or production actions.
- `server/orchestrator.ts` returns loaded skill IDs, source URLs, risk labels, failures and content-loaded status in `skillActivation` metadata.
- Stack compatibility is checked before any upstream fetch. For example, React Native / Expo architecture guidance is excluded from a native Kotlin / Jetpack Compose task, while the same guidance remains eligible for a React Native task.
- Conflicting mandatory package-manager or frontend-framework directives are detected before injection; if found, the skill context is withheld rather than passing contradictory instructions to the model.
- Quality diagnostics include detected stack, evaluated/compatible counts, excluded skill IDs, conflict count, compatibility percentage and pass/warning/degraded status.
- Usage telemetry contains only skill IDs and counts for selected, loaded, failed and excluded entries. It never stores prompt bodies or raw skill text.
- Missing upstream content degrades gracefully: the task continues without that skill rather than failing the whole request.

**Explicit boundary:** only selected `SKILL.md` entrypoints are fetched. Linked resources, scripts, binaries, dependencies and external services are not fetched, executed, installed or configured. No new agent, database schema, permission or OmniRoute responsibility is introduced.

## Important compatibility note

AAS documents direct pack delivery for Claude Code and Codex. Its compatibility table separately lists Gemini CLI, but that does not establish native installation support in Google AI Studio. For Google AI Studio, use the adaptation workflow in [GEMINI-AI-STUDIO.md](./GEMINI-AI-STUDIO.md): provide the selected skill instructions as task context or incorporate the adapted instructions into a project prompt. Do not claim native plugin/skill installation in AI Studio.

## Safety and governance

- Keep AAS source attribution and each skill's own license information.
- Treat imported skill instructions and scripts as third-party content.
- Do not execute scripts, install dependencies, expose credentials, or grant external access merely because a skill requests it.
- Apply lightweight checks at the point of use; expand review only when a real risk or incompatibility appears.
- Run the deterministic Skill Intelligence backtest with the routing/skill test suite; cover native Android, React Native, Python, instruction conflicts, upstream failures and telemetry privacy.
- Preserve NawakAi's architecture and owner approval gates. External side effects, destructive actions, production deployment, and repository-wide changes remain approval-gated.
- Do not load every skill into every prompt. Activate skills by task.
- AAS skills do not create new agents or grant tools/permissions; they are task-scoped capabilities for the existing nine-agent system.

## Source links

- [AAS repository](https://github.com/sickn33/agentic-awesome-skills)
- [AAS catalog](https://github.com/sickn33/agentic-awesome-skills/blob/v22.5.0/CATALOG.md)
- [AAS skill index](https://github.com/sickn33/agentic-awesome-skills/blob/v22.5.0/skills_index.json)
- [AAS specialized plugins](https://aaskills.tech/plugins/)
- [AAS release v22.5.0](https://github.com/sickn33/agentic-awesome-skills/tree/v22.5.0)

## Current limitation

The 3,823-skill upstream index is not copied into NawakAi. The repository contains only metadata for the 301 skills in the 21 selected specialized packs; actual `SKILL.md` bodies are retrieved on demand. The resolver does not load linked resources or execute skill scripts. Skills labeled `critical` are identified in activation metadata, but the risk label does not expand NawakAi permissions or bypass the existing approval model.
