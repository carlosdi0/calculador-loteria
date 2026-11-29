"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { useTickets } from "@/hooks/useTickets";
import { DrawTabs } from "./DrawTabs";
import { Notices } from "./Notices";
import { Ready } from "./Ready";
import { TicketForm } from "./TicketForm";
import { TicketList } from "./TicketList";
import { chooseDraw, useSeason } from "./useSeason";

function StorageNote() {
  const auth = useAuth();
  if (auth.status === "loading") return null;
  if (auth.status === "signedIn") {
    return <p className="ayuda donde">Se guardan en tu cuenta. Los ves en cualquier dispositivo.</p>;
  }
  return (
    <p className="ayuda donde">
      Se guardan solo en este dispositivo.
      {auth.cloudAvailable && (
        <>
          {" "}
          Para verlos en otro móvil u ordenador, ve a <Link href="/cuenta">Mi cuenta</Link>.
        </>
      )}
    </p>
  );
}

function Numbers({ now }: { now: number }) {
  const { tickets, loading, error, add, update, remove } = useTickets();
  const { draw, info, draws, results } = useSeason(now);
  const visible = tickets.filter((t) => t.draw === draw && t.year === info.year);

  return (
    <>
      <Notices />
      <DrawTabs draws={draws} selected={draw} onSelect={chooseDraw} />

      <div className="tablero tablero-numeros">
        <div className="zona-form">
          <TicketForm draw={draw} year={info.year} drawLabel={info.label} waiting={loading} onAdd={add} />
          <StorageNote />
        </div>

        <TicketList
          title={`Apuntados para ${draw === "navidad" ? "Navidad" : "El Niño"}`}
          tickets={visible}
          results={results}
          actions={{ update: (id, note) => update(id, { note }), remove }}
          status={
            <>
              {loading && <p className="ayuda">Cargando tus números…</p>}
              {error && (
                <p className="aviso-error" role="alert">
                  {error}
                </p>
              )}
            </>
          }
          empty={
            !loading && (
              <div className="vacio">
                <p className="vacio-numero" aria-hidden="true">
                  00000
                </p>
                <p>Aquí aparecerán los números que apuntes.</p>
              </div>
            )
          }
        />
      </div>
    </>
  );
}

export function NumbersScreen() {
  return <Ready>{(now) => <Numbers now={now} />}</Ready>;
}
