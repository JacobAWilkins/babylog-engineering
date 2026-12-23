# BabyLog interactive portfolio demo

Choose **Take tour** for a six-step walkthrough. Pip and Clover are fictional characters with illustrated portraits. Each has fourteen days of activity records and six weight measurements. Sunday, June 14 is a fixed example day. No date of birth, medical record, photograph or external service is required. The measurements demonstrate charting and have no diagnostic meaning.

## Try it locally

Use Node 24.22.1, npm 11.19.1 and a fresh checkout. No environment file or database is needed.

```sh
npm ci
npm run dev:demo
```

Open the printed loopback address. To test the static files separately, stop the dev server and run the following.

```sh
npm run build:demo
python3 -m http.server 4174 --bind 127.0.0.1 --directory dist-demo
```

Open http://127.0.0.1:4174/ in a separate browser profile. The browser needs JavaScript, native dialogs and structuredClone. Serve the files over HTTP. Direct file opening can block module loading.

## What to look for

| Path | Expected result |
|---|---|
| Dashboard → profile picker → Add activity | Switch to Clover and enter a fictional feed. Summary totals update immediately. |
| History → pencil → save → trash | Changes appear in the activity list and charts. Deletion needs confirmation. |
| Analytics | Seven-day totals include a partial Sunday. Growth uses monthly fictional measurements. |
| Engineering Lab → Go offline → Submit feed twice → Reconnect | Separate operation IDs appear and each acknowledgment removes one pending item. |
| Temporary failure → Advance clock & retry | First attempt leaves no receipt. The next attempt commits. |
| Lose response → Advance clock & retry | One write and receipt exist before retry. The acknowledgment reuses the receipt. |
| Competing edits → Keep shared version | Owner and editor start at one revision. The second edit conflicts. Resolution accepts the winner. |
| Viewer → Dashboard → Change role → Revoked | Read-only access removes mutation controls. Revocation hides the records. |
| Reset demo | Both profiles and the entire simulation return to their initial state. Reload does the same. |

![Static demo boundaries](demo/isolation.svg)

## Design and limits

vite.demo.config.mjs builds demo/index.html separately, ignores env files and excludes the public directory. Only the demo modules, React dependencies, icon library and src/sync/retry.js are allowed in its build graph. The build rejects unknown modules or a missing adapter. The page restricts connections with a Content Security Policy. Vite development tooling is excluded from the release.

The production outbox imports IndexedDB, so the demo shares only its pure retry classification and scheduling code. demo/model.js uses a deterministic reducer, two in-memory projections, a FIFO queue, unique session operation IDs, simulated receipts and a manual clock. It models the first retry with fixed jitter. It blocks profile and role changes until pending work settles. Its permission controls illustrate the product and have no authority over any system. Delivery is synchronous within each simulated step. It does not exercise browser durability, real multi-client locking, PostgreSQL, Storage or actual network loss.

![A simulated response loss](demo/receipts.svg)

For real backend evidence see [the database guide](database-architecture.md) and [concurrency verification](idempotency-and-concurrency.md). Production operational work remains in [the Phase 3 audit](portfolio-audit.md). Demo publication does not require a database migration.

## Verification and media

Use Chrome with the locked playwright-core and axe-core development packages. These commands exercise the compiled site over a temporary loopback server. The encoder installation is needed only for recording.

```sh
npm run test:demo
node node_modules/playwright-core/cli.js install ffmpeg
node scripts/demo-browser.mjs --record
python3 scripts/package-demo.py
```

The browser suite rebuilds with synthetic environment canaries, permits only the three exact static files and checks the DOM, console, storage access, network, navigation, dialogs, operation results, reset, reload and viewport overflow. It exercises fresh desktop and prepopulated mobile contexts. Guards throw on application access to storage, cookies and network APIs. The mobile fixture verifies unchanged synthetic localStorage values and an IndexedDB account record. Axe runs selected WCAG A and AA checks on sampled screens. It does not replace manual keyboard and assistive-technology review.

The package script reruns the suite before creating and rereading both archives. Use a clean release directory or regenerate the recording before packaging. It includes an existing walkthrough.webm if present. The release directory stays outside Git. The six reference screenshots and diagrams are in docs/demo.

## Publication checklist for a separate free static site

1. Use a new static hosting project on a separate origin with no shared application cookies, service workers or inherited production settings. Use a provider's free static tier. No functions or databases are needed.
2. Prefer a manual upload of the extracted **release/babylog-demo.zip** contents. index.html belongs at the site root alongside assets/. Keep the media archive separate.
3. For a build-based host, use npm ci followed by npm run build:demo and publish only dist-demo. Leave all credentials and environment values unset. Disable analytics, injected scripts and automatic production deployment. Never point the project at the existing BabyLog domain.
4. Before sharing, inspect a preview with a fresh browser profile. Check the three requests, responsive navigation, reset and simulated retry. Verify the delivered page retains the connection policy. Retire the separate preview if a check fails.

No site has been published.
