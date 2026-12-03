import { type Container } from "inversify";

import { type AddMembersDAInput } from "@api/app-binder/AddMembersDeviceActionTypes";
import { type CloseStreamDAInput } from "@api/app-binder/CloseStreamDeviceActionTypes";
import { type CreateTrustchainDAInput } from "@api/app-binder/CreateTrustchainDeviceActionTypes";
import { type GetMembersDAInput } from "@api/app-binder/GetMembersDeviceActionTypes";
import { type RemoveMembersDAInput } from "@api/app-binder/RemoveMembersDeviceActionTypes";
import { type LedgerKeyringProtocolV2 } from "@api/LedgerKeyringProtocolV2";
import { type KeyPairs } from "@api/model/EncryptionKey";
import { type StreamPath } from "@api/model/StreamPath";
import { makeContainer, type MakeContainerProps } from "@internal/di";

import { type UseCase, useCasesTypes } from "./use-cases/di/useCasesTypes";

export class DefaultLedgerKeyringProtocolV2 implements LedgerKeyringProtocolV2 {
  private _container: Container;

  constructor(args: MakeContainerProps) {
    this._container = makeContainer(args);
  }

  authenticate() {
    return this._container
      .get<UseCase<"authenticate">>(useCasesTypes.AuthenticateUseCase)
      .execute();
  }

  createTrustchain(input: CreateTrustchainDAInput) {
    return this._container
      .get<UseCase<"createTrustchain">>(useCasesTypes.CreateTrustchainUseCase)
      .execute(input);
  }

  addMembers(input: AddMembersDAInput) {
    return this._container
      .get<UseCase<"addMembers">>(useCasesTypes.AddMembersUseCase)
      .execute(input);
  }

  removeMembers(input: RemoveMembersDAInput) {
    return this._container
      .get<UseCase<"removeMembers">>(useCasesTypes.RemoveMembersUseCase)
      .execute(input);
  }

  closeStream(input: CloseStreamDAInput) {
    return this._container
      .get<UseCase<"closeStream">>(useCasesTypes.CloseStreamUseCase)
      .execute(input);
  }

  deleteTrustchain() {
    return this._container
      .get<UseCase<"deleteTrustchain">>(useCasesTypes.DeleteTrustchainUseCase)
      .execute();
  }

  getMembers(input: GetMembersDAInput) {
    return this._container
      .get<UseCase<"getMembers">>(useCasesTypes.GetMembersUseCase)
      .execute(input);
  }

  getEncryptionKey(input: { keyPairs: KeyPairs; streamPath: StreamPath }) {
    return this._container
      .get<UseCase<"getEncryptionKey">>(useCasesTypes.GetEncryptionKeyUseCase)
      .execute(input);
  }
}
