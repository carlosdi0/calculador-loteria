"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useTickets } from "@/hooks/useTickets";
import { DrawTabs } from "./DrawTabs";
import { Notices } from "./Notices";
import { Ready } from "./Ready";
import { Reveal } from "./Reveal";
import { Sheet } from "./Sheet";
import { ListSkeleton } from "./Skeleton";
import { TicketForm } from "./TicketForm";
import { TicketList } from "./TicketList";
import { chooseDraw, useSeason } from "./useSeason";
import { useWide } from "./useWide";

type Open = { mode: "add" } | { mode: "edit"; id: string } | null;

const SHEET_TITLE_ID = "hoja-titulo";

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
  const { draw, info, draws, results, waiting } = useSeason(now);
  const wide = useWide();
  const [open, setOpen] = useState<Open>(null);
  const visible = tickets.filter((t) => t.draw === draw && t.year === info.year);
  const editing = open?.mode === "edit" ? tickets.find((ticket) => ticket.id === open.id) : undefined;
  const close = () => setOpen(null);

  const addForm = (titleId: string) => (
    <TicketForm
      titleId={titleId}
      drawLabel={info.label}
      year={info.year}
      waiting={loading}
      onSubmit={(values) => add({ draw, year: info.year, ...values })}
    />
  );

  return (
    <Reveal ready={!loading && !waiting} screen="numbers">
      <Notices />
      <DrawTabs draws={draws} selected={draw} onSelect={chooseDraw} />

      <div className="tablero tablero-numeros">
        {wide && (
          <div className="zona-form">
            <div className="tarjeta">{addForm("anadir-titulo")}</div>
            <StorageNote />
          </div>
        )}

        <TicketList
          title={`Apuntados para ${draw === "navidad" ? "Navidad" : "El Niño"}`}
          tickets={visible}
          results={results}
          waiting={waiting}
          showEndings
          onEdit={(ticket) => setOpen({ mode: "edit", id: ticket.id })}
          status={
            <>
              {loading && <ListSkeleton />}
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
        {!wide && <StorageNote />}
      </div>

      {!wide && (
        <button type="button" className="flotante" onClick={() => setOpen({ mode: "add" })}>
          <span aria-hidden="true">+</span> Añadir número
        </button>
      )}

      <Sheet open={open?.mode === "add" || Boolean(editing)} onClose={close} labelledBy={SHEET_TITLE_ID}>
        {open?.mode === "add" && addForm(SHEET_TITLE_ID)}
        {editing && (
          <TicketForm
            key={editing.id}
            titleId={SHEET_TITLE_ID}
            drawLabel={info.label}
            year={editing.year}
            editing={editing}
            onSubmit={(values) => update(editing.id, values)}
            onRemove={() => remove(editing.id)}
            onDone={close}
          />
        )}
      </Sheet>
    </Reveal>
  );
}

export function NumbersScreen() {
  return <Ready screen="numbers">{(now) => <Numbers now={now} />}</Ready>;
}
