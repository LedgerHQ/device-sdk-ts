import { type Container } from "inversify";

import { type AcceptMembershipRequestDAInput } from "@api/app-binder/AcceptMembershipRequestDeviceActionTypes";
import { type AddMembersDAInput } from "@api/app-binder/AddMembersDeviceActionTypes";
import { type CloseStreamDAInput } from "@api/app-binder/CloseStreamDeviceActionTypes";
import { type GetMembersDAInput } from "@api/app-binder/GetMembersDeviceActionTypes";
import { type RemoveMembersDAInput } from "@api/app-binder/RemoveMembersDeviceActionTypes";
import { type RequestMembershipDAInput } from "@api/app-binder/RequestMembershipDeviceActionTypes";
import { type LedgerKeyringProtocolV2 } from "@api/LedgerKeyringProtocolV2";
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

  createTree() {
    return this._container
      .get<UseCase<"createTree">>(useCasesTypes.CreateTreeUseCase)
      .execute();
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

  deleteTree() {
    return this._container
      .get<UseCase<"deleteTree">>(useCasesTypes.DeleteTreeUseCase)
      .execute();
  }

  getMembers(input: GetMembersDAInput) {
    return this._container
      .get<UseCase<"getMembers">>(useCasesTypes.GetMembersUseCase)
      .execute(input);
  }

  requestMembership(input: RequestMembershipDAInput) {
    return this._container
      .get<UseCase<"requestMembership">>(useCasesTypes.RequestMembershipUseCase)
      .execute(input);
  }

  acceptMembershipRequest(input: AcceptMembershipRequestDAInput) {
    return this._container
      .get<
        UseCase<"acceptMembershipRequest">
      >(useCasesTypes.AcceptMembershipRequestUseCase)
      .execute(input);
  }

  getEncryptionKey(input: { streamPath: StreamPath }) {
    return this._container
      .get<UseCase<"getEncryptionKey">>(useCasesTypes.GetEncryptionKeyUseCase)
      .execute(input);
  }
}
