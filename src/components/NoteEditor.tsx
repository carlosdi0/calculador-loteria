"use client";

import { useState } from "react";
import type { ActionResult } from "@/lib/contracts";
import { NOTE_MAX_LENGTH } from "@/lib/domain/types";

interface Props {
  value: string;
  numberLabel: string;
  onSave(note: string): Promise<ActionResult>;
}

export function NoteEditor({ value, numberLabel, onSave }: Props) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startEditing() {
    setText(value);
    setError(null);
    setEditing(true);
  }

  async function save() {
    const note = text.trim();
    if (note === value) return setEditing(false);
    setSaving(true);
    const result = await onSave(note);
    setSaving(false);
    if (result.ok) setEditing(false);
    else setError(result.message);
  }

  if (!editing) {
    return (
      <button
        type="button"
        className={`nota ${value ? "" : "nota-vacia"}`}
        aria-label={value ? `Cambiar la nota del ${numberLabel}: ${value}` : `Añadir una nota al ${numberLabel}`}
        onClick={startEditing}
      >
        {value || "+ Añadir nota"}
      </button>
    );
  }

  return (
    <form
      className="nota-form"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <input
        className="nota-input"
        autoFocus
        maxLength={NOTE_MAX_LENGTH}
        value={text}
        placeholder="Del trabajo, de la peña…"
        aria-label={`Nota del ${numberLabel}`}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && setEditing(false)}
      />
      <div className="nota-botones">
        <button type="submit" className="boton-secundario" disabled={saving}>
          {saving ? "Guardando…" : "Guardar nota"}
        </button>
        <button type="button" className="boton-secundario" onClick={() => setEditing(false)}>
          Cancelar
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
