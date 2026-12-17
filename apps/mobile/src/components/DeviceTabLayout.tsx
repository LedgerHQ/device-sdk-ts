import React from "react";
import { Box } from "@ledgerhq/lumen-ui-rnative";

/**
 * A device tab with a list at the top and a button at the bottom. The device
 * screen keeps its tabs above the home indicator.
 */
export const DeviceTabLayout: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <Box lx={{ flex: 1, padding: "s16", justifyContent: "space-between" }}>
    {children}
  </Box>
);
