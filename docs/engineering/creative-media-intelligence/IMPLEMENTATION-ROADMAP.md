# Creative Media Intelligence — Implementation Roadmap

**Status:** Proposed plan; no implementation authorized by this document.  
**Parent specification:** [README.md](./README.md)

## Workstream breakdown

| Workstream | Deliverables | Depends on | Exit evidence |
|---|---|---|---|
| W0 Repository discovery | Current-state map of upload, artifact, provider, queue, and Studio UX | None | File/route evidence and gap list |
| W1 Capability contracts | Typed image/video operations, limits, normalized errors | W0 | Contract tests |
| W2 Secure asset intake | Upload allowlist, signature validation, size/dimension/duration limits, opaque IDs | W0, W1 | Negative upload tests |
| W3 Job orchestration | Async lifecycle, idempotency, retry/cancel/expiry, progress | W1 | Lifecycle and failure-injection tests |
| W4 Deterministic image | Resize, crop, convert, optimize, metadata inspection | W2, W3 | Fixture-based image tests |
| W5 Deterministic video | Probe, thumbnail, frame extraction, trim, transcode | W2, W3 | FFmpeg fixture tests |
| W6 Provider adapters | Capability registry and provider-specific adapters | W1, W3 | Mock contract tests + provider smoke test |
| W7 Image AI | Understanding, generation, editing, restoration according to provider support | W6 | Curated image evaluation |
| W8 Video AI | Understanding, generation, image-to-video, subtitles as supported | W6 | Curated video evaluation |
| W9 Studio experience | Job composer, progress, preview, revisions, export, history | W3–W8 | UX and end-to-end tests |
| W10 QA / hardening | Security, privacy, cost, performance, accessibility, Android/Web parity | W2–W9 | Signed-off release checklist |

## Milestone gates

### Gate A — Architecture readiness
- [ ] Existing upload and artifact architecture inspected.
- [ ] Existing server/provider routes inspected.
- [ ] Existing NawakStudio screen and navigation inspected.
- [ ] Existing media capabilities distinguished from mock/demo behavior.
- [ ] AAS integration dependency and branch strategy documented.
- [ ] Capability contracts and limits reviewed.

### Gate B — Deterministic foundation
- [ ] Upload validation and sandbox boundaries implemented.
- [ ] Async job lifecycle and idempotency implemented.
- [ ] Image P0 operations pass fixture tests.
- [ ] Video P0 operations pass fixture tests.
- [ ] Asset access isolation and expiry tested.
- [ ] Error states and cancellation behavior tested.

### Gate C — AI provider readiness
- [ ] Provider capability declarations verified against current documentation.
- [ ] Provider adapter uses server-side credentials only.
- [ ] Cost estimation and confirmation implemented.
- [ ] Quota/rate-limit/timeout behavior tested.
- [ ] Output validation implemented independently of provider success response.
- [ ] Provider smoke test completed with non-sensitive test assets.

### Gate D — Product readiness
- [ ] NawakStudio supports create, monitor, preview, revise, export.
- [ ] NawakNgobrol handoff preserves user constraints.
- [ ] NawakVoice handoff uses the same permission and confirmation rules.
- [ ] Accessibility and failure states validated.
- [ ] Android and Web behavior is consistent where both surfaces support the workflow.

### Gate E — Release approval
- [ ] Security and privacy review passed.
- [ ] Media quality benchmark passed against declared thresholds.
- [ ] Cost and concurrency limits verified.
- [ ] Retention/deletion policy documented and tested.
- [ ] Known limitations documented.
- [ ] Owner explicitly approves production enablement and deployment.

## Suggested first implementation slice

Start with **P0 deterministic media foundation**, not AI video generation:

1. Inspect current architecture and confirm no existing equivalent is being duplicated.
2. Define upload/asset/job contracts.
3. Add image metadata, resize/crop/format conversion.
4. Add video metadata probe, thumbnail/frame extraction, trim/transcode.
5. Add output validation, expiry, and failure handling.
6. Backtest using a small, versioned fixture corpus.

This slice creates useful media capabilities without locking NawakAi into a provider or immediately incurring generation costs.

## Required benchmark corpus

Use synthetic, licensed, or explicitly owner-provided test assets. Do not silently use user uploads as benchmark/training data.

### Image cases
- JPEG, PNG, WebP valid inputs.
- Incorrect extension / MIME mismatch.
- Corrupted and truncated files.
- Very large dimensions / decompression-bomb-like inputs.
- Transparent PNG preservation.
- EXIF orientation normalization.
- Resize/crop edge cases and color-profile variation.

### Video cases
- MP4 with video and audio.
- Video-only and audio-only files.
- Variable frame rate.
- Rotation metadata.
- Unsupported codec/container.
- Corrupted/truncated file.
- Very long duration / oversized resolution.
- No-audio and multi-audio-track files.
- Subtitle sidecar and burned-in subtitle cases.

### Provider cases
- Success, timeout, rate limit, quota exhausted, invalid response, unsupported capability, async job stuck, cancellation, duplicate retry, and provider outage.

## Metrics

Track privacy-minimal operational metrics:
- Job success/failure/cancel/expiry rate.
- Queue wait and processing duration by operation.
- Provider latency and normalized error class.
- Output validation pass rate.
- Retry and duplicate suppression counts.
- Estimated versus actual cost when available.
- Asset cleanup success.
- Quality evaluation scores for a fixed, permissioned benchmark set.

Do not log raw prompts, uploaded media, extracted frames, OCR text, or secrets by default.
