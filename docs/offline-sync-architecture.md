# Offline synchronization

Phase 2 replaces the account-wide snapshot writer with a transactional outbox for authenticated profile and activity changes. [ADR 002](adr/002-offline-outbox.md) compares localStorage and IndexedDB. The [local server contract](idempotency-and-concurrency.md) documents the tested receipt protocol. All examples are fictional.

## Data flow

```mermaid
flowchart TD
    Auth[Supabase auth event] --> Scope[React tree keyed by actor]
    Scope --> Draft[Uncommitted edit]
    Draft --> Diff[Validate and derive record mutations]
    Diff -->|Ledger revision matches| Commit[(IndexedDB account transaction)]
    Commit --> View[Local projection and durable status]
    Diff -->|Invalid| Error[Reject edit and show error]
    Commit -->|Abort or quota| Recovery[Keep draft for retry or private export]
    Commit --> Notify[Broadcast invalidation only]
    Notify --> Pump
    Trigger[Login, save, reconnect, retry, timer] --> Pump[Account worker]
    Pump --> Lock[Web Lock if available]
    Lock --> Head[Claim one due profile head in IndexedDB]
    Head --> Session[Check actor and session expiry]
    Session -->|Pinned bearer| API[Revision and receipt RPC]
    API -->|Matching response| Ack[Acknowledge one fenced operation]
    API -->|Temporary error| Retry[Persist retry deadline]
    API -->|Conflict, denial or exhausted| Attention[Keep failed head for review]
    Ack --> Commit
    Retry --> Commit
    Attention --> Commit
    Live[Realtime invalidation] --> Read[Authenticated read]
    Read -->|Empty outbox and unchanged revision| Commit
    Auth -->|Switch or logout| Stop[Abort requests and tear down old tree]
```

## Save path

1. The App account subtree loads only the active actor's projection. Edits pass through src/utils/cloudSync.js. Remote reads never run the edit path. The generic storageUtils synchronous helper rejects background sync requests.
2. src/sync/records.js indexes the original and proposed projections by table and record ID. A profile row excludes its activities. Editing a single feeding does not rewrite the profile or other activities. Nested health and milestone data are still whole profile fields. A profile delete is one RPC request. Clearing activities produces individual deletes for observed activities only.
3. src/sync/store.js opens a short IndexedDB read-write transaction. The saved local revision must match the edit's basis. Duplicate record IDs, invalid input and over-capacity changes are rejected. The account projection and new queue records commit together. No network request occurs inside that transaction.
4. A draft shown while saving is provisional. The UI reports pending only after transaction completion. An aborted save retains the in-memory draft and offers retry, a private download or explicit discard. A rejected malformed input is not committed. Closing the tab or signing out can lose an uncommitted draft. The unload warning is best effort.
5. Profiles, pending work, failed work and conflict archives stay in their actor's ledger after logout for recovery. Switching actors stops the worker, clears the in-memory image cache and remounts the component tree. Stale UI callbacks retain their old account reference. Account notification settings and selected profile are scoped separately. Display preferences such as theme remain device-wide.

### Operation identity and versions

| Field | Meaning |
| --- | --- |
| actor, opId, seq, created | Authenticated actor, random operation UUID, increasing per-actor order and local creation time |
| table, babyId, id, type | Resource, owning profile, target record and create, update or delete |
| payload | Projected row columns without mutable ownership. Deletes carry null. A profile deletion also fixes its child IDs. |
| base, after | Captured server integer revision or predecessor operation ID. Only acknowledgment of that same record's predecessor can supply its missing base. |
| attempts, next, status, failure | Durable retry counter, earliest retry time, lifecycle and allowlisted error category |
| claim, until | Per-attempt fencing token and lease deadline. These differ from operation identity. |

Each queued record keeps its original actor, operation ID, order, target and submitted payload. A representative sequence for fictional profile robin is create profile, create activity A, edit A, delete A. The edit waits for the create's returned version. The delete waits for the edit's returned version. A subsequent failed write keeps its original predicate. Replaying never replaces it with a freshly fetched remote version.

## Replay and coordination

- The controller coalesces triggers. Each run reads committed data. Web Locks coordinate active drains by actor where supported. IndexedDB serializes claims across connections even without that API. Different profiles may progress independently. BroadcastChannel sends only invalidations. Without it, another tab may need its next trigger or manual refresh.
- One head per profile is eligible. A blocked head holds its dependents, while another profile can drain. The queue is ordered by local sequence, independent of wall clock ordering. Network requests have a 25-second abort timer. A sending claim becomes eligible after 60 seconds. Only its current token may settle it. A suspended tab can still have an old request in flight when the lease expires. Fencing protects the local acknowledgment, not the server.
- Each attempt rechecks the actor and expiry, uses the captured token explicitly, disables redirects and cookies, then checks the actor again. Abort on logout cannot retract a committed server request. A previous actor's operation stays in that actor's ledger.
- A confirmed write updates the record version and removes only that operation. The next dependent receives its base in the same transaction. An empty or unexpected representation, duplicate key or failed precondition requires attention. An absent row could mean deletion, RLS filtering or a new version. The UI does not assume which.
- A full remote refresh is deferred while the account has pending or failed operations. This avoids merging uncertain snapshots into edits, at the cost of stale reads even on unrelated profiles. A revision check discards reads overtaken by another tab's save. Reads are paginated and require exact counts. Separate pages and tables are not a database snapshot. Realtime is an invalidation hint, not an event log.
- An edit in the activity form also checks its opening revision. Other forms can retain draft fields across renders. The client does not merge fields or resolve competing caregiver edits automatically.

### Lifecycle and retries

| State | Next transition |
| --- | --- |
| Saving locally | Successful commit enters pending. Failure keeps an unsaved draft or rejects invalid input. |
| Pending | The first eligible operation for a profile acquires a sending lease. |
| Sending | Confirmed success removes one operation. Aborted or crashed sends retain the lease until recovery. |
| Retry scheduled | A durable deadline blocks early dispatch, including manual sync and reconnect. |
| Failed | No automatic write retry except an auth failure after an authentication event. Explicit retry starts a new budget with unchanged operation ID and conditions. |
| Synced | No outstanding writes or reported sync error. This does not establish that every remote edit has been observed. |

Network errors, 408, 425, 429 and 5xx use up to six attempts per budget. For failure index n starting at zero, the jittered delay is the integer part of min(60 seconds, 2 seconds × 2ⁿ) times a factor in [0.5, 1). A valid Retry-After in seconds or HTTP date can extend the delay. Timers are advisory. Eligibility is checked again in storage. Expired claims also consume attempts. Clock changes can alter waiting times. A failed read keeps the cached projection and requires a later trigger to refresh.

## Failure and recovery matrix

The first eight rows were reproduced by scripts/reproduce-legacy-sync.mjs against 74b6a37 before replacement. The last of those uses a model of the client's unguarded upsert. No database behavior was inferred from that model.

| Failure | Historical behavior or risk | Current handling and recovery |
| --- | --- | --- |
| Capacity | Item 51 discarded the first ten | Default 5,000 active operations per actor. Reject the whole edit and retain the prior commit. Drain existing work or reduce an import. |
| Quota | Queue cleared before attempting another write | Transaction abort preserves previous data. Free space without clearing site data, then retry. |
| Unsuccessful response | Resolved failure counted as success | Retain failed or retrying operation. A 2xx without the required representation does not acknowledge it. |
| Concurrent enqueue | Batch completion cleared new entries | Fenced acknowledgment removes one identity only. |
| Wrong account | Replay substituted the current user | Account-keyed reads and pinned sessions. Sign back into the original account. |
| Ownerless delete | Legacy activity ID lacked actor and baby | Quarantine. Every new delete carries actor and resource identity. |
| Two workers | Both sent the same head | Transactional claim, lease and Web Lock. Check for conflicts after an uncertain outcome. |
| Stale snapshot | Old upsert won in the model | Revision-checked update and delete RPCs. Retry never rebases. Use a private copy for manual reconciliation. |
| Restart or crash | Work could be left without a replay trigger | Open the same origin with the same actor. Await lease expiry if the previous send was interrupted. |
| Expired session or revoked access | Risk of writing after identity changed | 401 pauses for login. 403 remains visible. Restore legitimate permission or accept server state. RLS can also return zero rows. |
| Response lost after commit | Client cannot establish whether the write succeeded | Retry with the original command. An authorized matching receipt acknowledges one operation. A mismatched receipt blocks replay. |
| Failed head or missing RPC | Later profile operations wait | Download a private copy, repair the backend and retry, or explicitly archive that profile's entire local chain and use server state. |
| Corrupt ledger | Invalid payload or actor | Fail closed. Keep original storage. Do not delete the database to clear an error. Manual inspection or a future repair tool may be necessary. |
| Stale tab | Old projection could overwrite a new one | Reject revision mismatch. Download a private copy, discard the uncommitted edit, then reapply against the refreshed view. |

**Use server copy** requires explicit confirmation. The account transaction archives the selected failed profile's queued operations and projection and adopts the available server version. If the record is no longer visible, it disappears from the active view. This action is not an acknowledgment. There is no archive restore UI. The private recovery download is for manual reconciliation and differs from the single-profile Settings backup format.

## Legacy storage, privacy and limitations

- Every distinct legacy baby_tracker_offline_queue string, including malformed JSON, is copied unchanged into a separate quarantine store. The original remains in place. A single serialized transaction checks for identical bytes and adds only new values. Interruption before commit can be retried. A copy failure leaves the original inaccessible to replay and displays a warning. Even tagged snapshots cannot prove resource ownership after historical cross-account writes.
- Unscoped localStorage keys such as babies, babyName, babyActivities and activeBabyId are no longer a source for account views or export. No automatic migration claims them. The first-profile screen offers explicit import of a separate authenticated user_data backup. It verifies the returned user ID and uses create operations. Historical backup import is not conflict resolution.
- The ledger is origin-local and unencrypted at the application layer. Same-origin scripts, browser inspection and anyone with device access can potentially read it. A shared device should use separate browser profiles. Signed URLs and medical fields may exist in records. Do not share private downloads, storage dumps or credentials. Diagnostics use fixed categories. Browser and SDK diagnostics are outside this guarantee.
- Quota varies by browser. The document strategy copies a full actor projection locally, including attachments, on mutations. Large histories and unbounded conflict archives can increase latency or exhaust quota. No benchmarks are claimed. A future normalized design should preserve atomic collection updates.
- Requires IndexedDB, Fetch, AbortController, a secure context with crypto.randomUUID and a usable authenticated session. Optional Web Locks and BroadcastChannel improve coordination. There is no background service worker or guaranteed offline loading of the application shell. A restart requires the shell and a usable identity. No guarantee covers browser eviction, device loss, cleared data, private browsing expiry or power failure before persistence.
- Photo object uploads, invitation management, subscription preferences and authentication remain separate online workflows. The outbox covers the profile and activity rows, not their external side effects. Revocation cannot erase an offline copy. See the [local authorization results](authorization-matrix.md).
