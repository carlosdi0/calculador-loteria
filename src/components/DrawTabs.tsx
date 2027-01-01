"use client";

import { useState } from "react";
import type { DrawInfo } from "@/lib/domain/types";
import { formatEuros } from "@/lib/draws/format";
import { getDrawKind, isSpecialDraw, type DrawKind } from "@/lib/draws/calendar";
import { formatDate, formatShortDate, shortDrawName } from "./display";
import { Sheet } from "./Sheet";
import { chooseDraw, type Season } from "./useSeason";

type Props = Pick<Season, "info" | "tabs" | "draws" | "counts"> & { now: number };

const SHEET_TITLE_ID = "sorteos-titulo";

const plural = (count: number) => (count === 1 ? "1 número" : `${count} números`);

function DrawOption({ draw, count, selected, onPick }: { draw: DrawInfo; count: number; selected: boolean; onPick(): void }) {
  const date = formatDate(new Date(draw.drawDate));
  const special = isSpecialDraw(draw);
  return (
    <li>
      <button type="button" className={selected ? "activo" : ""} aria-current={selected ? "true" : undefined} onClick={onPick}>
        <span className="sorteo-nombre">
          <strong>{special ? draw.label : date}</strong>
          <small>
            {special && `${date} · `}
            <span className="junto">Décimo a {formatEuros(draw.decimoCents)}</span>
          </small>
        </span>
        {count > 0 && <span className="sorteo-cuenta">{plural(count)}</span>}
      </button>
    </li>
  );
}

type Side = "upcoming" | "held";

const KINDS: readonly (readonly [DrawKind | "all", string])[] = [
  ["all", "Todos"],
  ["thursday", "Jueves"],
  ["saturday", "Sábados"],
  ["special", "Especiales"],
];

function DrawPicker({ info, draws, counts, now, onDone }: Pick<Props, "info" | "draws" | "counts" | "now"> & { onDone(): void }) {
  const isHeld = (draw: DrawInfo) => Date.parse(draw.drawDate) <= now;
  const [side, setSide] = useState<Side>(isHeld(info) ? "held" : "upcoming");
  const [kind, setKind] = useState<DrawKind | "all">("all");
  const ofKind = draws.filter((draw) => kind === "all" || getDrawKind(draw) === kind);
  // The nearest draw first on both sides.
  const list = side === "held" ? ofKind.filter(isHeld).reverse() : ofKind.filter((draw) => !isHeld(draw));

  return (
    <div className="sorteos">
      <h2 id={SHEET_TITLE_ID}>Elige el sorteo</h2>
      <fieldset className="segmentado-grupo">
        <legend className="solo-lectores">Qué sorteos ver</legend>
        <div className="segmentado">
          {(
            [
              ["upcoming", "Próximos"],
              ["held", "Ya celebrados"],
            ] as const
          ).map(([value, text]) => (
            <label key={value}>
              <input type="radio" name="sorteos-lado" checked={side === value} onChange={() => setSide(value)} />
              <span>{text}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="segmentado-grupo filtros">
        <legend className="solo-lectores">Tipo de sorteo</legend>
        {KINDS.map(([value, text]) => (
          <label key={value}>
            <input type="radio" name="sorteos-tipo" checked={kind === value} onChange={() => setKind(value)} />
            <span>{text}</span>
          </label>
        ))}
      </fieldset>
      {list.length === 0 && <p className="ayuda">No hay sorteos de este tipo.</p>}
      <ul>
        {list.map((draw) => (
          <DrawOption
            key={draw.date}
            draw={draw}
            count={counts.get(draw.date) ?? 0}
            selected={draw.date === info.date}
            onPick={() => {
              chooseDraw(draw.date);
              onDone();
            }}
          />
        ))}
      </ul>
    </div>
  );
}

/** The draws at hand and, behind the last tab, all the others. */
export function DrawTabs({ info, tabs, draws, counts, now }: Props) {
  const [open, setOpen] = useState(false);
  const inTabs = tabs.some(({ date }) => date === info.date);

  return (
    <>
      <nav className="pestanas" aria-label="Sorteo">
        {tabs.map((draw) => (
          <button
            key={draw.date}
            type="button"
            className={draw.date === info.date ? "activo" : ""}
            aria-current={draw.date === info.date ? "true" : undefined}
            onClick={() => chooseDraw(draw.date)}
          >
            {shortDrawName(draw)}
            <small>{formatShortDate(new Date(draw.drawDate))}</small>
          </button>
        ))}
        {/* A draw picked from the list takes the place of "Otros", so the tabs never move. */}
        <button
          type="button"
          className={inTabs ? "" : "activo"}
          aria-haspopup="dialog"
          aria-label={inTabs ? "Otros sorteos" : `${info.label}, ${formatDate(new Date(info.drawDate))}. Cambiar de sorteo`}
          onClick={() => setOpen(true)}
        >
          {inTabs ? "Otros" : shortDrawName(info)}
          <small>
            {inTabs ? "sorteos" : formatShortDate(new Date(info.drawDate))}
            <svg className="pestana-flecha" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2.5 4.5 6 8l3.5-3.5" />
            </svg>
          </small>
        </button>
      </nav>

      <Sheet open={open} onClose={() => setOpen(false)} labelledBy={SHEET_TITLE_ID}>
        <DrawPicker info={info} draws={draws} counts={counts} now={now} onDone={() => setOpen(false)} />
      </Sheet>
    </>
  );
}
