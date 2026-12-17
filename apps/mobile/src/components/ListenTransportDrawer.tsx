import React from "react";
import { type TransportIdentifier } from "@ledgerhq/device-management-kit";
import { BottomDrawer, SelectableList } from "@ledgerhq/native-ui";

/** The value for no transport argument: the DMK then listens on all of them. */
const ALL_TRANSPORTS = "ALL_TRANSPORTS";

export type ListenTransportOption = {
  transport: TransportIdentifier;
  label: string;
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  options: ListenTransportOption[];
  /** The transport passed to `listenToAvailableDevices`: all when unset. */
  selected: TransportIdentifier | undefined;
  onSelect: (transport: TransportIdentifier | undefined) => void;
};

/**
 * Which transport `listenToAvailableDevices` gets. Without one, the DMK merges
 * every transport, and the merged listening only ends once all of them end.
 */
export const ListenTransportDrawer: React.FC<Props> = ({
  isOpen,
  onClose,
  options,
  selected,
  onSelect,
}) => (
  <BottomDrawer
    isOpen={isOpen}
    onClose={onClose}
    title="Listen on"
    description="The transport passed to listenToAvailableDevices.">
    <SelectableList
      currentValue={selected ?? ALL_TRANSPORTS}
      onChange={(value: string) => {
        onSelect(value === ALL_TRANSPORTS ? undefined : value);
        onClose();
      }}>
      <SelectableList.Element value={ALL_TRANSPORTS}>
        All transports (no argument)
      </SelectableList.Element>
      {options.map(({ transport, label }) => (
        <SelectableList.Element key={transport} value={transport}>
          {`${label} (${transport})`}
        </SelectableList.Element>
      ))}
    </SelectableList>
  </BottomDrawer>
);
