import {
  type ContextModule,
  type ContextModuleChainID,
} from "@ledgerhq/context-module";
import {
  DeviceActionStatus,
  type DeviceManagementKit,
  type ExecuteDeviceActionReturnType,
  hexaStringToBuffer,
} from "@ledgerhq/device-management-kit";
import { catchError, from, map, of } from "rxjs";

export type FieldValue = string | number | boolean;
export type MethodValues = Record<string, FieldValue>;
export type MethodResult = ExecuteDeviceActionReturnType<
  unknown,
  unknown,
  unknown
>;

/** One kit method, run from a form built from its initial values. */
export type SignerMethod<Values extends MethodValues = MethodValues> = {
  title: string;
  description: string;
  initialValues: Values;
  run(values: Values): MethodResult;
};

export type KitContext = {
  dmk: DeviceManagementKit;
  sessionId: string;
  originToken: string | undefined;
  /** A context module for `chain`, the same for every kit. */
  contextModule: (chain: ContextModuleChainID) => ContextModule;
};

export type SignerKit = {
  /** The desktop sample's title, e.g. "Ethereum". */
  title: string;
  /** Builds the kit and returns its methods. */
  build: (context: KitContext) => SignerMethod[];
};

export const method = <Values extends MethodValues>(
  definition: SignerMethod<Values>,
): SignerMethod => definition as unknown as SignerMethod;

export const hexToBytes = (hex: string, field: string): Uint8Array => {
  const bytes = hexaStringToBuffer(hex);
  if (bytes === null) throw new Error(`${field} is not hexadecimal`);
  return bytes;
};

/** A method that isn't a device action, shown like one. */
export const fromPromise = (run: () => Promise<unknown>): MethodResult => ({
  observable: from(run()).pipe(
    map(output => ({ status: DeviceActionStatus.Completed, output }) as const),
    catchError((error: unknown) =>
      of({ status: DeviceActionStatus.Error, error } as const),
    ),
  ),
  cancel: () => undefined,
});
