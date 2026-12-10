import {
  type ContextModule,
  ContextModuleBuilder,
  type ContextModuleChainID,
  type SignReporter,
} from "@ledgerhq/context-module";
import { Right } from "purify-ts";

// The default reporter posts to production: e2e runs must not.
const noopSignReporter: SignReporter = {
  report: () => Promise.resolve(Right(undefined)),
};

export const buildContextModule = (
  chain: ContextModuleChainID,
  originToken: string | undefined,
): ContextModule =>
  new ContextModuleBuilder({ originToken })
    .setSignReporter(noopSignReporter)
    .setChain(chain)
    .build();
