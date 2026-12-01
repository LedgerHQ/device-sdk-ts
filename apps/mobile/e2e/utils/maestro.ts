import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { logcatTail } from "./logcat";

const MAESTRO = process.env["MAESTRO_BIN"] ?? "maestro";
const APP_ID = "com.ledger.dmk.samplern";
const SUBFLOWS_DIR = path.join(__dirname, "..", "subflows");
const STEPS_DIR = path.join(__dirname, "..", "out", "steps");
const FLOW_TIMEOUT = 300_000;

const runMaestro = (flowPath: string, env: Record<string, string>) =>
  new Promise<void>((resolve, reject) => {
    const args = ["test", flowPath];
    for (const [key, value] of Object.entries(env)) {
      args.push("-e", `${key}=${value}`);
    }
    const maestro = spawn(MAESTRO, args, {
      stdio: "inherit",
      timeout: FLOW_TIMEOUT,
    });
    maestro.on("error", reject);
    maestro.on("exit", code => {
      if (code === 0) return resolve();
      void logcatTail().then(tail =>
        reject(
          new Error(
            `Maestro flow ${path.basename(flowPath)} failed (exit ${code})` +
              (tail ? `\nLast app log lines:\n${tail}` : ""),
          ),
        ),
      );
    });
  });

/** Runs the subflow `e2e/subflows/<flow>.yaml` with `env` as its parameters. */
export const runFlow = (flow: string, env: Record<string, string> = {}) =>
  runMaestro(path.join(SUBFLOWS_DIR, `${flow}.yaml`), env);

/**
 * Runs Maestro commands built by a driver, as one flow. They're written as
 * JSON, which is valid YAML, so values need no escaping.
 */
export const runSteps = async (name: string, steps: unknown[]) => {
  await mkdir(STEPS_DIR, { recursive: true });
  const file = path.join(
    STEPS_DIR,
    `${Date.now()}-${name.replace(/[^\w.-]+/g, "_")}.yaml`,
  );
  await writeFile(file, `appId: ${APP_ID}\n---\n${JSON.stringify(steps)}\n`);
  await runMaestro(file, {});
};

/** A Maestro selector matching `text` exactly: selectors are regexes. */
export const exactly = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
