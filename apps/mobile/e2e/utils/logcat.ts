import { execFile, spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

import {
  RUNTIME_ERROR_MARKER,
  TRIPWIRE_READY_MARKER,
} from "../../src/services/runtimeErrors";

const ADB = process.env["ADB_BIN"] ?? "adb";
const APP_ID = "com.ledger.dmk.samplern";
const OUT_DIR = path.join(__dirname, "..", "out");
// Lets adb deliver the last lines before it's stopped.
const STOP_DELAY_MS = 500;

// A native crash or an ANR leaves no runtime error marker, and none at all when
// it happens before the tripwire is installed.
const nativeFailures = (lines: string[]) =>
  lines.filter(
    (line, index) =>
      line.includes(`ANR in ${APP_ID}`) ||
      (line.includes("FATAL EXCEPTION") &&
        lines.slice(index + 1, index + 4).some(next => next.includes(APP_ID))),
  );

let currentLog: string | undefined;

/** The app's last log lines of the running capture, to explain a failure. */
export const logcatTail = async (count = 30): Promise<string> => {
  if (!currentLog) return "";
  try {
    const lines = (await readFile(currentLog, "utf8")).split("\n");
    return lines
      .filter(line => /samplern|ReactNativeJS|AndroidRuntime|E2E_/.test(line))
      .slice(-count)
      .join("\n");
  } catch {
    return "";
  }
};

const adb = async (...args: string[]) =>
  (
    await promisify(execFile)(ADB, args, {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    })
  ).stdout;

/**
 * Saves the device log to `e2e/out/<name>.logcat.txt` from now until the
 * returned function is called, which returns the runtime errors the app
 * reported and whether its tripwire was installed. The log is streamed: the
 * device only keeps the last two minutes or so, and a case runs for longer.
 */
export const startLogcat = async (name: string) => {
  await adb("logcat", "-c");
  await mkdir(OUT_DIR, { recursive: true });
  const file = path.join(
    OUT_DIR,
    `${name.replace(/[^\w.-]+/g, "_")}.logcat.txt`,
  );
  currentLog = file;
  const out = createWriteStream(file);
  const closed = new Promise<void>(resolve => out.on("close", resolve));
  const logcat = spawn(ADB, ["logcat", "-v", "time"], {
    stdio: ["ignore", "pipe", "ignore"],
  });
  logcat.stdout.pipe(out);

  return async (): Promise<{ errors: string[]; tripwireReady: boolean }> => {
    await new Promise(resolve => setTimeout(resolve, STOP_DELAY_MS));
    logcat.kill();
    await closed;
    currentLog = undefined;
    const lines = (await readFile(file, "utf8")).split("\n");
    return {
      errors: [
        ...lines.filter(line => line.includes(RUNTIME_ERROR_MARKER)),
        ...nativeFailures(lines),
      ],
      tripwireReady: lines.some(line => line.includes(TRIPWIRE_READY_MARKER)),
    };
  };
};
