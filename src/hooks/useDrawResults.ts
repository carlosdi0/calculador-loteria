"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { DrawResultsState, UseDrawResults } from "@/lib/contracts";
import type {
  DrawId,
  DrawResults,
  DrawStatus,
  Ticket,
  TicketPrize,
} from "@/lib/domain/types";
import { getMainPrizes } from "@/lib/draws/mainPrizes";
import { calcTicketPrize } from "@/lib/draws/prize";

const POLL_INTERVAL_MS = 60_000;
const POLL_LEAD_MS = 10 * 60_000;

const ERROR_FETCH = "No hemos podido consultar el sorteo. Inténtalo de nuevo en un momento.";
const ERROR_SOURCE = "Ahora mismo no podemos ver los resultados. Probaremos de nuevo en un minuto.";

interface HookState {
  key: string;
  status: DrawStatus | null;
  prizes: Record<string, number> | null;
  prizesVersion: string | null;
  lastCheckedAt: Date | null;
  fetchFailed: boolean;
}

function emptyState(key: string): HookState {
  return {
    key,
    status: null,
    prizes: null,
    prizesVersion: null,
    lastCheckedAt: null,
    fetchFailed: false,
  };
}

// Kept while the app is open, so changing screen or draw shows the last results at once.
const lastStates = new Map<string, HookState>();

const initialState = (key: string): HookState => lastStates.get(key) ?? emptyState(key);

function hasPrizes(status: DrawStatus): boolean {
  return status.phase === "in_progress" || status.phase === "finished";
}

function isPollingWindow(status: DrawStatus, now: number): boolean {
  return (
    status.phase !== "finished" &&
    now >= Date.parse(status.drawDate) - POLL_LEAD_MS
  );
}

async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as T;
}

export const useDrawResults: UseDrawResults = (
  draw: DrawId,
  options?: { demo?: boolean },
): DrawResultsState => {
  const demo = options?.demo === true;
  const key = `${draw}|${demo}`;
  const [state, setState] = useState<HookState>(() => initialState(key));
  const checkNowRef = useRef<() => void>(() => {});

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const query = demo ? "?ejemplo=1" : "";
    let latest = initialState(key);
    let inFlight = false;

    const check = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const status = await getJson<DrawStatus>(
          `/api/sorteo/${draw}/estado${query}`,
          signal,
        );
        let prizesUpdate: Pick<HookState, "prizes" | "prizesVersion"> | null = null;
        if (hasPrizes(status) && status.version !== latest.prizesVersion) {
          const results = await getJson<DrawResults>(
            `/api/sorteo/${draw}/premios${query}`,
            signal,
          );
          prizesUpdate = {
            prizes: results.prizesPerDecimoCents,
            prizesVersion: results.version,
          };
        }
        if (signal.aborted) return;
        latest = {
          ...latest,
          ...prizesUpdate,
          status,
          lastCheckedAt: new Date(),
          fetchFailed: false,
        };
        lastStates.set(key, latest);
        setState(latest);
      } catch {
        if (signal.aborted) return;
        latest = { ...latest, fetchFailed: true };
        setState(latest);
      } finally {
        inFlight = false;
      }
    };

    const shouldPoll = () =>
      !demo &&
      document.visibilityState === "visible" &&
      latest.status !== null &&
      isPollingWindow(latest.status, Date.now());

    const onVisibilityChange = () => {
      if (shouldPoll()) void check();
    };

    checkNowRef.current = () => void check();
    void check();
    const timer = setInterval(() => {
      if (shouldPoll()) void check();
    }, POLL_INTERVAL_MS);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [draw, demo, key]);

  const current = state.key === key ? state : initialState(key);
  const { status, prizes } = current;

  const prizeFor = useCallback(
    (ticket: Ticket): TicketPrize | null => {
      if (!status || !prizes || !hasPrizes(status)) return null;
      if (ticket.draw !== status.draw || ticket.year !== status.year) return null;
      return calcTicketPrize(prizes[ticket.number] ?? 0, ticket.amountCents);
    },
    [status, prizes],
  );

  const mainPrizes = useMemo(
    () => (status && prizes && hasPrizes(status) ? getMainPrizes(status.draw, prizes) : []),
    [status, prizes],
  );

  const refresh = useCallback(() => checkNowRef.current(), []);

  const error = current.fetchFailed
    ? ERROR_FETCH
    : status && !status.sourceOk
      ? ERROR_SOURCE
      : null;

  return useMemo(
    () => ({
      status,
      loading: status === null && !current.fetchFailed,
      error,
      lastCheckedAt: current.lastCheckedAt,
      prizeFor,
      mainPrizes,
      refresh,
    }),
    [status, current.fetchFailed, error, current.lastCheckedAt, prizeFor, mainPrizes, refresh],
  );
};
