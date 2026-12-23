# ADR 003 · Serialize changes per profile and retain receipts

Accepted for disposable local use.

A client timestamp or an unconditional upsert cannot distinguish an old edit from a retried write whose response disappeared. A row lock alone misses a concurrent child insert during deletion. We chose integer revisions, transaction-scoped advisory locks shared with membership changes, and private unique receipts. This avoids retrying entire serializable transactions in the client. Unrelated profiles can proceed independently. Hot profiles queue behind one another and every future write path must follow the protocol.

Public invoker functions keep privileged logic in the unexposed schema. Explicit grants and RLS permit ordinary reads. Fixed empty search paths and schema-qualified references constrain definer functions. No caller can choose the authority of a write. A per-profile cleanup marker avoids assuming that a PostgreSQL rollback can undo an external object deletion. Physical cleanup and retention policy remain separate operational decisions.

See [the protocol](../idempotency-and-concurrency.md) and [authorization tests](../authorization-matrix.md).
