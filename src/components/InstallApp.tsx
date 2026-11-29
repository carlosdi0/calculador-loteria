"use client";

import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import type { InstallMode } from "@/lib/install/platform";
import { Sheet } from "./Sheet";
import { dismissInstall, promptInstall, useInstallDismissed, useInstallMode } from "./useInstall";

function ShareIcon() {
  return (
    <svg className="icono-compartir" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 15V3m0 0L8 7m4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
    </svg>
  );
}

function IosSteps() {
  const auth = useAuth();
  return (
    <>
      <ol className="instrucciones">
        <li>
          <span>
            Pulsa <strong>Compartir</strong> <ShareIcon /> en la barra del navegador. Si no lo ves, está dentro del
            menú que hay junto a la dirección.
          </span>
        </li>
        <li>
          <span>
            Baja y elige <strong>Añadir a pantalla de inicio</strong>.
          </span>
        </li>
        <li>
          <span>
            Pulsa <strong>Añadir</strong>.
          </span>
        </li>
      </ol>
      {auth.status === "guest" && (
        <p className="ayuda">
          En iPhone la app instalada guarda los números aparte de los del navegador y puede empezar vacía.
          {auth.cloudAvailable && " Si entras con tu cuenta, los verás en los dos sitios."}
        </p>
      )}
    </>
  );
}

function InstallSheet({ mode, titleId, onClose }: { mode: InstallMode; titleId: string; onClose(): void }) {
  const [busy, setBusy] = useState(false);

  async function install() {
    setBusy(true);
    const accepted = await promptInstall();
    setBusy(false);
    if (accepted) onClose();
  }

  return (
    <div className="instalar">
      <h2 id={titleId}>Instalar la app</h2>
      <p>
        Tendrás su icono en la pantalla de inicio y se abrirá a pantalla completa, como cualquier otra app. No pasa por
        ninguna tienda.
      </p>
      {mode === "ios" ? (
        <IosSteps />
      ) : (
        <button type="button" className="boton-principal ancho" disabled={busy} onClick={() => void install()}>
          Instalar
        </button>
      )}
    </div>
  );
}

/** What both entry points share: how to install here, a way to open the sheet, and the sheet itself. */
function useInstallSheet(titleId: string) {
  const mode = useInstallMode();
  const [open, setOpen] = useState(false);
  const sheet = (
    <Sheet open={open && mode !== "none"} onClose={() => setOpen(false)} labelledBy={titleId}>
      <InstallSheet mode={mode} titleId={titleId} onClose={() => setOpen(false)} />
    </Sheet>
  );
  return { mode, show: () => setOpen(true), sheet };
}

/** A suggestion on the home screen. It goes away for good with "Ahora no". */
export function InstallSuggestion() {
  const { mode, show, sheet } = useInstallSheet("instalar-aviso-titulo");
  const dismissed = useInstallDismissed();
  if (mode === "none" || dismissed) return null;

  return (
    <>
      <div className="aviso aviso-neutro">
        <span>
          <strong>Tenla a mano.</strong> Instala la app y ábrela con un toque el día del sorteo.
        </span>
        <span className="aviso-acciones">
          <button type="button" onClick={show}>
            Instalar
          </button>
          <button type="button" onClick={dismissInstall}>
            Ahora no
          </button>
        </span>
      </div>
      {sheet}
    </>
  );
}

/** Always there on the account screen while the app can be installed. */
export function InstallCard() {
  const { mode, show, sheet } = useInstallSheet("instalar-tarjeta-titulo");
  if (mode === "none") return null;

  return (
    <section className="tarjeta cuenta" aria-labelledby="instalar-titulo">
      <h2 id="instalar-titulo">Instalar la app</h2>
      <p className="ayuda">Ponla en la pantalla de inicio para abrirla con un toque.</p>
      <button type="button" className="boton-secundario" onClick={show}>
        Instalar
      </button>
      {sheet}
    </section>
  );
}
