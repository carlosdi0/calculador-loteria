"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useSharedList } from "@/hooks/useSharedList";
import { readShareToken } from "@/lib/shares";
import { SeasonView } from "./SeasonView";
import { useNow } from "./useNow";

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

export function SharedView() {
  const now = useNow();
  const hash = useSyncExternalStore(subscribeToHash, readHash, serverHash);
  const list = useSharedList(hash === null ? null : readShareToken(hash));

  if (now === null || hash === null || list.loading) {
    return <p className="tarjeta cargando" aria-live="polite">Cargando…</p>;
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

  return (
    <SeasonView
      now={now}
      tickets={list.tickets}
      top={
        <div className="aviso-ejemplo">
          <span>Estás viendo los números que alguien ha compartido contigo.</span>
          <Link href="/">Empezar mi propia lista</Link>
        </div>
      }
    />
  );
}
