import React from "react";
import { useDismissSheetOnBack } from "_hooks/useDismissSheetOnBack";
import {
  BottomSheet,
  BottomSheetHeader,
  BottomSheetScrollView,
  Box,
  Button,
  Spinner,
  Text,
  type useBottomSheetRef,
} from "@ledgerhq/lumen-ui-rnative";

export type TryItSheetRef = ReturnType<typeof useBottomSheetRef>;

type Props = {
  /** Opens the sheet with `present()`. */
  sheetRef: TryItSheetRef;
  onDismiss: () => void;
  title?: string;
  description?: string;
  sendLabel: string;
  onSend: () => void;
  isLoading: boolean;
  /** Shows while it loads, as the mock server device screen. */
  loadingContent?: React.ReactNode;
  /** The form, hidden while it loads. */
  children?: React.ReactNode;
  output: string;
};

/** Sends a command or a device action, and shows its output. The header closes it. */
export const TryItSheet: React.FC<Props> = ({
  sheetRef,
  onDismiss,
  title,
  description,
  sendLabel,
  onSend,
  isLoading,
  loadingContent,
  children,
  output,
}) => {
  const { onChange } = useDismissSheetOnBack(sheetRef);

  return (
    <BottomSheet
      ref={sheetRef}
      snapPoints="fullWithOffset"
      onChange={onChange}
      onDismiss={onDismiss}>
      <BottomSheetScrollView
        keyboardShouldPersistTaps="handled"
        lx={{ paddingBottom: "s24" }}>
        <BottomSheetHeader sticky title={title} description={description} />
        <Box lx={{ rowGap: "s16" }}>
          {isLoading ? (
            <>
              <Spinner lx={{ alignSelf: "center" }} />
              {loadingContent}
            </>
          ) : (
            children
          )}
          <Button
            appearance="accent"
            isFull
            disabled={isLoading}
            onPress={onSend}>
            {sendLabel}
          </Button>
          {output !== "" && (
            <Text
              testID="box_device-commands-responses"
              typography="body3"
              lx={{ color: "base" }}
              selectable>
              {output}
            </Text>
          )}
        </Box>
      </BottomSheetScrollView>
    </BottomSheet>
  );
};
