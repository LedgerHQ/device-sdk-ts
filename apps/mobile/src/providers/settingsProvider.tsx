import React, {
  createContext,
  type PropsWithChildren,
  useContext,
  useState,
} from "react";

type SettingsContextType = {
  /** Whether new sessions poll the device state. */
  isPolling: boolean;
  setIsPolling: (isPolling: boolean) => void;
  /** Whether the device screen opens when a connection succeeds. */
  isOpeningConnectedDevice: boolean;
  setIsOpeningConnectedDevice: (isOpeningConnectedDevice: boolean) => void;
};

const SettingsContext = createContext<SettingsContextType | null>(null);

export const SettingsProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const [isPolling, setIsPolling] = useState(true);
  const [isOpeningConnectedDevice, setIsOpeningConnectedDevice] =
    useState(true);
  return (
    <SettingsContext.Provider
      value={{
        isPolling,
        setIsPolling,
        isOpeningConnectedDevice,
        setIsOpeningConnectedDevice,
      }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = (): SettingsContextType => {
  const settings = useContext(SettingsContext);
  if (settings === null) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return settings;
};
