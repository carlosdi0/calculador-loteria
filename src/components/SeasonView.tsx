"use client";

import { useState, type ReactNode } from "react";
import { useDrawResults } from "@/hooks/useDrawResults";
import type { ActionResult } from "@/lib/contracts";
import type { DrawId, DrawInfo, Ticket } from "@/lib/domain/types";
import { getDrawInfo, getSeasonDraws } from "@/lib/draws/season";
import { DrawTabs } from "./DrawTabs";
import { SummaryCard } from "./SummaryCard";
import { TicketRow } from "./TicketRow";

const DAY_MS = 86_400_000;
export const DEMO_YEAR = 2025;

export interface TicketActions {
  update(id: string, note: string): Promise<ActionResult>;
  remove(id: string): Promise<ActionResult>;
}

interface Props {
  now: number;
  tickets: Ticket[];
  /** Bundled 2025 results: no tabs, nothing to refresh. */
  demo?: boolean;
  /** Without actions the list is read-only (example mode and shared links). */
  actions?: TicketActions;
  top?: ReactNode;
  children?: (context: { draw: DrawId; info: DrawInfo }) => ReactNode;
}

function defaultDraw(now: number): DrawId {
  const christmas = Date.parse(getDrawInfo("navidad", new Date(now)).drawDate);
  return now > christmas + 2 * DAY_MS ? "nino" : "navidad";
}

/** Tabs, summary and list of one draw of the current season. */
export function SeasonView({ now, tickets, demo = false, actions, top, children }: Props) {
  const [chosen, setChosen] = useState<DrawId | null>(null);
  const draw: DrawId = demo ? "navidad" : (chosen ?? defaultDraw(now));
  const info = getDrawInfo(draw, new Date(now));
  const results = useDrawResults(draw, { demo });
  const visible = demo ? tickets : tickets.filter((t) => t.draw === draw && t.year === info.year);

  return (
    <>
      {top}
      {!demo && <DrawTabs draws={getSeasonDraws(new Date(now))} selected={draw} onSelect={setChosen} />}

      <SummaryCard
        info={demo ? { ...info, year: DEMO_YEAR } : info}
        now={now}
        results={results}
        tickets={visible}
        demo={demo}
      />

      {results.error && (
        <p className="aviso-error" role="alert">
          {results.error}
        </p>
      )}

      {visible.length > 0 ? (
        <section className="tarjeta">
          <h2>{actions || demo ? "Tus números" : "Números compartidos"}</h2>
          <ul className="lista">
            {visible.map((ticket) => (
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
        </section>
      ) : (
        !actions &&
        !demo && (
          <section className="tarjeta">
            <p className="centrado">No hay números apuntados para este sorteo.</p>
          </section>
        )
      )}

      {children?.({ draw, info })}
    </>
  );
}
