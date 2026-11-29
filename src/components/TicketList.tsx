"use client";

import type { ReactNode } from "react";
import type { DrawResultsState } from "@/lib/contracts";
import type { Ticket } from "@/lib/domain/types";
import { TicketRow } from "./TicketRow";
import type { TicketActions } from "./useSeason";

interface Props {
  title: string;
  tickets: Ticket[];
  results: DrawResultsState;
  /** Without actions the list is read-only. */
  actions?: TicketActions;
  /** Shown at the right of the title. */
  headerAction?: ReactNode;
  /** Loading and error messages of the tickets. */
  status?: ReactNode;
  /** Shown instead of the list when there are no tickets. */
  empty?: ReactNode;
}

export function TicketList({ title, tickets, results, actions, headerAction, status, empty }: Props) {
  return (
    <section className="zona-lista" aria-labelledby="lista-titulo">
      <div className="lista-cabecera">
        <h2 id="lista-titulo" className="lista-titulo">
          {title}
          {tickets.length > 0 && <span className="lista-cuenta">{tickets.length}</span>}
        </h2>
        {headerAction}
      </div>
      {status}
      {tickets.length > 0 ? (
        <ul className="lista">
          {tickets.map((ticket) => (
            <TicketRow
              key={ticket.id}
              ticket={ticket}
              prize={results.prizeFor(ticket)}
              readOnly={!actions}
              onSaveNote={(note) => actions?.update(ticket.id, note) ?? Promise.resolve({ ok: true })}
              onRemove={() => actions?.remove(ticket.id) ?? Promise.resolve({ ok: true })}
            />
          ))}
        </ul>
      ) : (
        empty
      )}
    </section>
  );
}
