# LogWatch testing report

## Result

The current preview passes the automated test suite, TypeScript check, static production build, and direct HTTP checks for the dashboard and route manifest. Testing used only the bundled fictional events and synthetic unit-test records.

## Automated checks

| Check | Result | Evidence |
| --- | --- | --- |
| `pnpm test` | Passed | 8 test files, 130 tests passed. This includes client parser and correlation tests plus the starter's server tests. |
| `pnpm check` | Passed | `tsc --noEmit` returned exit code 0. |
| `pnpm build:static` | Passed | Vite built `dist/public`; `dist/public/manus-routes.json` was present. |
| `GET /` | Passed | HTTP 200 with HTML containing the application root. |
| `GET /manus-routes.json` | Passed | HTTP 200 with `application/json` and the expected home route object. |

The client tests cover JSON and CSV parsing, quoted CSV values, timestamp and source validation, duplicate IDs, import size limits, identity-failure-to-success correlation, endpoint-to-cloud correlation, MFA change review, and the outbound-volume threshold.

## Build note

Vite prints the starter warning that `/api/platform/config.js` cannot be bundled without a `type="module"` attribute. The static build still exits successfully and emits the platform config asset. This warning is in the starter's injected script, not in the LogWatch analyzer.

## Manual checks still needed

The browser automation connector returned “No current window,” so visual review of spacing, mobile layout, keyboard navigation, and import/export clicks was not completed. The preview server is running in the managed project, and the dashboard can be inspected there. Before submission, record the walkthrough in `DEMO_WALKTHROUGH.md` and verify the final video plays through its last frame.

No browser upload flow, exported download, production log, external system, network scan, or live deployment was tested. No GitHub push or site publication was performed.
