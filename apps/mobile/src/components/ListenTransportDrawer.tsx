import React, { useMemo } from "react";
import { useDismissSheetOnBack } from "_hooks/useDismissSheetOnBack";
import { type DmkTransportOption } from "_providers/dmkProvider.tsx";
import { type TransportIdentifier } from "@ledgerhq/device-management-kit";
import {
  BottomSheet,
  BottomSheetHeader,
  BottomSheetView,
  SelectList,
  SelectListContent,
  SelectListItem,
  SelectListItemContent,
  SelectListItemDescription,
  SelectListItemText,
  type useBottomSheetRef,
} from "@ledgerhq/lumen-ui-rnative";

/** The value for no transport argument: the DMK then listens on all of them. */
const ALL_TRANSPORTS = "ALL_TRANSPORTS";

type Props = {
  /** Opens the sheet with `present()`. */
  sheetRef: ReturnType<typeof useBottomSheetRef>;
  options: DmkTransportOption[];
  /** The transport passed to `listenToAvailableDevices`: all when unset. */
  selected: TransportIdentifier | undefined;
  onSelect: (transport: TransportIdentifier | undefined) => void;
};

/**
 * Which transport `listenToAvailableDevices` gets. Without one, the DMK merges
 * every transport, and the merged listening only ends once all of them end.
 */
export const ListenTransportDrawer: React.FC<Props> = ({
  sheetRef,
  options,
  selected,
  onSelect,
}) => {
  const items = useMemo(
    () => [
      {
        value: ALL_TRANSPORTS,
        label: "All transports",
        description: "No argument",
      },
      ...options.map(({ transport, label }) => ({
        value: transport,
        label,
        description: transport,
      })),
    ],
    [options],
  );
  const { onChange } = useDismissSheetOnBack(sheetRef);

  return (
    <BottomSheet
      ref={sheetRef}
      enableDynamicSizing
      snapPoints={null}
      onChange={onChange}>
      <BottomSheetView>
        <BottomSheetHeader
          title="Listen on"
          description="The transport passed to listenToAvailableDevices."
        />
        <SelectList
          items={items}
          value={selected ?? ALL_TRANSPORTS}
          onValueChange={value => {
            if (value === null) return;
            onSelect(value === ALL_TRANSPORTS ? undefined : value);
            sheetRef.current?.dismiss();
          }}>
          <SelectListContent
            lx={{ marginBottom: "s24" }}
            renderItem={item => (
              <SelectListItem value={item.value}>
                <SelectListItemContent>
                  <SelectListItemText>{item.label}</SelectListItemText>
                  <SelectListItemDescription>
                    {item.description}
                  </SelectListItemDescription>
                </SelectListItemContent>
              </SelectListItem>
            )}
          />
        </SelectList>
      </BottomSheetView>
    </BottomSheet>
  );
};
