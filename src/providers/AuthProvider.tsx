"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ActionResult, AuthState, DeleteAccountResult } from "@/lib/contracts";
import { emailOtpApi } from "@/lib/cloud/auth";
import { getCloudAuth, isCloudConfigured } from "@/lib/cloud/client";
import { callApi } from "@/lib/cloud/api";
import { friendlyAuthError } from "@/lib/cloud/errors";
import { toUserMessage } from "@/lib/tickets/store";
import { AuthContext, SessionUserContext } from "./contexts";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_PATTERN = /^\d{6}$/;
const UNAVAILABLE: ActionResult = {
  ok: false,
  message: "Las cuentas no están disponibles ahora mismo.",
};

interface SessionInfo {
  loaded: boolean;
  userId: string | null;
  email: string | null;
}

interface SessionData {
  user: { id: string; email?: string | null };
}

const toInfo = (data: SessionData | null | undefined): SessionInfo => ({
  loaded: true,
  userId: data?.user.id ?? null,
  email: data?.user.email ?? null,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const cloudAvailable = isCloudConfigured();
  const [info, setInfo] = useState<SessionInfo>({
    loaded: !cloudAvailable,
    userId: null,
    email: null,
  });

  // Set once we ended the session ourselves: the session store may still emit the old
  // user while it refetches, and that must not bring the signed-in state back.
  const signedOutRef = useRef(false);

  const dropSession = useCallback(() => {
    signedOutRef.current = true;
    setInfo(toInfo(null));
  }, []);

  const hasSession = useCallback(async (): Promise<boolean> => {
    const client = getCloudAuth();
    if (!client) return false;
    try {
      const { data } = await client.getSession();
      return Boolean(data?.user);
    } catch {
      return true;
    }
  }, []);

  useEffect(() => {
    const client = getCloudAuth();
    if (!client) return;
    let active = true;

    // The same user emitted again (refetch, token refresh) keeps the old object.
    const apply = (data: SessionData | null | undefined) => {
      if (!active) return;
      if (data?.user && signedOutRef.current) return;
      if (!data?.user) signedOutRef.current = false;
      setInfo((prev) => {
        const next = toInfo(data);
        return prev.loaded && prev.userId === next.userId && prev.email === next.email
          ? prev
          : next;
      });
    };

    client
      .getSession()
      .then(({ data }) => apply(data))
      .catch(() => apply(null));
    // The store also reflects sign-in and sign-out, including from other tabs.
    // Only settled states count: while refetching it still holds the previous value, and
    // a failed fetch carries an error, which says nothing about being signed out.
    const unsubscribe = client.useSession.subscribe((state) => {
      if (state.isPending || state.isRefetching || state.error) return;
      apply(state.data);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<ActionResult> => {
    const client = getCloudAuth();
    if (!client) return UNAVAILABLE;
    try {
      // On success the browser is redirected to Google, so there is nothing to await after.
      const { error } = await client.signIn.social({
        provider: "google",
        callbackURL: window.location.origin,
        // Cancelling at Google comes back here with ?error=..., see LOGIN_ERROR_PARAM.
        errorCallbackURL: `${window.location.origin}/cuenta`,
      });
      return error ? { ok: false, message: friendlyAuthError(error) } : { ok: true };
    } catch (error) {
      return { ok: false, message: friendlyAuthError(error) };
    }
  }, []);

  // Sign-in with an email code also creates the account on first use.
  const sendEmailCode = useCallback(async (email: string): Promise<ActionResult> => {
    const client = getCloudAuth();
    if (!client) return UNAVAILABLE;
    const clean = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(clean)) return { ok: false, message: "Revisa el correo electrónico." };
    try {
      const { error } = await emailOtpApi(client).emailOtp.sendVerificationOtp({
        email: clean,
        type: "sign-in",
      });
      return error ? { ok: false, message: friendlyAuthError(error) } : { ok: true };
    } catch (error) {
      return { ok: false, message: friendlyAuthError(error) };
    }
  }, []);

  const verifyEmailCode = useCallback(
    async (email: string, code: string): Promise<ActionResult> => {
      const client = getCloudAuth();
      if (!client) return UNAVAILABLE;
      const cleanEmail = email.trim().toLowerCase();
      const otp = code.replace(/\s/g, "");
      if (!EMAIL_PATTERN.test(cleanEmail)) {
        return { ok: false, message: "Revisa el correo electrónico." };
      }
      if (!CODE_PATTERN.test(otp)) {
        return { ok: false, message: "El código tiene 6 cifras." };
      }
      try {
        const { error } = await emailOtpApi(client).signIn.emailOtp({ email: cleanEmail, otp });
        if (error) return { ok: false, message: friendlyAuthError(error) };
        // Do not rely only on the session store noticing the sign-in.
        signedOutRef.current = false;
        const session = await client.getSession();
        setInfo(toInfo(session.data));
        return { ok: true };
      } catch (error) {
        return { ok: false, message: friendlyAuthError(error) };
      }
    },
    [],
  );

  const signOut = useCallback(async (): Promise<ActionResult> => {
    const client = getCloudAuth();
    if (!client) return UNAVAILABLE;
    try {
      const { error } = await client.signOut();
      if (error) return { ok: false, message: friendlyAuthError(error) };
      dropSession();
      return { ok: true };
    } catch (error) {
      return { ok: false, message: friendlyAuthError(error) };
    }
  }, [dropSession]);

  const deleteAccount = useCallback(async (): Promise<DeleteAccountResult> => {
    const client = getCloudAuth();
    if (!client) return { ok: false, message: "Las cuentas no están disponibles ahora mismo." };
    try {
      // The server removes the auth user, or at least the data if that is refused.
      const { body } = await callApi("/api/account", { method: "DELETE" });
      const accountRemoved = (body as { accountRemoved?: unknown } | null)?.accountRemoved === true;
      // The session may already be gone server side: dropping the local one must not fail the action.
      await client.signOut().catch(() => undefined);
      dropSession();
      return { ok: true, accountRemoved };
    } catch (error) {
      return { ok: false, message: toUserMessage(error) };
    }
  }, [dropSession]);

  const value = useMemo<AuthState>(
    () => ({
      status: !info.loaded ? "loading" : info.userId ? "signedIn" : "guest",
      email: info.email,
      cloudAvailable,
      signInWithGoogle,
      sendEmailCode,
      verifyEmailCode,
      signOut,
      deleteAccount,
    }),
    [info, cloudAvailable, signInWithGoogle, sendEmailCode, verifyEmailCode, signOut, deleteAccount],
  );
  const sessionUser = useMemo(
    () => ({ userId: info.userId, dropSession, hasSession }),
    [info.userId, dropSession, hasSession],
  );

  return (
    <AuthContext value={value}>
      <SessionUserContext value={sessionUser}>{children}</SessionUserContext>
    </AuthContext>
  );
}
