> Historical Phase 2 proposal. The implemented JSON command, revisions and receipt responses are documented in [the current protocol](idempotency-and-concurrency.md). See [local verification](portfolio-audit.md) for evidence and limitations.

# Phase 3 · Local-only database contract and acceptance plan

Design review only. No RPC or migration has been installed. Use a disposable Supabase instance with synthetic identities. Treat this document as an interface proposal, not deployable SQL.

## Existing client contract

src/sync/transport.js uses [PostgREST table operations](https://docs.postgrest.org/en/stable/references/api/tables_views.html). It expects the authenticated API to filter reads by RLS, return exact counts and expose id and updated_at in write representations. Babies and activities have text primary keys. The client submits user_id only on insert. A caregiver editing another actor's activity must not acquire its ownership.

| Request | Required result |
| --- | --- |
| POST to a table | Insert only. A reused primary key must fail. Return one matching ID and version. |
| PATCH by ID, prior updated_at and activity baby ID when applicable | Exactly one matching representation with a changed timestamp. Never generate the predicate from client wall time. |
| DELETE activity by ID, baby ID and prior updated_at | Exactly one matching deleted ID. Empty results require review. |
| POST rpc/delete_baby_if_current | Atomic profile deletion described below. No partial client-side cascade. |

database_schema.sql declares an updated_at trigger using NOW(). Verify it is installed, applies to every writer and advances on every update. A timestamp is not a guaranteed monotonic revision. Multiple updates within one transaction can share a timestamp. Prefer a database-controlled integer revision in the next protocol. Verify round-trip preservation of sub-millisecond precision.

The checked-in schema files are incomplete deployment evidence. In particular, activities.data JSONB is required for extra fields but absent from database_schema.sql. caregivers_schema.sql adds logged_by and logged_at. Reconcile the profile photo_url text column with structured photo metadata. Verify date, time, amount and duration conversions. Add missing schema only through separately reviewed migrations. The client must fail visibly when these prerequisites are missing.

## Required profile deletion RPC

Input is a JSON object with operation_id UUID, target_id text, expected_version timestamptz and expected_activities as the complete set of objects with id text and version timestamptz. The client resolves child versions after older pending operations finish. A successful response is a JSON object with deleted equal to true and the same operation_id. Missing RPC, unavailable access or inconsistent results must leave the operation queued.

The transaction must authenticate the actor, validate ownership, serialize against profile and child writers, compare the parent version and exact child ID/version set, then remove caregiver links, activities and the profile together. Protect against a concurrent child insert using a shared parent locking protocol or serializable isolation with retry. A single row lock without cooperation from other writers is insufficient. Do not delete storage objects from the transaction. Use a separately authorized, retryable cleanup process.

## Proposed receipt protocol for all mutations

The current client uses native table writes except for profile deletion. It does not submit an operation ID to ordinary table endpoints. The following contract requires a future client adapter and local migrations.

1. Introduce apply_babylog_mutation(operation_id uuid, resource text, target_id text, baby_id text, action text, expected_revision bigint, changes jsonb). Derive actor only from auth.uid(). Reject unauthenticated calls, unknown fields and attempts to alter identity or ownership. Restrict grants, schema search paths and receipt visibility.
2. In one transaction, reserve a unique (actor, operation_id) receipt. Bind it to the canonical request. Serialize simultaneous submissions. Matching retries return the original minimal result. Reuse with a different request must fail. Recheck current access before disclosing any prior result. Avoid persisting sensitive mutation bodies in logs or response receipts.
3. Authorize the specific profile and action against current membership. Preserve original ownership. An actor matching activities.user_id alone must never grant access to a revoked caregiver. Lock or otherwise serialize the membership decision with revocation. Apply RLS and independent integrity checks.
4. Require absence on creation, expected revision on update and delete, and parent existence on child creation. Persist tombstones or deny ID reuse so delayed creates cannot resurrect deleted records. Increment the revision atomically. Store the result and mutation in the same transaction. Rollback must leave neither a partial mutation nor a success receipt.
5. Return operation_id, resource, target_id, outcome and revision. Map authentication and permission failures to 401 and 403, conflicts to 409 or 412 and throttling to 429 with Retry-After. Define receipt retention beyond the maximum supported offline horizon or explicitly reject requests whose eligibility cannot be proven.

## Disposable integration acceptance matrix

| Scenario | Required database observation |
| --- | --- |
| Same operation submitted twice, then concurrently | One mutation, one receipt, equivalent authorized responses |
| Same identity, different request | Reject reuse without changing stored data |
| Commit followed by connection loss | Retry returns the committed outcome without another mutation |
| Two caregivers send the same base | One succeeds, one conflicts, owner and newer data unchanged |
| Update versus delete, then retry an old create | No lost update, resurrection or child orphan |
| Profile delete races a child edit or insert | Conflict or consistent serialized outcome. No partial cascade |
| Missing or invalid bearer, owner, invited, viewer, editor, unrelated and revoked users | Exercise real JWTs, table reads and writes, RPC and receipts. Verify persisted rows independently |
| Revocation during queued replay | Deny new writes even to caregiver-authored rows. Check realtime visibility and refresh after reconnection |
| Storage object, list, upload, delete and signed URL access | Verify bucket rules independently, including expiry of existing signed URLs |
| Timestamp collision, pagination and rollback | Show exact comparison behavior, handle changing row counts and prove errors roll back atomically |

The current tests model HTTP and run IndexedDB. They cannot establish database serialization, access control, absence of recursive policy evaluation, receipt correctness or exactly-once execution.
