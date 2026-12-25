# LogWatch product requirements

## Assignment

Module 06 is the Cybersecurity Capstone Project. The supplied Codomax dashboard screenshot shows dates **07/01/2027–11/01/2027** and requires a cybersecurity solution, a documented security architecture, testing report, demo video, and documentation. The dashboard also lists a GitHub repository, live website, and LinkedIn post as deliverables. Source: `/home/ubuntu/upload/Screenshot2026-12-25112936.png`.

Testing must stay within systems the intern owns or has explicit permission to test. LogWatch avoids external targets entirely and uses fictional training events.

## Product goal

Build a browser-based defensive log analyzer that helps a student understand a small, clearly synthetic security-event dataset. It must show why an event sequence was flagged and what a human analyst could do next.

## Required user flows

- Open the dashboard and inspect the bundled fictional dataset without creating an account.
- Search, filter, and review events on a UTC timeline.
- Import a local CSV or JSON file, validate it, and receive useful error messages for invalid or unsupported data.
- See deterministic correlations across identity, endpoint, network, and cloud events, with rule explanations, evidence, risk indicators, and response guidance.
- Restore the bundled synthetic dataset and export a findings summary.
- Use the app on desktop and mobile, with keyboard navigation and readable contrast.

## Data and security boundaries

- All bundled identities, hosts, addresses, and events are fictional. Reserved documentation IP ranges are used in samples.
- Imported files are parsed locally in the browser. Event data is not uploaded, persisted to a server, or sent to a third party.
- The project must not scan networks, probe hosts, contact indicators, ingest production logs, or perform automated response actions.
- Parsing must treat file contents as data, validate input size and fields, and never execute imported content.
- Findings are deterministic training signals, not proof of compromise. A human must assess any response guidance.

## Technical constraints

- Use the existing React, TypeScript, Tailwind, and Vite static starter.
- Keep the project static with no backend, database, credentials, or external service dependency.
- Maintain the existing `pnpm check`, `pnpm test`, and `pnpm build:static` workflows.
- The site should be prepared for a GitHub repository and live website, but no GitHub push or publication may occur without a separate user confirmation.

## Capstone deliverables

Prepare a GitHub-ready project, live-site-ready build, security architecture, testing report, demo walkthrough/video, user documentation, and an unpublished LinkedIn post draft. The app and files may be prepared locally in the managed project. Stop and ask before pushing to GitHub or publishing the website.
