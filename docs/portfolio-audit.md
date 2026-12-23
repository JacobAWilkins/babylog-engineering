# BabyLog portfolio audit

## Baseline · 2026-12-22

Branch portfolio/babylog-reliability starts at ed36c9c. Results describe the working tree, including nine pre-existing modified files and untracked additions including src/mobile.css and STORAGE_BUCKET_SETUP.sql. Those edits remain outside the audit commit. Review them separately before relying on a clean checkout to reproduce this baseline.

Ran in a temporary directory with copies of src, public, index.html, package manifests and Vite, Jest and Babel configs, linked installed node_modules and unset both Supabase Vite variables. No .env copied or backend used. macOS arm64, Node 25.5.0 via nvm. Default Node 15.6.0 falls outside installed Vite's engine range.

| Check | Result |
| --- | --- |
| npm test -- --runInBand | 22 of 24 suites passed. All 246 collected tests passed. ActivityForm and BabyProfile failed during import because Jest/Babel cannot evaluate import.meta.env in src/lib/supabaseClient.js. |
| npm run build | Blocked loading vite.config.js. node_modules/@esbuild/darwin-arm64/bin contains only “esbuild 2” and “esbuild 3”. The expected esbuild executable is missing. |
| Lint and CI | package.json has no lint script. No .github/workflows directory. |
| Local integration | Docker CLI present. No supabase or psql on PATH, no project Supabase CLI or versioned migrations. No live policies verified. |

## Findings

- **Data loss** — src/utils/cloudSync.js lines 30–88 trims the oldest ten entries at 50, clears the queue on quota errors and treats unreadable data as empty. Lines 480–515 count resolved failures as successes. A failed upsert can enqueue again and then be erased by the final clear. A concurrent enqueue can also disappear.
- **Account isolation** — The same queue key serves all users. Replay passes the current user ID instead of checking the queued owner. Deletes lack an owner. Upserts conflict on id, which helps duplicate delivery but cannot prevent stale snapshot overwrites. No persisted retry schedule or per-operation failure display was evident in cloudSync.js or src/App.jsx.
- **Demo isolation** — src/App.jsx checks the session, subscribes to auth changes, migrates local data, issues direct database calls and renders Vercel Analytics. src/lib/supabaseClient.js creates the client at import time. A simulated session alone could expose existing browser data or trigger writes.
- **Authorization** — database_schema.sql defines owner policies. caregivers_schema.sql replaces them and references babies from caregivers and caregivers from babies, risking recursive policy evaluation. Activity reads also allow matching user_id independently of active membership. Test former caregivers against rows they authored. The untracked STORAGE_BUCKET_SETUP.sql proposes private user-prefixed objects and optional caregiver reads. src/utils/storageService.js caches signed URLs, so test new requests separately from already issued URLs.

## Prioritized implementation plan

1. Restore dependencies with npm ci in an isolated clean checkout using a supported Node release. Recheck the working tree's Vite terser setting against declared dependencies. Mock the client boundary in Jest, establish lint and add clean-install CI. Resolve the existing working tree separately.
2. Build an explicitly labeled static demo using a build-time adapter, deterministic fictional fixtures and in-memory state. Exclude real auth, browser data migration, storage and analytics. Test with network blocked and prepopulated browser storage. Capture screenshots from that build only.
3. Persist user-scoped operations before acknowledging saves. Reject overflow visibly, quarantine malformed and unattributed legacy records, serialize replay and acknowledge individual successes. Use stable IDs, ordered deletes, bounded exponential backoff and visible pending, failed and retry controls. Test restart, reconnect, duplicates, concurrent writes, quota, overflow, transient failures, invalid input and account switches.
4. Establish a disposable local Supabase stack from reviewed migrations only. Exercise authenticated requests with synthetic users and objects. Verify persisted rows after denied writes. Never target hosted services.

| Actor | Babies and activities | Private storage |
| --- | --- | --- |
| Owner | Own CRUD, manage invitations | Own upload, read, delete |
| Invited caregiver | Deny pending, then enforce active role for reads and mutations | Deny pending, verify explicit sharing scope after acceptance |
| Unrelated user | Deny reads and writes, including forged baby IDs | Deny listing, signing, upload and delete across prefixes |
| Revoked caregiver | Deny former shared access including authored rows and queued replay | Deny new reads and signing, document outstanding URL lifetime |

5. Publish setup and fixture instructions, an architecture diagram, design tradeoffs, limitations and reproducible screenshot steps in the README. Require full tests, lint, build and local policy checks before PR handoff.

## Phase 1 verification · 2026-12-22

Started from audit commit 755ea8a in a separate worktree. The original checkout stayed at that commit with nine modified and five untracked files. The baseline above included those local changes. The table below compares committed sources only, on macOS arm64 with Node 24.22.1 LTS and npm 11.19.1. The final run used a second fresh checkout at cfcb5c2. Only documentation followed.

| Check | Clean 755ea8a | Phase 1 |
| --- | --- | --- |
| Install | npm ci --no-audit succeeded | npm ci succeeded, 669 packages installed |
| Jest | 22/24 suites loaded, 246 passed | 24/24 suites, 254/254 tests passed |
| Lint | No script | 0 errors, 68 warnings |
| Vite | Build succeeded | Build succeeded with a chunk size warning |

### Decisions and evidence

- Fresh installation restored esbuild 0.21.5. The origin of the renamed binaries in the original installation is unknown. Committed vite.config.js imports only Vite and the React plugin, both direct dev dependencies. Vite supplies esbuild. Only the uncommitted configuration selects Terser. Declare it if that change is adopted.
- Jest maps imports of src/lib/supabaseClient.js to a null client before Babel encounters Vite's import.meta.env. The production client remains unchanged. ActivityForm and BabyProfile added seven previously unreachable tests to the run. A new GrowthChart test verifies hook ordering as birth date availability changes. The input wheel test retains its throw assertion without a redundant catch and rethrow.
- ESLint caught missing date imports, undefined medication indices, an undefined photo deletion callback and conditional hooks. Switch cases now scope local declarations, including a brace-only change in cloudSync.js. No sync algorithm changed.
- The workflow uses read-only repository access and caches npm downloads by lockfile. YAML parsed locally. GitHub-hosted execution remains unverified. No secret or Supabase service is configured.

### Reproduction and open work

In a new checkout with the pinned tools and no environment files, run

```bash
unset VITE_SUPABASE_URL VITE_SUPABASE_ANON_KEY
npm ci
npm run lint
npm test -- --runInBand
npm run build
TZ=UTC npm test -- --runInBand
npm audit --omit=dev
```

The UTC suite passed too. The audit command reports findings and can exit nonzero. npm reported 27 findings overall (2 low, 4 moderate, 18 high, 3 critical). Runtime dependencies accounted for five (jspdf critical, dompurify, lodash and ws high, fflate moderate). Review dependency paths, compatible patches and PDF export regressions before any public release. Counts can change with registry advisories. No automated audit fixes were applied.

The lint budget includes 59 unused bindings and nine hook dependency warnings. Review effects individually for stale closures and unintended repeats before tightening the budget. Vite flagged chunks above 500 kB. Coverage, browser interactions and backend permissions were not verified. Reconcile local UI work separately, especially overlapping App.jsx and Dashboard.jsx edits. The next feature phase is isolated synthetic demo mode. Queue durability and authorization testing remain outstanding.

## Phase 1B · 2026-12-22

ed36c9c is the application revision behind the original audit. Commit 755ea8a added only this audit file, so Phase 1 began with the same committed application code. The original audit also examined uncommitted local edits. Phase 1B started from b689217, the completed Phase 1 branch. The portfolio checkout moved to a persistent sibling directory. All nine modified and five untracked original files matched their saved checksums and the original checkout remains detached at 755ea8a.

See the [dependency security review](dependency-security.md) and [individual advisory register](advisory-register.md). Runtime findings fell from five to zero. Overall npm entries fell from 27 to four, all due to one test-only parse5 advisory. The full audit still exits 1. No new high or critical entries were found. Plan a compatible test environment migration separately.

At 0664136 a fresh npm ci, lint, both local and UTC Jest runs, production build, npm ls --all and Git whitespace checks passed. The original 254 tests plus 11 new tests passed across 26 suites. The nine reported React Hooks warnings were resolved. The warning ceiling is now 59 unused bindings. Vite still flags bundle size. Browser and hosted CI verification remain outstanding. The next product phase is the isolated synthetic demo.

## Phase 2 · Offline synchronization · 2026-12-22

Phase 2 follows the revised priority of offline reliability. The public demo remains deferred. The permanent portfolio worktree began at 74b6a37. The original detached checkout remained at 755ea8a and all 14 existing files matched their saved checksums.

### Findings and response

The [historical reproduction](../scripts/reproduce-legacy-sync.mjs) ran before implementation and again from the fresh checkout. All eight scenarios reproduced. The old queue evicted ten entries on item 51, erased data on quota failure, acknowledged a resolved failure, lost concurrent enqueue, rewrote ownership, queued ownerless deletes and sent duplicate concurrent requests. The eighth test demonstrated stale overwrites against a model of unconditional upsert.

Further review found full-snapshot writes on ordinary edits, direct delete paths, global profile reads and backups, unscoped notification settings and a premium-only status display. The old app could send empty photo arrays from partial reads. Its delete flow could partially remove related rows. The replacement fetches complete activity rows, scopes the React tree and durable records to the authenticated actor, uses conditional per-record writes and requires atomic profile deletion. The old local snapshots remain isolated. The old authenticated user_data backup requires explicit import.

See [ADR 002](adr/002-offline-outbox.md), the [architecture diagram and failure matrix](offline-sync-architecture.md) and [Phase 3 server review](phase-3-sync-contract.md). The implementation includes idb, fake-indexeddb for tests and playwright-core for a locally installed Chrome.

### Verification at a649bb1

A new detached checkout without environment files ran on macOS arm64, Node 24.22.1 and npm 11.19.1. Installation added 677 packages. Both default and UTC runs passed 303 tests in 28 suites, up from 265 tests in 26 suites. Existing tests were unchanged. Lint passed with zero errors and 44 unused-binding warnings, down from 59. The ceiling is now 44. Production build passed with the existing chunk warning. Dependency tree validation and both working-tree and branch whitespace checks passed. The runtime audit returned zero findings. Full audit exited 1 for the same four high development entries rooted in parse5.

Chrome 159.0.8154.113 passed a real IndexedDB abort and retry, page restart, account switch, reconnect, two-tab activity replay and sign-out. The shell was served locally and requests were mocked. No production account, backend, database or real photo was used. Neither CI nor hosted resources were changed or invoked. [Reproduction commands](../TESTING.md#offline-synchronization-verification) are included.

### Commits and boundaries

- 488dbad reproduced the original failure modes.
- 05f2ee7 added transactional persistence, conditional transport, replay and the ADR.
- 8d47f35 integrated account lifecycles, recovery actions and status.
- 7360233 added the standalone Chrome harness.
- a649bb1 added further deletion, legacy import and concurrency checks.

Documentation followed verification. No migrations were applied. Profile deletion needs the reviewed RPC and activity writes require the missing data column. Timestamp-based conditions, conflicting caregiver edits, revocation, lost responses and receipt semantics need a disposable server implementation and database assertions in Phase 3. No exactly-once or universal offline durability claim is made.

## Phase 3 · Local database verification

Starting commit ecd217a had 303 tests in 28 suites and intercepted Chrome requests. No hosted state was inspected. The original detached checkout retained the same 14 local files, verified by checksum. Work continued in babylog-portfolio.

- 395378c pins the calendar fixture after two evening failures caused by UTC date strings crossing local midnight. No age assertions changed.
- 247a690 adds fresh migrations, fixtures and the private bucket.
- 91189db changes the worker to authenticated receipt RPCs and adds five tests for timestamp bases and invalid receipts.
- 1148a30 updates invitation writes, notification preference handling and private photo rendering.
- 3600c17 adds pinned development tools, safe lifecycle commands, integration tests and CI.

### Clean detached verification at 3600c17

macOS arm64, Node 24.22.1, npm 11.19.1 and Chrome 159.0.8154.113. Commands are in execution order.

| Command | Observed result |
|---|---|
| npm ci | Passed, 699 packages added. Deprecation and install-script warnings |
| npm run lint | Passed, zero errors and 44 existing warnings |
| npm test -- --runInBand | 308 passed, 28 suites |
| TZ=UTC npm test -- --runInBand | 308 passed, 28 suites |
| npm run build | Passed, chunk-size warning |
| npm audit --omit=dev | Zero reported runtime vulnerabilities |
| npm ls --all | Exit 0 with optional platform and peer omissions |
| npm run test:offline-browser | Passed, intercepted Chrome two-tab restart and account isolation |
| npm run db:start | Passed, new disposable stack |
| npm run test:integration | Local reset, migrations and seed passed. 16 tests passed, zero skipped |
| npm run test:local-browser | Passed, actual local Auth, IndexedDB offline save, dropped response, retry and Settings deletion |
| node_modules/.bin/supabase db advisors --local --type security | No issues reported |
| npm run db:stop | Passed, no backup |
| git diff --check | Passed |
| git diff --check ecd217a..HEAD | Passed |

A separate npm audit --json found four high development paths through parse5, jsdom, @types/jsdom and jest-environment-jsdom, previously documented in [the dependency review](dependency-security.md). The advisory is GHSA-wp8c-jm64-5g84. The proposed Jest environment major upgrade remains separate. Audits and database advisors cannot prove absence of vulnerabilities.

The database CI job uses Ubuntu 24.04 with a 25-minute limit and unconditional teardown. Local equivalents passed. GitHub-hosted execution remains unverified. See [ADR 003](adr/003-database.md), the [role matrix](authorization-matrix.md) and [schema reconciliation](database-architecture.md). Phase 4 should exercise the cleanup worker, retention limits, realtime revocation and recovery of timestamp-era queues. Hosted adoption needs separate review and authorization.

## Phase 4 · Static portfolio demo

The bbc9006 baseline contained 308 Jest tests across 28 suites, 16 database integration cases and two Chrome journeys. The [demo guide](demo-guide.md) covers the build boundary, user flows, artifacts and independent hosting. No migrations or hosted resources were involved in the demo implementation.

A fresh detached checkout at 61e53bb ran npm ci, npm run lint, npm test -- --runInBand, TZ=UTC npm test -- --runInBand, npm run build, npm run build:demo, npm run test:demo, npm audit --omit=dev, npm ls --all, npm run test:offline-browser, npm run db:start, npm run test:integration, npm run test:local-browser, the local security advisor and npm run db:stop. All exited zero. The Phase 3 services were used exclusively for local regression verification.

- Both Jest runs passed 315 tests across 29 suites. All 16 database cases and both original Chrome journeys passed. Lint retained 44 warnings and zero errors. The production build retained the bundle warning. Runtime audit reported zero findings. Installation still reported four high development findings documented in Phase 3.
- The first simulated race exposed accidental rebasing of the second edit. The regression now checks captured revision, conflict visibility and explicit resolution. At 27c3286 the simulated competitors also have distinct identities. The isolated checkout reran lint, both Jest runs, the development server smoke check, the static build and both demo browser journeys after this change. All passed.
- Chrome 159.0.8154.113 exercised 1440 × 960 desktop and 390 × 844 mobile layouts. No unexpected requests, recorded storage accesses, console errors, uncaught exceptions, horizontal overflow or axe violations appeared in the tested states. These checks do not cover every browser, assistive technology or future change. The static demo and the local backend provide separate kinds of evidence.
- Release packaging compared the three-file output with the independent checkout and verified archive entries. The separate media package includes six screenshots, two diagrams and a 69.72-second silent Chrome recording. CI includes npm run test:demo. No GitHub-hosted run or publication occurred.

The original detached checkout is separate from the permanent portfolio branch. The 14 pre-existing files remain outside these commits. Production cleanup, retention, realtime and migration planning remain separate Phase 3 follow-up work.

## Publication audit · hosted CI evidence

The earlier CI notes record status at the time of each phase. GitHub subsequently reported successful push and pull request runs for portfolio commit 068c4a7. Both the verify and database jobs passed in each run. These results apply to that commit.
