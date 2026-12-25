import { describe, expect, it } from "vitest";
import { correlateEvents, parseLogContent, type LogEvent } from "./log-analysis";

const baseEvent = (overrides: Partial<LogEvent>): LogEvent => ({
  id: "event-base",
  timestamp: "2026-12-25T09:00:00.000Z",
  source: "identity",
  eventType: "auth.failure",
  actor: "alex@example.test",
  asset: "IDP-01",
  sourceIp: "203.0.113.12",
  outcome: "failed",
  detail: "Fictional test record.",
  ...overrides,
});

describe("parseLogContent", () => {
  it("parses JSON event arrays and normalizes their timestamps to UTC", () => {
    const parsed = parseLogContent("events.json", JSON.stringify({ events: [baseEvent({})] }));
    expect(parsed).toHaveLength(1);
    expect(parsed[0].timestamp).toBe("2026-12-25T09:00:00.000Z");
  });

  it("parses CSV with quoted commas in detail fields", () => {
    const csv = [
      "id,timestamp,source,eventType,actor,asset,sourceIp,destinationIp,outcome,bytesOut,detail",
      'csv-1,2026-12-25T09:00:00Z,network,network.egress,svc@example.test,NODE-1,192.0.2.1,198.51.100.4,observed,5120000,"Training record, with a comma"',
    ].join("\n");
    const parsed = parseLogContent("events.csv", csv);
    expect(parsed[0].detail).toBe("Training record, with a comma");
    expect(parsed[0].bytesOut).toBe(5_120_000);
  });

  it("rejects unsupported sources and duplicate identifiers", () => {
    expect(() => parseLogContent("events.json", JSON.stringify([baseEvent({ source: "other" as LogEvent["source"] })])))
      .toThrow("source must be identity, endpoint, network, or cloud");
    expect(() => parseLogContent("events.json", JSON.stringify([baseEvent({}), baseEvent({})])))
      .toThrow("duplicate event ID");
  });

  it("rejects timestamps without a timezone and files above the size limit", () => {
    expect(() => parseLogContent("events.json", JSON.stringify([baseEvent({ timestamp: "2026-12-25T09:00:00" })])))
      .toThrow("ISO-8601 with a timezone");
    expect(() => parseLogContent("events.json", " ".repeat(5 * 1024 * 1024 + 1)))
      .toThrow("5 MiB import limit");
  });
});

describe("correlateEvents", () => {
  it("links repeated failed sign-ins to a later success and includes evidence IDs", () => {
    const events = [
      baseEvent({ id: "f1", timestamp: "2026-12-25T09:01:00Z" }),
      baseEvent({ id: "f2", timestamp: "2026-12-25T09:03:00Z" }),
      baseEvent({ id: "f3", timestamp: "2026-12-25T09:05:00Z" }),
      baseEvent({ id: "s1", eventType: "auth.success", outcome: "success", timestamp: "2026-12-25T09:08:00Z" }),
    ];
    const findings = correlateEvents(events);
    expect(findings[0].ruleId).toBe("LW-101");
    expect(findings[0].evidenceIds).toEqual(["f1", "f2", "f3", "s1"]);
    expect(findings[0].responseSteps.length).toBeGreaterThan(0);
  });

  it("links an endpoint alert to cloud token creation for the same actor", () => {
    const events = [
      baseEvent({ id: "ep1", source: "endpoint", eventType: "endpoint.alert", actor: "build@example.test", timestamp: "2026-12-25T09:00:00Z" }),
      baseEvent({ id: "cl1", source: "cloud", eventType: "cloud.token.created", actor: "build@example.test", outcome: "success", timestamp: "2026-12-25T09:20:00Z" }),
    ];
    expect(correlateEvents(events).map((finding) => finding.ruleId)).toContain("LW-202");
  });

  it("flags an MFA control change and an outbound transfer above the stated threshold", () => {
    const events = [
      baseEvent({ id: "mfa1", source: "cloud", eventType: "cloud.mfa.disabled", actor: "admin@example.test" }),
      baseEvent({ id: "net1", source: "network", eventType: "network.egress", bytesOut: 5_000_000, actor: "pipeline@example.test" }),
    ];
    expect(correlateEvents(events).map((finding) => finding.ruleId).sort()).toEqual(["LW-303", "LW-404"]);
  });
});
