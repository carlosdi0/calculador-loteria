"use client";

import { useMemo, type ReactNode } from "react";
import type { DrawResultsState } from "@/lib/contracts";
import type { Ticket } from "@/lib/domain/types";
import { compareByEnding } from "@/lib/draws/endings";
import { formatEuros } from "@/lib/draws/format";
import { TicketRow } from "./TicketRow";
import { useListOrder, type ListOrder } from "./useListOrder";

interface Props {
  title: string;
  tickets: Ticket[];
  results: DrawResultsState;
  /** Makes each row editable. */
  onEdit?: (ticket: Ticket) => void;
  /** Winning numbers go to the top once there are results, unless another order was picked. */
  winnersFirst?: boolean;
  /** Shown at the right of the title. */
  headerAction?: ReactNode;
  /** Loading and error messages of the tickets. */
  status?: ReactNode;
  /** Shown instead of the table when there are no tickets. */
  empty?: ReactNode;
}

export function TicketList({ title, tickets, results, onEdit, winnersFirst, headerAction, status, empty }: Props) {
  const { prizeFor } = results;
  const phase = results.status?.phase;
  const showPrize = phase === "in_progress" || phase === "finished";

  const [picked, chooseOrder] = useListOrder(showPrize);
  const fallback: ListOrder = winnersFirst && showPrize ? "prize" : "added";
  const order = picked === "prize" && !showPrize ? "added" : (picked ?? fallback);

  const rows = useMemo(() => {
    const withPrize = tickets.map((ticket) => ({ ticket, prize: prizeFor(ticket) }));
    // Array.prototype.sort is stable: ties keep the order they were written down in.
    if (order === "prize") return withPrize.sort((a, b) => (b.prize?.grossCents ?? 0) - (a.prize?.grossCents ?? 0));
    if (order === "ending") return withPrize.sort((a, b) => compareByEnding(a.ticket.number, b.ticket.number));
    return withPrize;
  }, [tickets, prizeFor, order]);

  const played = tickets.reduce((sum, ticket) => sum + ticket.amountCents, 0);
  const layout = `tarjeta tabla${showPrize ? " con-premio" : ""}${onEdit ? " con-accion" : ""}`;

  return (
    <section className="zona-lista" aria-labelledby="lista-titulo">
      <div className="lista-cabecera">
        <h2 id="lista-titulo" className="lista-titulo">
          {title}
          {tickets.length > 0 && <span className="lista-cuenta">{tickets.length}</span>}
        </h2>
        {(tickets.length > 1 || headerAction) && (
          <div className="lista-acciones">
            {tickets.length > 1 && (
              <label className="orden">
                Ordenar
                <select className="campo" value={order} onChange={(e) => chooseOrder(e.target.value as ListOrder)}>
                  {showPrize && <option value="prize">Por premio</option>}
                  <option value="added">Como los apunté</option>
                  <option value="ending">Por terminación</option>
                </select>
              </label>
            )}
            {headerAction}
          </div>
        )}
      </div>
      {status}
      {tickets.length > 0 ? (
        <div className={layout}>
          <div className="tabla-cabeza" aria-hidden="true">
            <span>Número</span>
            <span>Juegas</span>
            <span>Nota</span>
            {showPrize && <span className="premio">Premio</span>}
            {onEdit && <span />}
          </div>
          <ul className="tabla-filas">
            {rows.map(({ ticket, prize }) => (
              <TicketRow
                key={ticket.id}
                ticket={ticket}
                prize={prize}
                showPrize={showPrize}
                onEdit={onEdit && (() => onEdit(ticket))}
              />
            ))}
          </ul>
          <p className="tabla-pie">
            Total jugado <strong>{formatEuros(played)}</strong>
          </p>
        </div>
      ) : (
        empty
      )}
    </section>
  );
}
