"use client";

import { useState } from "react";
import type { ActionResult } from "@/lib/contracts";
import { DECIMO_CENTS, type Ticket, type TicketPrize } from "@/lib/domain/types";
import { formatEuros } from "@/lib/draws/format";
import { describeAmount, isWholeDecimos } from "./display";
import { NoteEditor } from "./NoteEditor";

interface Props {
  ticket: Ticket;
  /** Null while there are no results to judge the ticket. */
  prize: TicketPrize | null;
  readOnly: boolean;
  onSaveNote(note: string): Promise<ActionResult>;
  onRemove(): Promise<ActionResult>;
}

export function TicketRow({ ticket, prize, readOnly, onSaveNote, onRemove }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setRemoving(true);
    const result = await onRemove();
    setRemoving(false);
    if (!result.ok) setError(result.message);
  }

  const won = prize !== null && prize.grossCents > 0;
  const decimos = isWholeDecimos(ticket.amountCents) ? ticket.amountCents / DECIMO_CENTS : 0;

  return (
    <li className={won ? "premiado" : ""}>
      <div className="fila-cabeza">
        <span className="numero">{ticket.number}</span>
        {prize && (
          <span className="premio">
            {won ? `+${formatEuros(prize.grossCents)}` : "Sin premio"}
            {won && decimos > 1 && <small>{formatEuros(prize.grossCents / decimos)} por décimo</small>}
          </span>
        )}
      </div>
      <p className="detalle">{describeAmount(ticket.amountCents)}</p>

      {readOnly ? (
        ticket.note && <p className="nota-fija">{ticket.note}</p>
      ) : (
        <div className="fila-pie">
          <NoteEditor value={ticket.note} numberLabel={ticket.number} onSave={onSaveNote} />
          {!confirming && (
            <button type="button" className="borrar" onClick={() => setConfirming(true)}>
              Quitar <span className="solo-lectores">el {ticket.number}</span>
            </button>
          )}
        </div>
      )}

      {confirming && (
        <div className="confirmar" role="alertdialog" aria-label={`Quitar el ${ticket.number}`}>
          <p>¿Quitar el {ticket.number} de tu lista?</p>
          <div className="botones">
            <button type="button" className="boton-peligro" disabled={removing} onClick={remove}>
              {removing ? "Quitando…" : "Sí, quitar"}
            </button>
            <button type="button" className="boton-secundario" onClick={() => setConfirming(false)}>
              No, dejarlo
            </button>
          </div>
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </li>
  );
}
