import {
  type DeviceManagementKit,
  type DeviceSessionId,
} from "@ledgerhq/device-management-kit";
import { type Container } from "inversify";

import { type GetAddressDAReturnType } from "@api/app-binder/GetAddressDeviceActionTypes";
import { type GetExtendedPublicKeyDAReturnType } from "@api/app-binder/GetExtendedPublicKeyDeviceActionTypes";
import { type SignMessageDAReturnType } from "@api/app-binder/SignMessageDeviceActionTypes";
import { type SignTransactionDAReturnType } from "@api/app-binder/SignTransactionDeviceActionTypes";
import { type AddressOptions } from "@api/model/AddressOptions";
import { type LegacyCreateTransactionArg } from "@api/model/CreateTransactionArg";
import { type ExtendedPublicKeyOptions } from "@api/model/ExtendedPublicKeyOptions";
import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
import { type MessageOptions } from "@api/model/MessageOptions";
import { type TransactionOptions } from "@api/model/TransactionOptions";
import { type SignerBtcLegacy } from "@api/SignerBtcLegacy";
import { addressTypes } from "@internal/address/di/addressTypes";
import { type GetAddressUseCase } from "@internal/address/use-case/GetAddressUseCase";
import { type GetExtendedPublicKeyUseCase } from "@internal/address/use-case/GetExtendedPublicKeyUseCase";
import { makeContainer } from "@internal/di";
import { messageTypes } from "@internal/message/di/messageTypes";
import { type SignMessageUseCase } from "@internal/message/use-case/SignMessageUseCase";
import { transactionTypes } from "@internal/transaction/di/transactionTypes";
import { type SignTransactionUseCase } from "@internal/transaction/use-case/SignTransactionUseCase";

type DefaultSignerBtcLegacyConstructorArgs<ErrorCodes extends string> = {
  dmk: DeviceManagementKit;
  sessionId: DeviceSessionId;
  profile: LegacyCoinProfile<ErrorCodes>;
};

export class DefaultSignerBtcLegacy<ErrorCodes extends string>
  implements SignerBtcLegacy<ErrorCodes>
{
  private readonly _container: Container;

  constructor({
    dmk,
    sessionId,
    profile,
  }: DefaultSignerBtcLegacyConstructorArgs<ErrorCodes>) {
    this._container = makeContainer({ dmk, sessionId, profile });
  }

  getAddress(
    derivationPath: string,
    options?: AddressOptions,
  ): GetAddressDAReturnType<ErrorCodes> {
    return this._container
      .get<GetAddressUseCase<ErrorCodes>>(addressTypes.GetAddressUseCase)
      .execute(derivationPath, options);
  }

  getExtendedPublicKey(
    derivationPath: string,
    options?: ExtendedPublicKeyOptions,
  ): GetExtendedPublicKeyDAReturnType<ErrorCodes> {
    return this._container
      .get<
        GetExtendedPublicKeyUseCase<ErrorCodes>
      >(addressTypes.GetExtendedPublicKeyUseCase)
      .execute(derivationPath, options);
  }

  signTransaction(
    transaction: LegacyCreateTransactionArg,
    options?: TransactionOptions,
  ): SignTransactionDAReturnType<ErrorCodes> {
    return this._container
      .get<
        SignTransactionUseCase<ErrorCodes>
      >(transactionTypes.SignTransactionUseCase)
      .execute(transaction, options);
  }

  signMessage(
    derivationPath: string,
    message: string | Uint8Array,
    options?: MessageOptions,
  ): SignMessageDAReturnType<ErrorCodes> {
    return this._container
      .get<SignMessageUseCase<ErrorCodes>>(messageTypes.SignMessageUseCase)
      .execute(derivationPath, message, options);
  }
}
