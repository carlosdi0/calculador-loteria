export type InstallMode =
  /** The browser can show its own install dialog when we ask. */
  | "prompt"
  /** iPhone and iPad: no dialog to call, the person adds it from the share menu. */
  | "ios"
  /** Already installed, or a browser that cannot install. */
  | "none";

export interface InstallEnvironment {
  userAgent: string;
  /** iPadOS says it is a Mac; only the touch points tell them apart. */
  maxTouchPoints: number;
  /** True when the page is already running as an installed app. */
  standalone: boolean;
  /** True once the browser has offered its install dialog. */
  promptAvailable: boolean;
}

/** Browsers embedded in other apps on iOS: they have no "add to home screen". */
const EMBEDDED_BROWSER = /FBAN|FBAV|Instagram|Line\/|MicroMessenger/;

export function isIos(userAgent: string, maxTouchPoints: number): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

export function getInstallMode(env: InstallEnvironment): InstallMode {
  if (env.standalone) return "none";
  if (env.promptAvailable) return "prompt";
  if (isIos(env.userAgent, env.maxTouchPoints) && !EMBEDDED_BROWSER.test(env.userAgent)) return "ios";
  return "none";
}
