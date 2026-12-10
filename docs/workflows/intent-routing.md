# Intent Routing Workflow

## Inputs
Natural-language request, current conversation context, selected mode, available capabilities, user permissions and safety policy.

## Decision process
1. Parse desired outcome, not just prompt length.
2. Extract constraints, output format, deadlines and risk.
3. Identify required capabilities/tools.
4. Estimate complexity and whether project files/build execution are required.
5. Route:
   - conversation, writing, research, image/file task → **NawakNgobrol**
   - multi-file project, APK/site/game, compile/test/debug → **NawakStudio**
   - voice input → **NawakVoice** session, then delegate to Ngobrol or Studio.
6. If destination is uncertain or required information is missing, ask one concise question.
7. Explain the handoff in a task card and preserve task ID/context.
8. Allow user override at any time.

## Required routing result
`destination`, `reason`, `confidence`, `required_tools`, `risk_level`, `missing_inputs`, `approval_required`, `estimated_work_class`.

## Safety
The router cannot grant permissions. Tool gateway and policy service independently enforce scopes. Never infer consent to deploy, publish, spend, delete, push code or modify external accounts from a general request to “make it”.
