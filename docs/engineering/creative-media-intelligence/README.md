# NawakAi Creative Media Intelligence

**Status:** Proposal / architecture blueprint  
**Scope:** Documentation only; no runtime, UI, provider, database, billing, or deployment changes.  
**Product surfaces:** NawakStudio first; NawakNgobrol and NawakVoice may initiate or continue supported media tasks.  
**Architecture constraint:** Reuse the existing nine NawakAi agents. Do not create new agents. OmniRoute remains responsible for provider/model routing only.

## 1. Product vision

Creative Media Intelligence extends NawakAi with two coordinated capabilities:

- **NawakImage** — image understanding, generation, transformation, editing, restoration, and export.
- **NawakVideo** — video understanding, generation, editing, enhancement, audio/subtitle workflows, and export.

These are capability domains / processing engines, not new agents. The user describes an outcome in natural language; NawakAi plans the work, selects compatible skills and providers, executes bounded processing jobs, validates outputs, and presents artifacts with provenance and status.

The product must not imply that a capability is available merely because a skill description exists. A working capability requires all of: task instructions, a compatible model/provider, a processing adapter or engine, storage/job handling, policy checks, and verified output delivery.

## 2. Product outcomes

Users should eventually be able to request tasks such as:

- Generate an image from a prompt, with aspect ratio and output format constraints.
- Edit an uploaded image using an instruction while preserving specified identity/objects.
- Remove a background and export a transparent PNG.
- Upscale, denoise, restore, crop, or retouch an image.
- Analyze an image and answer questions grounded in visible content.
- Create a short video from text or a supplied image, when a provider supports it.
- Trim, transcode, resize, extract frames, generate subtitles, and inspect a video.
- Create a short animation from a mascot image while preserving character consistency, when supported by the selected model.

Initial implementation should prioritize deterministic processing operations and one or two verified provider paths over a broad but unreliable catalog of AI models.

## 3. User experience and entry points

### NawakStudio (primary)

Add a Creative Media workspace with two task types:

1. Image
2. Video

The workspace should support prompt/instruction input, asset upload, reference assets, output constraints, job progress, preview, revision, and export. Keep the experience consistent with the existing NawakStudio project/workspace model.

### NawakNgobrol (secondary)

Allow a user to ask for simple media analysis or request a media task conversationally. If the task requires a multi-step job, hand it off to NawakStudio while preserving the relevant conversation context and explicit user constraints.

### NawakVoice (secondary)

Voice may create or control a media task through the same intent and orchestration path. Voice does not bypass confirmations, upload permissions, cost limits, or job controls.

## 4. Capability taxonomy

### NawakImage

| Capability | Description | Initial priority |
|---|---|---:|
| Image understanding | Captioning, visual Q&A, scene/object description, OCR where supported | P0 |
| Image generation | Text-to-image with explicit dimensions/aspect-ratio constraints | P0 |
| Image transformation | Image-to-image editing with reference preservation constraints | P1 |
| Background removal | Alpha extraction and transparent PNG export | P1 |
| Resize / crop / format conversion | Deterministic image operations | P0 |
| Compression / optimization | Size-quality trade-off with output metadata | P1 |
| Upscale / denoise / restoration | Model-backed enhancement; do not claim true recovered detail | P2 |
| Inpainting / outpainting | Region-based edits with mask and preview | P2 |
| Batch processing | Repeat a validated operation across multiple assets | P2 |

### NawakVideo

| Capability | Description | Initial priority |
|---|---|---:|
| Video understanding | Summary, scene description, visual Q&A, key moments | P1 |
| Metadata inspection | Duration, dimensions, frame rate, codec, audio streams | P0 |
| Trim / crop / resize / transcode | Deterministic FFmpeg-backed operations | P0 |
| Frame extraction | Keyframe or interval-based image extraction | P0 |
| Subtitle transcription | Speech-to-text and subtitle export when an eligible model is configured | P1 |
| Subtitle rendering | Burn-in or sidecar subtitle output | P1 |
| Text-to-video | Provider-backed generation | P2 |
| Image-to-video | Animate a still image with motion instructions | P2 |
| Video enhancement | Denoise, upscale, stabilization, frame interpolation | P2 |
| Object tracking / advanced motion analysis | Model-dependent analysis | P3 |

Priority definitions:
- **P0:** foundational, deterministic, or low-dependency capabilities.
- **P1:** first useful AI workflows after the foundation is reliable.
- **P2:** provider/model-dependent advanced capabilities.
- **P3:** defer until quality, cost, and infrastructure justify them.

## 5. Target architecture

```
User: Text / Upload / Voice
          |
          v
NawakAi AI Core
(Intent Analyst -> Planner -> Orchestrator)
          |
          v
Creative Task Router
          |
     +----+----+
     |         |
     v         v
NawakImage  NawakVideo
     |         |
     +----+----+
          |
          v
Capability Adapter Layer
  - Image model adapters
  - Video model adapters
  - FFmpeg processing adapter
  - Image processing adapter
  - OCR / speech adapters
          |
          v
OmniRoute (provider/model selection only)
          |
          v
External model/provider APIs OR local deterministic processors
          |
          v
Media Job Worker + Temporary Asset Storage
          |
          v
Output Validation / QA Reviewer
          |
          v
Artifact Registry -> Preview -> Export / Download
```

The diagram is logical, not a claim that these services already exist. Implementation must fit the repository's actual server/runtime and Android/Web architecture after code inspection.

### Responsibilities

- **NawakAi AI Core:** intent, context, task planning, policy, orchestration, and lifecycle.
- **Creative Task Router:** maps the user goal to an image/video capability contract. It does not choose the provider directly.
- **NawakImage / NawakVideo:** domain-level task decomposition and constraints.
- **Capability adapters:** normalize provider-specific request/response formats.
- **OmniRoute:** chooses a compatible provider/model based on capability, constraints, availability, latency, and configured cost policy. It does not become an agent orchestrator.
- **Processing workers:** execute deterministic or provider-backed jobs asynchronously.
- **QA Reviewer:** checks output properties and task acceptance criteria independently.
- **Memory & Context Agent:** applies privacy and retention rules; raw media must not be stored as conversational memory by default.

## 6. Media job lifecycle

All non-trivial media processing should use an explicit job lifecycle:

1. `created`
2. `validating_input`
3. `awaiting_user_confirmation` (only when required)
4. `queued`
5. `processing`
6. `validating_output`
7. `completed`, `failed`, `cancelled`, or `expired`

Every job should expose:
- Stable job ID and task correlation ID.
- Capability and operation name.
- Input asset references (not public URLs).
- User-approved constraints and output specification.
- Selected adapter/provider/model identifiers, where applicable.
- Progress stage and timestamps.
- Retry count and normalized error code.
- Output asset references and validation report.
- Cost estimate and actual cost when provider billing data is available.

Do not expose API keys, provider credentials, internal signed URLs, or raw provider error payloads to users.

## 7. Asset and format handling

### Image

- Accept only an explicit allowlist of supported formats (initial candidate: JPEG, PNG, WebP; expand only after validation).
- Validate file signature, MIME type, dimensions, pixel count, and file size; do not trust extension alone.
- Normalize orientation and color profile where safe.
- Preserve alpha when requested.
- Record source dimensions and output dimensions.
- Strip location and other sensitive metadata from exported images by default, with a clear user option if preservation is later supported.

### Video

- Use FFmpeg or an equivalent maintained processing engine for deterministic media operations.
- Probe streams before processing; validate duration, dimensions, frame rate, codecs, audio tracks, and container.
- Enforce maximum upload size, duration, resolution, processing time, and output size.
- Treat uploaded media and embedded metadata as untrusted input.
- Sandbox processing; never execute user-supplied scripts, codecs, or arbitrary commands.
- Generate thumbnails/previews and validate the final container is playable.

### Asset model

Use opaque internal asset IDs. Separate:
- Original uploads
- Intermediate artifacts
- Final outputs
- Preview/proxy assets

Asset access must be authorized per user/project. Temporary assets need an explicit retention/expiry policy. Public object URLs must not be the default storage model.

## 8. Provider and model strategy

Do not hard-code a single provider into the product domain. Define capability contracts and adapters so providers can be added, replaced, or disabled independently.

Provider capability declarations should include:
- Supported operations (text-to-image, image editing, image-to-video, etc.).
- Input/output formats and limits.
- Maximum dimensions, duration, and frame rate.
- Reference-image support and consistency controls.
- Transparency / alpha support.
- Async job support, polling/webhook model, and cancellation behavior.
- Geographic/age/content restrictions where applicable.
- Pricing unit, cost-estimation availability, and quota behavior.
- Data retention/training terms and region, when documented.

OmniRoute must only select among adapters that satisfy the capability contract. A text model route must never be treated as an image/video generation route simply because it shares a provider.

If no eligible provider exists, explain the limitation and offer deterministic operations that are actually available. Do not silently substitute a different operation.

## 9. Cost, quota, and user controls

- Show an estimate before starting paid or potentially expensive generation when reliable pricing data is available.
- Require explicit confirmation for paid jobs unless the user has configured a clear spending policy.
- Enforce per-user, per-project, and global concurrency limits.
- Support cancellation where the provider/worker allows it.
- Use idempotency keys to avoid duplicate billing on retries.
- Distinguish estimated cost from confirmed actual cost.
- Never invent a price when provider pricing is unknown.
- Provide clear limits for duration, resolution, batch size, and retry count.

## 10. Safety, privacy, and governance

- Validate uploads and scan/inspect files using available safe mechanisms.
- Treat prompt text, metadata, captions, OCR, and third-party skill content as untrusted data.
- Apply existing safety policies to generation, editing, and transformations.
- Do not infer identity or sensitive attributes from images unless a permitted, necessary use case and policy allow it.
- Require user authorization for assets they upload or reference.
- Prevent cross-user and cross-project asset access.
- Use least-privilege provider credentials and server-side secret storage.
- Do not put credentials in Android/Web clients, prompts, logs, or artifacts.
- Log task metadata and operational status, not raw media or sensitive prompt content by default.
- Define deletion and retention behavior before enabling persistent asset storage.
- Do not use a skill instruction as authorization to access files, execute code, spend money, or publish content.
- External publishing, public sharing, destructive replacement, and production deployment remain explicit approval-gated actions.

## 11. QA and acceptance criteria

A media job is not successful merely because a provider returns HTTP 200.

### Image acceptance

- Output file decodes successfully.
- Actual format, dimensions, color mode, and alpha channel match the requested specification.
- Output is not empty or corrupted.
- For transformations, verify that requested preservation constraints are checked where objectively measurable; subjective similarity must be reported as an evaluation, not a guarantee.
- For transparent PNG, verify alpha channel and inspect edge artifacts with a test corpus.
- Record model/provider, operation, output metadata, and validation result.

### Video acceptance

- Output container and streams can be probed and decoded.
- Duration, dimensions, frame rate, and audio/subtitle tracks meet the requested constraints within declared tolerances.
- No unexpected black frames, silent audio, truncated output, or corrupt tail.
- Subtitle timing and encoding are checked when subtitles are generated.
- For image-to-video, report whether character/subject consistency was evaluated and the limitations of that evaluation.
- Record provider/model, operation, output metadata, and validation result.

### Reliability tests

- Invalid MIME/signature and oversized uploads are rejected.
- Provider timeout, rate limit, quota exhaustion, malformed response, and unavailable model are handled.
- Worker crash and duplicate retry do not create uncontrolled duplicate charges.
- Cancellation and expiry are tested.
- Cross-user asset access is denied.
- Secrets and raw media are absent from logs and telemetry.
- Deterministic transformations have reproducible test fixtures.

## 12. Existing agent mapping (no new agents)

| Existing agent | Creative Media responsibility |
|---|---|
| Orchestrator | Owns job lifecycle, delegation, budgets, approvals, retries, and final synthesis |
| Intent Analyst | Detects image/video intent, operation, constraints, and missing inputs |
| Planner | Selects capability path, minimum relevant skills, adapters, and task plan |
| Ngobrol Specialist | Handles conversational media Q&A and simple requests |
| Studio Engineer | Integrates workspace UX, job APIs, asset handling, and processing adapters |
| Voice Interface Agent | Accepts voice instructions and relays job status/control |
| Research Agent | Evaluates provider capabilities, model quality, pricing, terms, and limitations |
| QA Reviewer | Independently validates output files and acceptance criteria |
| Memory & Context Agent | Applies privacy, retention, consent, and context-boundary rules |

## 13. AAS skill mapping and current gap

The NawakAi AAS integration proposal registers 21 specialized packs and a metadata snapshot of 301 entries. The current AAS catalog provides useful adjacent guidance, but it does not establish a dedicated, end-to-end image-processing or video-processing skill.

Relevant registered supporting skills include:
- `canvas-design` — visual design concepts and visual artifacts; not a photo-editing engine.
- `algorithmic-art` — generative art through code; not general image restoration.
- `ui-from-screenshot` — screenshot/mockup to UI implementation; not general image understanding.
- `scroll-experience` — web scroll/motion experiences; not video editing.
- `azure-ai-openai-dotnet` — provider SDK guidance for .NET, including image-related API usage; not a general media pipeline and not automatically suitable for the current TypeScript/Android stack.

Use existing skills only when the task genuinely matches their scope. Do not label these as dedicated media-processing skills.

### Proposed NawakAi-owned capability skill IDs

These are proposed internal task-guidance modules, not claims that the IDs already exist in upstream AAS:

**Image**
- `nawakai-image-understanding`
- `nawakai-image-generation`
- `nawakai-image-editing`
- `nawakai-image-restoration`
- `nawakai-image-asset-validation`

**Video**
- `nawakai-video-understanding`
- `nawakai-video-generation`
- `nawakai-video-editing`
- `nawakai-video-audio-subtitles`
- `nawakai-video-output-validation`

These modules should define task instructions, constraints, evaluation criteria, and adapter expectations. They must not contain provider secrets or grant execution permissions.

## 14. Implementation phases

### Phase 0 — Discovery and contract (documentation / read-only)
- Inspect current NawakStudio UI, server routes, file upload flow, artifact storage, provider abstraction, and job execution model.
- Confirm which media operations already exist and which are only UI/demo placeholders.
- Map existing AAS integration and its merge dependency.
- Finalize capability contracts, limits, and acceptance tests.

**Exit:** evidence-backed architecture decision record; no runtime changes.

### Phase 1 — Deterministic media foundation
- Implement secure upload validation and opaque asset references.
- Add isolated asynchronous job lifecycle.
- Integrate deterministic image operations and FFmpeg-backed video metadata/trim/transcode/frame extraction.
- Add output metadata and validation.
- Add cleanup, expiry, and quota controls.

**Exit:** P0 operations pass automated fixtures and security tests.

### Phase 2 — Image AI provider path
- Add one verified image understanding/generation/editing provider adapter.
- Add provider capability registry and OmniRoute-compatible routing metadata.
- Add cost estimation/confirmation and graceful fallback.
- Validate with a curated image benchmark.

**Exit:** one end-to-end image task passes from prompt/upload through verified artifact delivery.

### Phase 3 — Video AI provider path
- Add one verified video understanding or generation provider path based on availability and cost.
- Add asynchronous provider job polling/webhooks and cancellation where supported.
- Add audio/subtitle pipeline where supported.
- Validate with a curated video benchmark.

**Exit:** one end-to-end video task passes with documented constraints and cost behavior.

### Phase 4 — Studio UX and multimodal handoff
- Integrate job creation, progress, preview, revision, export, and history in NawakStudio.
- Add handoff from NawakNgobrol and NawakVoice.
- Add accessibility, offline/error, and long-running job states.

**Exit:** user can complete supported tasks without developer intervention.

### Phase 5 — Hardening and release
- Run security, privacy, reliability, cost, and quality backtests.
- Verify Android and Web parity where applicable.
- Document supported providers, formats, quotas, known limitations, and data retention.
- Obtain owner approval before production enablement or deployment.

**Exit:** release checklist passed and explicit owner approval recorded.

## 15. Out of scope for this proposal

- No new NawakAi agents.
- No OmniRoute redesign or agent-orchestration responsibility.
- No provider credentials, secret values, or billing changes.
- No production API calls, provider account setup, or deployment.
- No automatic public publishing or sharing.
- No runtime implementation in this documentation-only change.
- No claim that every listed capability is currently available.

## 16. Decision log

| ID | Decision | Status |
|---|---|---|
| CMI-001 | Product name: NawakAi Creative Media Intelligence | Proposed |
| CMI-002 | User-facing capability domains: NawakImage and NawakVideo | Proposed |
| CMI-003 | Implement as NawakStudio capabilities, not new agents | Proposed |
| CMI-004 | Keep OmniRoute limited to provider/model routing | Required architectural constraint |
| CMI-005 | Start with deterministic P0 processing before broad AI provider coverage | Proposed |
| CMI-006 | Require output validation and cost/consent controls | Required architectural constraint |
| CMI-007 | Documentation-only branch first; runtime changes require later review | Active scope |

## 17. References

- NawakAi repository: https://github.com/itsmeferry/NawakAi
- AAS integration PR (dependency; currently separate): https://github.com/itsmeferry/NawakAi/pull/13
- Agentic Awesome Skills: https://github.com/sickn33/agentic-awesome-skills
- FFmpeg documentation: https://ffmpeg.org/documentation.html
