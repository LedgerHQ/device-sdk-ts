import { describe, expect, it } from "vitest";

import { type ScenarioOutcome } from "@root/src/domain/models/ScenarioOutcome";
import {
  isMaintenanceFailure,
  NEEDS_MAINTENANCE,
  needsMaintenanceOnly,
} from "@root/src/domain/utils/maintenance";

const maintenanceMessage = `${NEEDS_MAINTENANCE}: lookup table abc was not found or has been closed.`;

function outcome(overrides: Partial<ScenarioOutcome>): ScenarioOutcome {
  return {
    run: {
      scenario: {
        name: "solana:general",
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
  };
}

describe("isMaintenanceFailure", () => {
  it("matches the maintenance message and nothing else", () => {
    expect(isMaintenanceFailure(maintenanceMessage)).toBe(true);
    expect(isMaintenanceFailure("Transaction crafting failed: boom")).toBe(
      false,
    );
    expect(isMaintenanceFailure(undefined)).toBe(false);
  });
});

describe("needsMaintenanceOnly", () => {
  const stale = {
    description: "stale",
    status: "error" as const,
    errorMessage: maintenanceMessage,
  };
  const broken = {
    description: "broken",
    status: "error" as const,
    errorMessage: "Transaction crafting failed: boom",
  };

  it("is true when every failure is a maintenance one", () => {
    expect(
      needsMaintenanceOnly(
        outcome({ failures: 2, failedCases: [stale, stale] }),
      ),
    ).toBe(true);
  });

  it("is false when a real failure sits among them", () => {
    expect(
      needsMaintenanceOnly(
        outcome({ failures: 2, failedCases: [stale, broken] }),
      ),
    ).toBe(false);
  });

  it("is false when a case produced no result and so cannot be classified", () => {
    expect(
      needsMaintenanceOnly(outcome({ failures: 2, failedCases: [stale] })),
    ).toBe(false);
  });

  it("is false for a passing scenario and for one that did not run", () => {
    expect(needsMaintenanceOnly(outcome({}))).toBe(false);
    expect(
      needsMaintenanceOnly(
        outcome({ failures: 1, failedCases: [stale], errorMessage: "no pod" }),
      ),
    ).toBe(false);
  });
});
