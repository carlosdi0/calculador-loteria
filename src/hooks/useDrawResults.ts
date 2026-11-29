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
  const [state, setState] = useState<HookState>(() => emptyState(key));
  const checkNowRef = useRef<() => void>(() => {});

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const query = demo ? "?ejemplo=1" : "";
    let latestStatus: DrawStatus | null = null;
    let loadedPrizesVersion: string | null = null;
    let inFlight = false;

    const check = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const status = await getJson<DrawStatus>(
          `/api/sorteo/${draw}/estado${query}`,
          signal,
        );
        latestStatus = status;
        let prizesUpdate: Pick<HookState, "prizes" | "prizesVersion"> | null = null;
        if (hasPrizes(status) && status.version !== loadedPrizesVersion) {
          const results = await getJson<DrawResults>(
            `/api/sorteo/${draw}/premios${query}`,
            signal,
          );
          loadedPrizesVersion = results.version;
          prizesUpdate = {
            prizes: results.prizesPerDecimoCents,
            prizesVersion: results.version,
          };
        }
        if (signal.aborted) return;
        setState((previous) => ({
          ...(previous.key === key ? previous : emptyState(key)),
          ...prizesUpdate,
          status,
          lastCheckedAt: new Date(),
          fetchFailed: false,
        }));
      } catch {
        if (signal.aborted) return;
        setState((previous) => ({
          ...(previous.key === key ? previous : emptyState(key)),
          fetchFailed: true,
        }));
      } finally {
        inFlight = false;
      }
    };

    const shouldPoll = () =>
      !demo &&
      document.visibilityState === "visible" &&
      latestStatus !== null &&
      isPollingWindow(latestStatus, Date.now());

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

  const current = state.key === key ? state : emptyState(key);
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
