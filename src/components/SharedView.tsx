"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { useSharedList } from "@/hooks/useSharedList";
import type { Ticket } from "@/lib/domain/types";
import { readShareToken } from "@/lib/shares";
import { DrawTabs } from "./DrawTabs";
import { EndingsCard } from "./EndingsCard";
import { MainPrizes } from "./MainPrizes";
import { Reveal } from "./Reveal";
import { ScreenSkeleton } from "./Skeleton";
import { SummaryCard } from "./SummaryCard";
import { TicketList } from "./TicketList";
import { useNow } from "./useNow";
import { chooseDraw, useSeason } from "./useSeason";

function subscribeToHash(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

const readHash = () => window.location.hash;
const serverHash = () => null;

function Message({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <section className="tarjeta resumen" aria-live="polite">
      <p className="grande">{title}</p>
      {children}
    </section>
  );
}

const startOwnList = (
  <p>
    <Link className="boton-secundario enlace-boton" href="/">
      Empezar mi propia lista
    </Link>
  </p>
);

function SharedList({ now, tickets }: { now: number; tickets: Ticket[] }) {
  const { draw, info, draws, results, waiting } = useSeason(now);
  const visible = tickets.filter((t) => t.draw === draw && t.year === info.year);
  const numbers = useMemo(() => new Set(visible.map((ticket) => ticket.number)), [visible]);

  return (
    <Reveal ready={!waiting} screen="home">
      <div className="aviso">
        <span>Estás viendo los números que alguien ha compartido contigo.</span>
        <Link href="/">Empezar mi propia lista</Link>
      </div>
      <DrawTabs draws={draws} selected={draw} onSelect={chooseDraw} />
      <div className="tablero tablero-inicio">
        <div className="zona-resumen">
          <SummaryCard info={info} now={now} results={results} waiting={waiting} tickets={visible} />
          {results.error && (
            <p className="aviso-error" role="alert">
              {results.error}
            </p>
          )}
        </div>
        <TicketList
          title="Números compartidos"
          tickets={visible}
          results={results}
          waiting={waiting}
          winnersFirst
          empty={
            <div className="vacio">
              <p>No hay números apuntados para este sorteo.</p>
            </div>
          }
        />
        <div className="zona-lateral">
          {numbers.size > 0 && <EndingsCard numbers={numbers} />}
          <MainPrizes draw={draw} results={results} waiting={waiting} ownNumbers={numbers} />
        </div>
      </div>
    </Reveal>
  );
}

export function SharedView() {
  const now = useNow();
  const hash = useSyncExternalStore(subscribeToHash, readHash, serverHash);
  const list = useSharedList(hash === null ? null : readShareToken(hash));

  if (now === null || hash === null || list.loading) {
    return <ScreenSkeleton screen="home" />;
  }
  if (list.notFound) {
    return (
      <Message title="Este enlace no existe o ya no se comparte">
        <p>Pide a quien te lo envió que lo vuelva a compartir.</p>
        {startOwnList}
      </Message>
    );
  }
  if (list.error) {
    return (
      <p className="aviso-error" role="alert">
        {list.error}
      </p>
    );
  }

  return <SharedList now={now} tickets={list.tickets} />;
}
