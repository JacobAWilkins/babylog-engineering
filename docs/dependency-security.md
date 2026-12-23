# Dependency security review · Phase 1B

## Executive summary

Clean-checkout verification at 0664136 reduced npm runtime findings from five to zero. Four development package entries remain, all inherited from or directly reporting one HTML parser vulnerability. No new high or critical findings appeared. This is a registry and source review, not a guarantee that the application is secure.

| Tree | Critical | High | Moderate | Low | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| b689217, all | 3 | 18 | 4 | 2 | 27 |
| 0664136, all | 0 | 4 | 0 | 0 | 4 |
| b689217, omit dev | 1 | 3 | 1 | 0 | 5 |
| 0664136, omit dev | 0 | 0 | 0 | 0 | 0 |

### Evidence and interpretation

The [advisory register](advisory-register.md) contains each finding, baseline relationship and versions, exposure, regression concerns, official advisory links and patch boundaries. The [dependency graph](dependency-edges.tsv) preserves 427 versioned parent-child relationships from npm explain.

The 27 npm package entries include three inherited entries without their own advisory. The other 24 contain 82 advisory-range rows for 81 unique GHSA IDs. GHSA-rfgr-cjwv-66j6 appears once for semver 6 and once for 7. npm's package totals and individual advisory severities answer different questions.

I compared the vulnerable package names and baseline versions from npm audit JSON with the npm ranges in the GitHub Advisory Database records served through [OSV](https://osv.dev/). All 82 rows matched a baseline installation. Rechecking those paths against the final lock left only GHSA-wp8c-jm64-5g84. A separate fresh npm audit checked the resulting dependency tree, including new paths. Reproduce from each revision with npm ci, npm audit --json, npm audit --omit=dev --json, npm ls --all and npm explain followed by the affected package name. Advisory data can change even with an identical lock.

### Runtime changes and regression boundaries

| Dependency | Before → after | Decision |
| --- | --- | --- |
| jsPDF | 4.1.0 → 4.2.1 | Raise the direct minimum. [4.2.0](https://github.com/parallax/jsPDF/releases/tag/v4.2.0) addresses GIF, JavaScript and form handling. [4.2.1](https://github.com/parallax/jsPDF/releases/tag/v4.2.1) covers annotations and HTML window output. |
| DOMPurify | 3.3.1 → 3.5.2 | jsPDF optional dependency, now also declared for direct testing. [3.5.0](https://github.com/cure53/DOMPurify/releases/tag/3.5.0) changes filtering and [3.5.2](https://github.com/cure53/DOMPurify/releases/tag/3.5.2) adds further fixes. No new HTML rendering path. |
| fflate | 0.8.2 → 0.8.4 | Keep jsPDF's compatible compression library. [ZIP64 changes](https://github.com/101arrowz/fflate/releases/tag/v0.8.3) concern archive parsing. |
| lodash | 4.17.23 → 4.18.1 | Retain Recharts. Use the [modular build correction](https://github.com/lodash/lodash/releases/tag/4.18.1). |
| ws | 8.19.0 → 8.23.4 | Keep Supabase JS unchanged. Update the resolved Node transport for [buffer limits](https://github.com/websockets/ws/releases/tag/8.23.0) and [decompression handling](https://github.com/websockets/ws/releases/tag/8.23.4). |

Reviewed src/utils/reportGenerator.js and src/utils/doctorReportGenerator.js. Report names reach PDF text. The affected HTML, GIF and scripting APIs were not found in these call paths. The browser uses native WebSocket. These are source-level judgments, not runtime tracing.

Used targeted npm update commands within existing dependency ranges and the scoped Vite installation below. npm also resolved required Babel helpers, target metadata, native binaries and file matching dependencies. The register lists every flagged development package and its installed replacement. No dependency overrides, forced audit fixes, runtime library removals or Supabase upgrades.

## Upgrade decision before implementation

The npm baseline at b689217 flags Vite 5.4.21 and includes a critical development server advisory. The affected range extends through 6.4.5. Use Vite 7.3.8, the first patched 7.x for the full set, instead of npm's suggested Vite 8. See [upstream release](https://github.com/vitejs/vite/releases/tag/v7.3.8), [Vite 6 migration](https://v6.vite.dev/guide/migration) and [Vite 7 migration](https://v7.vite.dev/guide/migration).

This is a build-tool major upgrade. The installed React plugin 4.7.0 accepts Vite 7 and Node 24 satisfies its runtime requirements. The committed configuration uses ESM, plain CSS and the React plugin without SSR, Sass, custom middleware or legacy plugins. Preserve Vite 5's JS targets explicitly because Vite 7 changes browser defaults. Check the peer tree, clean build, local dev server and tests. A build alone cannot verify every browser. Do not expose the dev server to the network.

Keep Jest 29 for this pass. parse5 8.1.1 is ESM and outside jsdom 20's 7.x range. Forcing it beneath the CommonJS test environment could break test startup. Plan a separate coordinated jsdom/Jest migration, checking DOM parsing, timers and snapshots. Do not change Jest majors based solely on an automatic audit suggestion.

Vite 6.4.6 is also patched. The [Vite support policy](https://vite.dev/releases) includes important fixes on 7.3 while 6.4 receives security backports only. Both require leaving Vite 5. Choosing 7.3 retains the existing React plugin and avoids a second near-term build upgrade. Vite 7's default CSS and development behavior may still differ. No browser compatibility claim is implied.

## Residual risk and migration plan

[GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84) affects parse5 7.3.0. Invalid Unicode during HTML parsing can cause a test worker to terminate. The two paths run from jest-environment-jsdom 29.7.0 through jsdom 20.0.3 and @types/jsdom 20.0.1. The latter path supplies types. Only repository-controlled test DOM fixtures were identified. A hostile fixture can still disrupt CI. Keep CI isolated, secret-free and time-limited. The current static client has no production dependency on this parser.

The [upstream fix](https://github.com/inikulin/parse5/releases/tag/v8.1.1) requires 8.1.1 or later. npm proposed different environment majors during this review. The final recommendation, jest-environment-jsdom 30.4.1, declares jsdom ^26.1.0, which still declares parse5 ^7.2.1. Check with the following commands.

```bash
npm view jest-environment-jsdom@30.4.1 dependencies.jsdom
npm view jsdom@26.1.0 dependencies.parse5
npm ls parse5 --all
```

Evaluate an environment that explicitly supports patched jsdom and compatible types in a separate branch. Require a clean peer tree, no vulnerable parse5 copies, all existing DOM tests in both time zones and a fresh audit before adoption. A forced override would bypass upstream compatibility constraints.

## React review and regression tests

| Phase 1 warnings | Change and regression coverage |
| --- | --- |
| App.jsx (2) | useReminders reads the active baby's array directly, without indexing it by ID. Each effect owns its timeouts and bedtime interval. Tested latest entries, unchanged inputs, switching and unmount. |
| ActivityForm (1) | Functional amount update preserves manual edits during medication refresh. |
| AdvancedAnalytics (1) | Memoized calculations replace derived state. Empty inputs clear previous results. |
| CaregiverManagement (2) | Keyed panel, separate subscription and invalidated reads prevent stale results after switching or refresh. Tests delay responses and verify unsubscribe. |
| HealthInsights (1) | Cancel delayed work on input changes and unmount. Display results only for matching inputs and refresh revision. |
| PhotoGallery (1) | Keyboard listener follows the current callback and cleans up on unmount. |
| ReportModal (1) | Derive preview from current range, units and records. Tested preset, new records and partial and complete custom ranges. |

Seven tests in src/components/__tests__/effectLifecycle.test.jsx exercise those lifecycles. Three real jsPDF Node serializer tests in src/utils/__tests__/pdfIntegration.test.js check PDF boundaries and escaped fictional names in activity, medical and visit reports. A fourth checks DOMPurify independently. Existing tests retain their mock. No existing test file changed. No new lint suppression. Two older SleepPredictor suppressions were outside the nine emitted warnings and remain for separate review.

## Independent verification

Fresh detached worktree at 0664136 on macOS arm64, Node 24.22.1 and npm 11.19.1. No environment files or Supabase credentials. The original checkout remained detached at 755ea8a. All 14 initial working files matched their saved checksums. The portfolio branch is checked out in a persistent sibling directory named babylog-portfolio.

| Command | Result |
| --- | --- |
| npm ci | Exit 0, 674 packages installed. Deprecation and install-script notices remain. |
| npm run lint | Exit 0, zero errors and 59 unused-binding warnings, down from 68. Ceiling reduced to 59. |
| npm test -- --runInBand | Exit 0, 26 suites and 265 tests passed. |
| TZ=UTC npm test -- --runInBand | Exit 0, 26 suites and 265 tests passed. |
| npm run build | Exit 0. Vite warned about chunks larger than 500 kB. |
| npm audit | Exit 1, four high test-only entries. |
| npm audit --omit=dev | Exit 0, zero findings. |
| npm ls --all | Exit 0. |
| git diff --check and git diff --check b689217..HEAD | Both exited 0. |

Separate local Vite smoke test returned HTTP 200 for /, /src/main.jsx and /src/App.jsx. The initial probe closed while optimization was pending. A repeat waited for idle and exited cleanly. No browser rendering, real downloads, sharing, backend permissions, production integration or hosted CI run was verified. npm audit does not assess application logic, data isolation or undisclosed vulnerabilities.

## Commit history and next step

- b689217 completed Phase 1.
- 566682a recorded the migration decision before dependency changes.
- 5758529 patched runtime dependencies and added PDF and sanitizer tests.
- 6a15826 updated build and development tooling.
- 0664136 corrected React lifecycles, added regression tests and lowered the warning ceiling.

Only documentation follows verification. Track the parser migration separately. The next product phase is a credential-free synthetic demo with explicit isolation tests. No demo, queue redesign, policy work, push or deployment occurred here.
