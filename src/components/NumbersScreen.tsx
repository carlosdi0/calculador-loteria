"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useTickets } from "@/hooks/useTickets";
import { findDayBySequence } from "@/lib/draws/season";
import type { TicketCode } from "@/lib/scan/code";
import { drawInSentence } from "./display";
import { DrawTabs } from "./DrawTabs";
import { Notices } from "./Notices";
import { Ready } from "./Ready";
import { Reveal } from "./Reveal";
import { ScanIcon } from "./ScanIcon";
import { Scanner } from "./Scanner";
import { Sheet } from "./Sheet";
import { ListSkeleton } from "./Skeleton";
import { TicketForm } from "./TicketForm";
import { TicketList } from "./TicketList";
import { chooseDraw, useSeason } from "./useSeason";
import { useWide } from "./useWide";

type Open = { mode: "add" } | { mode: "scan" } | { mode: "edit"; id: string } | null;

interface Scan {
  /** Changes with every décimo, so the form starts again with it. */
  id: number;
  /** Null once it has been added or left. */
  number: string | null;
  drawKnown: boolean;
}

function scanNotice({ drawKnown }: Scan, alreadyThere: boolean): string {
  const check = drawKnown
    ? "Leído del décimo. Comprueba el número y el sorteo."
    : "Leído del décimo, pero no sabemos de qué sorteo es. Comprueba que es este.";
  return alreadyThere ? `${check} Este número ya lo tienes apuntado.` : check;
}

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
  const season = useSeason(now, tickets);
  const { info, draws, visible, results, waiting } = season;
  const wide = useWide();
  const [open, setOpen] = useState<Open>(null);
  const editing = open?.mode === "edit" ? tickets.find((ticket) => ticket.id === open.id) : undefined;
  const [scan, setScan] = useState<Scan>({ id: 0, number: null, drawKnown: false });
  const forgetScan = () => setScan((current) => ({ ...current, number: null }));
  const close = () => {
    setOpen(null);
    if (open?.mode === "add") forgetScan();
  };
  /** The draw on screen depends on which ones have numbers: stay on this one when they change. */
  const stay = () => chooseDraw(info.date);

  function fillFrom(code: TicketCode) {
    const day = findDayBySequence(code.sequence, code.yearDigit);
    const drawKnown = draws.some(({ date }) => date === day);
    if (day && drawKnown) chooseDraw(day);
    else stay();
    setScan(({ id }) => ({ id: id + 1, number: code.number, drawKnown }));
    // On a wide screen the form is already next to the list.
    setOpen(wide ? null : { mode: "add" });
  }

  const addForm = (titleId: string) => (
    <TicketForm
      titleId={titleId}
      key={`${info.date}-${scan.id}`}
      info={info}
      waiting={loading}
      scanned={
        scan.number === null
          ? undefined
          : { number: scan.number, notice: scanNotice(scan, visible.some(({ number }) => number === scan.number)) }
      }
      onScan={() => setOpen({ mode: "scan" })}
      onSubmit={async (values) => {
        stay();
        const result = await add({ draw: info.draw, year: info.year, date: info.date, ...values });
        if (result.ok) forgetScan();
        return result;
      }}
    />
  );

  return (
    <Reveal ready={!loading && !waiting} screen="numbers">
      <Notices />
      <DrawTabs {...season} now={now} />

      <div className="tablero tablero-numeros">
        {wide && (
          <div className="zona-form">
            <div className="tarjeta">{addForm("anadir-titulo")}</div>
            <StorageNote />
          </div>
        )}

        <TicketList
          title={`Apuntados para ${drawInSentence(info)}`}
          tickets={visible}
          decimoCents={info.decimoCents}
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
        <div className="flotantes">
          <button
            type="button"
            className="flotante flotante-escanear"
            aria-label="Escanear un décimo"
            onClick={() => setOpen({ mode: "scan" })}
          >
            <ScanIcon />
          </button>
          <button type="button" className="flotante" onClick={() => setOpen({ mode: "add" })}>
            <span aria-hidden="true">+</span> Añadir número
          </button>
        </div>
      )}

      <Sheet open={open?.mode === "add" || open?.mode === "scan" || Boolean(editing)} onClose={close} labelledBy={SHEET_TITLE_ID}>
        {open?.mode === "add" && addForm(SHEET_TITLE_ID)}
        {open?.mode === "scan" && (
          <Scanner
            titleId={SHEET_TITLE_ID}
            onRead={fillFrom}
            onTypeInstead={() => setOpen(wide ? null : { mode: "add" })}
          />
        )}
        {editing && (
          <TicketForm
            key={editing.id}
            titleId={SHEET_TITLE_ID}
            info={info}
            editing={editing}
            onSubmit={(values) => update(editing.id, values)}
            onRemove={() => {
              stay();
              return remove(editing.id);
            }}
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
