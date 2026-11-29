import { describe, expect, it } from "vitest";
import { getInstallMode, type InstallEnvironment } from "./platform";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
const ANDROID =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

const env = (over: Partial<InstallEnvironment>): InstallEnvironment => ({
  userAgent: ANDROID,
  maxTouchPoints: 5,
  standalone: false,
  promptAvailable: false,
  ...over,
});

describe("getInstallMode", () => {
  it("uses the browser dialog when the browser offers it", () => {
    expect(getInstallMode(env({ promptAvailable: true }))).toBe("prompt");
  });

  it("offers nothing on Android until the browser offers its dialog", () => {
    expect(getInstallMode(env({}))).toBe("none");
  });

  it("explains the share menu on an iPhone", () => {
    expect(getInstallMode(env({ userAgent: IPHONE }))).toBe("ios");
  });

  it("treats an iPad that says it is a Mac as iOS", () => {
    expect(getInstallMode(env({ userAgent: MAC, maxTouchPoints: 5 }))).toBe("ios");
  });

  it("offers nothing on a real Mac without the browser dialog", () => {
    expect(getInstallMode(env({ userAgent: MAC, maxTouchPoints: 0 }))).toBe("none");
  });

  it("offers nothing inside the browser of another app on iOS", () => {
    expect(getInstallMode(env({ userAgent: `${IPHONE} Instagram 300.0` }))).toBe("none");
  });

  it("offers nothing once it is running as an installed app", () => {
    expect(getInstallMode(env({ userAgent: IPHONE, standalone: true }))).toBe("none");
    expect(getInstallMode(env({ promptAvailable: true, standalone: true }))).toBe("none");
  });
});
