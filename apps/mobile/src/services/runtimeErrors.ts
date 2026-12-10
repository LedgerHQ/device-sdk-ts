import {
  type LoggerSubscriberService,
  type LogParams,
} from "@ledgerhq/device-management-kit";

/** Prefix of the logcat lines the e2e tests fail on. */
export const RUNTIME_ERROR_MARKER = "E2E_RUNTIME_ERROR";

/** Printed once the tripwire is installed: a test fails without it. */
export const TRIPWIRE_READY_MARKER = "E2E_TRIPWIRE_READY";

// What Hermes throws when the code uses an API it lacks, e.g. a global Buffer.
const RUNTIME_ERROR_PATTERN =
  /\b(?:ReferenceError|TypeError)\b|is not a function|is not a constructor|is not iterable|is not defined|Cannot read propert|Property '[^']+' doesn't exist|not implemented/;

const MAX_DATA_DEPTH = 3;

type RejectionTracker = {
  enablePromiseRejectionTracker?: (options: {
    allRejections: boolean;
    onUnhandled: (id: number, rejection: unknown) => void;
  }) => void;
};

const describe = (value: unknown): string => {
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
};

export const reportRuntimeError = (source: string, error: unknown): void => {
  console.error(`${RUNTIME_ERROR_MARKER} ${source} ${describe(error)}`);
};

const collectTexts = (value: unknown, depth: number, texts: string[]) => {
  if (depth > MAX_DATA_DEPTH || value === null || value === undefined) return;
  if (typeof value === "string") {
    texts.push(value);
    return;
  }
  if (typeof value !== "object" || ArrayBuffer.isView(value)) return;
  if (value instanceof Error) texts.push(describe(value));
  for (const child of Object.values(value)) {
    collectTexts(child, depth + 1, texts);
  }
};

/** Reports the runtime errors the SDK only logs, such as a caught TypeError. */
export class RuntimeErrorLogger implements LoggerSubscriberService {
  log(...[, message, options]: LogParams): void {
    const texts = [message];
    collectTexts(options.data, 0, texts);
    const error = texts.find(text => RUNTIME_ERROR_PATTERN.test(text));
    if (error !== undefined)
      reportRuntimeError(`sdk-log[${options.tag}]`, error);
  }
}

/**
 * Reports uncaught errors and unhandled promise rejections. A release build
 * doesn't track rejections: React Native enables that in development only.
 */
export const installRuntimeErrorTripwire = (): void => {
  const previousHandler = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((error, isFatal) => {
    reportRuntimeError(isFatal ? "uncaught-fatal" : "uncaught", error);
    previousHandler(error, isFatal);
  });

  if (!__DEV__) {
    const hermes = (globalThis as { HermesInternal?: RejectionTracker | null })
      .HermesInternal;
    if (!hermes?.enablePromiseRejectionTracker) {
      console.warn("Runtime error tripwire: no promise rejection tracker");
      return;
    }
    hermes.enablePromiseRejectionTracker({
      allRejections: true,
      onUnhandled: (_id, rejection) =>
        reportRuntimeError("unhandled-rejection", rejection),
    });
  }
  console.log(TRIPWIRE_READY_MARKER);
};
