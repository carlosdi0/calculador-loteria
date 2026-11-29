"use client";

import { useSyncExternalStore } from "react";
import { getInstallMode, type InstallMode } from "@/lib/install/platform";

/** Chrome's install event. It is not in the DOM typings. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISSED_KEY = "ctl.install.dismissed.v1";
const STANDALONE_QUERY = "(display-mode: standalone)";

let offered: BeforeInstallPromptEvent | null = null;
let installed = false;
let dismissed: boolean | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// The browser offers its dialog once, soon after the page loads, on whatever screen that is.
// Listening here, in a module the root layout loads, keeps the offer for when a screen needs it.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    // Chrome would otherwise show its own bar on top of ours.
    event.preventDefault();
    offered = event as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    offered = null;
    installed = true;
    notify();
  });
}

function isStandalone(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return installed || iosStandalone || window.matchMedia(STANDALONE_QUERY).matches;
}

function currentMode(): InstallMode {
  return getInstallMode({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    standalone: isStandalone(),
    promptAvailable: offered !== null,
  });
}

function isDismissed(): boolean {
  if (dismissed === null) {
    try {
      dismissed = localStorage.getItem(DISMISSED_KEY) === "1";
    } catch {
      dismissed = false;
    }
  }
  return dismissed;
}

/** How this browser can install the app. Use only in content rendered in the browser. */
export function useInstallMode(): InstallMode {
  return useSyncExternalStore(subscribe, currentMode, () => "none");
}

/** True once the person has said "not now" to the suggestion on the home screen. */
export function useInstallDismissed(): boolean {
  return useSyncExternalStore(subscribe, isDismissed, () => true);
}

export function dismissInstall(): void {
  dismissed = true;
  try {
    localStorage.setItem(DISMISSED_KEY, "1");
  } catch {
    // Private browsing: it comes back on the next visit, which is fine.
  }
  notify();
}

/** Opens the browser's install dialog. True if the person accepted. */
export async function promptInstall(): Promise<boolean> {
  const event = offered;
  if (!event) return false;
  // The browser lets each offer be used once.
  offered = null;
  await event.prompt();
  const { outcome } = await event.userChoice;
  notify();
  return outcome === "accepted";
}
