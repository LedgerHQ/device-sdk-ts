import {
  type CalBranch,
  type CalMode,
} from "@root/src/domain/models/config/CalConfig";
import {
  BTC_LEGACY_COIN_APPS,
  type Scenario,
} from "@root/src/domain/models/Scenario";

/**
 * The only CAL mode a run's options can verify under.
 *
 * Only `main` carries valid prod signatures throughout. On `next`, an entry
 * has none until the quorum signs it, or the stale one of its previous
 * payload, while its `test` signature is re-made on every push. Injected
 * ERC7730 descriptors are signed by the interceptor's signer. Both verify only
 * in test mode.
 */
export function resolveCalMode({
  branch,
  hasErc7730Files,
}: {
  readonly branch: CalBranch;
  readonly hasErc7730Files: boolean;
}): CalMode {
  return branch !== "main" || hasErc7730Files ? "test" : "prod";
}

const isBtcLegacy = (scenario: Scenario): boolean =>
  (BTC_LEGACY_COIN_APPS as readonly string[]).includes(scenario.coinApp);

const names = (scenarios: readonly Scenario[]): string =>
  [...new Set(scenarios.map((s) => s.name))].join(", ");

/**
 * Selected scenarios a branch other than `main` cannot change, so their
 * results are not read as `next` coverage.
 */
export function calBranchWarnings(
  branch: CalBranch,
  scenarios: readonly Scenario[],
): string[] {
  if (branch === "main") return [];

  const warnings: string[] = [];
  const tron = scenarios.filter((s) => s.coinApp === "Tron");
  if (tron.length > 0) {
    warnings.push(
      `--cal-branch ${branch} tests nothing beyond main for ${names(tron)}: ` +
        `the only CAL data Tron reads, its TRC10 descriptors, carry the same ` +
        `prod payload in both signature slots, checked by a key built into ` +
        `the app.`,
    );
  }
  const btcLegacy = scenarios.filter(isBtcLegacy);
  if (btcLegacy.length > 0) {
    warnings.push(
      `--cal-branch ${branch} does not apply to ${names(btcLegacy)}: ` +
        `legacy Bitcoin apps use no CAL.`,
    );
  }
  return warnings;
}
