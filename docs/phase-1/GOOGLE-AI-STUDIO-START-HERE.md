# Google AI Studio — NawakAi Phase 1 handoff

The complete owner-facing kit is distributed as:
- `NAWAKAI-PHASE1-MASTER-BUILDER.md`
- `NawakAi-Phase1-GoogleAIStudio-Kit.zip`

The ZIP contains the master builder, staged prompts, onboarding/workspace workflow, reference guide, GitHub collaboration protocol, audit template and the three visual reference images supplied by the owner.

## Start here
1. Open Google AI Studio Build mode and create a separate web-app prototype workspace.
2. Upload the three reference images from the kit.
3. Paste `prompts/00-MASTER-PROMPT.md`.
4. Wait for workspace inspection and owner approval before implementation.
5. Run prompts 01, 02 and 03 in sequence; keep Live Preview working after each milestone.
6. Follow `workflow/PHASE-1-WORKFLOW.md` and `github/GITHUB-COLLABORATION-PROTOCOL.md`.
7. Push AI Studio output to `ai-studio/phase-1-prototype` and open a PR targeting `rebuild/nawakai-vnext-foundation`.

## Repository coordination
- Repository: https://github.com/itsmeferry/NawakAi
- Native Android branch: `rebuild/nawakai-vnext-foundation`
- AI Studio prototype branch: `ai-studio/phase-1-prototype`
- Integration PR: https://github.com/itsmeferry/NawakAi/pull/1

GitHub is the shared source of truth. Agents cannot see another agent's uncommitted workspace. Share work through commits, branches, PRs, screenshots and handoff reports. Never force-push, never commit secrets, and never merge to `main` without owner approval.

## Live Preview clarification
Google AI Studio Build Mode Live Preview is used to review the responsive web prototype. It is not a native Android emulator and does not produce proof of a Kotlin/Compose APK build. The approved prototype must later be translated into the Android project and validated by Android CI.

## Product guardrails
NawakAi has three connected surfaces: NawakNgobrol (light tasks), NawakStudio (complex projects), and NawakVoice (universal voice entry point). Phase 1 uses local demo state only. Any simulated LLM, voice, agent, artifact or build must be labelled as demo. Production APIs, cloud provisioning, paid inference, signing, deployment, destructive edits and main-branch merge require explicit owner approval.
