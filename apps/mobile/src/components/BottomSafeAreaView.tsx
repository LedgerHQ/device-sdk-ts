import React from "react";
import { type ViewProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/**
 * Keeps a stack screen's content above the home indicator. The navigation
 * header already handles the top edge.
 */
export const BottomSafeAreaView: React.FC<ViewProps> = props => (
  <SafeAreaView edges={["bottom"]} {...props} />
);
