# NawakAi 9-Agent × AAS Skill Pack Mapping

**Status:** Implemented task-scoped mapping and on-demand skill resolution
**AAS source pin:** v22.5.0  
**Scope:** All 21 AAS Recommended Specialized Plugin packs  
**Rule:** Add capabilities to existing agents. Do not create extra agents for AAS packs.

## Architecture rule

- **Agents** are the existing NawakAi workers and control roles.
- **AAS skills** are reusable specialist instructions/workflows that agents may load for a task.
- **NawakAi Orchestrator** owns task lifecycle, delegation, budgets, approvals, retries and final synthesis.
- **OmniRoute** selects model/provider routes; it does not own agent orchestration.
- The **Intent Analyst** classifies intent and proposes relevant capability domains.
- The **Planner** composes a task plan and assigns agents plus skill references.
- **QA Reviewer** independently checks outputs and evidence.
- **Memory & Context Agent** may retain user-approved preferences/context; it is not a general-purpose skill executor.

## Source-of-truth note

The nine-agent roster in this mapping follows the current `AgentRole` union and the nine-role panel in `TasksView.tsx`, corroborated by the nine agent labels in the server orchestrator trace. The broader list in `docs/architecture/agent-orchestration.md` describes an earlier/general specialist capability taxonomy; it should not be interpreted as nine-plus additional runtime agents. Keep those capabilities under the existing nine roles unless the owner explicitly approves a future agent architecture change.

## Existing nine agents

| Agent | Existing responsibility | AAS relationship |
|---|---|---|
| Orchestrator | Task lifecycle, delegation, budgets, approvals, retries, final synthesis | Enforces skill activation policy, scope and approval gates; does not perform specialist work itself |
| Intent Analyst | Classifies user intent and execution destination/mode | Maps request to skill domains and suggests relevant packs |
| Planner | Breaks work into steps and assigns specialists | Selects the minimal skill set and distributes work across agents |
| Ngobrol Specialist | Conversation, writing, summarization and lightweight assistance | Uses communication, documents, research, analytics, marketing, localization and SaaS skills for conversational tasks |
| Studio Engineer | Software, app, web, game and technical project implementation | Main execution owner for engineering, design implementation, backend, data, automation and DevOps skills |
| Voice Interface Agent | Voice interaction, transcription and voice UX | Uses accessibility, localization, conversation and voice-specific guidance; delegates substantive work to specialists |
| Research Agent | Web research, comparison, evidence gathering and synthesis | Uses research-adjacent data, analytics, market, privacy/compliance and AI evaluation skills for investigation |
| QA Reviewer | Independent quality, completeness and security validation | Uses QA, security, accessibility, privacy, testing, observability and evaluation skills to verify deliverables |
| Memory & Context Agent | Opt-in memory and relevant context retrieval | Uses privacy/compliance and documentation guidance to govern memory handling; never stores skill content or sensitive data by default |

## Complete pack-to-agent mapping

Legend:
- **Primary** = normal execution owner for this domain.
- **Support** = participates when the task requires it.
- **Governance** = applies policy, routing, approval or independent validation; not a content executor.

| # | AAS Skill Pack | Primary agent(s) | Supporting agent(s) | Typical NawakAi tasks |
|---:|---|---|---|---|
| 01 | Web App Builder | Studio Engineer | Planner, QA Reviewer, Intent Analyst | React, TypeScript, Vite, PWA, frontend architecture and performance |
| 02 | Product Design Studio | Studio Engineer | Ngobrol Specialist, Planner, QA Reviewer | UX flows, UI concepts, design systems, component design, prototypes |
| 03 | Security Engineer | QA Reviewer | Studio Engineer, Orchestrator, Planner | Threat modeling, security review, vulnerability assessment, hardening |
| 04 | Secure App Builder | Studio Engineer | QA Reviewer, Planner | Secure-by-design features, authentication, authorization, safe implementation |
| 05 | Documents & Presentations | Ngobrol Specialist | Research Agent, Studio Engineer, QA Reviewer | User-facing documents, technical reports, specs, presentations and exports |
| 06 | Data Analytics & Business Intelligence | Research Agent | Studio Engineer, Ngobrol Specialist, QA Reviewer | Product analytics, SQL analysis, dashboards, metrics and experiments |
| 07 | Agent & MCP Builder | Studio Engineer | Planner, QA Reviewer, Orchestrator | Agent tools, MCP integrations, RAG workflows, tool contracts and orchestration components |
| 08 | QA & Test Automation | QA Reviewer | Studio Engineer, Planner | Unit, integration, E2E, regression, test automation and release validation |
| 09 | DevOps & Cloud | Studio Engineer | QA Reviewer, Orchestrator | CI/CD, cloud infrastructure, build pipelines, deployment configuration |
| 10 | Marketing, SEO & Growth | Ngobrol Specialist | Research Agent, Planner | Product positioning, SEO, content, acquisition and growth experiments |
| 11 | Automation Builder | Studio Engineer | Planner, Orchestrator, QA Reviewer | Workflow automation, triggers, integrations, task automation |
| 12 | Observability & Incident Response | QA Reviewer | Studio Engineer, Orchestrator, Research Agent | Logs, metrics, traces, alerting, incident diagnosis and postmortems |
| 13 | Python Development | Studio Engineer | QA Reviewer, Planner | Python services, scripts, tooling, data utilities and tests |
| 14 | Mobile App Builder | Studio Engineer | Product Design/QA via QA Reviewer, Planner | Android/mobile architecture, native implementation, app lifecycle and mobile testing; verify Kotlin/Compose fit per individual skill |
| 15 | Accessibility & Inclusive UX | QA Reviewer | Studio Engineer, Voice Interface Agent, Product Design via Studio Engineer | Screen readers, semantics, keyboard/voice interaction, contrast and inclusive UX |
| 16 | Backend & API Platform | Studio Engineer | QA Reviewer, Planner, Orchestrator | API design, backend services, authentication, contracts, persistence and reliability |
| 17 | SaaS Launch & Revenue | Ngobrol Specialist | Research Agent, Planner | Pricing, packaging, monetization, launch planning and revenue strategy |
| 18 | AI Product & Evaluation Ops | QA Reviewer | Studio Engineer, Research Agent, Planner | AI feature evaluation, prompt tests, model quality, evaluation datasets and product metrics |
| 19 | Data Engineering Platform | Studio Engineer | Research Agent, QA Reviewer | Data pipelines, transformations, embeddings, vector retrieval and RAG foundations |
| 20 | Privacy & Compliance Engineering | QA Reviewer | Orchestrator, Memory & Context Agent, Studio Engineer | Data minimization, retention, consent, privacy controls and compliance-aware design |
| 21 | Localization & International Growth | Ngobrol Specialist | Research Agent, Voice Interface Agent, QA Reviewer | Translation/localization, multilingual UX, regional content and international readiness |

## Cross-agent workflow examples

### 1. Build a native Android feature
1. Intent Analyst identifies a Studio / Android task and suggests Mobile App Builder + Product Design Studio.
2. Orchestrator opens the task and enforces scope/approval policy.
3. Planner selects the relevant Android, design and accessibility skills and delegates.
4. Studio Engineer implements with the selected skills.
5. QA Reviewer runs relevant tests, accessibility checks and regression validation.
6. Orchestrator synthesizes evidence and returns the result.

### 2. Develop OmniRoute / MCP capability
1. Intent Analyst classifies the task as agent/tool/backend engineering.
2. Planner selects Agent & MCP Builder + Backend & API Platform + Security Engineer + AI Product & Evaluation Ops.
3. Studio Engineer implements the integration.
4. QA Reviewer validates tool contracts, failure handling, security boundaries and evaluation.
5. Orchestrator controls retries, budgets and approvals.

### 3. Deep research or product comparison
1. Intent Analyst routes to Research.
2. Planner selects Research Agent with relevant analytics, privacy or market skills.
3. Research Agent gathers sources and evidence.
4. Ngobrol Specialist turns findings into a user-facing report/document if needed.
5. QA Reviewer checks claims, citations and completeness.
6. Orchestrator returns the synthesized result.

### 4. Voice and accessibility improvement
1. Voice Interface Agent handles voice interaction requirements.
2. Planner activates Accessibility & Inclusive UX and Localization & International Growth.
3. Studio Engineer implements platform changes.
4. QA Reviewer checks assistive technology and interaction behavior.
5. Orchestrator closes the task after validation.

## Runtime activation contract

For each task, the routing layer should produce a skill activation plan with:

- `task_id`, `agent_role`, `pack_ids`, `skill_ids`, `source_version`
- `skill_source_path` and source URL
- `scope`, `allowed_tools`, `constraints`
- `expected_output` and `validation_requirements`

Activation rules:

1. Select the smallest useful set of individual skills, not every skill in a pack.
2. An agent may receive multiple skill references for one task.
3. Multiple agents may use the same skill when their responsibilities differ.
4. Intent Analyst suggests domains; Planner finalizes the task-level assignment; Orchestrator enforces policy.
5. Skills do not grant permissions. Existing tool permissions and approval gates remain authoritative.
6. QA Reviewer should independently validate important outputs rather than merely repeat the implementation agent's claims.
7. Memory & Context Agent must respect opt-in, retention and privacy policy; do not persist third-party skill text as user memory.
8. Voice Interface Agent should delegate non-voice specialist work rather than becoming an additional general coding/research agent.

## Runtime implementation status

Pack-level task routing is implemented in `server/skillActivation.ts`; individual skill selection and retrieval are implemented in `server/aasSkillResolver.ts`; stack compatibility, conflict detection, quality evaluation and privacy-minimal telemetry are implemented in `server/skillIntelligence.ts`. The runtime selects up to four relevant packs, ranks individual skills using task text and pinned metadata, checks stack compatibility before retrieval, and retrieves at most three matching `SKILL.md` entrypoints from AAS v22.5.0. Loaded IDs, source URLs, risk labels, content size, excluded IDs, quality status and fetch failures are returned in the orchestrator's `skillActivation` result.

The resolver uses an exact upstream host/release allowlist, validates catalog paths, rejects redirects, applies request timeouts and streaming size limits, truncates per-skill and total prompt content, and caches successful content in memory for a bounded period. Retrieved text is treated as untrusted third-party guidance. Linked resources, scripts, dependencies and external services are not fetched or executed. Skill instructions do not grant tools or permissions.

The existing nine agent definitions, database schema, tool permissions, and OmniRoute responsibilities remain unchanged.

## Source references

- [AAS repository](https://github.com/sickn33/agentic-awesome-skills)
- [AAS specialized packs](https://aaskills.tech/plugins/)
- [NawakAi agent orchestration architecture](https://github.com/itsmeferry/NawakAi/blob/main/docs/architecture/agent-orchestration.md)
- [NawakAi agent role types](https://github.com/itsmeferry/NawakAi/blob/main/prototype/phase-1-web/src/types/nawakai.ts)
- [NawakAi task/agent UI](https://github.com/itsmeferry/NawakAi/blob/main/prototype/phase-1-web/src/components/TasksView.tsx)
- [NawakAi server orchestrator](https://github.com/itsmeferry/NawakAi/blob/main/server/orchestrator.ts)
