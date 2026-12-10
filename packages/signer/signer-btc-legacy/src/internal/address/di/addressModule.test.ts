import { Container } from "inversify";

import { addressTypes } from "@internal/address/di/addressTypes";
import { GetAddressUseCase } from "@internal/address/use-case/GetAddressUseCase";
import { GetExtendedPublicKeyUseCase } from "@internal/address/use-case/GetExtendedPublicKeyUseCase";
import { appBinderTypes } from "@internal/app-binder/di/appBinderTypes";

import { addressModuleFactory } from "./addressModule";

describe("addressModuleFactory", () => {
  let container: Container;

  beforeEach(() => {
    container = new Container();
    container.bind(appBinderTypes.AppBinding).toConstantValue({});
    container.loadSync(addressModuleFactory());
  });

  it("should bind the GetAddressUseCase", () => {
    expect(container.get(addressTypes.GetAddressUseCase)).toBeInstanceOf(
      GetAddressUseCase,
    );
  });

  it("should bind the GetExtendedPublicKeyUseCase", () => {
    expect(
      container.get(addressTypes.GetExtendedPublicKeyUseCase),
    ).toBeInstanceOf(GetExtendedPublicKeyUseCase);
  });
});
