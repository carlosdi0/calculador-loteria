import type { Ticket, TicketPrize } from "@/lib/domain/types";
import { formatEuros } from "@/lib/draws/format";
import { describeAmount, isWholeDecimos } from "./display";

interface Props {
  ticket: Ticket;
  /** Price of a décimo of the draw. */
  decimoCents: number;
  /** Null while there are no results to judge the ticket. */
  prize: TicketPrize | null;
  /** True when the table has a prize column. */
  showPrize: boolean;
  /** While the draw runs, a number without a prize can still win one. */
  drawFinished: boolean;
  /** Without it the row is read-only. */
  onEdit?: () => void;
}

/** One number as a table row: columns on a wide table, two lines on a narrow one. */
export function TicketRow({ ticket, decimoCents, prize, showPrize, drawFinished, onEdit }: Props) {
  const won = prize !== null && prize.grossCents > 0;
  const noPrizeLabel = drawFinished ? "Sin premio" : "De momento, nada";
  const decimos = isWholeDecimos(ticket.amountCents, decimoCents) ? ticket.amountCents / decimoCents : 0;

  return (
    <li className={won ? "premiado" : undefined}>
      <span className="numero">{ticket.number}</span>
      <span className="detalle">
        <span className="juegas">{describeAmount(ticket.amountCents, decimoCents)}</span>
        {ticket.note ? <span className="nota-celda">{ticket.note}</span> : <span className="nota-celda vacia" />}
      </span>
      {showPrize && (
        <span className="premio">
          {!prize && <span className="hueso hueso-premio" aria-hidden="true" />}
          {prize && (won ? `+${formatEuros(prize.grossCents)}` : noPrizeLabel)}
          {prize && won && decimos > 1 && <small>{formatEuros(prize.grossCents / decimos)} por décimo</small>}
        </span>
      )}
      {onEdit && (
        <button type="button" className="editar" onClick={onEdit}>
          Editar <span className="solo-lectores">el {ticket.number}</span>
        </button>
      )}
    </li>
  );
}
