import { describe, expect, it } from "vitest";

import {
  getDeviceModeMaxWidth,
  parseStoredDeviceMode,
} from "../shared/device-mode";

describe("device mode preference", () => {
  it("restores a mobile preference on web and native platforms", () => {
    expect(parseStoredDeviceMode("mobile", "web")).toBe("mobile");
    expect(parseStoredDeviceMode("mobile", "native")).toBe("mobile");
  });

  it("restores the computer preference only in the web preview", () => {
    expect(parseStoredDeviceMode("computer", "web")).toBe("computer");
    expect(parseStoredDeviceMode("computer", "native")).toBeNull();
  });

  it("opens the chooser for first runs and unknown stored values", () => {
    expect(parseStoredDeviceMode(null, "web")).toBeNull();
    expect(parseStoredDeviceMode("tablet", "native")).toBeNull();
  });

  it("uses a compact width for mobile and a wider limit for computer mode", () => {
    expect(getDeviceModeMaxWidth("mobile")).toBe(460);
    expect(getDeviceModeMaxWidth("computer")).toBe(1120);
    expect(getDeviceModeMaxWidth(null)).toBe(460);
  });
});
