# Agent Orchestration

## Control plane
The orchestrator owns task lifecycle, planning, delegation, budgets, approvals, retries and final synthesis. Specialist agents are workers, not independent authorities.

## Initial agents
Intent/Routing, Planner, Conversation, Research, Creative, File, Developer, Android, Web, Game, QA/Test, Security, Voice, Memory and GitHub.

## Invocation contract
Every invocation carries task/parent/workspace IDs, goal, bounded scope, input references, allowed tools, output schema, timeout, token/cost budget, retry policy and validation requirements.

## Result contract
`status`, `summary`, `outputs`, `evidence`, `warnings`, `next_action`.

## Coordination rules
- Parallelize independent research and isolated subtasks.
- Serialize conflicting writes to shared project files.
- Require QA to independently verify generated artifacts.
- Preserve workspace state on failure.
- Deduplicate side effects with idempotency keys.
- Stop and ask for approval before gated actions.

## Task lifecycle
`draft → planned → awaiting_approval → queued → running → needs_input → validating → completed`.
Terminal states: `failed`, `cancelled`, `expired`.
