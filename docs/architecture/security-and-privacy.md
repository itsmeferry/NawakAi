# Security & Privacy Requirements

- Provider credentials and signing keys remain server-side or in a dedicated secure vault.
- Use short-lived scoped client/worker tokens.
- Isolate Studio workspaces by user, project and task.
- Apply resource quotas, network egress policy and execution timeouts.
- Validate uploads, MIME types, file size and archive extraction paths.
- Scan dependencies and artifacts before export.
- Audit privileged tool calls and external side effects.
- Require explicit confirmation for deployment, publishing, commit/push, deletion, paid actions and external account changes.
- Separate conversation history from durable memory.
- Memory must be opt-in, reviewable, editable, disableable and deletable.
- Provide retention disclosure, data export and account deletion.
- Do not train external models on private files without separate explicit consent.
- Never claim a capability is enabled until its provider/tool setup has succeeded.
