import { ContainerModule } from "inversify";

import { RootIdStore } from "@internal/tree/model/RootIdStore";

import { treeTypes } from "./treeTypes";

export const treeModuleFactory = (rootId?: string) =>
  new ContainerModule(({ bind }) => {
    bind<RootIdStore>(treeTypes.RootIdStore).toConstantValue(
      new RootIdStore(rootId),
    );
  });
