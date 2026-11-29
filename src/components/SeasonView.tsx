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
  /** The add form: beside the list on wide screens. */
  form?: (context: { draw: DrawId; info: DrawInfo }) => ReactNode;
  /** Shown above the list: loading and error messages of the tickets. */
  listStatus?: ReactNode;
  /** True while the tickets are loading: hides the empty state. */
  loading?: boolean;
  below?: ReactNode;
  onShowDemo?: () => void;
}

function defaultDraw(now: number): DrawId {
  const christmas = Date.parse(getDrawInfo("navidad", new Date(now)).drawDate);
  return now > christmas + 2 * DAY_MS ? "nino" : "navidad";
}

/** Tabs, summary and list of one draw of the current season. */
export function SeasonView({
  now,
  tickets,
  demo = false,
  actions,
  top,
  form,
  listStatus,
  loading = false,
  below,
  onShowDemo,
}: Props) {
  const [chosen, setChosen] = useState<DrawId | null>(null);
  const draw: DrawId = demo ? "navidad" : (chosen ?? defaultDraw(now));
  const info = getDrawInfo(draw, new Date(now));
  const results = useDrawResults(draw, { demo });
  const visible = demo ? tickets : tickets.filter((t) => t.draw === draw && t.year === info.year);
  const phase = results.status?.phase;
  const hasResults = phase === "in_progress" || phase === "finished";
  const formNode = form?.({ draw, info });

  const summary = (
    <div className="zona-resumen" key="summary">
      <SummaryCard
        info={demo ? { ...info, year: DEMO_YEAR } : info}
        now={now}
        results={results}
        tickets={visible}
        demo={demo}
        canAdd={Boolean(formNode)}
        onShowDemo={onShowDemo}
      />
      {results.error && (
        <p className="aviso-error" role="alert">
          {results.error}
        </p>
      )}
    </div>
  );

  const list = (
    <section className="zona-lista" key="list" aria-labelledby="lista-titulo">
      <h2 id="lista-titulo" className="lista-titulo">
        {actions || demo ? "Tus números" : "Números compartidos"}
        {visible.length > 0 && <span className="lista-cuenta">{visible.length}</span>}
      </h2>
      {listStatus}
      {visible.length > 0 ? (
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
      ) : (
        !loading && (
          <div className="vacio">
            {actions ? (
              <>
                <p className="vacio-numero" aria-hidden="true">
                  00000
                </p>
                <p>Aquí aparecerán tus números de {info.label}.</p>
              </>
            ) : (
              <p>No hay números apuntados para este sorteo.</p>
            )}
          </div>
        )
      )}
    </section>
  );

  const formZone = formNode ? (
    <div className="zona-form" key="form">
      {formNode}
    </div>
  ) : null;

  // On a phone the add form goes first until there are results to look at.
  const zones = hasResults ? [summary, list, formZone] : [summary, formZone, list];

  return (
    <>
      {top}
      {!demo && <DrawTabs draws={getSeasonDraws(new Date(now))} selected={draw} onSelect={setChosen} />}
      <div className={`tablero ${formNode ? "" : "tablero-solo"}`}>
        {zones}
        {below && (
          <div className="zona-extra" key="extra">
            {below}
          </div>
        )}
      </div>
    </>
  );
}
