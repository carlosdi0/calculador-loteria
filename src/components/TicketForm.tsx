"use client";

import { useRef, useState } from "react";
import type { ActionResult } from "@/lib/contracts";
import { NOTE_MAX_LENGTH, type DrawInfo, type Ticket } from "@/lib/domain/types";
import { formatEuros } from "@/lib/draws/format";
import { normalizeTicketNumber } from "@/lib/draws/numbers";
import { ScanIcon } from "./ScanIcon";
import { formatDate, isWholeDecimos, parseEurosToCents } from "./display";

type Kind = "decimo" | "participacion";

const MAX_DECIMOS = 99;
const MAX_PARTICIPATION_CENTS = 100_000;

export interface TicketValues {
  number: string;
  amountCents: number;
  note: string;
}

const DRAW_NAMES: Record<DrawInfo["draw"], string> = {
  navidad: "la Lotería de Navidad,",
  nino: "el Sorteo de El Niño,",
  nacional: "el sorteo del",
};

interface Props {
  /** Id of the heading, so a dialog around the form can be named by it. */
  titleId: string;
  info: DrawInfo;
  /** The ticket being changed. Without it the form adds a new one. */
  editing?: Ticket;
  /** Read with the camera, for the person to check. */
  scanned?: { number: string; notice: string };
  /** Opens the scanner. Only when adding. */
  onScan?(): void;
  /** True while the list is still loading (no place to save yet). */
  waiting?: boolean;
  onSubmit(values: TicketValues): Promise<ActionResult>;
  /** Only when editing. */
  onRemove?(): Promise<ActionResult>;
  /** Called after a change or a removal is saved. */
  onDone?(): void;
}

const centsToEuros = (cents: number) => String(cents / 100).replace(".", ",");

export function TicketForm({ titleId, info, editing, scanned, onScan, waiting = false, onSubmit, onRemove, onDone }: Props) {
  const { decimoCents } = info;
  const startsAsDecimo = !editing || isWholeDecimos(editing.amountCents, decimoCents);
  const [number, setNumber] = useState(editing?.number ?? scanned?.number ?? "");
  const [kind, setKind] = useState<Kind>(startsAsDecimo ? "decimo" : "participacion");
  const [count, setCount] = useState(editing && startsAsDecimo ? editing.amountCents / decimoCents : 1);
  const [euros, setEuros] = useState(editing && !startsAsDecimo ? centsToEuros(editing.amountCents) : "");
  const [note, setNote] = useState(editing?.note ?? "");
  const [error, setError] = useState("");
  const [added, setAdded] = useState("");
  const [busy, setBusy] = useState<"save" | "remove" | null>(null);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const numberRef = useRef<HTMLInputElement>(null);
  // Two forms can be on screen at once (the add form and the edit dialog): ids must differ.
  const id = (name: string) => (editing ? `editar-${name}` : name);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setAdded("");
    const normalized = normalizeTicketNumber(number);
    if (!normalized) return setError("Escribe el número del décimo (5 cifras).");

    let amountCents = count * decimoCents;
    if (kind === "participacion") {
      const cents = parseEurosToCents(euros);
      if (cents === null || cents > MAX_PARTICIPATION_CENTS) {
        return setError("Indica cuántos euros juegas en la participación.");
      }
      amountCents = cents;
    }

    setBusy("save");
    setError("");
    const result = await onSubmit({ number: normalized, amountCents, note: note.trim() });
    setBusy(null);
    if (!result.ok) return setError(result.message);
    if (editing) return onDone?.();

    setNumber("");
    setCount(1);
    setEuros("");
    setNote("");
    setAdded(`Añadido el ${normalized}. Puedes apuntar otro.`);
    numberRef.current?.focus();
  }

  async function remove() {
    if (!onRemove) return;
    setBusy("remove");
    setError("");
    const result = await onRemove();
    setBusy(null);
    if (!result.ok) return setError(result.message);
    onDone?.();
  }

  return (
    <form className="formulario" onSubmit={submit} noValidate>
      <h2 id={titleId}>{editing ? `Cambiar el ${editing.number}` : "Añadir un número"}</h2>
      <p className="ayuda">
        {editing ? "Apuntado para" : "Para"} {DRAW_NAMES[info.draw]}{" "}
        <strong>{formatDate(new Date(info.drawDate))}</strong>. <span className="junto">Décimo a {formatEuros(decimoCents)}.</span>
      </p>

      <div className="fila-numero">
        <label htmlFor={id("numero")}>Número</label>
        {onScan && (
          <button type="button" className="escanear" onClick={onScan}>
            <ScanIcon /> Escanear
          </button>
        )}
      </div>
      <input
        ref={numberRef}
        id={id("numero")}
        className="campo input-numero"
        inputMode="numeric"
        autoComplete="off"
        placeholder="00000"
        maxLength={5}
        value={number}
        onChange={(event) => setNumber(event.target.value.replace(/\D/g, ""))}
        onBlur={() => setNumber((current) => normalizeTicketNumber(current) ?? current)}
      />
      {scanned && number === scanned.number && (
        <p className="leido" role="status">
          {scanned.notice}
        </p>
      )}

      <fieldset className="segmentado-grupo">
        <legend className="etiqueta">¿Qué tienes?</legend>
        <div className="segmentado">
          {(
            [
              ["decimo", "Décimo"],
              ["participacion", "Participación"],
            ] as const
          ).map(([value, text]) => (
            <label key={value}>
              <input
                type="radio"
                name={id("tipo")}
                value={value}
                checked={kind === value}
                onChange={() => setKind(value)}
              />
              <span>{text}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {kind === "decimo" ? (
        <>
          <span className="etiqueta">¿Cuántos décimos de este número?</span>
          <div className="pasos">
            <button
              type="button"
              className="paso"
              aria-label="Uno menos"
              disabled={count <= 1}
              onClick={() => setCount((c) => Math.max(1, c - 1))}
            >
              −
            </button>
            <output className="contador-valor" aria-live="polite">
              {count}{" "}
              <small>
                {count === 1 ? "décimo" : "décimos"} · {formatEuros(count * decimoCents)}
              </small>
            </output>
            <button
              type="button"
              className="paso"
              aria-label="Uno más"
              disabled={count >= MAX_DECIMOS}
              onClick={() => setCount((c) => Math.min(MAX_DECIMOS, c + 1))}
            >
              +
            </button>
          </div>
        </>
      ) : (
        <>
          <label htmlFor={id("importe")}>¿Cuántos euros juegas?</label>
          <div className="input-euros">
            <input
              id={id("importe")}
              className="campo"
              inputMode="decimal"
              autoComplete="off"
              placeholder="5"
              value={euros}
              onChange={(event) => setEuros(event.target.value.replace(/[^\d.,]/g, ""))}
            />
            <span aria-hidden="true">€</span>
          </div>
          <p className="ayuda">Viene escrito en la participación: «juega X euros». No cuentes el donativo.</p>
        </>
      )}

      <label htmlFor={id("nota")}>
        Nota <span className="opcional">(opcional)</span>
      </label>
      <input
        id={id("nota")}
        className="campo"
        placeholder="Del trabajo, de la peña, del bar…"
        maxLength={NOTE_MAX_LENGTH}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="hecho" role="status">
        {added}
      </p>

      <button type="submit" className="boton-principal" disabled={busy !== null || waiting}>
        {editing
          ? busy === "save"
            ? "Guardando…"
            : "Guardar cambios"
          : busy === "save"
            ? "Añadiendo…"
            : waiting
              ? "Un momento…"
              : "Añadir"}
      </button>

      {editing &&
        onRemove &&
        (confirmingRemove ? (
          <div className="confirmar" role="alertdialog" aria-label={`Quitar el ${editing.number}`}>
            <p>¿Quitar el {editing.number} de tu lista?</p>
            <div className="botones">
              <button type="button" className="boton-peligro" disabled={busy !== null} onClick={() => void remove()}>
                {busy === "remove" ? "Quitando…" : "Sí, quitar"}
              </button>
              <button type="button" className="boton-secundario" onClick={() => setConfirmingRemove(false)}>
                No, dejarlo
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="enlace quitar" onClick={() => setConfirmingRemove(true)}>
            Quitar este número
          </button>
        ))}
    </form>
  );
}
