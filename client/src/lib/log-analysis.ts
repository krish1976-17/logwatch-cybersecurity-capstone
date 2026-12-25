export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const MAX_EVENT_COUNT = 10_000;

export const LOG_SOURCES = ["identity", "endpoint", "network", "cloud"] as const;
export type LogSource = (typeof LOG_SOURCES)[number];
export type FindingSeverity = "high" | "medium";

export interface LogEvent {
  id: string;
  timestamp: string;
  source: LogSource;
  eventType: string;
  actor: string;
  asset: string;
  sourceIp?: string;
  destinationIp?: string;
  outcome: string;
  bytesOut?: number;
  detail: string;
}

export interface LogFinding {
  id: string;
  ruleId: string;
  title: string;
  severity: FindingSeverity;
  score: number;
  summary: string;
  rationale: string;
  startedAt: string;
  endedAt: string;
  evidenceIds: string[];
  responseSteps: string[];
}

const ALLOWED_SOURCES = new Set<string>(LOG_SOURCES);
const REQUIRED_COLUMNS = ["id", "timestamp", "source", "eventType", "actor", "asset", "outcome"];
const OPTIONAL_FIELDS = ["sourceIp", "destinationIp", "bytesOut", "detail"] as const;
const MAX_TEXT_LENGTH = 500;
const MAX_ID_LENGTH = 120;
const MAX_TIME_WINDOW_MS = 10 * 60 * 1000;
const MAX_PIVOT_WINDOW_MS = 30 * 60 * 1000;
const LARGE_TRANSFER_BYTES = 5_000_000;

function asRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredText(value: unknown, field: string, row: number, maxLength = MAX_TEXT_LENGTH): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Row ${row}: ${field} must be a non-empty string.`);
  }
  const result = value.trim();
  if (result.length > maxLength) {
    throw new Error(`Row ${row}: ${field} must be ${maxLength} characters or fewer.`);
  }
  return result;
}

function optionalText(value: unknown, field: string, row: number, maxLength = MAX_TEXT_LENGTH): string | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") {
    throw new Error(`Row ${row}: ${field} must be text when provided.`);
  }
  const result = value.trim();
  if (result.length > maxLength) {
    throw new Error(`Row ${row}: ${field} must be ${maxLength} characters or fewer.`);
  }
  return result || undefined;
}

function normalizeEvent(value: unknown, row: number): LogEvent {
  if (!asRecord(value)) throw new Error(`Row ${row}: each event must be an object.`);

  const id = requiredText(value.id, "id", row, MAX_ID_LENGTH);
  const rawTimestamp = requiredText(value.timestamp, "timestamp", row, 64);
  const isoTimestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
  const parsedTime = Date.parse(rawTimestamp);
  if (!isoTimestamp.test(rawTimestamp) || !Number.isFinite(parsedTime)) {
    throw new Error(`Row ${row}: timestamp must be ISO-8601 with a timezone, such as 2026-12-25T09:30:00Z.`);
  }

  const source = requiredText(value.source, "source", row, 40).toLowerCase();
  if (!ALLOWED_SOURCES.has(source)) {
    throw new Error(`Row ${row}: source must be identity, endpoint, network, or cloud.`);
  }

  const eventType = requiredText(value.eventType, "eventType", row, 100);
  const actor = requiredText(value.actor, "actor", row, 180);
  const asset = requiredText(value.asset, "asset", row, 180);
  const outcome = requiredText(value.outcome, "outcome", row, 80);
  const sourceIp = optionalText(value.sourceIp, "sourceIp", row, 100);
  const destinationIp = optionalText(value.destinationIp, "destinationIp", row, 100);
  const detail = optionalText(value.detail, "detail", row) ?? "";

  let bytesOut: number | undefined;
  const rawBytes = value.bytesOut;
  if (rawBytes !== undefined && rawBytes !== null && rawBytes !== "") {
    bytesOut = typeof rawBytes === "number" ? rawBytes : Number(rawBytes);
    if (!Number.isSafeInteger(bytesOut) || bytesOut < 0) {
      throw new Error(`Row ${row}: bytesOut must be a non-negative whole number.`);
    }
  }

  return {
    id,
    timestamp: new Date(parsedTime).toISOString(),
    source: source as LogSource,
    eventType,
    actor,
    asset,
    sourceIp,
    destinationIp,
    outcome,
    bytesOut,
    detail,
  };
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (inQuotes) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        inQuotes = false;
      } else {
        field += character;
      }
    } else if (character === '"' && field.length === 0) {
      inQuotes = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n") {
      row.push(field.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  if (inQuotes) throw new Error("CSV contains an unmatched quote.");
  if (field.length > 0 || row.length > 0) {
    row.push(field.replace(/\r$/, ""));
    rows.push(row);
  }
  return rows.filter((candidate) => candidate.some((cell) => cell.trim() !== ""));
}

function parseCsv(text: string): Record<string, unknown>[] {
  const rows = parseCsvRows(text);
  if (rows.length < 2) throw new Error("CSV must include a header and at least one event row.");

  const headers = rows[0].map((header) => header.trim());
  const lowerHeaders = headers.map((header) => header.toLowerCase());
  if (new Set(lowerHeaders).size !== lowerHeaders.length) {
    throw new Error("CSV contains duplicate column names.");
  }
  const headerIndex = new Map(lowerHeaders.map((header, index) => [header, index]));
  const missing = REQUIRED_COLUMNS.filter((column) => !headerIndex.has(column.toLowerCase()));
  if (missing.length > 0) throw new Error(`CSV is missing required columns: ${missing.join(", ")}.`);

  return rows.slice(1).map((cells, rowIndex) => {
    if (cells.length !== headers.length) {
      throw new Error(`Row ${rowIndex + 2}: column count does not match the header.`);
    }
    const record: Record<string, unknown> = {};
    headers.forEach((header, index) => {
      record[header] = cells[index];
    });
    return record;
  });
}

/** Parse an in-memory CSV or JSON file. This function never performs network or storage I/O. */
export function parseLogContent(filename: string, content: string): LogEvent[] {
  if (new TextEncoder().encode(content).byteLength > MAX_IMPORT_BYTES) {
    throw new Error("File exceeds the 5 MiB import limit.");
  }
  if (content.trim() === "") throw new Error("The selected file is empty.");

  const extension = filename.toLowerCase().split(".").pop();
  let values: unknown[];
  if (extension === "json") {
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new Error("JSON could not be parsed. Check the file syntax and try again.");
    }
    if (Array.isArray(parsed)) values = parsed;
    else if (asRecord(parsed) && Array.isArray(parsed.events)) values = parsed.events;
    else throw new Error("JSON must be an array of events or an object with an events array.");
  } else if (extension === "csv") {
    values = parseCsv(content);
  } else {
    throw new Error("Choose a .csv or .json file.");
  }

  if (values.length === 0) throw new Error("The file contains no events.");
  if (values.length > MAX_EVENT_COUNT) throw new Error(`File exceeds the ${MAX_EVENT_COUNT.toLocaleString()} event limit.`);

  const seenIds = new Set<string>();
  return values.map((value, index) => {
    const event = normalizeEvent(value, index + 1);
    if (seenIds.has(event.id)) throw new Error(`Row ${index + 1}: duplicate event ID “${event.id}”.`);
    seenIds.add(event.id);
    return event;
  });
}

function createFinding(input: Omit<LogFinding, "id">): LogFinding {
  return { ...input, id: `${input.ruleId}-${input.evidenceIds[input.evidenceIds.length - 1]}` };
}

/** Apply fixed, documented training rules and return evidence-linked findings. */
export function correlateEvents(events: LogEvent[]): LogFinding[] {
  const ordered = [...events].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  const findings: LogFinding[] = [];
  const identityGroups = new Map<string, LogEvent[]>();

  for (const event of ordered) {
    if (event.source !== "identity") continue;
    const groupKey = `${event.actor}\u0000${event.sourceIp ?? "unknown"}`;
    const group = identityGroups.get(groupKey) ?? [];
    group.push(event);
    identityGroups.set(groupKey, group);
  }

  for (const group of identityGroups.values()) {
    const failures = group.filter((event) => event.eventType === "auth.failure" && event.outcome.toLowerCase() === "failed");
    const successes = group.filter((event) => event.eventType === "auth.success" && event.outcome.toLowerCase() === "success");
    for (const success of successes) {
      const successTime = Date.parse(success.timestamp);
      const nearbyFailures = failures.filter((event) => {
        const elapsed = successTime - Date.parse(event.timestamp);
        return elapsed >= 0 && elapsed <= MAX_TIME_WINDOW_MS;
      });
      if (nearbyFailures.length < 3) continue;
      const evidence = [...nearbyFailures.slice(-3), success];
      findings.push(createFinding({
        ruleId: "LW-101",
        title: "Repeated sign-in failures followed by success",
        severity: "high",
        score: 88,
        summary: `${nearbyFailures.length} failed sign-ins preceded a successful sign-in for ${success.actor}.`,
        rationale: "The same actor and source address produced at least three failed identity events before a successful sign-in within ten minutes.",
        startedAt: evidence[0].timestamp,
        endedAt: success.timestamp,
        evidenceIds: evidence.map((event) => event.id),
        responseSteps: [
          "Confirm the sign-in with the account owner through a separate channel.",
          "Review nearby identity events for unfamiliar devices or session changes.",
          "Follow the organization's account-recovery process if the activity is not recognized.",
        ],
      }));
    }
  }

  for (const cloudEvent of ordered.filter((event) => event.source === "cloud" && event.eventType === "cloud.token.created")) {
    const cloudTime = Date.parse(cloudEvent.timestamp);
    const endpointEvent = [...ordered].reverse().find((event) => {
      const elapsed = cloudTime - Date.parse(event.timestamp);
      return event.source === "endpoint"
        && event.eventType === "endpoint.alert"
        && event.actor === cloudEvent.actor
        && elapsed >= 0
        && elapsed <= MAX_PIVOT_WINDOW_MS;
    });
    if (!endpointEvent) continue;
    findings.push(createFinding({
      ruleId: "LW-202",
      title: "Endpoint alert followed by cloud token creation",
      severity: "high",
      score: 92,
      summary: `An endpoint alert and a later cloud token event share the actor ${cloudEvent.actor}.`,
      rationale: "A device alert and token creation for the same actor occurred within thirty minutes. The relationship is a training signal, not proof of compromise.",
      startedAt: endpointEvent.timestamp,
      endedAt: cloudEvent.timestamp,
      evidenceIds: [endpointEvent.id, cloudEvent.id],
      responseSteps: [
        "Check whether the endpoint alert was expected and review its recorded details.",
        "Verify the token creation with the service or account owner.",
        "If unrecognized, follow the approved credential and device response procedure.",
      ],
    }));
  }

  for (const event of ordered) {
    if (event.source === "cloud" && event.eventType === "cloud.mfa.disabled") {
      findings.push(createFinding({
        ruleId: "LW-303",
        title: "Multi-factor authentication disabled",
        severity: "medium",
        score: 76,
        summary: `A cloud event records an MFA change for ${event.actor}.`,
        rationale: "Disabling an authentication control merits confirmation, even when the change is planned.",
        startedAt: event.timestamp,
        endedAt: event.timestamp,
        evidenceIds: [event.id],
        responseSteps: [
          "Confirm the change with the account owner and the approved change record.",
          "Review sign-in activity around the change time.",
          "Re-enable the control through the authorized administration process if it was not approved.",
        ],
      }));
    }

    if (event.source === "network" && event.eventType === "network.egress" && (event.bytesOut ?? 0) >= LARGE_TRANSFER_BYTES) {
      findings.push(createFinding({
        ruleId: "LW-404",
        title: "Large outbound transfer for review",
        severity: "medium",
        score: 82,
        summary: `${(event.bytesOut ?? 0).toLocaleString()} bytes were recorded leaving ${event.asset}.`,
        rationale: "The recorded outbound volume crosses the five-million-byte training threshold. Volume alone does not establish malicious activity.",
        startedAt: event.timestamp,
        endedAt: event.timestamp,
        evidenceIds: [event.id],
        responseSteps: [
          "Compare the transfer with the system's normal operating schedule and owner.",
          "Review the destination and related application context in authorized records.",
          "Escalate only if the transfer is unexpected and your response policy calls for it.",
        ],
      }));
    }
  }

  return findings.sort((a, b) => b.score - a.score || Date.parse(b.endedAt) - Date.parse(a.endedAt));
}
