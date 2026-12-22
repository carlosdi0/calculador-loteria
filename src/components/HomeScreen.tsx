"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useTickets } from "@/hooks/useTickets";
import { DECIMO_CENTS, type Ticket } from "@/lib/domain/types";
import { DrawTabs } from "./DrawTabs";
import { EndingsCard } from "./EndingsCard";
import { InstallSuggestion } from "./InstallApp";
import { MainPrizes } from "./MainPrizes";
import { Notices } from "./Notices";
import { PrizeTicker } from "./PrizeTicker";
import { Ready } from "./Ready";
import { Reveal } from "./Reveal";
import { ListSkeleton } from "./Skeleton";
import { SummaryCard } from "./SummaryCard";
import { TicketList } from "./TicketList";
import { DEMO_YEAR, chooseDraw, useSeason } from "./useSeason";

const demoTicket = (id: string, number: string, amountCents: number, note: string): Ticket => ({
  id,
  draw: "navidad",
  year: DEMO_YEAR,
  number,
  amountCents,
  note,
  createdAt: `${DEMO_YEAR}-11-01T10:00:00.000Z`,
});

const DEMO_TICKETS: Ticket[] = [
  demoTicket("e1", "79432", DECIMO_CENTS, "El Gordo de 2025"),
  demoTicket("e2", "00048", 500, "Peña del bar"),
  demoTicket("e3", "27182", 2 * DECIMO_CENTS, "Del trabajo"),
  demoTicket("e4", "31415", DECIMO_CENTS, "Lotería de la familia"),
];

function Home({ now }: { now: number }) {
  const [demo, setDemo] = useState(false);
  const { tickets, loading, error } = useTickets();
  const { draw, info, draws, results, waiting } = useSeason(now, demo);
  const visible = demo ? DEMO_TICKETS : tickets.filter((t) => t.draw === draw && t.year === info.year);
  const ownNumbers = useMemo(() => new Set(visible.map((ticket) => ticket.number)), [visible]);

  return (
    <Reveal ready={!loading && !waiting} screen="home">
      <PrizeTicker draw={draw} year={info.year} results={results} />
      <Notices />
      {demo ? (
        <div className="aviso">
          <span>
            Esto es un <strong>ejemplo</strong> con el sorteo de Navidad 2025.
          </span>
          <button type="button" onClick={() => setDemo(false)}>
            Salir del ejemplo
          </button>
        </div>
      ) : (
        <DrawTabs draws={draws} selected={draw} onSelect={chooseDraw} />
      )}

      <div className="tablero tablero-inicio">
        <div className="zona-resumen">
          <SummaryCard
            info={info}
            now={now}
            results={results}
            waiting={waiting}
            tickets={visible}
            ticketsLoading={loading && !demo}
            demo={demo}
            onShowDemo={
              demo
                ? undefined
                : () => {
                    setDemo(true);
                    window.scrollTo({ top: 0 });
                  }
            }
          />
          {results.error && (
            <p className="aviso-error" role="alert">
              {results.error}
            </p>
          )}
          {!demo && <InstallSuggestion />}
        </div>

        <TicketList
          title="Tus números"
          tickets={visible}
          results={results}
          waiting={waiting}
          winnersFirst
          headerAction={
            !demo &&
            visible.length > 0 && (
              <Link className="boton-secundario enlace-boton" href="/numeros">
                Añadir o cambiar
              </Link>
            )
          }
          status={
            !demo && (
              <>
                {loading && <ListSkeleton />}
                {error && (
                  <p className="aviso-error" role="alert">
                    {error}
                  </p>
                )}
              </>
            )
          }
          empty={
            !loading && (
              <div className="vacio">
                <p className="vacio-numero" aria-hidden="true">
                  00000
                </p>
                <p>Aún no has apuntado ningún número para {info.label}.</p>
                <Link className="boton-principal enlace-boton" href="/numeros">
                  Apuntar mis números
                </Link>
              </div>
            )
          }
        />

        <div className="zona-lateral">
          {ownNumbers.size > 0 && <EndingsCard numbers={ownNumbers} />}
          <MainPrizes draw={draw} results={results} waiting={waiting} ownNumbers={ownNumbers} />
        </div>
      </div>
    </Reveal>
  );
}

export function HomeScreen() {
  return <Ready screen="home">{(now) => <Home now={now} />}</Ready>;
}
