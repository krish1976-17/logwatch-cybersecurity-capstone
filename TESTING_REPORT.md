# LogWatch testing report

## Result

The public LogWatch release passes the automated suite and the recorded browser walkthrough. The site is live at [logwatch-db5kbeev.manus.space](https://logwatch-db5kbeev.manus.space/), and the source repository is public at [GitHub](https://github.com/krish1976-17/logwatch-cybersecurity-capstone).

The demo uses only fictional bundled data and a synthetic CSV fixture. Imported files are handled in the browser. Platform analytics are disabled for this release; hosting and CDN request processing may still apply.

## Automated checks

| Check | Result | Evidence |
| --- | --- | --- |
| `pnpm test` | Passed | 8 test files and 130 tests passed, including parser, correlation, and starter server tests. |
| `pnpm check` | Passed | `tsc --noEmit` returned exit code 0. |
| `pnpm build:static` | Passed | Vite built `dist/public`, including `manus-routes.json`. |
| Built-page SEO assertions | Passed | Canonical and social metadata and meaningful initial page content were present in the static HTML. |
| Public homepage, normal and Googlebot user agents | Passed | HTTP 200; canonical URL and social metadata match the public origin, and the initial body contains useful content. |
| Public `/robots.txt` | Passed | HTTP 200; generated policy allows `/`, disallows `/api/*`, and lists the sitemap. |
| Public `/sitemap.xml` | Passed | HTTP 200; generated sitemap lists the canonical root URL. |
| Unknown public path | Passed | `/this-route-does-not-exist` returns HTTP 404 with the static no-fallback route configuration. |

The client tests cover JSON and CSV parsing, quoted CSV values, timestamp and source validation, duplicate IDs, import size limits, identity-failure-to-success correlation, endpoint-to-cloud correlation, MFA change review, and the outbound-volume threshold.

## Browser walkthrough

The published UI was recorded at 1600×900. The 59.84-second MP4 uses H.264 video and AAC audio. It shows the overview, detection evidence, event search and cloud filter, a synthetic CSV import, sample reset, and findings export. The MP4 decodes through its final frame, and representative opening, middle, and near-final frames were reviewed.

The browser recording emitted failed requests to hosted configuration or telemetry endpoints, but the LogWatch interface completed the walkthrough. No event-log data was added to the video beyond the fictional sample and synthetic fixture.

## Build note

Vite prints the starter warning that `/api/platform/config.js` cannot be bundled without a `type="module"` attribute. The static build still exits successfully and emits the platform config asset. This warning is in the starter's injected script, not in the LogWatch analyzer.

## Remaining checks and limits

Keyboard navigation and a dedicated mobile-layout review were not part of this browser recording. The recording exercised the import and export controls, but it was not a test of production logs, external systems, network scanning, or remediation.

Search crawling is enabled through the public root page, robots policy, and sitemap. Search engines control indexing; discovery can take time and is not guaranteed. The LinkedIn post remains an unpublished draft because Taplio has no verified destination account; posting still needs the user's separate approval of the exact text.
