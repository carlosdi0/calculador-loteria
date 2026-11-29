"use client";

import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import type { ActionResult } from "@/lib/contracts";
import { LoginDialog } from "./LoginDialog";
import { ShareSection } from "./ShareSection";

function SignedInAccount({ email, onAccountLeft }: { email: string | null; onAccountLeft(message: string): void }) {
  const auth = useAuth();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<ActionResult>) {
    setBusy(true);
    setError("");
    const result = await action();
    setBusy(false);
    if (!result.ok) setError(result.message);
  }

  async function deleteAccount() {
    setBusy(true);
    setError("");
    const result = await auth.deleteAccount();
    setBusy(false);
    if (!result.ok) return setError(result.message);
    if (!result.accountRemoved) {
      onAccountLeft(
        "Hemos borrado tus números y tu enlace, pero tu cuenta con el correo sigue registrada. Puedes volver a entrar e intentar borrarla de nuevo más tarde.",
      );
    }
  }

  return (
    <>
      <p>
        Has entrado como <strong className="correo">{email}</strong>. Tus números están guardados en tu cuenta y los
        ves en cualquier dispositivo.
      </p>
      <button type="button" className="boton-secundario" disabled={busy} onClick={() => void run(auth.signOut)}>
        Cerrar sesión
      </button>

      {confirmingDelete ? (
        <div className="confirmar" role="alertdialog" aria-label="Borrar mi cuenta">
          <p>
            Se borrarán tu cuenta y todos los números que tienes guardados en ella. No se puede deshacer.
          </p>
          <div className="botones">
            <button
              type="button"
              className="boton-peligro"
              disabled={busy}
              onClick={() => void deleteAccount()}
            >
              {busy ? "Borrando…" : "Sí, borrar todo"}
            </button>
            <button type="button" className="boton-secundario" onClick={() => setConfirmingDelete(false)}>
              No, volver
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="enlace discreto" onClick={() => setConfirmingDelete(true)}>
          Borrar mi cuenta y mis números
        </button>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

export function AccountSection() {
  const auth = useAuth();
  const [loginOpen, setLoginOpen] = useState(false);
  const [leftover, setLeftover] = useState("");

  if (auth.status === "loading") return null;

  return (
    <div className="cuenta-fila">
    <section className="tarjeta cuenta" aria-labelledby="cuenta-titulo">
      <h2 id="cuenta-titulo">Tu cuenta</h2>
      {auth.status === "signedIn" ? (
        <SignedInAccount email={auth.email} onAccountLeft={setLeftover} />
      ) : (
        <>
          {leftover && (
            <p className="aviso-error" role="alert">
              {leftover}
            </p>
          )}
          <p>Tus números se guardan solo en este dispositivo. Nadie más puede verlos.</p>
          {auth.cloudAvailable && (
            <>
              <p className="ayuda">
                Si quieres, puedes guardarlos en una cuenta (es opcional) para verlos también en otro móvil u
                ordenador.
              </p>
              <button type="button" className="boton-secundario" onClick={() => setLoginOpen(true)}>
                Guardar en mi cuenta
              </button>
            </>
          )}
        </>
      )}
    </section>
    <ShareSection onSignIn={() => setLoginOpen(true)} />
    {auth.cloudAvailable && <LoginDialog open={loginOpen} onClose={() => setLoginOpen(false)} />}
    </div>
  );
}
