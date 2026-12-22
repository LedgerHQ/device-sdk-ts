import { type RefObject, useEffect, useState } from "react";
import { BackHandler } from "react-native";

/**
 * Closes an open bottom sheet with the Android back button, before the screen
 * behind it. Gorhom's sheets, under Lumen's `BottomSheet`, do not handle it.
 *
 * Returns the `onChange` to give to the sheet: it tells when the sheet opens.
 */
export const useDismissSheetOnBack = (
  sheetRef: RefObject<{ dismiss: () => void } | null>,
) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        sheetRef.current?.dismiss();
        return true;
      },
    );
    return () => subscription.remove();
  }, [isOpen, sheetRef]);

  return { onChange: (index: number) => setIsOpen(index >= 0) };
};
