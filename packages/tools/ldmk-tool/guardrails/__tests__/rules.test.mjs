// Keeps rules.json, the tests and the README in step: every rule loads, has
// its own test file (deps/core-is-peer → rules/deps/core-is-peer.test.mjs)
// and a README section, and every check kind is used by a rule.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { signerKit, transport } from "@ledgerhq/eslint-config-dsdk";
import { describe, expect, it } from "vitest";

import {
  checks,
  config,
  KIT,
  loadRules,
  makeComplete,
  reportOf,
  TRANSPORT,
} from "./helpers.mjs";

const readme = readFileSync(
  join(import.meta.dirname, "..", "README.md"),
  "utf8",
);
const anchors = new Set(
  [...readme.matchAll(/<a id="([a-z0-9-]+)"><\/a>/g)].map((match) => match[1]),
);
const anchorOf = (ruleId) => ruleId.replace(/\//g, "-");

const ruleIds = config.rules.map((rule) => rule.id);
const eslintRuleIds = [
  ...new Set(
    [...signerKit(), ...transport()]
      .flatMap((block) => Object.keys(block.rules ?? {}))
      .filter((ruleId) => /^(layers|deps)\//.test(ruleId)),
  ),
];

describe("rules.json", () => {
  it("loads", () => {
    expect(loadRules().map((rule) => rule.id)).toEqual(ruleIds);
  });

  it.each(ruleIds)("%s has a test file", (ruleId) => {
    const file = join(import.meta.dirname, "rules", `${ruleId}.test.mjs`);

    expect(existsSync(file)).toBe(true);
  });

  it.each(ruleIds)("%s has a README section", (ruleId) => {
    expect(anchors).toContain(anchorOf(ruleId));
  });

  it.each(eslintRuleIds)(
    "the ESLint rule %s has a README section",
    (ruleId) => {
      expect(anchors).toContain(anchorOf(ruleId));
    },
  );

  it.each(Object.keys(checks))(
    "the check kind %s is used by a rule",
    (kind) => {
      expect(config.rules.map((rule) => rule.check.kind)).toContain(kind);
    },
  );

  // The rule tests start from these packages: each test breaks one thing.
  it.each([KIT, TRANSPORT])(
    "passes every rule on the complete %s",
    async (dir) => {
      const pkg = makeComplete({ dir });

      for (const ruleId of ruleIds) {
        expect(await reportOf(ruleId, pkg)).toEqual([]);
      }
    },
  );
});
