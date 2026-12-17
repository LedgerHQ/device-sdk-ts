import { type LumenStyleSheetTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { DarkTheme, DefaultTheme } from "@react-navigation/native";

/** React Navigation's colors, from the Lumen theme. */
export const getNavigationTheme = (
  theme: LumenStyleSheetTheme,
  colorScheme: "light" | "dark",
): ReactNavigation.Theme => {
  const base = colorScheme === "dark" ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      primary: theme.colors.text.base,
      background: theme.colors.bg.canvas,
      card: theme.colors.bg.canvas,
      text: theme.colors.text.base,
      border: theme.colors.border.muted,
      notification: theme.colors.bg.error,
    },
  };
};
