"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useTickets } from "@/hooks/useTickets";

/** Set by the auth service on the address it returns to when a Google sign-in is cancelled or fails. */
const LOGIN_ERROR_PARAM = "error";

/** True once when the page was opened by a failed sign-in; the mark is then removed from the address. */
function useLoginFailed(): [boolean, () => void] {
  const [failed, setFailed] = useState(() => new URLSearchParams(window.location.search).has(LOGIN_ERROR_PARAM));

  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(LOGIN_ERROR_PARAM)) return;
    url.searchParams.delete(LOGIN_ERROR_PARAM);
    window.history.replaceState(null, "", url);
  }, []);

  return [failed, () => setFailed(false)];
}

/** Messages that can appear on any screen. Render only after hydration (it reads the address). */
export function Notices() {
  const auth = useAuth();
  const { importedCount, dismissImportNotice } = useTickets();
  const [loginFailed, dismissLoginFailed] = useLoginFailed();

  return (
    <>
      {loginFailed && auth.status === "guest" && (
        <div className="aviso" role="status">
          <span>No has terminado de entrar con Google. Tus números siguen guardados en este dispositivo.</span>
          <button type="button" onClick={dismissLoginFailed}>
            Entendido
          </button>
        </div>
      )}
      {importedCount !== null && (
        <div className="aviso" role="status">
          <span>
            {importedCount === 1
              ? "Hemos guardado en tu cuenta el número que tenías en este dispositivo."
              : `Hemos guardado en tu cuenta los ${importedCount} números que tenías en este dispositivo.`}
          </span>
          <button type="button" onClick={dismissImportNotice}>
            Entendido
          </button>
        </div>
      )}
    </>
  );
}
