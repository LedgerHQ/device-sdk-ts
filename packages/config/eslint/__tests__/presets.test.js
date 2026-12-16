// Every rule the presets turn on has its own test file, named after the rule
// (layers/ladder → layers/ladder.test.js), and every guardrail message links
// to the rule's section of the guardrails README.
import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { signerKit, transport } from "../index.js";

const blocks = [...signerKit(), ...transport()];
const settings = blocks.flatMap((block) => Object.entries(block.rules ?? {}));
const ruleIdsOn = [...new Set(settings.map(([ruleId]) => ruleId))];
const guardrailRuleIds = ruleIdsOn.filter((ruleId) =>
  /^(layers|deps)\//.test(ruleId),
);

const testFileOf = (ruleId) =>
  join(
    import.meta.dirname,
    `${ruleId.replace(/^@eslint-community\//, "")}.test.js`,
  );

const messagesOf = (ruleId) =>
  settings
    .filter(([id]) => id === ruleId)
    .flatMap(([, [, options]]) => [
      ...(options.paths ?? []),
      ...(options.patterns ?? []),
    ])
    .map((restriction) => restriction.message);

describe("presets", () => {
  it("turn on the guardrail rules", () => {
    expect(guardrailRuleIds).toHaveLength(7);
  });

  it.each(ruleIdsOn)("%s has a test file", (ruleId) => {
    expect(existsSync(testFileOf(ruleId))).toBe(true);
  });

  it.each(guardrailRuleIds)("%s links to its README section", (ruleId) => {
    const link = `guardrails/README.md#${ruleId.replace("/", "-")}`;

    for (const message of messagesOf(ruleId)) {
      expect(message).toContain(link);
    }
  });
});
