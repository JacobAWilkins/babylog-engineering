# Testing Guide

## Overview

This application uses **Jest** and **React Testing Library** for comprehensive unit and integration testing.

## Setup

Use Node 24.22.1 and npm 11.19.1 as described in [the README](README.md). Jest maps the Supabase client to an unconfigured stub. No credentials or backend are required.

```bash
npm ci
```

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests in watch mode (recommended for development)
```bash
npm run test:watch
```

### Run tests with coverage report
```bash
npm run test:coverage
```

## Test Structure

```
src/
├── components/
│   └── __tests__/
│       ├── StatCard.test.jsx
│       ├── BabyProfile.test.jsx
│       └── ... (more component tests)
├── utils/
│   └── __tests__/
│       ├── dateTime.test.js
│       ├── analytics.test.js
│       ├── cloudSync.test.js
│       └── testDataGenerator.test.js
└── setupTests.js
```

## Test Coverage

Current test coverage targets:
- **Branches**: 70%
- **Functions**: 70%
- **Lines**: 70%
- **Statements**: 70%

## What's Tested

### Utility Functions
- ✅ **dateTime.js**: Date formatting, age calculation, time conversions
- ✅ **analytics.js**: Volume/weight conversions, feeding calculations, trend analysis
- ✅ **cloudSync.js**: Cloud synchronization, offline queue, data transformation
- ✅ **testDataGenerator.js**: Test data generation with realistic values

### React Components
- ✅ **StatCard**: Display statistics with icons and values
- ✅ **BabyProfile**: Baby information display and editing

### Integration Tests
- ✅ Realistic feeding data calculations
- ✅ Growth tracking over time
- ✅ Offline mode handling
- ✅ Data synchronization

## Writing New Tests

### Component Test Example

```javascript
import { render, screen, fireEvent } from '@testing-library/react'
import MyComponent from '../MyComponent'

describe('MyComponent', () => {
  it('should render correctly', () => {
    render(<MyComponent title="Test" />)
    expect(screen.getByText('Test')).toBeInTheDocument()
  })

  it('should handle clicks', () => {
    const handleClick = jest.fn()
    render(<MyComponent onClick={handleClick} />)
    fireEvent.click(screen.getByRole('button'))
    expect(handleClick).toHaveBeenCalled()
  })
})
```

### Utility Test Example

```javascript
import { myUtilFunction } from '../myUtil'

describe('myUtilFunction', () => {
  it('should return correct value', () => {
    expect(myUtilFunction(10)).toBe(20)
  })

  it('should handle edge cases', () => {
    expect(myUtilFunction(0)).toBe(0)
    expect(myUtilFunction(null)).toBe(0)
  })
})
```

## Best Practices

1. **Test behavior, not implementation**: Focus on what the component/function does, not how it does it
2. **Use descriptive test names**: Test names should clearly describe what is being tested
3. **Arrange-Act-Assert**: Structure tests clearly with setup, action, and assertion
4. **Mock external dependencies**: Use Jest mocks for Supabase, localStorage, etc.
5. **Test edge cases**: Include tests for null, undefined, empty arrays, etc.
6. **Keep tests isolated**: Each test should be independent and not rely on others

## Mocked Dependencies

The following are automatically mocked in `setupTests.js`:

- **localStorage**: `getItem`, `setItem`, `removeItem`, `clear`
- **matchMedia**: For responsive design tests
- **Notification API**: For notification permission tests
- **Supabase client**: Mocked in individual test files

## Debugging Tests

### Run specific test file
```bash
npm test -- StatCard.test.jsx
```

### Run tests matching a pattern
```bash
npm test -- --testNamePattern="should render"
```

### View detailed output
```bash
npm test -- --verbose
```

## CI/CD Integration

The [workflow](.github/workflows/ci.yml) runs npm ci, npm run lint, npm test -- --runInBand and npm run build on pushes and pull requests. Coverage is a separate local check.

## Coverage Reports

After running `npm run test:coverage`, view detailed coverage in:
- Terminal output (summary)
- `coverage/lcov-report/index.html` (detailed HTML report)

## Common Issues

### "Cannot find module" errors
- Ensure all dependencies are installed: `npm ci`
- Check import paths in test files

### "ReferenceError: X is not defined"
- Add the missing global to `setupTests.js`
- Check if the variable needs to be mocked

### Tests pass locally but fail in CI
- Check for timezone differences
- Verify all environment variables are set
- Ensure consistent Node.js versions

## Next Steps

Consider adding:
- [ ] Integration tests for user workflows
- [ ] E2E tests with Playwright or Cypress
- [ ] Visual regression tests
- [ ] Performance tests
- [ ] Accessibility tests with jest-axe

## Resources

- [Jest Documentation](https://jestjs.io/)
- [React Testing Library](https://testing-library.com/react)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)

## Offline synchronization verification

Run from a clean checkout on Node 24.22.1 and npm 11.19.1. Use no environment files. The historical script requires the original 74b6a37 Git object, which may be missing in shallow clones. It reads that source with git show, replaces the client import with a synthetic stub and runs only in its own Node process. Its eight passing assertions mean the old bugs were observed.

```bash
unset VITE_SUPABASE_URL VITE_SUPABASE_ANON_KEY
npm ci
node --test scripts/reproduce-legacy-sync.mjs
npm test -- --runInBand ledger SyncStatus
npm run lint
npm test -- --runInBand
TZ=UTC npm test -- --runInBand
npm run build
npm audit --omit=dev
npm ls --all
git diff --check
git diff --check 74b6a37..HEAD
```

The ledger suite runs real IndexedDB API transactions against fake-indexeddb with isolated database names, deterministic clocks, injected random values, controlled responses and promise barriers. The component suite exercises accessible status and retry behavior. No tests require an account or Supabase endpoint. The optional full npm audit still reports the test parser findings in the [security review](docs/dependency-security.md).

### Chrome integration

Install Google Chrome locally before running the following command. playwright-core uses the installed Chrome channel and a temporary browser profile.

```bash
npm run test:offline-browser
```

The script starts Vite on loopback with environment-file loading disabled and substitutes fictional auth and realtime. Browser routing blocks external requests and answers REST calls from in-memory fixtures. It aborts a real IndexedDB transaction, checks failure feedback and retries offline. It closes the page, serves the application shell to a new page with navigator.onLine set to false, switches identities and reconnects. Finally, two real tabs contend over one new activity during an offline-to-online transition. The test checks exactly one recorded request for that activity in this run and verifies logout removes the fictional profile. It does not test a cold offline application launch or a real Supabase response.

Keep the historical and browser checks separate from the default CI workflow. Neither a full Git history nor a local Chrome channel is required for npm test. See the [Phase 3 database tests](docs/phase-3-sync-contract.md) before drawing conclusions about server-side correctness.
