import {
  type ContextModule,
  ContextModuleBuilder,
  type ContextModuleChainID,
  type SignReporter,
} from "@ledgerhq/context-module";
import { type DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { Right } from "purify-ts";

// The default reporter posts to production: e2e runs must not.
const noopSignReporter: SignReporter = {
  report: () => Promise.resolve(Right(undefined)),
};

export const buildContextModule = (
  dmk: DeviceManagementKit,
  chain: ContextModuleChainID,
  originToken: string | undefined,
): ContextModule =>
  new ContextModuleBuilder({
    originToken,
    loggerFactory: tag => dmk.getLoggerFactory()(["ContextModule", tag]),
  })
    .setSignReporter(noopSignReporter)
    .setChain(chain)
    .build();
