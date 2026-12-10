# ADR-0001: Greenfield rebuild and workspace split

- **Status:** Accepted as the working proposal; owner review remains open.
- **Date:** 2026-12-09

## Context
The product direction requires one assistant experience spanning lightweight chat, advanced project creation and voice-driven delegation. Carrying forward the prior application's screens and workflows would constrain the new product.

## Decision
Create a new Android-first Kotlin/Jetpack Compose application shell on a dedicated rebuild branch. Keep NawakNgobrol, NawakStudio and NawakVoice as the three main destinations. Route work through a backend orchestrator. Execute complex project builds in isolated remote workspaces rather than directly on the mobile device.

## Consequences
- The UI prototype can be developed independently using mock data.
- Live model, voice, agent and Studio execution require backend contracts and integrations.
- Heavy build execution needs isolation, quotas, audit logs and artifact validation.
- Previous commits and branches remain available for recovery; no destructive migration is performed in this phase.
