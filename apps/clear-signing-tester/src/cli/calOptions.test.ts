import { describe, expect, it } from "vitest";

import { type Scenario } from "@root/src/domain/models/Scenario";

import { calBranchWarnings, resolveCalMode } from "./calOptions";

const scenario = (name: string, coinApp: Scenario["coinApp"]): Scenario => ({
  name,
  group: name.split(":")[0]!,
  devices: ["stax"],
  coinApp,
  action: "signTransaction",
  fixture: "./unused.json",
});

describe("resolveCalMode", () => {
  // Without --cal-branch, a run must behave exactly as before it existed.
  it("keeps prod mode on main without ERC7730 files", () => {
    expect(resolveCalMode({ branch: "main", hasErc7730Files: false })).toBe(
      "prod",
    );
  });

  it.each(["next", "demo"] as const)(
    "defaults to test mode on %s, whose prod signatures lag",
    (branch) => {
      expect(resolveCalMode({ branch, hasErc7730Files: false })).toBe("test");
    },
  );

  it("defaults to test mode with ERC7730 files, which the test key signs", () => {
    expect(resolveCalMode({ branch: "main", hasErc7730Files: true })).toBe(
      "test",
    );
  });
});

describe("calBranchWarnings", () => {
  const selection = [
    scenario("erc7730:uniswap", "Ethereum"),
    scenario("tron:trc10", "Tron"),
    scenario("btc-legacy:litecoin", "Litecoin"),
    scenario("btc-legacy:dash", "Dash"),
  ];

  it("says nothing on main", () => {
    expect(calBranchWarnings("main", selection)).toEqual([]);
  });

  it("says nothing when every scenario reads the branch", () => {
    expect(
      calBranchWarnings("next", [
        scenario("erc7730:uniswap", "Ethereum"),
        scenario("solana:spl", "Solana"),
      ]),
    ).toEqual([]);
  });

  it("names the Tron and legacy Bitcoin scenarios the branch cannot change", () => {
    const warnings = calBranchWarnings("next", selection);

    expect(warnings).toHaveLength(2);
    expect(warnings[0]).toContain("tron:trc10");
    expect(warnings[0]).not.toContain("erc7730:uniswap");
    expect(warnings[1]).toContain("btc-legacy:litecoin, btc-legacy:dash");
  });

  // A scenario selected on several devices appears once per device.
  it("names each scenario once", () => {
    const tron = scenario("tron:trc10", "Tron");

    expect(calBranchWarnings("next", [tron, tron])[0]).toMatch(
      /for tron:trc10: /,
    );
  });
});
