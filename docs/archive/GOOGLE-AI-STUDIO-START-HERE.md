> **ARSIP HISTORIS** — Panduan handoff fase fondasi (Desember 2026), disimpan sebagai catatan sejarah; alur kerja terkini ada di README dan docs/roadmap/.

# Google AI Studio — NawakAi Phase 1 handoff

The owner-facing kit contains the Master Builder, staged prompts, onboarding/workspace workflow, visual reference guide, GitHub collaboration protocol, audit template and three owner-supplied reference images.

## Start here
1. Open Google AI Studio Build mode.
2. In the platform picker, choose **Native Android** (Kotlin + Jetpack Compose), not Web App.
3. Import/link the NawakAi repository through the GitHub integration, or start in a separate project and connect the repository after the initial review.
4. Upload the three reference images from the kit.
5. Paste `prompts/00-MASTER-PROMPT.md`.
6. Wait for workspace inspection and owner approval before implementation.
7. Run prompts 01, 02 and 03 in sequence; keep the browser-based Android emulator Live Preview working after each milestone.
8. Follow `workflow/PHASE-1-WORKFLOW.md` and `github/GITHUB-COLLABORATION-PROTOCOL.md`.
9. Push AI Studio work to `ai-studio/phase-1-prototype` and open a PR targeting `rebuild/nawakai-vnext-foundation`.

## Repository coordination
- Repository: https://github.com/itsmeferry/NawakAi
- Native Android branch: `rebuild/nawakai-vnext-foundation`
- AI Studio branch: `ai-studio/phase-1-prototype`
- Integration PR: https://github.com/itsmeferry/NawakAi/pull/1

GitHub is the shared source of truth. AI Studio supports GitHub sync; use pull/push deliberately and review diffs. Agents cannot see another agent's uncommitted workspace. Share work through commits, branches, PRs, screenshots and handoff reports. Never force-push, commit secrets, or merge to `main` without owner approval.

## Live Preview clarification
Google AI Studio Build Mode supports native Android projects using Kotlin and Jetpack Compose with a browser-based Android emulator preview. This is the preferred Phase 1 workflow. The emulator preview is for UI/interaction review; still verify Gradle build, Android CI and a real device install before calling the APK validated. If the Native Android platform option is unavailable in the user's workspace, stop and ask before substituting a web app.

## Product guardrails
NawakAi has three connected surfaces: NawakNgobrol (light tasks), NawakStudio (complex projects), and NawakVoice (universal voice entry point). Phase 1 may use local demo state only. Any simulated LLM, voice, agent, artifact or build must be labelled as demo. Production APIs, cloud provisioning, paid inference, signing, deployment, destructive edits and main-branch merge require explicit owner approval.
