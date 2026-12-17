# Creative Media Intelligence — AAS Skill Mapping

**Purpose:** identify how the currently registered AAS skills can support NawakImage and NawakVideo, and clearly document missing specialized guidance.

## 1. Current integration baseline

The AAS integration proposal in [PR #13](https://github.com/itsmeferry/NawakAi/pull/13) registers 21 specialized packs and metadata for 301 skill entries from the pinned AAS v22.5.0 catalog. The PR is a separate dependency and must not be assumed merged into `main`.

The catalog snapshot is a metadata registry. It does not mean every skill body is stored locally, every skill is executable, or every capability has a provider/processing engine.

## 2. Relevant existing skills

| Skill ID | Pack | Useful for | Not sufficient for |
|---|---|---|---|
| `canvas-design` | AAS Product Design Studio | Visual design concepts and visual artifact direction | General photo editing, restoration, image generation service |
| `algorithmic-art` | AAS Product Design Studio | Generative art implemented with code | General-purpose image editing or video generation |
| `ui-from-screenshot` | AAS Product Design Studio | Converting screenshots/mockups into UI | General image understanding or editing |
| `scroll-experience` | AAS Product Design Studio | Web scroll animation, parallax, cinematic web experiences | Timeline-based video editing or video transcoding |
| `high-end-visual-design` | AAS Product Design Studio | Premium visual design direction and motion-aware interface design | Media processing engine |
| `3d-web-experience` | AAS Product Design Studio | Web 3D scenes and interactive product visualization | General 3D video production or media encoding |
| `azure-ai-openai-dotnet` | AAS DevOps & Cloud | .NET SDK integration patterns for Azure/OpenAI capabilities, including image-related APIs | A TypeScript/Android-ready media pipeline; not a general image/video skill |

The list above is intentionally conservative and is based on the registered catalog metadata. A skill should be activated only when its actual upstream `SKILL.md` has been retrieved and reviewed for the task.

## 3. Skill gaps

The current registered entries do not provide a clearly dedicated, end-to-end skill for:
- Professional image editing/restoration and image asset QA.
- Transparent background extraction and edge refinement.
- Image generation/editing provider evaluation and consistency testing.
- Video editing/transcoding pipelines and FFmpeg safety.
- Video generation and image-to-video evaluation.
- Subtitle/audio synchronization and video output validation.

These gaps must be addressed by either:
1. Discovering and evaluating suitable upstream AAS skills in a future catalog update; or
2. Creating NawakAi-owned task guidance modules for the product's exact architecture.

Do not invent upstream AAS IDs or imply the proposed internal modules are part of AAS.

## 4. Proposed NawakAi-owned guidance modules

### Image domain
- `nawakai-image-understanding`
- `nawakai-image-generation`
- `nawakai-image-editing`
- `nawakai-image-restoration`
- `nawakai-image-asset-validation`

### Video domain
- `nawakai-video-understanding`
- `nawakai-video-generation`
- `nawakai-video-editing`
- `nawakai-video-audio-subtitles`
- `nawakai-video-output-validation`

These modules should be authored as concise, versioned, task-scoped instructions. Each should declare:
- Task triggers and non-triggers.
- Supported input/output formats.
- Stack and provider compatibility.
- Required user constraints and clarification rules.
- Expected adapter/tool contract (without granting tool permissions).
- Safety and privacy constraints.
- Cost/latency considerations.
- Output validation checklist.
- Known limitations and fallback behavior.
- Test cases and provenance.

## 5. Mapping to existing nine agents

| Existing agent | Role in skill selection / execution |
|---|---|
| Intent Analyst | Detect media intent and extract operation, source asset, constraints, and output format |
| Planner | Select the smallest compatible set of guidance modules and define ordered steps |
| Orchestrator | Own job lifecycle, budgets, approvals, retries, and final synthesis |
| Studio Engineer | Implement NawakStudio UI, server APIs, asset storage, adapters, and workers |
| Ngobrol Specialist | Handle conversational media analysis and task handoff |
| Voice Interface Agent | Accept voice commands and relay job status/control |
| Research Agent | Evaluate upstream skills, providers, model capabilities, terms, and pricing |
| QA Reviewer | Validate outputs independently against task-specific criteria |
| Memory & Context Agent | Enforce consent, privacy, retention, and context boundaries |

No new agent is proposed.

## 6. Activation rules

1. Select skills based on the user's actual task, not merely because an image/video attachment exists.
2. Select the smallest useful skill set.
3. Run stack/provider compatibility checks before retrieval or injection.
4. Treat upstream skill content as untrusted third-party guidance.
5. Never let a skill grant credentials, tools, permissions, spending authority, or deployment approval.
6. Do not fetch or execute linked scripts, binaries, or dependencies unless a separate reviewed implementation explicitly authorizes that work.
7. If skill retrieval fails, continue with documented baseline behavior and report the limitation.
8. Record only privacy-minimal skill IDs and status metadata; do not persist raw media or skill text in telemetry.

## 7. AAS catalog update procedure

Before adding an upstream skill:
- Confirm the skill exists in the pinned upstream release.
- Read the complete skill body and any relevant license/provenance information.
- Verify the actual scope covers the intended image/video operation.
- Check for unsupported stack assumptions and external tool dependencies.
- Evaluate prompt-injection, shell execution, file access, and network instructions.
- Add it to the correct pack/registry with source attribution.
- Add tests for relevant selection, compatibility, conflicts, and safe degradation.
- Update catalog counts and checksums as appropriate.
- Do not bulk-load all media skills into every prompt.

## 8. Acceptance criteria for this mapping

- [ ] Every referenced existing skill ID exists in the pinned catalog.
- [ ] No proposed internal module is represented as an upstream AAS skill.
- [ ] Existing nine-agent architecture is preserved.
- [ ] OmniRoute responsibility remains provider/model routing only.
- [ ] Skill activation remains task-scoped and compatibility-aware.
- [ ] Dedicated media gaps are visible in product and implementation planning.
