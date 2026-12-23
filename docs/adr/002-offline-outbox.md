# ADR 002 · An IndexedDB outbox per actor

Accepted for the React client. Database guarantees remain conditional on Phase 3.

The 74b6a37 implementation stores a global JSON array in localStorage. A tab can replace another tab's writes between getItem and setItem. Changing the key to include an actor would improve confidentiality in the UI but would leave the queue, projection and acknowledgments non-atomic. A service worker would still need durable storage and a way to obtain a current authenticated session.

Use IndexedDB through idb. Store an actor's bounded outbox, local projection, sequence and server version map together. Only short read-modify-write transactions touch this document. Network waits are outside transactions. This favors simple atomicity over throughput. It rewrites a whole account locally, so large photo histories may require normalized stores later. No snapshot upserts go over the network.

Use per-baby FIFO and expiring claims with unique fencing tokens. Unrelated babies can progress past a failed head. A tab crash permits redelivery after claim expiry. A late acknowledgment cannot settle a replacement claim. Use browser Web Locks where available to avoid concurrent live drains. Claims still coordinate browsers without Web Locks. Suspension can overlap requests, so server conditions are essential.

An authenticated browser may display its own cached records offline. Use a keyed React subtree and actor-scoped persisted state. Never infer ownership of the old global queue from the next login. Preserve the original for explicit reconciliation. Same-origin scripts and local device access are outside this boundary. RLS and server validation are mandatory.

A local commit means the IndexedDB transaction completed. It cannot protect against eviction, private-mode lifetime, storage clearing, device loss or an interrupted pre-commit edit. Fail visibly rather than fall back to unsafe storage. Never promise exactly-once delivery. Use conditional writes and stop on ambiguous outcomes. See the [architecture and recovery matrix](../offline-sync-architecture.md).
