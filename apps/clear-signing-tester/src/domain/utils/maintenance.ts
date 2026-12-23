import { type ScenarioOutcome } from "@root/src/domain/models/ScenarioOutcome";

/**
 * Opens the message of a case that cannot run because something it relies on
 * went stale (a Solana lookup table it uses was closed), not because the code
 * under test is wrong.
 */
export const NEEDS_MAINTENANCE = "Needs maintenance";

export function isMaintenanceFailure(
  errorMessage: string | undefined,
): boolean {
  return errorMessage?.startsWith(NEEDS_MAINTENANCE) === true;
}

/**
 * Whether every failure of a scenario is a maintenance one. A single real
 * failure, or a case that produced no result and so cannot be classified, makes
 * it a plain failure.
 */
export function needsMaintenanceOnly(outcome: ScenarioOutcome): boolean {
  return (
    outcome.failures > 0 &&
    !outcome.errorMessage &&
    outcome.failedCases.length === outcome.failures &&
    outcome.failedCases.every((c) => isMaintenanceFailure(c.errorMessage))
  );
}
