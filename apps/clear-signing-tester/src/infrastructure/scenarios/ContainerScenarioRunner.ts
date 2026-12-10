import {
  BITCOIN_CASH_PROFILE,
  BITCOIN_GOLD_PROFILE,
  type BtcLegacyErrorCodes,
  DASH_PROFILE,
  DIGIBYTE_PROFILE,
  DOGECOIN_PROFILE,
  HORIZEN_PROFILE,
  KOMODO_PROFILE,
  type LegacyCoinProfile,
  LITECOIN_PROFILE,
} from "@ledgerhq/device-signer-kit-bitcoin-legacy";
import { type Container } from "inversify";

import { type TestBatchContactFromFileUseCase } from "@root/src/application/usecases/TestBatchContactFromFileUseCase";
import { type TestBatchSafeAddressFromFileUseCase } from "@root/src/application/usecases/TestBatchSafeAddressFromFileUseCase";
import { type TestBatchTransactionFromFileUseCase } from "@root/src/application/usecases/TestBatchTransactionFromFileUseCase";
import { type TestBatchTypedDataFromFileUseCase } from "@root/src/application/usecases/TestBatchTypedDataFromFileUseCase";
import { type TestSolanaProgramUseCase } from "@root/src/application/usecases/TestSolanaProgramUseCase";
import { pinnedVersions } from "@root/src/cli/pinnedVersions";
import { makeBtcLegacyContainer } from "@root/src/di/btcLegacyContainer";
import { makeEthereumContainer } from "@root/src/di/ethereumContainer";
import { type ClearSigningTesterConfig } from "@root/src/di/modules/configModuleFactory";
import { makeSolanaContainer } from "@root/src/di/solanaContainer";
import { makeTronContainer } from "@root/src/di/tronContainer";
import { TYPES } from "@root/src/di/types";
import {
  CAL_URL,
  type CalBranch,
  type CalMode,
} from "@root/src/domain/models/config/CalConfig";
import {
  type CliLogLevel,
  type LoggerConfig,
} from "@root/src/domain/models/config/LoggerConfig";
import { type SignerConfig } from "@root/src/domain/models/config/SignerConfig";
import {
  type BtcLegacyCoinApp,
  type ScenarioCoinApp,
  type ScenarioRun,
} from "@root/src/domain/models/Scenario";
import { type ScenarioOutcome } from "@root/src/domain/models/ScenarioOutcome";
import {
  SOLANA_SUPPORTED_PROGRAMS,
  type SolanaProgramName,
} from "@root/src/domain/models/SolanaProgramMap";
import { type ScenarioRunner } from "@root/src/domain/services/ScenarioRunner";
import { type ServiceController } from "@root/src/domain/services/ServiceController";
import { type BatchTestResult } from "@root/src/domain/utils/ResultFormatter";
import {
  readAddressBookFile,
  readTronAddressBookFile,
} from "@root/src/infrastructure/repositories/readAddressBookFile";
import { CalInterceptorService } from "@root/src/infrastructure/services/CalInterceptorService";

/** Settings that belong to the run as a whole, not to any one scenario. */
export type ScenarioRuntime = {
  readonly ethDerivationPath: string;
  readonly solanaDerivationPath: string;
  readonly tronDerivationPath: string;
  readonly logLevel: CliLogLevel;
  readonly fileLogLevel?: CliLogLevel;
  /** Directory for per-scenario log files; each scenario gets its own. */
  readonly logDir?: string;
  readonly screenshotPath?: string;
  readonly speculinhoUrl?: string;
  readonly speculosHttpTimeoutMs?: number;
  readonly solanaRpcUrl?: string;
  readonly scanLimit?: number;
  readonly samplesPerInstruction?: number;
  readonly originToken: string;
  /**
   * A funded wallet's mnemonic, for the scenarios whose transactions the live
   * Transaction Check backend simulates.
   */
  readonly speculosSeed?: string;
  /**
   * CAL mode. In test mode the interceptor serves certificates signed by
   * Speculos's test root, so the run must not verify against the production
   * PKI root.
   */
  readonly calMode: CalMode;
  /**
   * CAL branch every request carrying a `ref` reads. Run-wide: every
   * scenario's interceptor and CAL client read the same branch.
   */
  readonly calBranch: CalBranch;
  /**
   * Overrides the default_versions.json pin for a one-off run. A scenario
   * carrying its own pin keeps it.
   */
  readonly osVersion?: string;
  readonly ethAppVersion?: string;
  readonly solanaAppVersion?: string;
  readonly tronAppVersion?: string;
  /** ERC7730 descriptors to serve instead of the CAL ones. */
  readonly erc7730Files?: readonly string[];
};

const NO_COUNTS = {
  clearSigned: 0,
  partiallyClearSigned: 0,
  blindSigned: 0,
  error: 0,
} as const;

/**
 * Everything that differs between coin apps; the rest of a run is shared.
 *
 * Held as a record so adding a coin app is one entry rather than another branch
 * in each of the four places a run has to know which chain it is on.
 */
type CoinAppSlice = {
  readonly makeContainer: (args: {
    config: ClearSigningTesterConfig;
    logger: LoggerConfig;
  }) => Container;
  /** Batch use case for `signTransaction`; each chain reads its own fixtures. */
  readonly transactionUseCase: symbol;
  readonly derivationPath: (runtime: ScenarioRuntime) => string;
  /** The `--app-*-version` flag, which outranks the pin but not a scenario's own. */
  readonly appVersionOverride: (runtime: ScenarioRuntime) => string | undefined;
  /** Absent on a chain whose signer takes no address book. */
  readonly readAddressBook?: (path: string) => Partial<SignerConfig>;
};

/**
 * Every legacy Bitcoin coin app runs the same way, through its own profile.
 * Each case names its inputs' paths, so there is no run-wide derivation path,
 * and no `--app-*-version` flag: a one-off version goes in the scenario file.
 */
const btcLegacySlice = (
  profile: LegacyCoinProfile<BtcLegacyErrorCodes>,
): CoinAppSlice => ({
  makeContainer: (args) => makeBtcLegacyContainer({ ...args, profile }),
  transactionUseCase: TYPES.TestBatchBtcLegacyTransactionFromFileUseCase,
  derivationPath: () => "",
  appVersionOverride: () => undefined,
});

const BTC_LEGACY_PROFILES: Record<
  BtcLegacyCoinApp,
  LegacyCoinProfile<BtcLegacyErrorCodes>
> = {
  Litecoin: LITECOIN_PROFILE,
  Dogecoin: DOGECOIN_PROFILE,
  "Bitcoin Cash": BITCOIN_CASH_PROFILE,
  "Bitcoin Gold": BITCOIN_GOLD_PROFILE,
  Horizen: HORIZEN_PROFILE,
  Komodo: KOMODO_PROFILE,
  Dash: DASH_PROFILE,
  Digibyte: DIGIBYTE_PROFILE,
};

const COIN_APP_SLICES: Record<ScenarioCoinApp, CoinAppSlice> = {
  Ethereum: {
    makeContainer: makeEthereumContainer,
    transactionUseCase: TYPES.TestBatchTransactionFromFileUseCase,
    derivationPath: (runtime) => runtime.ethDerivationPath,
    appVersionOverride: (runtime) => runtime.ethAppVersion,
    readAddressBook: (path) => ({ addressBook: readAddressBookFile(path) }),
  },
  Solana: {
    makeContainer: makeSolanaContainer,
    transactionUseCase: TYPES.TestBatchSolanaTransactionFromFileUseCase,
    derivationPath: (runtime) => runtime.solanaDerivationPath,
    appVersionOverride: (runtime) => runtime.solanaAppVersion,
  },
  Tron: {
    makeContainer: makeTronContainer,
    transactionUseCase: TYPES.TestBatchTronTransactionFromFileUseCase,
    derivationPath: (runtime) => runtime.tronDerivationPath,
    appVersionOverride: (runtime) => runtime.tronAppVersion,
    readAddressBook: (path) => ({
      tronAddressBook: readTronAddressBookFile(path),
    }),
  },
  ...(Object.fromEntries(
    Object.entries(BTC_LEGACY_PROFILES).map(([coinApp, profile]) => [
      coinApp,
      btcLegacySlice(profile),
    ]),
  ) as Record<BtcLegacyCoinApp, CoinAppSlice>),
};

function readAddressBook(
  slice: CoinAppSlice,
  coinApp: ScenarioCoinApp,
  path: string,
): Partial<SignerConfig> {
  if (!slice.readAddressBook) {
    throw new Error(`${coinApp} scenarios cannot name an address book`);
  }
  return slice.readAddressBook(path);
}

/**
 * Runs a scenario in its own container, so it gets its own emulator.
 *
 * A container per run is what makes scenarios parallelisable: every service is
 * singleton-scoped within a container, and the Speculinho config carries the
 * pod URL, so sharing one container would mean sharing one device.
 */
export class ContainerScenarioRunner implements ScenarioRunner {
  /**
   * Emulators currently held, so an interrupted run can hand them back.
   *
   * A pod outlives the process that acquired it — Speculinho keeps it `ready`
   * until someone posts /release — so a run killed mid-flight strands one pod
   * per worker unless they are released explicitly.
   */
  private readonly active = new Set<ServiceController>();
  private cancelled = false;

  constructor(private readonly runtime: ScenarioRuntime) {}

  /**
   * Release every emulator still held and refuse to acquire any more.
   *
   * Safe to call while runs are in flight: each `run` releases its own pod in
   * its `finally`, and releasing twice is a no-op.
   */
  async releaseAll(): Promise<number> {
    this.cancelled = true;
    const held = [...this.active];
    this.active.clear();
    await Promise.all(held.map((s) => s.stop().catch(() => undefined)));
    return held.length;
  }

  async run(run: ScenarioRun): Promise<ScenarioOutcome> {
    const startedAt = Date.now();
    if (this.cancelled) {
      return {
        run,
        counts: NO_COUNTS,
        failures: 1,
        failedCases: [],
        durationMs: 0,
        errorMessage: "cancelled before it started",
      };
    }

    const container = this.buildContainer(run);
    const services = container.get<ServiceController>(
      TYPES.MainServiceController,
    );
    this.active.add(services);
    // It patches this thread's fetch, so each run sets up its own.
    const interceptor =
      this.runtime.calMode === "test" ? new CalInterceptorService() : undefined;

    try {
      await interceptor?.start(this.runtime.erc7730Files ?? []);
      await services.start();
      const result = await this.dispatch(container, run);
      return {
        run,
        counts: result.counts,
        failures: result.exitCode,
        failedCases: result.failedCases,
        durationMs: Date.now() - startedAt,
      };
    } catch (error) {
      return {
        run,
        counts: NO_COUNTS,
        // A scenario that never ran counts as one failure, not zero, so a
        // missing pod cannot make a run look green.
        failures: 1,
        failedCases: [],
        durationMs: Date.now() - startedAt,
        errorMessage: error instanceof Error ? error.message : String(error),
      };
    } finally {
      this.active.delete(services);
      await services.stop().catch(() => undefined);
      interceptor?.stop();
    }
  }

  private buildContainer({ scenario, device, slice }: ScenarioRun): Container {
    const pins = pinnedVersions(scenario.coinApp, device);
    const coinApp = COIN_APP_SLICES[scenario.coinApp];
    const options = scenario.options ?? {};

    const config: ClearSigningTesterConfig = {
      speculinho: {
        device,
        // Named for every chain, since a scenario's coin app is exactly the app
        // name Speculinho and coin-apps use.
        appName: scenario.coinApp,
        // A scenario that pins itself does so because the feature exists in no
        // other build, so its pin outranks a blanket --os-version meant for the
        // default. Otherwise a mixed run would drag it onto a build that
        // answers 6e00 to the very APDU it tests.
        osVersion:
          (typeof scenario.osVersion === "string"
            ? scenario.osVersion
            : scenario.osVersion?.[device]) ??
          this.runtime.osVersion ??
          pins.osVersion,
        appVersion:
          scenario.appVersion ??
          coinApp.appVersionOverride(this.runtime) ??
          pins.appVersion,
        screenshotPath: this.runtime.screenshotPath,
        speculinhoUrl: this.runtime.speculinhoUrl,
        speculosHttpTimeoutMs: this.runtime.speculosHttpTimeoutMs,
        // Only the Transaction Check scenarios need a funded wallet. The others
        // keep the default seed: their expected texts carry its addresses, so
        // moving every scenario to the funded seed would break them.
        ...(options.transactionCheckEnabled
          ? { seed: this.runtime.speculosSeed }
          : {}),
      },
      signer: {
        originToken: options.skipOriginToken ? "" : this.runtime.originToken,
        blindSigningEnabled: options.blindSigningEnabled ?? false,
        transactionCheckEnabled: options.transactionCheckEnabled ?? false,
        // withAddressBook() is build-time, so the book belongs to the signer
        // rather than to the batch that runs against it.
        ...(options.addressBook
          ? readAddressBook(coinApp, scenario.coinApp, options.addressBook)
          : {}),
      },
      cal: {
        url: CAL_URL,
        mode: this.runtime.calMode,
        branch: this.runtime.calBranch,
      },
      ...(this.runtime.solanaRpcUrl
        ? { solanaRpc: { url: this.runtime.solanaRpcUrl } }
        : {}),
    };

    const logger = {
      cli: { level: this.runtime.logLevel },
      ...(this.runtime.logDir
        ? {
            file: {
              level: this.runtime.fileLogLevel ?? this.runtime.logLevel,
              // One file per case, not per scenario: split cases run at the
              // same time, so a shared path interleaves them into a log that
              // cannot be read back for any single case.
              filePath:
                `${this.runtime.logDir}/${scenario.name.replace(/[:/ ]/g, "-")}-${device}` +
                `${slice ? `-case${slice.index}` : ""}.log`,
            },
          }
        : {}),
    };

    return coinApp.makeContainer({ config, logger });
  }

  private dispatch(
    container: Container,
    { scenario, slice }: ScenarioRun,
  ): Promise<BatchTestResult> {
    const { action, fixture, program, options } = scenario;
    const coinApp = COIN_APP_SLICES[scenario.coinApp];

    switch (action) {
      case "signTransaction":
        return container
          .get<TestBatchTransactionFromFileUseCase>(coinApp.transactionUseCase)
          .execute(fixture!, {
            defaultDerivationPath: coinApp.derivationPath(this.runtime),
            slice,
          });
      case "signTypedData":
        return container
          .get<TestBatchTypedDataFromFileUseCase>(
            TYPES.TestBatchTypedDataFromFileUseCase,
          )
          .execute(fixture!, {
            defaultDerivationPath: this.runtime.ethDerivationPath,
            slice,
          });
      case "registerContact":
        return container
          .get<TestBatchContactFromFileUseCase>(
            TYPES.TestBatchContactFromFileUseCase,
          )
          .execute(fixture!);
      case "verifySafeAddress":
        return container
          .get<TestBatchSafeAddressFromFileUseCase>(
            TYPES.TestBatchSafeAddressFromFileUseCase,
          )
          .execute(fixture!, slice);
      case "solanaProgram":
        return container
          .get<TestSolanaProgramUseCase>(TYPES.TestSolanaProgramUseCase)
          .execute({
            programId: SOLANA_SUPPORTED_PROGRAMS[program as SolanaProgramName],
            programName: program!,
            derivationPath: this.runtime.solanaDerivationPath,
            scanLimit: this.runtime.scanLimit,
            samplesPerInstruction: this.runtime.samplesPerInstruction,
            distill: options?.distill,
          });
    }
  }
}
