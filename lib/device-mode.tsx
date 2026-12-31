import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Platform } from "react-native";

import {
  DEVICE_MODE_STORAGE_KEY,
  parseStoredDeviceMode,
  type DeviceMode,
} from "@/shared/device-mode";

type DeviceModeContextValue = {
  mode: DeviceMode | null;
  ready: boolean;
  selectMode: (mode: DeviceMode) => void;
  resetMode: () => void;
};

const DeviceModeContext = createContext<DeviceModeContextValue | null>(null);

export function DeviceModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<DeviceMode | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const platform = Platform.OS === "web" ? "web" : "native";

    void AsyncStorage.getItem(DEVICE_MODE_STORAGE_KEY)
      .then((stored) => {
        if (!active) return;
        const restored = parseStoredDeviceMode(stored, platform);
        setMode(restored);
        if (stored !== null && restored === null) {
          void AsyncStorage.removeItem(DEVICE_MODE_STORAGE_KEY).catch(() => undefined);
        }
      })
      .catch(() => {
        if (active) setMode(null);
      })
      .finally(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const selectMode = useCallback((nextMode: DeviceMode) => {
    if (nextMode === "computer" && Platform.OS !== "web") return;
    setMode(nextMode);
    void AsyncStorage.setItem(DEVICE_MODE_STORAGE_KEY, nextMode).catch(() => undefined);
  }, []);

  const resetMode = useCallback(() => {
    setMode(null);
    void AsyncStorage.removeItem(DEVICE_MODE_STORAGE_KEY).catch(() => undefined);
  }, []);

  const value = useMemo(
    () => ({ mode, ready, selectMode, resetMode }),
    [mode, ready, selectMode, resetMode],
  );

  return <DeviceModeContext.Provider value={value}>{children}</DeviceModeContext.Provider>;
}

export function useDeviceMode(): DeviceModeContextValue {
  const value = useContext(DeviceModeContext);
  if (!value) throw new Error("useDeviceMode must be used within DeviceModeProvider");
  return value;
}
