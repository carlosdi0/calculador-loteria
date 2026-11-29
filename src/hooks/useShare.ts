"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { ActionResult, ShareState } from "@/lib/contracts";
import { recoverFromUnauthorized } from "@/lib/cloud/recovery";
import { buildShareUrl, createMyShare, deleteMyShare, getMyShare } from "@/lib/shares";
import { isCloudConfigured } from "@/lib/cloud/client";
import { toUserMessage } from "@/lib/tickets/store";
import { AuthContext, SessionUserContext } from "@/providers/contexts";

interface Loaded {
  /** User these values belong to. */
  userId: string | null;
  token: string | null;
}

const noopSubscribe = () => () => {};
const clientOrigin = () => window.location.origin;
const serverOrigin = () => "";

const SIGN_IN_REQUIRED = "Para compartir necesitas iniciar sesión.";
const UNAVAILABLE: ActionResult = { ok: false, message: SIGN_IN_REQUIRED };

export function useShare(): ShareState {
  const auth = use(AuthContext);
  const { userId, dropSession, hasSession } = use(SessionUserContext);
  if (!auth) throw new Error("useShare must be used inside <AppProviders>");

  const activeUser = auth.status === "signedIn" ? userId : null;
  const origin = useSyncExternalStore(noopSubscribe, clientOrigin, serverOrigin);
  const [loaded, setLoaded] = useState<Loaded>({ userId: null, token: null });
  const userRef = useRef<string | null>(null);

  useEffect(() => {
    if (activeUser === null) return;
    userRef.current = activeUser;
    if (!isCloudConfigured()) return;

    recoverFromUnauthorized(getMyShare, hasSession)
      .then((result) => {
        if (userRef.current !== activeUser) return;
        if (result.kind === "signedOut") dropSession();
        else setLoaded({ userId: activeUser, token: result.value });
      })
      .catch(() => {
        // A failed read is shown as "no link": enabling will surface a real error.
        if (userRef.current === activeUser) setLoaded({ userId: activeUser, token: null });
      });

    return () => {
      if (userRef.current === activeUser) userRef.current = null;
    };
  }, [activeUser, dropSession, hasSession]);

  const enable = useCallback(async (): Promise<ActionResult> => {
    const owner = userRef.current;
    if (owner === null) return UNAVAILABLE;
    try {
      const result = await recoverFromUnauthorized(createMyShare, hasSession);
      if (result.kind === "signedOut") {
        dropSession();
        return { ok: false, message: SIGN_IN_REQUIRED };
      }
      if (userRef.current === owner) setLoaded({ userId: owner, token: result.value });
      return { ok: true };
    } catch (error) {
      return { ok: false, message: toUserMessage(error) };
    }
  }, [dropSession, hasSession]);

  const disable = useCallback(async (): Promise<ActionResult> => {
    const owner = userRef.current;
    if (owner === null) return UNAVAILABLE;
    try {
      const result = await recoverFromUnauthorized(deleteMyShare, hasSession);
      if (result.kind === "signedOut") {
        dropSession();
        return { ok: false, message: SIGN_IN_REQUIRED };
      }
      if (userRef.current === owner) setLoaded({ userId: owner, token: null });
      return { ok: true };
    } catch (error) {
      return { ok: false, message: toUserMessage(error) };
    }
  }, [dropSession, hasSession]);

  return useMemo<ShareState>(() => {
    if (activeUser === null) {
      return { status: "unavailable", url: null, enable, disable };
    }
    if (loaded.userId !== activeUser) {
      return { status: "loading", url: null, enable, disable };
    }
    if (loaded.token === null) return { status: "off", url: null, enable, disable };
    return { status: "on", url: buildShareUrl(origin, loaded.token), enable, disable };
  }, [activeUser, loaded, origin, enable, disable]);
}
