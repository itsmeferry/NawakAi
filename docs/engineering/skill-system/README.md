# NawakAi Engineering Skill System

**Status:** Initial integration  
**Source:** [Agentic Awesome Skills](https://github.com/sickn33/agentic-awesome-skills)  
**Pinned catalog release:** `v22.5.0`  
**Catalog snapshot:** 3,823 skills (AAS registry marker: 2026-12-16)  
**Scope:** All 21 AAS Recommended Specialized Plugin packs

## Purpose

This directory connects the complete AAS specialized-pack catalog to NawakAi's engineering workflow. It is a lightweight registry and Gemini adaptation layer—not a fork of AAS and not a claim that every AAS skill is natively executable inside Google AI Studio.

The AAS catalog remains the source of truth for skill contents. NawakAi records the pack inventory, source/version, routing guidance, and usage rules. The current runtime selects relevant pack references and injects routing context per task; it does not yet retrieve or load individual upstream `SKILL.md` files.

## What's included

- [PACK-CATALOG.md](./PACK-CATALOG.md): all 21 specialized packs and their intended NawakAi use.
- [AGENT-SKILL-MAPPING.md](./AGENT-SKILL-MAPPING.md): mapping of all 21 packs to the existing nine NawakAi agents, including primary/support roles and activation workflow.
- [SKILL-REGISTRY.json](./SKILL-REGISTRY.json): machine-readable pack registry pinned to AAS v22.5.0.
- [GEMINI-AI-STUDIO.md](./GEMINI-AI-STUDIO.md): instructions for adapting and activating AAS skills in the Google AI Studio workflow.
- [CHANGELOG.md](./CHANGELOG.md): integration history.

## Operating model

1. Discover the task and identify the relevant domain.
2. Intent Analyst classifies the task and suggests skill domains.
3. Planner selects the smallest useful set of individual skills and assigns them to existing agents.
4. Runtime currently injects the selected pack-level routing context. Individual `SKILL.md` content must be explicitly supplied by the operator until an approved retrieval adapter is implemented.
5. When source skill content is supplied, adapt it to NawakAi's actual stack and existing project decisions.
6. Orchestrator enforces scope, budgets, approvals and task lifecycle.
7. QA Reviewer independently validates important outputs and reports evidence.
8. Record useful additions or incompatibilities as they are discovered during real work.

## Runtime activation (implemented)

- `server/skillActivation.ts` scores task text against the 21 registered pack domains and selects up to four relevant packs (bounded to six by the helper).
- The activation plan records each selected pack's primary and supporting roles from the existing nine-agent map.
- `server/orchestrator.ts` creates the plan for the current request, records selected pack IDs in the Planner/specialist trace, and returns the plan as `skillActivation` metadata.
- `server/promptEngine.ts` injects the task-scoped routing context into the system instruction for the active model request.
- If no keyword matches, the router selects one conservative fallback pack based on the detected task intent.
- Short tokens are matched as whole tokens to reduce accidental matches (for example, `ui` inside `build`).

**Explicit boundary:** this is pack-level routing/context activation, not yet individual-skill discovery or execution. The plan intentionally returns an empty `individualSkillIds` list and `contentLoaded: false`. No remote fetch, script execution, dependency installation, permission expansion, new agent, or OmniRoute responsibility change is introduced.

## Important compatibility note

AAS documents direct pack delivery for Claude Code and Codex. Its compatibility table separately lists Gemini CLI, but that does not establish native installation support in Google AI Studio. For Google AI Studio, use the adaptation workflow in [GEMINI-AI-STUDIO.md](./GEMINI-AI-STUDIO.md): provide the selected skill instructions as task context or incorporate the adapted instructions into a project prompt. Do not claim native plugin/skill installation in AI Studio.

## Safety and governance

- Keep AAS source attribution and each skill's own license information.
- Treat imported skill instructions and scripts as third-party content.
- Do not execute scripts, install dependencies, expose credentials, or grant external access merely because a skill requests it.
- Apply lightweight checks at the point of use; expand review only when a real risk or incompatibility appears.
- Preserve NawakAi's architecture and owner approval gates. External side effects, destructive actions, production deployment, and repository-wide changes remain approval-gated.
- Do not load every skill into every prompt. Activate skills by task.
- AAS skills do not create new agents or grant tools/permissions; they are task-scoped capabilities for the existing nine-agent system.

## Source links

- [AAS repository](https://github.com/sickn33/agentic-awesome-skills)
- [AAS catalog](https://github.com/sickn33/agentic-awesome-skills/blob/main/CATALOG.md)
- [AAS skill index](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills_index.json)
- [AAS specialized plugins](https://aaskills.tech/plugins/)
- [AAS release v22.5.0](https://github.com/sickn33/agentic-awesome-skills/tree/v22.5.0)

## Current limitation

This integration registers all 21 packs and defines the Gemini usage path plus the nine-agent mapping. It does not vendor all 3,823 skill files into NawakAi. Skill content is sourced from the pinned AAS release on demand to avoid copying a large, changing third-party corpus and to preserve upstream attribution/licensing.
