export type DeviceMode = "mobile" | "computer";
export type DevicePlatform = "web" | "native";

export const DEVICE_MODE_STORAGE_KEY = "noorbox.device-mode.v1";

export function parseStoredDeviceMode(value: string | null, platform: DevicePlatform): DeviceMode | null {
  if (value === "mobile") return "mobile";
  if (value === "computer" && platform === "web") return "computer";
  return null;
}

export function getDeviceModeMaxWidth(mode: DeviceMode | null): number {
  return mode === "computer" ? 1120 : 460;
}
