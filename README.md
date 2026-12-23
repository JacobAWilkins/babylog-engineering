# BabyLog

BabyLog is an offline-first caregiver activity tracker built with React, IndexedDB and Supabase. The portfolio demo uses fictional data and runs entirely in the browser.

[Try the live demo](https://jacob-wilkins-babylog-demo.vercel.app/) · [Read the engineering case study](https://jacob-wilkins-portfolio.vercel.app/#projects)

[![BabyLog dashboard with fictional activity records](docs/demo/desktop-dashboard.png)](docs/demo/desktop-dashboard.png)

## Explore the demo

Choose **Take tour** for a guided walkthrough, or open **Engineering Lab** to queue a feed offline, retry a lost response or resolve a competing edit. Try editor, viewer and revoked-caregiver roles. Refresh or reset to restore the fictional fixtures.

The Engineering Lab simulates network failures, permissions and receipts in memory. Changes last for the current page session. [Mobile screenshot](docs/demo/mobile-dashboard.png) · [Conflict screenshot](docs/demo/lab-conflict.png) · [Demo guide](docs/demo-guide.md)

## How it works

![Demo build boundary and in-memory adapter](docs/demo/isolation.svg)

The full application keeps pending operations in an account-scoped IndexedDB outbox. A stable operation ID ties retries to a server-side receipt. PostgreSQL validates the expected record revision and commits the mutation and receipt together. An authorized retry can reuse that receipt. This guarantee applies to the database mutation for a given actor and operation ID. Network delivery can still repeat.

![Simulated response loss and receipt recovery](docs/demo/receipts.svg)

[Offline architecture](docs/offline-sync-architecture.md) · [Database and revision design](docs/database-architecture.md) · [Authorization test matrix](docs/authorization-matrix.md)

## Test evidence

| Suite | Baseline evidence |
| --- | --- |
| Jest | 315 passing tests across 29 suites |
| Static demo in Chrome | Desktop and mobile workflows, storage canaries, blocked external requests and automated accessibility checks on sampled screens |
| Offline client in Chrome | IndexedDB restart and account isolation with intercepted REST responses |
| Disposable Supabase and PostgreSQL | 16 integration tests for concurrent writes, authorization, private Storage and rollback |
| Chrome with real local Supabase | Lost-response recovery and profile deletion through the app |
| GitHub Actions | Both workflow jobs passed on the portfolio baseline at `068c4a7` |

Hosted production database compatibility, physical object cleanup and manual assistive-technology coverage remain open. [Local verification and limitations](docs/portfolio-audit.md)

## Run locally

Use Node 24.22.1 and npm 11.19.1. The demo requires no environment file or backend.

```sh
npm ci
npm run dev:demo
npm run build:demo
```

The static build writes to `dist-demo/`. To reproduce the browser verification, use installed Google Chrome and run `npm run test:demo`.

## Local backend verification

Use Node 24.22.1, npm 11.19.1, local Docker with a Unix socket and Google Chrome. Use an isolated host with firewalled ports. The Supabase CLI can expose its local ports to the network. Start in a clean checkout without environment files. No hosted project or credentials are required.

```sh
npm ci
npm run db:start
npm run test:integration
npm run test:local-browser
npm run db:stop
```

The integration command resets the disposable database and seeds fictional accounts. Run the Chrome scenario once per reset. Stop removes the disposable services and data. For a fresh fixture alone run `npm run db:reset` while the stack is running. The independent `npm run test:offline-browser` scenario intercepts REST requests.

Read the [migration and recovery guide](docs/database-architecture.md), [authorization results](docs/authorization-matrix.md) and [receipt and revision contract](docs/idempotency-and-concurrency.md). The root SQL files are historical references. Only supabase/migrations defines the tested fresh local schema. No hosted compatibility is assumed.

## ✨ Features

### 👶 **Multi-Baby Support**
- Track multiple babies simultaneously
- Easy switching between baby profiles
- Separate activity history for each baby
- Visual baby selector in header with age display

### 📋 **Activity Tracking**
- **🍼 Feeding (Bottle)** - Track bottle feedings with amount in ml/oz
- **🤱 Breastfeeding** - Log breastfeeding sessions with left/right duration
- **💩 Diaper Changes** - Record wet/dirty diapers
- **💪 Milk Pumping** - Track pumped milk amount
- **😴 Sleep** - Log sleep duration
- **🌡️ Temperature** - Record baby's temperature
- **⚖️ Weight** - Track weight measurements
- **😊 Mood** - Log baby's current mood
- **🛁 Bath Time** - Track bath activities

### 📊 **Analytics & Insights**
- Daily dashboard with at-a-glance statistics
- Visual charts and trends
- Weekly/monthly activity summaries
- Growth tracking over time
- AI-powered health insights (premium feature)

### 🏥 **Health Records**
- Medical appointments tracking
- Medication schedules and reminders
- Vaccine records
- Allergies and symptom tracking
- Doctor visit reports with PDF export

### ☁️ **Cloud Sync**
- Real-time sync across devices
- Conditional writes and explicit conflict review
- Offline edits for a loaded account with replay on reconnect
- Supabase backend integration

### 👥 **Multi-Caregiver Support**
- Share access with partners/caregivers
- Real-time activity updates
- Collaborative tracking

### 🎨 **Modern UI/UX**
- Beautiful, intuitive design
- Mobile-responsive layout
- Dark/light mode support
- Accessibility features

## 🚀 Getting Started

### Development and verification

Use Node.js 24.22.1 LTS and npm 11.19.1. The repository pins Node in `.nvmrc` and both versions in `package.json`. From a fresh checkout with nvm installed, run

```bash
nvm install
nvm use
node --version
npm --version
# Only if npm differs, run npm install --global npm@11.19.1
npm ci
npm run lint
npm test -- --runInBand
npm run build
```

These checks require no Supabase credentials or account. Use a clean directory without environment files and unset VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. Vite embeds client environment values in the bundle. Never put privileged keys in Vite variables.

ESLint checks JS, JSX and configuration files. Errors fail CI. The current 44-warning ceiling covers the remaining unused bindings. See the [dependency security review](docs/dependency-security.md) for audit results and the deferred test parser upgrade. Reduce the ceiling as warnings are fixed. See [the engineering audit](docs/portfolio-audit.md) for results and limitations.

### Run locally

Use `npm run dev` and open the URL printed by Vite. Use `npm run preview` after a build to serve the generated dist directory. Without configuration the app displays a Supabase setup message. Interactive use requires an isolated development Supabase instance with compatible schema and policies. Only for that instance, set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in an ignored .env.local file and restart Vite. Use fictional records.

### First-Time Setup

1. **Sign in** with a development account.
2. **Add Your First Baby**: Enter baby's name and birth date
3. **Start Tracking**: Log your first activity!
4. **Add More Babies** (optional): Click the baby selector → "+ Add Another Baby"

## 📱 How to Use

### Managing Multiple Babies

**Add a Baby:**
1. Click baby selector in header (next to "BabyLog")
2. Click "+ Add Another Baby"
3. Enter name and birth date
4. Click "Add Baby"

**Switch Between Babies:**
1. Click baby selector
2. Choose baby from dropdown
3. Data updates instantly (✓ shows active baby)

### Tracking Activities

1. **Select correct baby** using the selector
2. **Choose date** (defaults to today)
3. **Click activity type** (feeding, sleep, diaper, etc.)
4. **Enter details** (time, amount, notes)
5. **Save** - Activity appears in history

### Viewing Analytics

- Navigate to **Analytics** tab
- Select time range (day/week/month)
- View charts for feedings, sleep, diapers
- Track growth trends

### Health Records

- Go to **Health** tab
- Track medications, vaccines, appointments
- Add allergies and symptoms
- Generate doctor reports

## 🧪 Testing

Run the comprehensive test suite:

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

The optional coverage command enforces a 70% threshold for branches, functions, lines and statements. CI runs the full suite without coverage.

**What's Tested:**
- ✅ Utility functions (date/time, analytics, conversions)
- ✅ React components (StatCard, BabyProfile)
- ✅ Test data generation
- Component interactions in jsdom. The suite does not verify live Supabase policies.

## 🏗️ Building for Production

```bash
# Build optimized bundle
npm run build

# Preview production build
npm run preview
```

Build output will be in the `dist/` directory.

## 🛠️ Technology Stack

- **React** 18 - UI library
- **Vite** - Build tool and dev server
- **Supabase** - Backend and authentication (optional)
- **Jest** - Testing framework
- **React Testing Library** - Component testing
- **CSS3** - Styling with CSS variables
- **IndexedDB** - Per-account records and transactional outbox

## 📂 Project Structure

```
baby-tracker/
├── src/
│   ├── components/          # React components
│   │   ├── Dashboard.jsx    # Daily summary
│   │   ├── Analytics.jsx    # Charts and trends
│   │   ├── ActivityForm.jsx # Log activities
│   │   ├── HealthTracker.jsx # Medical records
│   │   ├── Header.jsx       # Navigation
│   │   └── ...
│   ├── constants/           # App constants
│   │   ├── activity.js      # Activity types and configs
│   │   ├── health.js        # Health tracker constants
│   │   └── ui.js            # UI constants
│   ├── utils/               # Utility functions
│   │   ├── analytics.js     # Data processing
│   │   ├── dateTime.js      # Date/time helpers
│   │   ├── cloudSync.js     # Cloud synchronization
│   │   └── ...
│   ├── lib/
│   │   └── supabaseClient.js # Supabase config
│   ├── App.jsx              # Main app component
│   └── main.jsx             # React entry point
├── database_schema.sql      # Historical SQL reference
├── jest.config.js           # Jest configuration
└── vite.config.js           # Vite configuration
```

## 🔧 Developer Guide

### Adding a New Activity Type

1. **Add to** `src/constants/activity.js`:
```javascript
export const ACTIVITY_TYPES = {
  NEW_TYPE: 'newType',
}

export const ACTIVITY_CONFIG = {
  [ACTIVITY_TYPES.NEW_TYPE]: {
    label: 'New Activity',
    icon: '🔆',
    metricType: 'amount', // or 'duration', 'count', 'value'
    defaultColor: 'primary',
  },
}
```

2. **Update** `ActivityHistory.jsx` - Add case in `getActivityDetails()`
3. **Update** `Analytics.jsx` - Add to `TRACKABLE_ACTIVITIES` if needed

### Using Utility Functions

```javascript
// Date/Time
import { formatDate, getTimeSinceActivity } from './utils/dateTime'
const displayDate = formatDate('2024-01-15')

// Analytics
import { mlToOz, ozToMl } from './utils/analytics'
const ounces = mlToOz(120) // "4.1"

// Baby Operations
import { calculateBabyAge } from './utils/activityUtils'
const age = calculateBabyAge('2023-06-15')
```

## 💡 Tips & Best Practices

### For Parents of Multiples
- ✅ Always verify which baby is active before logging
- ✅ Add both babies immediately during setup
- ✅ Use descriptive names to avoid mix-ups
- ✅ Check the checkmark (✓) indicator

### Offline changes and recovery

Profile and activity edits enter an account-specific IndexedDB outbox on submission. Wait for **Pending changes** or **Synced** before closing a tab. **Saving locally** is provisional. If a save fails, keep the tab open, free space without clearing site data and retry. Download a private recovery copy before discarding an edit or adopting a server version.

Opening the same account resumes committed work. Reconnect or use **Sync now**. Scheduled retries honor their deadlines. A failed profile blocks later writes for that profile. **Retry** preserves the original conditions. **Use server copy** explicitly archives the affected local chain and replaces the profile with the accessible remote state. There is no automatic merge.

The [architecture and recovery guide](docs/offline-sync-architecture.md) includes the diagram, limitations and legacy quarantine policy. See [testing instructions](TESTING.md) to reproduce the failures and run a mocked two-tab Chrome test without a backend.

### Caregivers and privacy

Use separate accounts and invitations. Never share credentials. Client isolation does not enforce server permissions. The [local database contract](docs/database-architecture.md) requires revision and receipt RPCs. A missing RPC is reported as a failed operation.

The browser retains account records after sign-out. Other accounts cannot select them through the sync UI. Local device access and same-origin scripts remain privacy risks. Do not share local backups or recovery downloads.

## 🌐 Browser Support

Use a secure context or localhost with IndexedDB, Fetch, AbortController and crypto.randomUUID. Web Locks and BroadcastChannel improve tab coordination. Offline data persistence does not install an offline application shell. Photo uploads and caregiver changes require online services.

## 🐛 Troubleshooting

### Cloud Sync Not Working
1. Check the synchronization status and sign back into the same account if its session expired.
2. Verify the disposable development schema, RLS policies and RPC contract before retrying failed writes.
3. Keep the local copy until you have reconciled conflicting edits. Avoid clearing browser storage.

### Install, build or test failures

- Check `node -v` and `npm -v` against the pins. If nvm reports an incompatible npm prefix, unset npm_config_prefix in that shell before selecting Node.
- For a missing esbuild binary, run `npm ci --include=optional` in a clean checkout. npm ci replaces node_modules. Avoid copying native dependencies between machines or renaming binary copies.
- If Jest reports an import.meta error, verify the Supabase client mapping in jest.config.js and run `npx jest --clearCache`. Do not supply credentials to fix unit tests.

### Data Not Saving
1. Check that IndexedDB is available for this origin
2. Verify you're not in private/incognito mode
3. Check browser storage quota

## 📝 License

The repository has no standalone license file. Confirm reuse terms with the maintainer.

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests

## 📧 Support

For issues or feature requests, please open an issue on the project repository.

---

Made with 💙 for busy parents everywhere.
