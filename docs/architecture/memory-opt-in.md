# Opt-In Memory (Server)

Strict opt-in long-term memory for NawakAi: nothing is stored or retrieved
for a user until they explicitly enable it, and the server always reports
whether memory actually landed in durable storage or only in process memory.

## Consent semantics

- **Off by default** for every user. While off: `addMemory` is rejected,
  `listMemories` / `retrieveOptInMemories` return `[]`, and the orchestrator
  injects no memory context (it also honours per-request
  `options.useMemory === false` on top of consent).
- **Revoking consent** (`enabled: false`) immediately blocks listing,
  retrieval, and new items. Existing items are **kept, not deleted**, so
  re-enabling restores them.
- **Erasure is explicit**: delete-one and clear-all stay available while
  consent is off, so retained items can always be removed without
  re-enabling memory first. Account deletion also clears all items.
- Items are capped at 600 characters; listing/retrieval consider the 200
  most recent items. Retrieval is local TF cosine similarity
  (`tokenize`/`cosineSimilarity` in `server/memoryStore.ts`), no embeddings
  service involved.

## Storage

`server/memoryStore.ts` is a thin async domain layer over `dataStore`
memory methods in `server/store.ts`
(`getMemoryConsent` / `setMemoryConsent` / `listMemoryItems` /
`upsertMemoryItem` / `deleteMemoryItem` / `clearMemoryItems`). Each returns
`{ value, storage }` where `storage` is:

- `'supabase'` — served by Supabase REST (service-role key) against the
  tables from `server/db/migrations/005_user_memory.sql`:
  `public.user_memory_consent` (PK `user_id`) and
  `public.user_memory_items` (PK `id`, index on `user_id, created_at desc`,
  category check `preference|project|fact|workflow`). RLS is enabled with no
  client policies; only the BFF service role touches these tables, same
  model as `004_shared_conversations.sql`. `user_id` is plain `text` with no
  FK to `public.users` because the BFF auth subject may come from an
  external identity provider.
- `'memory'` — in-process maps only. This happens when Supabase is not
  configured, or when a Supabase call fails (most likely migration 005 not
  applied yet; the server logs
  `[store] supabase memory … fallback (migration 005?)`). In-process data
  does **not** survive a restart and is not shared between instances, which
  is why every memory API response carries the `storage` field instead of
  silently pretending durability.

Known fallback edges: data written during a fallback period is not migrated
into Supabase once migration 005 is applied (consent/items then read from
Supabase only), and a fallback read after a transient Supabase failure may
see the last cached state rather than another instance's newer writes.

## API (all `requireAuth`, `userId = req.auth.sub`, no anon fallback)

| Endpoint | Behaviour |
|---|---|
| `GET /memory` | `{ enabled, storage, items }`; `items` empty while consent off |
| `PATCH /memory/consent` | body `{ enabled: boolean }` (strict boolean) → `{ enabled, storage }` |
| `POST /memory` | `{ content, category? }` → `201 { item, enabled, storage }`; `400 MEMORY_REJECTED` while consent off or content empty |
| `PATCH /memory/:id` | `{ content }` → `{ item, storage }`; `400` empty, `404` unknown id |
| `DELETE /memory/:id` | `{ ok, deleted, storage }` |
| `DELETE /memory` | clear-all → `{ ok, cleared, enabled, storage }`; allowed while consent off |
| `POST /memory/search` | `{ query }` → `{ enabled, storage, items }` (top 5, empty while off) |

## Orchestrator and light chat

All chat surfaces share `buildOptInMemoryBlock` in `server/memoryStore.ts`
(max 3 relevant items, max 1200 characters of item text, TF-cosine
relevance filter; retrieval failure degrades to no context and never
fails the chat):

- `runMultiAgentOrchestrator` (Mode Berpikir, Studio, Voice heavy paths)
  enables it unless `options.useMemory === false`.
- Light `fast_agent` chat (`POST /chat/completions` and `/chat/stream`)
  enables it only when the client sends `options.useMemory === true`
  (the Settings opt-in toggle) **and** the request is authenticated;
  guests/anon never receive memory context. Responses carry
  `usedMemoryCount`.

Smart Nawak Agent (`personalIntelligence`, default on) is an additional
gate, never a bypass: the client sends `useMemory: true` only when Smart
is on **and** the memory opt-in is on, and the server also refuses memory
when `options.smartAgent === false`. Smart alone never reads memory.

Consent is re-checked inside `retrieveOptInMemories`, so a revoked user
never contributes memory context even if a client still sends
`useMemory: true`. There is no automatic memory extraction/write on any
chat path; items are created only through the explicit `POST /memory`
API.

## Tests

`server/__tests__/memoryOptIn.test.ts` covers: consent-off rejection/empty
list/empty retrieve, opt-in add/list/update/retrieve relevance, revoke
blocking while retaining items, clear while off, honest `storage: 'memory'`
reporting when Supabase is unconfigured, per-user isolation, and the
light-chat memory block (enabled+consent only, guest/revoked empty,
count/char caps, retrieval-failure degradation).
