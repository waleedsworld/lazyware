# Lazyware test suite

Lazyware is a static, single-file app (no build step), so the tests exercise the
real `index.html` the same way a browser does.

## Layout

- `tests/unit/` — fast, dependency-free unit tests run by Node's built-in test
  runner (`node --test`). They extract the pure, DOM-free helpers
  (`escapeHTML`, `isNameBlocked`, `validateRegistryUser`, the `$25` pledge unit)
  **straight out of `index.html`** and assert on them, so the tests always track
  the code that actually ships instead of a drifting copy.
- `tests/e2e/` — Playwright smoke tests that boot the app over a real HTTP
  server and drive the core flows in Chromium:
  - landing hero copy + social title,
  - the MALE/FEMALE exosuit entry gate,
  - meme-page navigation (`Code`, `Signal`, …),
  - the backer cart (pledge count + `$` total + `localStorage` persistence),
  - the signal-registry: seed leaderboard, rejection of reserved/invalid names,
    and the queue → approve → public-leaderboard happy path.

The cart / registry / navigation flows live in the plain inline `<script>` and
do **not** depend on Three.js or any CDN, so those tests are deterministic and
run offline. Tests that need to reach those flows dismiss the WebGL entry gate
directly rather than waiting on model downloads.

## Running locally

```sh
npm install                     # installs @playwright/test
npx playwright install chromium # one-time browser download
npm test                        # unit + e2e
```

Or run a suite on its own:

```sh
npm run test:unit
npm run test:e2e
```

The Playwright config starts `python3 -m http.server 8242` automatically, so you
do not need to serve the app yourself.

## CI

`.github/workflows/tests.yml` runs both suites on every push to `main` /
`enh/**` and on pull requests, and uploads the Playwright HTML report as an
artifact.
