# Onboarding Workflow

1. **Welcome:** brand, product promise, privacy/terms links.
2. **Account:** sign in/create; guest mode only if sync/security model supports it.
3. **Language:** follow Android system language, allow override, English fallback.
4. **Personalization:** optional preferred name and use-case selection.
5. **AI setup:** explain provider/model choices and actual enabled capabilities.
6. **Voice:** explain microphone use; request permission only when user enables voice.
7. **Studio workspace:** explain remote execution, storage, resource usage and retention.
8. **Memory:** explain chat context vs durable memory; opt-in and controls.
9. **Notifications:** explain job completion/approval/failure notifications; request permission contextually.
10. **Quick tour:** Ngobrol, Studio, Voice and app drawer.
11. **Ready:** land on Ngobrol home with optional sample prompt.

## Acceptance criteria

- User can skip nonessential steps.
- No microphone/notification permission is requested without rationale.
- No provider key is stored in plaintext client preferences.
- User understands what is synced, stored and processed remotely.
- Memory is off until explicit opt-in.
- Onboarding resumes safely after app interruption.
