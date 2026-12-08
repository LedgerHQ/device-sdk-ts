import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import semver from "semver";
import { beforeEach, describe, expect, it } from "vitest";

import { isEnabled, loadScenarioCatalog } from "./loadScenarioCatalog";

const ALL = loadScenarioCatalog();
const CATALOG = ALL.filter(isEnabled);

const VALID = {
  group: "demo",
  name: "one",
  action: "signTransaction",
  devices: ["stax"],
  coinApp: "Ethereum",
  cases: [{ rawTx: "0x00" }],
};

const NO_THREAT = "No threat detected by Transaction Check.";

describe("loadScenarioCatalog", () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "scenarios-"));
  });

  const write = (file: string, body: unknown) =>
    writeFileSync(join(dir, file), JSON.stringify(body));

  it("reads a scenario file and names it group:name", () => {
    write("one.json", VALID);
    expect(loadScenarioCatalog(dir)).toEqual([
      {
        name: "demo:one",
        group: "demo",
        devices: ["stax"],
        coinApp: "Ethereum",
        action: "signTransaction",
        fixture: join(dir, "one.json"),
      },
    ]);
  });

  it("ignores files that declare no action, so plain data can sit alongside", () => {
    write("address-book.json", { entries: [] });
    write("kept-for-manual-runs.json", [{ rawTx: "0x00" }]);
    expect(loadScenarioCatalog(dir)).toEqual([]);
  });

  it("turns mode sequential into the sequential flag", () => {
    write("one.json", { ...VALID, mode: "sequential" });
    expect(loadScenarioCatalog(dir)[0]!.sequential).toBe(true);
  });

  it("leaves a parallel scenario unflagged", () => {
    write("one.json", { ...VALID, mode: "parallel" });
    expect(loadScenarioCatalog(dir)[0]!.sequential).toBeUndefined();
  });

  it("defaults a solanaProgram's program to its name and gives it no fixture", () => {
    write("p.json", {
      group: "solana-programs",
      name: "spl-token",
      action: "solanaProgram",
      devices: ["stax"],
      coinApp: "Solana",
    });
    const scenario = loadScenarioCatalog(dir)[0]!;
    expect(scenario.program).toBe("spl-token");
    expect(scenario.fixture).toBeUndefined();
  });

  it("marks a disabled scenario and leaves an enabled one unflagged", () => {
    write("off.json", { ...VALID, name: "off", enabled: false });
    write("on.json", { ...VALID, name: "on", enabled: true });
    const byName = new Map(
      loadScenarioCatalog(dir).map((s) => [s.name, s.enabled]),
    );
    expect(byName.get("demo:off")).toBe(false);
    expect(byName.get("demo:on")).toBeUndefined();
  });

  it("keeps a disabled scenario out of what isEnabled admits", () => {
    write("off.json", { ...VALID, enabled: false });
    expect(loadScenarioCatalog(dir).filter(isEnabled)).toEqual([]);
  });

  it("carries an optional version pin through", () => {
    write("one.json", {
      ...VALID,
      osVersion: "1.7.0-rc2",
      appVersion: "1.23.0-dev",
    });
    expect(loadScenarioCatalog(dir)[0]).toMatchObject({
      osVersion: "1.7.0-rc2",
      appVersion: "1.23.0-dev",
    });
  });

  it("carries an OS version per device through", () => {
    write("one.json", {
      ...VALID,
      devices: ["stax", "flex"],
      osVersion: { stax: "1.11.0", flex: "1.7.0" },
      appVersion: "1.23.0",
    });
    expect(loadScenarioCatalog(dir)[0]).toMatchObject({
      osVersion: { stax: "1.11.0", flex: "1.7.0" },
      appVersion: "1.23.0",
    });
  });

  it.each([
    ["no group", { ...VALID, group: undefined }, /needs a "group"/],
    ["no name", { ...VALID, name: undefined }, /needs a "name"/],
    [
      "an unknown action",
      { ...VALID, action: "signSomething" },
      /unknown "action"/,
    ],
    ["an unknown coin app", { ...VALID, coinApp: "Doge" }, /unknown "coinApp"/],
    ["no devices", { ...VALID, devices: [] }, /non-empty "devices"/],
    [
      "an unknown device",
      { ...VALID, devices: ["nanox", "abacus"] },
      /unknown device "abacus"/,
    ],
    ["an unknown mode", { ...VALID, mode: "whenever" }, /unknown "mode"/],
    [
      "an OS version missing one of its devices",
      { ...VALID, devices: ["stax", "flex"], osVersion: { stax: "1.11.0" } },
      /"osVersion" that is neither/,
    ],
    [
      "an OS version for a device it does not list",
      { ...VALID, osVersion: { stax: "1.11.0", flex: "1.7.0" } },
      /"osVersion" that is neither/,
    ],
    [
      "a non-string OS version",
      { ...VALID, osVersion: 17 },
      /"osVersion" that is neither/,
    ],
    ["no cases", { ...VALID, cases: [] }, /non-empty "cases"/],
    [
      "a non-boolean enabled",
      { ...VALID, enabled: "no" },
      /non-boolean "enabled"/,
    ],
    [
      "a non-string addressBook",
      { ...VALID, options: { addressBook: 1 } },
      /invalid "options".*property "addressBook"/,
    ],
    [
      "a non-boolean transactionCheckEnabled",
      { ...VALID, options: { transactionCheckEnabled: "true" } },
      /invalid "options".*property "transactionCheckEnabled"/,
    ],
    [
      "transactionCheckEnabled outside Solana",
      { ...VALID, options: { transactionCheckEnabled: true } },
      /only Solana supports/,
    ],
    [
      "transactionCheckEnabled on a Nano",
      {
        ...VALID,
        coinApp: "Solana",
        devices: ["stax", "nanox"],
        options: { transactionCheckEnabled: true },
      },
      /lists "nanox", which has no Transaction Check/,
    ],
    [
      "transactionCheckEnabled with a case that expects no verdict",
      {
        ...VALID,
        coinApp: "Solana",
        cases: [
          { rawTx: "AQAB", expectedTexts: [NO_THREAT] },
          { rawTx: "AQAB", expectedTexts: ["0.0001 SOL"] },
        ],
        options: { transactionCheckEnabled: true },
      },
      /each case needs a Transaction Check verdict in "expectedTexts"/,
    ],
    // The warning's heading, which shows before a review that may have no
    // verdict line at all.
    [
      "transactionCheckEnabled with a case that expects a warning, not a verdict",
      {
        ...VALID,
        coinApp: "Solana",
        cases: [{ rawTx: "AQAB", expectedTexts: ["Potential risk"] }],
        options: { transactionCheckEnabled: true },
      },
      /each case needs a Transaction Check verdict in "expectedTexts"/,
    ],
  ])("rejects a file with %s", (_label, body, message) => {
    write("bad.json", body);
    expect(() => loadScenarioCatalog(dir)).toThrow(message);
  });

  it("carries transactionCheckEnabled through on Solana touchscreens", () => {
    write("one.json", {
      ...VALID,
      coinApp: "Solana",
      devices: ["stax", "flex", "apex"],
      cases: [{ rawTx: "AQAB", expectedTexts: [NO_THREAT] }],
      options: { transactionCheckEnabled: true },
    });
    expect(loadScenarioCatalog(dir)[0]!.options).toEqual({
      transactionCheckEnabled: true,
    });
  });

  it("rejects cases on a solanaProgram, whose input comes from the RPC", () => {
    write("p.json", {
      group: "solana-programs",
      name: "system",
      action: "solanaProgram",
      devices: ["stax"],
      coinApp: "Solana",
      cases: [{ rawTx: "0x00" }],
    });
    expect(() => loadScenarioCatalog(dir)).toThrow(/must not carry "cases"/);
  });

  it("names both files when two declare the same scenario", () => {
    write("a.json", VALID);
    write("b.json", VALID);
    expect(() => loadScenarioCatalog(dir)).toThrow(/both declare "demo:one"/);
  });

  it("names the file when its JSON is broken", () => {
    writeFileSync(join(dir, "broken.json"), "{ not json");
    expect(() => loadScenarioCatalog(dir)).toThrow(
      /broken\.json is not valid JSON/,
    );
  });
});

describe("the shipped catalog", () => {
  it("names every scenario uniquely", () => {
    const names = CATALOG.map((s) => s.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("points every fixture at a file that exists", () => {
    const missing = CATALOG.filter(
      (s) => s.fixture && !existsSync(s.fixture),
    ).map((s) => `${s.name} -> ${s.fixture}`);
    expect(missing).toEqual([]);
  });

  it("gives file-driven actions a fixture and program actions a program", () => {
    for (const s of CATALOG) {
      if (s.action === "solanaProgram") {
        expect(s.program, s.name).toBeTruthy();
        expect(s.fixture, s.name).toBeUndefined();
      } else {
        expect(s.fixture, s.name).toBeTruthy();
        expect(s.program, s.name).toBeUndefined();
      }
    }
  });

  it("pins an OS and an app version together, never one alone", () => {
    for (const s of CATALOG) {
      expect(Boolean(s.osVersion), s.name).toBe(Boolean(s.appVersion));
    }
  });

  // Contacts needs a pre-release app on every chain that has it. Folding that
  // into default_versions.json would drag every other scenario on the same
  // device onto the pre-release too, which is what broke the erc7730
  // typed-data runs.
  it("keeps every Contacts scenario on its own app version", () => {
    const contacts = CATALOG.filter(
      (s) => s.action === "registerContact" || s.options?.addressBook,
    );
    expect(contacts.length).toBeGreaterThan(0);
    for (const s of contacts) {
      expect(s.appVersion, s.name).toBeTruthy();
    }
  });

  // From Ethereum 1.24.0 the signer sends typed data through EIP-712 V2, so a
  // V1 scenario following default_versions.json would test V2 under a V1 name.
  it("keeps every EIP-712 V1 typed-data scenario on an app below 1.24.0", () => {
    const v1 = ALL.filter(
      (s) => s.action === "signTypedData" && !s.name.includes("typed-data-v2"),
    );
    expect(v1.length).toBeGreaterThan(0);
    for (const s of v1) {
      expect(
        s.appVersion !== undefined && semver.lt(s.appVersion, "1.24.0"),
        s.name,
      ).toBe(true);
    }
  });

  it("points every address book at a file that exists", () => {
    const missing = CATALOG.filter(
      (s) => s.options?.addressBook && !existsSync(s.options.addressBook),
    ).map((s) => `${s.name} -> ${s.options?.addressBook}`);
    expect(missing).toEqual([]);
  });

  // `_txHash` traces a case back to a real transaction. An empty one traces
  // nothing, so it is noise rather than a note.
  it("carries no empty _txHash note", () => {
    const empty = ALL.flatMap((scenario) =>
      scenario.fixture
        ? ((
            JSON.parse(readFileSync(scenario.fixture, "utf-8")) as {
              cases?: Array<Record<string, unknown>>;
            }
          ).cases
            ?.filter((c) => "_txHash" in c && !c["_txHash"])
            .map(() => scenario.name) ?? [])
        : [],
    );
    expect(empty).toEqual([]);
  });
});
