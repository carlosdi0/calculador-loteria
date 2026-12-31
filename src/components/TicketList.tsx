"use client";

import { useMemo, type ReactNode } from "react";
import type { DrawResultsState } from "@/lib/contracts";
import type { Ticket } from "@/lib/domain/types";
import { compareByEnding } from "@/lib/draws/endings";
import { formatEuros } from "@/lib/draws/format";
import { EndingsBar } from "./EndingsBar";
import { TicketRow } from "./TicketRow";
import { defaultDirection, useListSort, type ListOrder, type ListSort, type SortDirection } from "./useListSort";

interface Props {
  title: string;
  tickets: Ticket[];
  /** Price of a décimo of the draw. */
  decimoCents: number;
  results: DrawResultsState;
  /** Results are on their way: the prize column is already there, empty. */
  waiting: boolean;
  /** Makes each row editable. */
  onEdit?: (ticket: Ticket) => void;
  /** Winning numbers go to the top once there are results, unless another order was picked. */
  winnersFirst?: boolean;
  /** Adds a line with the endings covered by the numbers. */
  showEndings?: boolean;
  /** Shown at the right of the title. */
  headerAction?: ReactNode;
  /** Loading and error messages of the tickets. */
  status?: ReactNode;
  /** Shown instead of the table when there are no tickets. */
  empty?: ReactNode;
}

const DIRECTION_LABELS: Record<SortDirection, string> = { asc: "Ascendente", desc: "Descendente" };

const opposite = (direction: SortDirection): SortDirection => (direction === "asc" ? "desc" : "asc");

/** The picked order, or the default one; ordering by prize only makes sense once there are prizes. */
function resolveSort(picked: ListSort | null, winnersFirst: boolean | undefined, showPrize: boolean): ListSort {
  if (picked && (picked.order !== "prize" || showPrize)) return picked;
  const order: ListOrder = winnersFirst ? "prize" : "added";
  return { order, direction: defaultDirection(order) };
}

export function TicketList({ title, tickets, decimoCents, results, waiting, onEdit, winnersFirst, showEndings, headerAction, status, empty }: Props) {
  const { prizeFor } = results;
  const phase = results.status?.phase;
  const showPrize = waiting || phase === "in_progress" || phase === "finished";

  const [picked, chooseSort] = useListSort(showPrize);
  const sort = resolveSort(picked, winnersFirst && showPrize, showPrize);

  const rows = useMemo(() => {
    const withPrize = tickets.map((ticket) => ({ ticket, prize: prizeFor(ticket) }));
    const sign = sort.direction === "asc" ? 1 : -1;
    // Array.prototype.sort is stable: ties keep the order they were written down in.
    if (sort.order === "prize") return withPrize.sort((a, b) => sign * ((a.prize?.grossCents ?? 0) - (b.prize?.grossCents ?? 0)));
    if (sort.order === "ending") return withPrize.sort((a, b) => sign * compareByEnding(a.ticket.number, b.ticket.number));
    return sign === 1 ? withPrize : withPrize.reverse();
  }, [tickets, prizeFor, sort.order, sort.direction]);

  const played = tickets.reduce((sum, ticket) => sum + ticket.amountCents, 0);
  const layout = `tarjeta tabla${showPrize ? " con-premio" : ""}${onEdit ? " con-accion" : ""}`;

  return (
    <section className="zona-lista" aria-labelledby="lista-titulo">
      <div className="lista-cabecera">
        <h2 id="lista-titulo" className="lista-titulo">
          {title}
          {tickets.length > 0 && <span className="lista-cuenta">{tickets.length}</span>}
        </h2>
        {headerAction}
      </div>
      {showEndings && tickets.length > 0 && <EndingsBar tickets={tickets} />}
      {tickets.length > 1 && (
        <div className="orden">
          <label>
            Ordenar
            <select
              className="campo"
              value={sort.order}
              onChange={(e) => {
                const order = e.target.value as ListOrder;
                chooseSort({ order, direction: defaultDirection(order) });
              }}
            >
              {showPrize && <option value="prize">Por premio</option>}
              <option value="added">Como los apunté</option>
              <option value="ending">Por terminación</option>
            </select>
          </label>
          <button
            type="button"
            className="orden-sentido"
            aria-label={`${DIRECTION_LABELS[sort.direction]}. Cambiar a ${DIRECTION_LABELS[opposite(sort.direction)].toLowerCase()}`}
            onClick={() => chooseSort({ ...sort, direction: opposite(sort.direction) })}
          >
            <span aria-hidden="true">{sort.direction === "asc" ? "↑" : "↓"}</span>
            {DIRECTION_LABELS[sort.direction]}
          </button>
        </div>
      )}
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
                decimoCents={decimoCents}
                prize={prize}
                showPrize={showPrize}
                drawFinished={phase === "finished"}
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
