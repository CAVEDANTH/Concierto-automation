# Concierto Migrate — Playwright Test Suite

End-to-end test framework for the Concierto Migrate platform.
**Stack:** TypeScript + Playwright | **App:** React SPA | **Auth:** Username + Password (realm=CA)

---

## Quick start (first time)

```bash
# 1. Install dependencies and download browsers
npm install
npx playwright install

# 2. Set your credentials
# The .env.staging file is already configured for the demo environment.
# Update it with real credentials when you move to production.
cat .env.staging

# 3. Run smoke tests to verify everything works
npm run test:smoke -- --project=chromium
```

---

## Running tests

| Command | What it does |
|---|---|
| `npm test` | All tests, all browsers |
| `npm run test:smoke` | @smoke tests only — fast, run on every deploy |
| `npm run test:regression` | @regression tests — full coverage, run on releases |
| `npm run test:headed` | Run with a visible browser window |
| `npm run test:debug` | Pause and step through each action |
| `npm run test:ui` | Playwright interactive UI — best for writing new tests |
| `npm run test:chromium` | Chrome only |
| `npm run test:cloud-ignite` | Cloud Ignite module only |
| `npm run test:execute` | Execute Migration tests only |
| `npm run report` | Open the HTML test report |

### Switch environments

```bash
ENV=staging npm test   # default — uses .env.staging
ENV=dev     npm test   # uses .env.dev (create this file)
```

---

## Folder structure

```
concierto-migrate-tests/
│
├── tests/                              ← All test spec files
│   ├── login/
│   │   └── login.spec.ts              ← Login page tests (unauthenticated)
│   ├── migration-preparation/
│   │   └── migrationPrep.spec.ts
│   ├── cloud-ignite/
│   │   ├── discovery/
│   │   │   └── discovery.spec.ts
│   │   ├── assess/
│   │   │   └── assess.spec.ts
│   │   └── mobilize/
│   │       └── mobilize.spec.ts
│   └── cloud-mach/
│       └── execute-migration/
│           └── executeMigration.spec.ts
│
├── pages/                             ← Page Object Model (POM) classes
│   ├── BasePage.ts                    ← Shared helpers — all pages extend this
│   ├── LoginPage.ts                   ← Login form interactions
│   └── DashboardPage.ts              ← Post-login navigation
│
├── fixtures/
│   ├── auth.setup.ts                  ← Logs in ONCE, saves session to disk
│   └── index.ts                      ← Custom `test` with page objects injected
│
├── utils/
│   ├── testHelpers.ts                 ← waitForAPI, randomString, sleep, formatDate
│   └── logger.ts                     ← Timestamped console output
│
├── data/
│   └── testData.ts                   ← Test data (credentials come from .env, not here)
│
├── playwright/.auth/
│   └── user.json                     ← Saved auth session (auto-generated, not committed)
│
├── playwright.config.ts              ← Main config — browsers, timeouts, reporters
├── .env.staging                      ← Staging credentials (never commit this)
└── .gitignore
```

---

## How authentication works

1. `auth.setup.ts` runs **once** before all tests
2. It logs in with the test user credentials
3. It saves the session (cookies + localStorage) to `playwright/.auth/user.json`
4. Every test loads that saved session — no repeated logins
5. **Result:** 20 tests run as fast as if you were already logged in

If tests start failing with "not logged in" errors, refresh the auth state:
```bash
npx playwright test --project=setup
```

---

## How to write a new test

1. Create a `.spec.ts` file in the right module folder
2. **Import `test` and `expect` from `../../fixtures`** (not from `@playwright/test`)
3. Tag every test with `@smoke` or `@regression`
4. If you need to interact with a new page, create a Page Object in `pages/`

```typescript
// tests/cloud-ignite/discovery/myNewTest.spec.ts

import { test, expect } from '../../../fixtures';

test.describe('Cloud Ignite — Discovery — My Feature', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto('/cloud-ignite/discovery');
    await page.waitForLoadState('networkidle');
  });

  test('@smoke my new feature loads', async ({ page }) => {
    const element = page.getByRole('button', { name: /my button/i });
    await expect(element).toBeVisible();
  });

});
```

---

## How to find the right selector for an element

1. Open the app in Chrome
2. Right-click the element → **Inspect**
3. Look for (in order of preference):
   - `data-testid="..."` → use `page.getByTestId('...')`
   - `aria-label="..."` → use `page.getByLabel('...')`
   - Visible text → use `page.getByText('...')` or `page.getByRole('button', { name: '...' })`
   - `name="..."` on inputs → use `page.locator('input[name="..."]')`

---

## Test tags

| Tag | When to run | Purpose |
|---|---|---|
| `@smoke` | Every deploy | Critical path — must always pass |
| `@regression` | Every release | Full coverage including edge cases |

---

## Troubleshooting

| Problem | Solution |
|---|---|
| Tests fail with "not logged in" | Run `npx playwright test --project=setup` to refresh auth |
| Element not found | Run `npm run test:headed` to watch the test; use `npm run test:debug` to pause |
| Test is flaky | Add `await page.waitForLoadState('networkidle')` before the failing assertion |
| Wrong URL | Check `BASE_URL` in `.env.staging` and route paths in `beforeEach` |

---

## Reports

After running tests, open the HTML report:
```bash
npm run report
```

The report shows:
- Pass/fail per test
- Screenshots on failure
- Video of the failing test
- Full trace (click through every action step by step)
