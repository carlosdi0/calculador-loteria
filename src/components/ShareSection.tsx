"use client";

import { useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useShare } from "@/hooks/useShare";
import type { ActionResult } from "@/lib/contracts";

type Busy = "enable" | "disable" | null;

function ShareLink({ url, onDisable }: { url: string; onDisable(): Promise<ActionResult> }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const canSend = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function copy() {
    setMessage("");
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 4000);
    } catch {
      inputRef.current?.focus();
      inputRef.current?.select();
      setMessage("No hemos podido copiarlo solo. El enlace está seleccionado: cópialo a mano.");
    }
  }

  async function send() {
    setMessage("");
    try {
      await navigator.share({ title: "Mis números de lotería", url });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setMessage("No hemos podido abrir el menú de compartir. Copia el enlace y envíalo tú.");
    }
  }

  async function disable() {
    setBusy(true);
    const result = await onDisable();
    setBusy(false);
    if (!result.ok) setMessage(result.message);
  }

  return (
    <>
      <p>Cualquiera que tenga este enlace puede ver tus números. No puede cambiar nada.</p>
      <label htmlFor="enlace-compartir" className="solo-lectores">
        Enlace para compartir
      </label>
      <input
        ref={inputRef}
        id="enlace-compartir"
        className="campo enlace-campo"
        readOnly
        value={url}
        onFocus={(event) => event.currentTarget.select()}
      />
      <div className="botones">
        <button type="button" className="boton-secundario" onClick={() => void copy()}>
          Copiar enlace
        </button>
        {canSend && (
          <button type="button" className="boton-secundario" onClick={() => void send()}>
            Enviar…
          </button>
        )}
      </div>
      <p className="ayuda" role="status">
        {copied ? "Copiado. Ya puedes pegarlo en un mensaje." : ""}
      </p>

      {confirming ? (
        <div className="confirmar" role="alertdialog" aria-label="Dejar de compartir">
          <p>El enlace dejará de funcionar para todas las personas que lo tengan. Podrás crear otro cuando quieras.</p>
          <div className="botones">
            <button type="button" className="boton-peligro" disabled={busy} onClick={() => void disable()}>
              {busy ? "Un momento…" : "Sí, dejar de compartir"}
            </button>
            <button type="button" className="boton-secundario" onClick={() => setConfirming(false)}>
              No, seguir compartiendo
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="enlace discreto" onClick={() => setConfirming(true)}>
          Dejar de compartir
        </button>
      )}
      {message && (
        <p className="error" role="alert">
          {message}
        </p>
      )}
    </>
  );
}

export function ShareSection({ onSignIn }: { onSignIn(): void }) {
  const auth = useAuth();
  const share = useShare();
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState("");

  if (!auth.cloudAvailable || auth.status === "loading") return null;

  async function enable() {
    setBusy("enable");
    setError("");
    const result = await share.enable();
    setBusy(null);
    if (!result.ok) setError(result.message);
  }

  return (
    <section className="tarjeta cuenta" aria-labelledby="compartir-titulo">
      <h2 id="compartir-titulo">Compartir mis números</h2>
      {share.status === "unavailable" && (
        <>
          <p>Para compartir tus números con otra persona, guárdalos antes en tu cuenta.</p>
          <button type="button" className="boton-secundario" onClick={onSignIn}>
            Guardar en mi cuenta y compartir
          </button>
        </>
      )}
      {share.status === "loading" && <p className="ayuda">Cargando…</p>}
      {share.status === "off" && (
        <>
          <p>
            Puedes crear un enlace para que otra persona vea tus números, cuánto juegas, tus notas y, el día del
            sorteo, los premios. Solo puede mirar: no puede cambiar nada.
          </p>
          <button type="button" className="boton-secundario" disabled={busy !== null} onClick={() => void enable()}>
            {busy === "enable" ? "Creando enlace…" : "Compartir mis números"}
          </button>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </>
      )}
      {share.status === "on" && share.url && <ShareLink url={share.url} onDisable={share.disable} />}
    </section>
  );
}
