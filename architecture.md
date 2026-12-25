# LogWatch architecture

## System shape

LogWatch is a static React single-page application. Vite serves the preview on the existing port 3000 and produces static files with `pnpm build:static`. The project keeps the starter's React 19, TypeScript, Tailwind CSS, and Lucide icons. `server:false` and `database:false` remain enabled. The application makes no backend or third-party requests.

The browser owns the full analysis session. Bundled example events load in memory. An imported CSV or JSON file is read, size-checked, parsed, and validated in the browser; it is never uploaded. A sample reset replaces the current in-memory set. No event records are saved to local storage.

## Source layout

- `client/src/pages/Home.tsx` contains the dashboard, navigation, filters, import controls, findings list, and timeline.
- `client/src/lib/log-analysis.ts` defines the event contract, CSV/JSON parser, validation, deterministic correlations, risk scoring, and response guidance.
- `client/src/lib/sample-data.ts` contains the entirely fictional training dataset.
- `client/src/lib/log-analysis.test.ts` tests parsing, validation, and observable correlation results.
- `client/public/manus-routes.json` lists the primary page route before the preview server starts; Vite serves this directory at the site root.

## Event contract and limits

Each normalized event has an ID, ISO-8601 timestamp, source (`identity`, `endpoint`, `network`, or `cloud`), event type, actor, asset, optional source/destination addresses, outcome, optional outbound-byte count, and a short detail string. The CSV header and JSON fields are documented in the README. Parsers reject malformed timestamps, unsupported sources, missing required fields, duplicate IDs, oversized files, and datasets over the event-count limit. Text remains inert data and is rendered through React text nodes.

The import limit is 5 MiB and 10,000 events. Correlation is deterministic and explainable. Each finding includes its rule ID, summary, severity, score, UTC window, evidence event IDs, rationale, and human-reviewed response steps.

## Correlation rules

- **Identity pressure followed by success:** three or more failed sign-ins for one actor and source address within ten minutes, followed by a successful sign-in in the same window. This is a training signal for possible credential abuse.
- **Endpoint-to-cloud sequence:** an endpoint alert followed by cloud token creation for the same actor within thirty minutes. The linked sequence is a training signal for possible account or session misuse.
- **MFA control change:** a cloud event that disables MFA on an account. The finding points to validating the change with the account owner and reviewing related sign-ins.
- **Large outbound transfer:** a network event above the documented byte threshold. The app flags volume for review and does not infer that a transfer was malicious.

Rules do not contact IPs, hosts, identity providers, or cloud services. Scores prioritize review and do not estimate a mathematically calibrated breach probability.

## Security and privacy model

The principal trust boundary is the user's browser. Files can contain malformed or adversarial strings, so parsing is schema-based, input sizes are bounded, and imported text is not interpreted as HTML, JavaScript, a URL to fetch, or a command. The UI uses React's escaped text rendering. File contents remain in page memory and disappear when the page is closed or the sample set is restored.

The application has no authentication, backend, database, analytics integration, or telemetry collection of its own. The managed host may provide platform-level analytics according to project configuration; the current project configuration has analytics enabled, so its setting must be made transparent before public release. The application does not trigger remediation or network activity. Users should use only fictional examples or logs from systems they own or are authorized to test.

## Validation plan

Run TypeScript diagnostics, targeted Vitest tests, the full `pnpm test` suite, and `pnpm build:static`. Verify the routes manifest and preview HTTP response after startup. The test report will record commands, results, limits, and any checks that remain manual. Do not use real or production logs for validation.

## Public search visibility

The static HTML entry point carries the root page title, description, keywords, Open Graph/Twitter summaries, and a meaningful content fallback inside the React mount. The interactive dashboard replaces that fallback after JavaScript loads. No canonical URL or absolute sitemap origin is embedded until the platform returns the actual published URL. The root route is the only indexable page; its public description contains no imported or user-specific log data. Platform-generated `robots.txt` and `sitemap.xml` must be checked after publication. Search indexing is controlled by search engines and is not guaranteed by publication alone.

## Visual design

Three low-probability directions were considered: **Terminal Noir** (0.04), **Printed Incident Ledger** (0.07), and **Night-shift Telemetry Console** (0.09). LogWatch uses the Night-shift Telemetry Console direction.

- **Design movement:** modern security operations software with restrained industrial-console details, not a fake terminal.
- **Core principles:** surface priority before volume; make every detection traceable to evidence; keep synthetic-data status visible; make important controls keyboard reachable.
- **Color philosophy:** deep ink surfaces reduce glare; cool teal marks healthy system state; a warm signal-lime identifies the LogWatch brand; amber and coral distinguish review and high-risk findings. Color never carries meaning alone.
- **Layout paradigm:** a narrow persistent rail anchors navigation beside an open, asymmetrical analysis canvas. The event stream occupies the broadest column; a slim findings rail adds context without forcing a centered card grid.
- **Signature elements:** a custom node-and-pulse LogWatch mark; hairline timeline connectors with UTC ticks; small source labels with distinct symbols and text.
- **Interaction philosophy:** filters act immediately and preserve the user's place; imported data receives a validation summary before replacing the current set; sample reset remains one action away.
- **Animation:** short, low-amplitude transitions only for menu and filter state changes. No pulsing alerts, flashing, or continuous motion. Honor reduced-motion preferences.
- **Typography system:** system sans-serif for interface text and a system monospace stack for timestamps, event IDs, and technical fields. Use clear numeric alignment and consistent title/body/caption hierarchy without external font requests.
- **Brand essence:** a transparent, local-first training console for learning to connect security events. Personality: precise, calm, teachable.
- **Brand voice:** direct and evidence-led. Examples: “Four sign-in failures came before this success.” “Review the linked events before treating this as an incident.”
- **Wordmark and logo:** custom compact shield/heartbeat glyph built from connected node strokes next to the LogWatch wordmark; avoid a default icon-font logo treatment.
- **Signature brand color:** signal lime `#C8F169`, used sparingly for active navigation and brand details.
