import {
  GetDeviceNameCommand,
  type InternalApi,
  isSuccessCommandResult,
} from "@ledgerhq/device-management-kit";
import { type Either, Left, Right } from "purify-ts/Either";

import { GetDeviceNameError } from "@api/device-action/ComputeDeviceContext/ComputeDeviceContextDeviceActionErrors";

type GetDeviceNameHandlerResponse = Promise<Either<GetDeviceNameError, string>>;

type GetDeviceNameHandler = () => GetDeviceNameHandlerResponse;

export const getDeviceName =
  (internalApi: InternalApi): GetDeviceNameHandler =>
  async (): GetDeviceNameHandlerResponse => {
    const result = await internalApi.sendCommand(new GetDeviceNameCommand());

    if (!isSuccessCommandResult(result)) {
      return Left(new GetDeviceNameError(result.error));
    }

    return Right(result.data.name);
  };
