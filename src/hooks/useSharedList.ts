"use client";

import { useEffect, useMemo, useState } from "react";
import type { SharedListState } from "@/lib/contracts";
import type { Ticket } from "@/lib/domain/types";
import { fetchSharedTickets, isShareToken } from "@/lib/shares";
import { isCloudConfigured } from "@/lib/cloud/client";
import { sortOldestFirst, toUserMessage } from "@/lib/tickets/store";

interface Result {
  token: string | null;
  tickets: Ticket[];
  notFound: boolean;
  error: string | null;
}

export function useSharedList(token: string | null): SharedListState {
  const [result, setResult] = useState<Result>({
    token: null,
    tickets: [],
    notFound: false,
    error: null,
  });

  const validToken = token !== null && isShareToken(token) ? token : null;

  useEffect(() => {
    if (validToken === null) return;
    if (!isCloudConfigured()) return;
    let active = true;

    fetchSharedTickets(validToken)
      .then((tickets) => {
        if (!active) return;
        setResult(
          tickets === null
            ? { token: validToken, tickets: [], notFound: true, error: null }
            : { token: validToken, tickets: sortOldestFirst(tickets), notFound: false, error: null },
        );
      })
      .catch((error: unknown) => {
        if (active) {
          setResult({ token: validToken, tickets: [], notFound: false, error: toUserMessage(error) });
        }
      });

    return () => {
      active = false;
    };
  }, [validToken]);

  // No request is made without a valid token or without the cloud configured.
  const cloud = isCloudConfigured();
  return useMemo<SharedListState>(() => {
    if (validToken === null || !cloud) {
      return { tickets: [], loading: false, notFound: true, error: null };
    }
    if (result.token !== validToken) {
      return { tickets: [], loading: true, notFound: false, error: null };
    }
    return {
      tickets: result.tickets,
      loading: false,
      notFound: result.notFound,
      error: result.error,
    };
  }, [validToken, cloud, result]);
}
