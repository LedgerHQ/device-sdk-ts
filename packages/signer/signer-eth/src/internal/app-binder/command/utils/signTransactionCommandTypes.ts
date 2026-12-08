import { type HexaString } from "@ledgerhq/device-management-kit";
import { type Maybe } from "purify-ts";

export type SignTransactionCommandResponse = Maybe<{
  v: number;
  r: HexaString;
  s: HexaString;
}>;
