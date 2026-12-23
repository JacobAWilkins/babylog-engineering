# Mutation protocol

The worker sends a bearer-bound POST to /rest/v1/rpc/apply_babylog_mutation or /rest/v1/rpc/delete_baby_if_current. Example for a fictional editor follows.

```json
{"command":{"operation_id":"ba957cb0-607e-4714-8295-405f6215d209","resource":"activities","baby_id":"robin","target_id":"first","action":"update","expected_revision":2,"changes":{"notes":"Fictional example"}}}
```

1. Auth supplies the actor. Validate the action, identifiers and editable columns. Both public functions use the same private implementation. Direct writes are denied.
2. Acquire the transaction advisory lock on the profile ID with seed 31. Membership changes cooperate. Under the default READ COMMITTED isolation, subsequent queries recheck authority after waiting. Hash collisions serialize unrelated work safely. The protocol assumes all writers participate.
3. Look up the (actor UUID, operation UUID) receipt **after** authorization. Compare SHA-256 of PostgreSQL's normalized JSONB text. Object key order is normalized. Array order, numeric representation and omitted versus explicit null fields can matter. Retry the original command unchanged. A mismatch fails with 409. Different actors have independent namespaces. Concurrent reuse across different profile locks still has a unique constraint. The losing transaction rolls back.
4. Reserve never-reusable record IDs on creation and start revision at 1. Lock the current row and compare the positive expected revision on update or deletion. A changed value or missing record produces 409. Increment in the database, including a terminal revision for deletion. Profile deletion additionally compares the complete unordered set of child IDs and revisions under the same lock. Any mismatch aborts. Cascades, cleanup intent and receipt commit together. The permanent owner reservation permits an authorized duplicate profile deletion without a surviving profile.
5. Return only operation_id, action, resource, target_id and revision. The client validates all five before settling one lease and advancing a dependent base. A lost response retries with the same ID. A replay can return a historical revision, so subsequent writes still require a matching current base. A fresh snapshot reconciles when the queue drains. Timestamp-era conditional operations require explicit conflict recovery. The worker never guesses a revision.

A 401 requires authentication, 403 indicates missing permission, 409 indicates conflict or reuse, and invalid requests fail permanently. Network, 429 and server failures use the existing bounded retry budget. Failed writes have no success receipt. Authorization can change between attempts. A revoked actor cannot obtain a cached activity result, even for an authored record.

## Evidence and limits

scripts/backend.mjs holds the profile lock through a separate read-only probe connection and waits for two distinct PostgREST transactions in pg_locks before releasing it. It checks stored rows, losing receipt absence and conflicting edits. The seed trigger raises at final receipt insertion after cascades. The test verifies restoration of the profile, activity and invitation, with neither cleanup nor receipt. Browser interception drops a real response only after a second read confirms the committed row. The Node outbox test independently verifies the receipt before dropping a response.

There is **no exactly-once delivery guarantee**. The guarantee is one committed mutation per authorized actor and operation ID within this contract. A distinct ID can represent a distinct action. Invitation commands, external objects, snapshots across pages and offline copies are outside the transaction. Receipts and identity reservations currently have no expiry. They retain identifiers, request fingerprints and minimal results. Monitor growth and privacy obligations before shared use. Do not delete receipts on a timer without defining a maximum replay horizon and an enforceable rejection rule for expired IDs. Preserve reservations during recovery.
