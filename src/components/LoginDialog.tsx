"use client";

import { useEffect, useRef, useState } from "react";
import type { ActionResult } from "@/lib/contracts";
import { useAuth } from "@/hooks/useAuth";

interface Props {
  open: boolean;
  onClose(): void;
}

type Step = "email" | "code";

const CODE_LENGTH = 6;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function LoginSteps({ onDone }: { onDone(): void }) {
  const auth = useAuth();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"google" | "send" | "verify" | null>(null);
  const [error, setError] = useState("");
  const [resent, setResent] = useState(false);

  async function run(kind: NonNullable<typeof busy>, action: () => Promise<ActionResult>): Promise<boolean> {
    setBusy(kind);
    setError("");
    const result = await action();
    setBusy(null);
    if (!result.ok) setError(result.message);
    return result.ok;
  }

  async function sendCode(event?: React.FormEvent) {
    event?.preventDefault();
    const address = email.trim();
    if (!EMAIL_PATTERN.test(address)) return setError("Escribe tu correo electrónico completo.");
    const isResend = step === "code";
    if (await run("send", () => auth.sendEmailCode(address))) {
      setStep("code");
      setCode("");
      setResent(isResend);
    }
  }

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    if (code.length !== CODE_LENGTH) return setError("El código tiene 6 cifras.");
    if (await run("verify", () => auth.verifyEmailCode(email.trim(), code))) onDone();
  }

  return (
    <>
      <h2 id="login-titulo">Guardar en mi cuenta</h2>
      <p className="ayuda">
        Es opcional. Sirve para ver tus números en otro móvil u ordenador. Los que tienes en este dispositivo se
        copiarán a tu cuenta.
      </p>

      {step === "email" ? (
        <>
          <button
            type="button"
            className="boton-secundario ancho"
            disabled={busy !== null}
            onClick={() => void run("google", auth.signInWithGoogle)}
          >
            {busy === "google" ? "Abriendo Google…" : "Continuar con Google"}
          </button>

          <p className="separador">o con tu correo</p>

          <form onSubmit={sendCode} noValidate className="login-form">
            <label htmlFor="login-email">Tu correo electrónico</label>
            <input
              id="login-email"
              className="campo"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="nombre@correo.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <button type="submit" className="boton-principal" disabled={busy !== null}>
              {busy === "send" ? "Enviando…" : "Enviar código"}
            </button>
          </form>
        </>
      ) : (
        <form onSubmit={verify} noValidate className="login-form">
          <p aria-live="polite">
            {resent ? "Te lo hemos vuelto a enviar. " : ""}Te hemos enviado un código de 6 cifras a{" "}
            <strong>{email.trim()}</strong>. Mira también en la carpeta de correo no deseado.
          </p>
          <label htmlFor="login-code">Código de 6 cifras</label>
          <input
            id="login-code"
            className="campo input-numero"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={CODE_LENGTH}
            placeholder="000000"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
          />
          <button type="submit" className="boton-principal" disabled={busy !== null}>
            {busy === "verify" ? "Comprobando…" : "Entrar"}
          </button>
          <div className="botones">
            <button type="button" className="boton-secundario" disabled={busy !== null} onClick={() => void sendCode()}>
              {busy === "send" ? "Enviando…" : "Enviar otro código"}
            </button>
            <button
              type="button"
              className="boton-secundario"
              disabled={busy !== null}
              onClick={() => {
                setStep("email");
                setError("");
              }}
            >
              Cambiar el correo
            </button>
          </div>
        </form>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

export function LoginDialog({ open, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={dialogRef} className="dialogo" aria-labelledby="login-titulo" onClose={onClose}>
      {open && <LoginSteps onDone={onClose} />}
      <button type="button" className="boton-secundario ancho" onClick={onClose}>
        Ahora no
      </button>
    </dialog>
  );
}
