# LogWatch demo walkthrough

## Recording setup

Record the managed preview in a 16:9 browser window at 1440 × 900 or higher. Use the bundled synthetic dataset. Do not import personal or production logs. Keep the browser address bar out of the recording and show the dashboard's local-session and fictional-data indicators.

Target length: about 60 seconds. Speak clearly and describe the UI as a training tool, not a production security product.

## Narration and actions

**0:00–0:08 — Overview.** Show the LogWatch title, “Security event analysis,” the active synthetic dataset, and the local-only notice. Say: “LogWatch is a browser-based training dashboard. It works with fictional security events and keeps imported files in this browser session.”

**0:08–0:18 — Coverage.** Point to the event, finding, and source-coverage cards. Show the timeline and the identity, endpoint, network, and cloud source counts. Say: “The dashboard summarizes the dataset and organizes events in UTC across four source families.”

**0:18–0:34 — Detection evidence.** Open **Detections**, select the repeated-sign-in finding, and show its linked event IDs, rule rationale, review score, and human-led steps. Say: “Every alert shows the rule that matched and the specific events behind it. The score prioritizes review; it is not a breach probability.”

**0:34–0:45 — Event stream.** Open **Event stream**, search for `ci-runner`, and then filter to cloud or endpoint events. Say: “Analysts can search and filter the normalized timeline without sending records to a server.”

**0:45–0:55 — Local import.** Open the import picker and select a small prepared fictional CSV file. Show the successful local validation notice. Do not use any real logs. Say: “CSV and JSON imports are validated locally. Invalid files do not replace the current dataset.”

**0:55–1:00 — Close.** Return to overview and point to **Reset sample** and the export control. Say: “Findings can be exported to this device, and the sample can be restored at any time. LogWatch does not scan networks or take automated action.”

## Capture checklist

Before recording, reset the sample dataset and close unrelated tabs. During editing, remove pauses while keeping the on-screen rule and privacy caveats readable. Verify that the final video shows no real account names, tokens, production logs, or private URLs. Export an MP4 and confirm it plays through the final frame before submitting it.
