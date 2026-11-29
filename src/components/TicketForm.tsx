"use client";

import { useRef, useState } from "react";
import type { ActionResult } from "@/lib/contracts";
import { DECIMO_CENTS, NOTE_MAX_LENGTH, type TicketInput } from "@/lib/domain/types";
import { formatEuros } from "@/lib/draws/format";
import { normalizeTicketNumber } from "@/lib/draws/numbers";
import { parseEurosToCents } from "./display";

type Kind = "decimo" | "participacion";

const MAX_DECIMOS = 99;
const MAX_PARTICIPATION_CENTS = 100_000;

interface Props {
  draw: TicketInput["draw"];
  year: number;
  drawLabel: string;
  /** True while the list is still loading (no place to save yet). */
  waiting?: boolean;
  onAdd(input: TicketInput): Promise<ActionResult>;
}

export function TicketForm({ draw, year, drawLabel, waiting = false, onAdd }: Props) {
  const [number, setNumber] = useState("");
  const [kind, setKind] = useState<Kind>("decimo");
  const [count, setCount] = useState(1);
  const [euros, setEuros] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const numberRef = useRef<HTMLInputElement>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const normalized = normalizeTicketNumber(number);
    if (!normalized) return setError("Escribe el número del décimo (5 cifras).");

    let amountCents = count * DECIMO_CENTS;
    if (kind === "participacion") {
      const cents = parseEurosToCents(euros);
      if (cents === null || cents > MAX_PARTICIPATION_CENTS) {
        return setError("Indica cuántos euros juegas en la participación.");
      }
      amountCents = cents;
    }

    setSaving(true);
    setError("");
    const result = await onAdd({ draw, year, number: normalized, amountCents, note: note.trim() });
    setSaving(false);
    if (!result.ok) return setError(result.message);

    setNumber("");
    setCount(1);
    setEuros("");
    setNote("");
    numberRef.current?.focus();
  }

  return (
    <form className="tarjeta formulario" onSubmit={submit} noValidate>
      <h2>Añadir un número</h2>
      <p className="ayuda">Se apunta en: {drawLabel} {year}</p>

      <label htmlFor="numero">Número</label>
      <input
        ref={numberRef}
        id="numero"
        className="campo input-numero"
        inputMode="numeric"
        autoComplete="off"
        placeholder="00000"
        maxLength={5}
        value={number}
        onChange={(event) => setNumber(event.target.value.replace(/\D/g, ""))}
        onBlur={() => setNumber((current) => normalizeTicketNumber(current) ?? current)}
      />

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
                name="tipo"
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
              {count} <small>{count === 1 ? "décimo" : "décimos"} · {formatEuros(count * DECIMO_CENTS)}</small>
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
          <label htmlFor="importe">¿Cuántos euros juegas?</label>
          <div className="input-euros">
            <input
              id="importe"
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

      <label htmlFor="nota">
        Nota <span className="opcional">(opcional)</span>
      </label>
      <input
        id="nota"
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

      <button type="submit" className="boton-principal" disabled={saving || waiting}>
        {saving ? "Añadiendo…" : waiting ? "Un momento…" : "Añadir"}
      </button>
    </form>
  );
}
