import { describe, expect, it } from "vitest";

import { makeComplete, reportOf } from "../../helpers.mjs";

const RULE = "tree/task-name";
const TASK = "src/internal/app-binder/task";

describe(RULE, () => {
  it("reports a file directly in task/ that is not a task", async () => {
    const pkg = makeComplete({ files: [`${TASK}/helpers.ts`] });

    expect(await reportOf(RULE, pkg)).toEqual([`${TASK}/helpers.ts`]);
  });

  it.each([
    `${TASK}/SignTask.ts`,
    `${TASK}/SignTaskFactory.ts`,
    `${TASK}/utils/helpers.ts`,
  ])("accepts %s", async (file) => {
    expect(await reportOf(RULE, makeComplete({ files: [file] }))).toEqual([]);
  });
});
