import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type ScenarioOutcome } from "@root/src/domain/models/ScenarioOutcome";
import { NEEDS_MAINTENANCE } from "@root/src/domain/utils/maintenance";

import { reportScenarios } from "./reportScenarios";

const stale = {
  description: "needs upkeep",
  status: "error" as const,
  errorMessage: `${NEEDS_MAINTENANCE}: lookup table abc was not found or has been closed.`,
};
const broken = {
  description: "broken case",
  status: "error" as const,
  errorMessage: "Transaction crafting failed: boom",
};

function outcome(name: string, overrides: Partial<ScenarioOutcome>) {
  return {
    run: {
      scenario: {
        name,
        group: "solana",
        devices: ["flex"],
        coinApp: "Solana",
        action: "signTransaction",
      },
      device: "flex",
    },
    counts: {
      clearSigned: 0,
      blindSigned: 0,
      partiallyClearSigned: 0,
      error: 0,
    },
    failures: 0,
    failedCases: [],
    durationMs: 1000,
    ...overrides,
  } as ScenarioOutcome;
}

describe("reportScenarios", () => {
  let logged: string[];
  let tables: Record<string, unknown>[][];

  beforeEach(() => {
    logged = [];
    tables = [];
    vi.spyOn(console, "log").mockImplementation((line?: unknown) => {
      logged.push(String(line));
    });
    vi.spyOn(console, "table").mockImplementation((rows: unknown) => {
      tables.push(rows as Record<string, unknown>[]);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const run = (outcomes: ScenarioOutcome[]) =>
    reportScenarios(
      {
        outcomes,
        failures: outcomes.reduce((sum, o) => sum + o.failures, 0),
      },
      { branch: "main", mode: "prod" },
    );

  const verdicts = () => tables[0]!.map((row) => row["Verdict"]);
  const summary = (): Record<string, unknown> =>
    Object.fromEntries(
      tables[1]!.map((row): [string, unknown] => [
        String(row["Metric"]),
        row["Value"],
      ]),
    );

  it("shows a maintenance emoji, not a cross, when every failure is a maintenance one", () => {
    run([outcome("a", { failures: 2, failedCases: [stale, stale] })]);

    expect(verdicts()).toEqual(["🔧 needs maintenance"]);
    expect(logged.some((l) => l.includes("NEEDING MAINTENANCE"))).toBe(true);
    expect(logged.some((l) => l.includes("FAILED SCENARIOS"))).toBe(false);
    expect(
      logged.some(
        (l) => l.includes("🔧 needs upkeep") && l.includes("lookup table abc"),
      ),
    ).toBe(true);
    expect(summary()).toMatchObject({
      Passed: 0,
      "Needs maintenance": 1,
      Failed: 0,
      "Failing cases": 2,
    });
  });

  it("keeps the cross when a real failure sits among the maintenance ones", () => {
    run([outcome("a", { failures: 2, failedCases: [stale, broken] })]);

    expect(verdicts()).toEqual(["❌ failed"]);
    expect(logged.some((l) => l.includes("FAILED SCENARIOS"))).toBe(true);
    expect(logged.some((l) => l.includes("NEEDING MAINTENANCE"))).toBe(false);
    expect(logged.some((l) => l.includes("🔧 needs upkeep"))).toBe(true);
    expect(logged.some((l) => l.includes("❌ broken case"))).toBe(true);
    expect(summary()).toMatchObject({
      "Needs maintenance": 0,
      Failed: 1,
    });
  });

  it("counts each scenario once across passed, maintenance and failed", () => {
    run([
      outcome("ok", {}),
      outcome("stale", { failures: 1, failedCases: [stale] }),
      outcome("broken", { failures: 1, failedCases: [broken] }),
    ]);

    expect(verdicts()).toEqual([
      "✅ passed",
      "🔧 needs maintenance",
      "❌ failed",
    ]);
    expect(summary()).toMatchObject({
      Scenarios: 3,
      Passed: 1,
      "Needs maintenance": 1,
      Failed: 1,
      "Failing cases": 2,
    });
  });

  it("reports a scenario that did not run as failed even with maintenance cases", () => {
    run([
      outcome("a", {
        failures: 1,
        failedCases: [stale],
        errorMessage: "no pod",
      }),
    ]);

    expect(verdicts()).toEqual(["💥 did not run"]);
    expect(logged.some((l) => l.includes("FAILED SCENARIOS"))).toBe(true);
    expect(logged.some((l) => l.includes("did not run: no pod"))).toBe(true);
    expect(logged.some((l) => l.includes("NEEDING MAINTENANCE"))).toBe(false);
  });

  it("does not hide a case that produced no result behind a maintenance one", () => {
    run([outcome("a", { failures: 2, failedCases: [stale] })]);

    expect(verdicts()).toEqual(["❌ failed"]);
  });
});
