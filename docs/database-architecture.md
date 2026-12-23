# Local database architecture

This is a **fresh-install contract for disposable data only**. We have no evidence of hosted schema, grants, migrations or data compatibility. Never apply the fixture, fault injection or CLI reset to a shared instance.

```mermaid
flowchart LR
  UI[React] --> DB[(Account IndexedDB)]
  DB -->|pinned bearer and command| API[PostgREST]
  Auth[Local Auth] -->|session| UI
  API -->|reads| RLS[Table RLS]
  API --> RPC[Invoker RPC]
  RPC --> Lock[Private function and profile lock]
  Lock --> Membership[Current authority]
  Membership --> Transaction[(Rows + identities + receipt + cleanup intent)]
  UI -->|private paths| Objects[Storage API]
  Objects -->|object RLS| Membership
  Transaction -. deferred sweep .-> Objects
```

## Reconstructing the repository contract

The historical database_schema.sql and caregivers_schema.sql are evidence only. Do not concatenate them with the migrations. The earlier policies refer back to one another, grant authors a separate read path, and lack a revision fence. The two scripts omit several fields consumed by the app. The local migration order is as follows.

1. **20261223025707_baseline.sql** creates profiles, activities, caregiver links, backups and private state. Text resource keys support existing client-generated IDs. Auth UUIDs identify owners, authors and inviters. The child and invitation FKs cascade with profile deletion. Account removal requires explicit resolution of remaining references to preserve other caregivers' history. Owner, author, profile/date, inviter, email/status and membership indexes support lookups. Partial uniqueness prevents duplicate live invitations and duplicate active memberships. Auth changes and realtime delivery are separate concerns. The publication is configured, the realtime service is excluded from this suite.
2. **20261223025757_commands.sql** adds revision checks, reserved identities, mutation receipts and deletion via one common transaction path. See [idempotency and concurrency](idempotency-and-concurrency.md).
3. **20261223025807_sharing_storage.sql** defines invitation commands and private object policies. See the [authorization matrix](authorization-matrix.md).

The projection in src/sync/records.js needs JSONB activities.data for type-specific fields including medication amount strings. Numeric amount and duration, ISO date and validated local clock strings remain separate. Author identity comes from the session. logged_by is a display label, never proof of authorship. Structured photo_url replaces the old text assumption. Pinned activities and activity photos are arrays. Health, milestones and additional activity fields are objects. JSON checks cover container shapes, not every domain field or object reference. Object paths have no transactional FK to a storage service.

The invitation RPC supplies invited_by and uses revoked in place of the old inactive state. The current app uses actor-keyed browser notification settings. There is no server preference table or cross-device preference promise. user_data is a read-only, per-actor legacy import source. Legacy backups are independent of profile deletion. Phase 3 does not purge historical backups, cached devices or exports.

## Start, verify and recover

Use a clean checkout without env files, a local Unix socket Docker engine, Chrome, Node 24.22.1 and npm 11.19.1. Allow Docker image downloads. Use an isolated machine or firewall. The CLI can publish ports on all host interfaces even when clients only use loopback. Never expose the stack to an untrusted network. The lockfile pins Supabase CLI 2.122.1 and pg 8.23.1. CLI-selected services include PostgreSQL 17, Auth, Kong, PostgREST and Storage. Docker and Chrome are host prerequisites.

```sh
npm ci
npm run db:start
npm run test:integration
npm run test:local-browser
npm run db:stop
```

The integration command runs **npm run db:reset** first, recreating the local schema and seeding fictional users. Run the browser case once per reset. It needs the unused other account. A reset discards all database edits. Stop removes the disposable stack without backups. To recover from interruption, use the same directory and Docker context, stop and start again, then rerun both tests. After a failed start with no containers, check Docker availability and port collisions before restarting. Do not remove unrelated containers. Leave the default CLI network in place across start and reset. Changing network IDs stranded Auth and Storage during an early reset trial.

scripts/local.mjs accepts fixed actions, checks the project name and local Docker context, rejects linked configuration and foreign container workdirs, strips environment overrides and checks CLI status for the expected API and database ports before reset. The clients use 127.0.0.1 ports 58321 and 58322. No external URL option, project linking or service key is needed. Keep CLI status output private. CLI diagnostics are filtered to avoid printing keys. The disposable seed provisions eight sign-ins at example.test, an invitation, a backup and a receipt failure trigger. Only the seed creates a verifier login with access to two read-only evidence views. It cannot mutate application state. Never ship the seed as a migration.

## Beyond this environment

Before any future migration, separately authorize an inventory of schema versions, duplicate memberships, dangling references, JSON and date compatibility, existing grants, storage prefixes and ownership. Design staged backfills for identities and revisions, isolate unconfirmed invitations, drain or explicitly reconcile timestamp outboxes, rehearse restoration on synthetic data and retire old write grants at cutover. This repository has no hosted rollback script. No migration here was deployed.
