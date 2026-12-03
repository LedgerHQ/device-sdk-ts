import { spawn } from "node:child_process";
import path from "node:path";

import { logcatTail } from "./logcat";

const MAESTRO = process.env["MAESTRO_BIN"] ?? "maestro";
const SUBFLOWS_DIR = path.join(__dirname, "..", "subflows");
const FLOW_TIMEOUT = 300_000;

/** Runs the subflow `e2e/subflows/<flow>.yaml` with `env` as its parameters. */
export const runFlow = (flow: string, env: Record<string, string> = {}) =>
  new Promise<void>((resolve, reject) => {
    const args = ["test", path.join(SUBFLOWS_DIR, `${flow}.yaml`)];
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
            `Maestro flow ${flow} failed (exit ${code})` +
              (tail ? `\nLast app log lines:\n${tail}` : ""),
          ),
        ),
      );
    });
  });
