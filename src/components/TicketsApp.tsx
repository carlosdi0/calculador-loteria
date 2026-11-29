"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useTickets } from "@/hooks/useTickets";
import { DECIMO_CENTS, type Ticket } from "@/lib/domain/types";
import { AccountSection } from "./AccountSection";
import { DEMO_YEAR, SeasonView } from "./SeasonView";
import { TicketForm } from "./TicketForm";
import { useNow } from "./useNow";

/** Set by the auth service on the address it returns to when a Google sign-in is cancelled or fails. */
const LOGIN_ERROR_PARAM = "error";

const demoTicket = (id: string, number: string, amountCents: number, note: string): Ticket => ({
  id,
  draw: "navidad",
  year: DEMO_YEAR,
  number,
  amountCents,
  note,
  createdAt: `${DEMO_YEAR}-11-01T10:00:00.000Z`,
});

const DEMO_TICKETS: Ticket[] = [
  demoTicket("e1", "79432", DECIMO_CENTS, "El Gordo de 2025"),
  demoTicket("e2", "00048", 500, "Peña del bar"),
  demoTicket("e3", "27182", 2 * DECIMO_CENTS, "Del trabajo"),
  demoTicket("e4", "31415", DECIMO_CENTS, "Lotería de la familia"),
];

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

function Screen({ now }: { now: number }) {
  const [demo, setDemo] = useState(false);
  const auth = useAuth();
  const [loginFailed, dismissLoginFailed] = useLoginFailed();
  const { tickets, loading, error, importedCount, dismissImportNotice, add, update, remove } = useTickets();

  const notices = (
    <>
      {loginFailed && auth.status === "guest" && (
        <div className="aviso-ejemplo" role="status">
          <span>No has terminado de entrar con Google. Tus números siguen guardados en este dispositivo.</span>
          <button type="button" onClick={dismissLoginFailed}>
            Entendido
          </button>
        </div>
      )}
      {importedCount !== null && (
        <div className="aviso-ejemplo" role="status">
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
      {demo && (
        <div className="aviso-ejemplo">
          <span>
            Esto es un <strong>ejemplo</strong> con el sorteo de Navidad 2025.
          </span>
          <button type="button" onClick={() => setDemo(false)}>
            Salir del ejemplo
          </button>
        </div>
      )}
    </>
  );

  if (demo) {
    return <SeasonView now={now} tickets={DEMO_TICKETS} demo top={notices} />;
  }

  return (
    <SeasonView
      now={now}
      tickets={tickets}
      top={notices}
      actions={{ update: (id, note) => update(id, { note }), remove }}
      loading={loading}
      listStatus={
        <>
          {loading && <p className="ayuda">Cargando tus números…</p>}
          {error && (
            <p className="aviso-error" role="alert">
              {error}
            </p>
          )}
        </>
      }
      form={({ draw, info }) => (
        <TicketForm draw={draw} year={info.year} drawLabel={info.label} waiting={loading} onAdd={add} />
      )}
      below={<AccountSection />}
      onShowDemo={() => {
        setDemo(true);
        window.scrollTo({ top: 0 });
      }}
    />
  );
}

export function TicketsApp() {
  const now = useNow();
  if (now === null) {
    return (
      <p className="tarjeta cargando" aria-live="polite">
        Cargando…
      </p>
    );
  }
  return <Screen now={now} />;
}
