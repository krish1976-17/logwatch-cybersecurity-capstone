# LogWatch — Cybersecurity Capstone

LogWatch is a local-first training dashboard for reviewing fictional security events. It correlates identity, endpoint, network, and cloud activity with deterministic rules and shows the event evidence behind every finding.

**Current delivery state:** source is available in the [public GitHub repository](https://github.com/krish1976-17/logwatch-cybersecurity-capstone). The website is live and publicly accessible at [LogWatch](https://logwatch-db5kbeev.manus.space/), with search and social metadata configured for its public origin. Search engines control indexing; results can take time to appear and are not guaranteed.

Watch the [narrated 60-second demo](demo/logwatch-demo.mp4) for the detection, event-search, local-import, reset, and export workflow.

## Run and validate

The managed preview uses the project's declared static Vite command on port 3000.

```bash
pnpm dev:static
pnpm check
pnpm test
pnpm build:static
```

The static build is written to `dist/public`. No backend or database is needed.

## Use the dashboard

The bundled dataset is entirely fictional. Open **Detections** to review the correlation rule, evidence event IDs, rationale, score, and human-led next steps. Open **Event stream** to search or filter the normalized UTC timeline.

To import training data, select a local `.csv` or `.json` file. Files are parsed in the browser and are not uploaded or saved to a server. Import is limited to 5 MiB and 10,000 events. A failed import leaves the current dataset unchanged. Use **Reset sample** to restore the bundled events. **Export findings** downloads a JSON report to the local device.

## CSV format

CSV requires these case-insensitive headers: `id,timestamp,source,eventType,actor,asset,outcome`. Optional headers are `sourceIp,destinationIp,bytesOut,detail`. Timestamps must be ISO-8601 with a timezone, such as `2026-12-25T09:31:00Z`. Sources are `identity`, `endpoint`, `network`, and `cloud`.

Example training row:

```csv
id,timestamp,source,eventType,actor,asset,sourceIp,destinationIp,outcome,bytesOut,detail
sample-001,2026-12-25T09:31:00Z,cloud,cloud.token.created,ci-runner@northstar.example,BUILD-CLOUD-01,192.0.2.18,,success,,Fictional training event
```

JSON can be an array of event objects or an object with an `events` array. Each event uses the same field names as the CSV headers. `bytesOut` must be a non-negative whole number when present. Duplicate event IDs, malformed timestamps, unsupported sources, oversized files, and oversized datasets are rejected with a row-level message where possible.

## Training rules

The application applies four fixed rules: repeated identity failures followed by a same-actor and same-address success within ten minutes; an endpoint alert followed by cloud token creation for the same actor within thirty minutes; a cloud MFA-disable event; and a network egress event at or above 5,000,000 bytes.

Risk scores prioritize manual review. They are not calibrated probabilities. A match is not proof of compromise, and response guidance is informational. The app does not contact an address, scan a host, disable an account, or perform remediation.

## Privacy and safe use

The example identities, hosts, events, and IP addresses are fictional. The addresses use documentation-only ranges. Imported event data remains in page memory during the current browser session and disappears when the page is closed or sample data is restored. LogWatch does not send event data to an application server or third party and does not persist events in local storage. Platform site analytics are disabled for this release; hosting/CDN-level processing may still apply.

Do not use production logs or test systems without explicit authorization. LogWatch is designed for synthetic exercises and defensive learning, not external scanning or incident-response automation. See [`architecture.md`](architecture.md) and [`requirements.md`](requirements.md) for project boundaries and design details.
