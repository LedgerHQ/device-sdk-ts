import { readdirSync, readFileSync } from "fs";
import { join } from "path";
import { boolean, Codec, type FromType, optional, string } from "purify-ts";

import {
  BTC_LEGACY_COIN_APPS,
  type Scenario,
  SCENARIO_DEVICES,
  type ScenarioAction,
  type ScenarioCoinApp,
  type ScenarioDevice,
  type ScenarioOptions,
} from "@root/src/domain/models/Scenario";
import {
  TRANSACTION_CHECK_DEVICES,
  TRANSACTION_CHECK_VERDICTS,
} from "@root/src/domain/models/TransactionCheck";

/** Directory holding the scenario files, relative to the app root. */
export const SCENARIOS_DIR = "ressources";

const ACTIONS: readonly ScenarioAction[] = [
  "signTransaction",
  "signTypedData",
  "registerContact",
  "verifySafeAddress",
  "solanaProgram",
];
const COIN_APPS: readonly ScenarioCoinApp[] = [
  "Ethereum",
  "Solana",
  "Tron",
  ...BTC_LEGACY_COIN_APPS,
];
const MODES = ["parallel", "sequential"] as const;

type Json = Record<string, unknown>;

// Typed from ScenarioOptions so a new option cannot be left out of it.
const scenarioOptionsCodec: Codec<FromType<ScenarioOptions>> = Codec.interface({
  blindSigningEnabled: optional(boolean),
  skipOriginToken: optional(boolean),
  addressBook: optional(string),
  distill: optional(boolean),
  transactionCheckEnabled: optional(boolean),
});

/**
 * A scenario file describes how to run itself, so adding a scenario is a new
 * file rather than a code change. Everything but the cases is metadata:
 *
 * ```json
 * {
 *   "group": "contacts",
 *   "name": "sign",
 *   "action": "signTransaction",
 *   "devices": ["flex"],
 *   "coinApp": "Ethereum",
 *   "osVersion": "1.7.0-rc2",
 *   "appVersion": "1.23.0-dev",
 *   "mode": "parallel",
 *   "cases": [{ "rawTx": "0x02f8…", "expectedTexts": ["Bob"] }]
 * }
 * ```
 *
 * `osVersion` may also map each listed device to its own OS, for an app version
 * that no single OS carries on every device.
 *
 * Files that are not scenarios live alongside them untouched — an address book,
 * say — because a file counts as a scenario only once it declares an `action`.
 * A scenario kept in the repo but not run says so with `"enabled": false`
 * rather than by being unreferenced.
 */
export function loadScenarioCatalog(dir: string = SCENARIOS_DIR): Scenario[] {
  const byName = new Map<string, { scenario: Scenario; path: string }>();

  for (const path of scenarioFiles(dir)) {
    const parsed = parseFile(path);
    if (!isScenarioFile(parsed)) continue;

    const scenario = toScenario(parsed, path);
    const clash = byName.get(scenario.name);
    if (clash) {
      throw new Error(
        `Two scenario files both declare "${scenario.name}": ` +
          `${clash.path} and ${path}.`,
      );
    }
    byName.set(scenario.name, { scenario, path });
  }

  return [...byName.values()]
    .map(({ scenario }) => scenario)
    .sort(
      (a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name),
    );
}

function scenarioFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf-8" })
    .filter((entry) => entry.endsWith(".json"))
    .map((entry) => join(dir, entry))
    .sort();
}

function parseFile(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf-8"));
  } catch (error) {
    throw new Error(
      `${path} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

/** An `action` is what marks a file as a scenario rather than plain data. */
function isScenarioFile(parsed: unknown): parsed is Json {
  return (
    typeof parsed === "object" &&
    parsed !== null &&
    !Array.isArray(parsed) &&
    typeof (parsed as Json)["action"] === "string"
  );
}

function expectsVerdict(raw: unknown): boolean {
  const expectedTexts: unknown = (raw as Json | null)?.["expectedTexts"];
  return (
    Array.isArray(expectedTexts) &&
    expectedTexts.some(
      (text) =>
        typeof text === "string" && TRANSACTION_CHECK_VERDICTS.includes(text),
    )
  );
}

function toScenario(raw: Json, path: string): Scenario {
  // Annotated, not inferred: TypeScript only narrows past a never-returning
  // call when the variable carries the type explicitly.
  const fail: (message: string) => never = (message) => {
    throw new Error(`${path}: ${message}`);
  };

  const group = raw["group"];
  const name = raw["name"];
  const action = raw["action"];
  const coinApp = raw["coinApp"];
  const devices = raw["devices"];
  const mode = raw["mode"] ?? "parallel";
  const enabled = raw["enabled"] ?? true;

  if (typeof group !== "string" || group === "") fail(`needs a "group".`);
  if (typeof name !== "string" || name === "") fail(`needs a "name".`);
  if (!ACTIONS.includes(action as ScenarioAction)) {
    fail(
      `has an unknown "action" ${JSON.stringify(action)}; expected one of ${ACTIONS.join(", ")}.`,
    );
  }
  if (!COIN_APPS.includes(coinApp as ScenarioCoinApp)) {
    fail(`has an unknown "coinApp" ${JSON.stringify(coinApp)}.`);
  }
  if (!Array.isArray(devices) || devices.length === 0) {
    fail(`needs a non-empty "devices" list.`);
  }
  const unknownDevice = (devices as unknown[]).find(
    (device) => !SCENARIO_DEVICES.includes(device as ScenarioDevice),
  );
  if (unknownDevice !== undefined) {
    fail(`lists an unknown device ${JSON.stringify(unknownDevice)}.`);
  }
  if (!MODES.includes(mode as (typeof MODES)[number])) {
    fail(
      `has an unknown "mode" ${JSON.stringify(mode)}; expected parallel or sequential.`,
    );
  }
  if (typeof enabled !== "boolean") {
    fail(`has a non-boolean "enabled" ${JSON.stringify(enabled)}.`);
  }

  const scenarioAction = action as ScenarioAction;
  if (scenarioAction === "solanaProgram") {
    if (raw["cases"] !== undefined) {
      fail(
        `is a solanaProgram scenario, whose transactions come from the RPC, so it must not carry "cases".`,
      );
    }
  } else if (!Array.isArray(raw["cases"]) || raw["cases"].length === 0) {
    fail(`needs a non-empty "cases" list.`);
  }

  const osVersion = raw["osVersion"];
  if (
    osVersion !== undefined &&
    typeof osVersion !== "string" &&
    !isOsVersionPerDevice(osVersion, devices as ScenarioDevice[])
  ) {
    fail(
      `has an "osVersion" that is neither a version nor a version for each of its devices.`,
    );
  }

  const options = optional(scenarioOptionsCodec)
    .decode(raw["options"])
    .caseOf({
      Left: (error) => fail(`has invalid "options": ${error}`),
      Right: (decoded) => decoded,
    });
  if (options?.transactionCheckEnabled) {
    // Only the Solana app's opt-in and warnings were checked against the tester.
    if (coinApp !== "Solana") {
      fail(`sets "transactionCheckEnabled", which only Solana supports.`);
    }
    const withoutCheck = (devices as ScenarioDevice[]).find(
      (device) => !TRANSACTION_CHECK_DEVICES.includes(device),
    );
    if (withoutCheck !== undefined) {
      fail(
        `sets "transactionCheckEnabled" but lists ${JSON.stringify(withoutCheck)}, which has no Transaction Check.`,
      );
    }
    // Without one, a case passes whether or not a report reached the device.
    const cases = raw["cases"];
    if (!Array.isArray(cases) || !cases.every(expectsVerdict)) {
      fail(
        `sets "transactionCheckEnabled", so each case needs a Transaction Check verdict in "expectedTexts".`,
      );
    }
  }

  return {
    name: `${group}:${name}`,
    group,
    devices: devices as ScenarioDevice[],
    coinApp: coinApp as ScenarioCoinApp,
    action: scenarioAction,
    // The scenario file holds its own cases, so it is its own fixture.
    ...(scenarioAction === "solanaProgram"
      ? { program: name }
      : { fixture: path }),
    ...(options ? { options } : {}),
    ...(osVersion !== undefined
      ? { osVersion: osVersion as NonNullable<Scenario["osVersion"]> }
      : {}),
    ...(typeof raw["appVersion"] === "string"
      ? { appVersion: raw["appVersion"] }
      : {}),
    ...(mode === "sequential" ? { sequential: true } : {}),
    ...(enabled ? {} : { enabled: false }),
  };
}

function isOsVersionPerDevice(
  value: unknown,
  devices: readonly ScenarioDevice[],
): boolean {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const keys = Object.keys(value);
  return (
    keys.length === devices.length &&
    devices.every((device) => typeof (value as Json)[device] === "string")
  );
}

/** Whether a scenario may be selected; `enabled: false` opts out. */
export const isEnabled = (scenario: Scenario): boolean =>
  scenario.enabled !== false;
