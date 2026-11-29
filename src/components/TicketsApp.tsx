"use client";

import { useState } from "react";
import { useTickets } from "@/hooks/useTickets";
import { DECIMO_CENTS, type Ticket } from "@/lib/domain/types";
import { AccountSection } from "./AccountSection";
import { DEMO_YEAR, SeasonView } from "./SeasonView";
import { TicketForm } from "./TicketForm";
import { useNow } from "./useNow";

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

function Screen({ now }: { now: number }) {
  const [demo, setDemo] = useState(false);
  const { tickets, loading, error, importedCount, dismissImportNotice, add, update, remove } = useTickets();

  const notices = (
    <>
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

  return (
    <SeasonView
      now={now}
      tickets={demo ? DEMO_TICKETS : tickets}
      demo={demo}
      top={notices}
      actions={demo ? undefined : { update: (id, note) => update(id, { note }), remove }}
    >
      {({ draw, info }) =>
        !demo && (
          <>
            {loading && <p className="ayuda centrado">Cargando tus números…</p>}
            {error && (
              <p className="aviso-error" role="alert">
                {error}
              </p>
            )}
            <TicketForm draw={draw} year={info.year} drawLabel={info.label} waiting={loading} onAdd={add} />
            <AccountSection />
            <div className="ejemplo-boton">
              <button
                type="button"
                className="boton-secundario"
                onClick={() => {
                  setDemo(true);
                  window.scrollTo({ top: 0 });
                }}
              >
                Ver un ejemplo con el sorteo de 2025
              </button>
            </div>
          </>
        )
      }
    </SeasonView>
  );
}

export function TicketsApp() {
  const now = useNow();
  if (now === null) {
    return (
      <p className="ayuda centrado" aria-live="polite">
        Cargando…
      </p>
    );
  }
  return <Screen now={now} />;
}
