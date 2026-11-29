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

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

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
            className="boton-secundario ancho boton-google"
            disabled={busy !== null}
            onClick={() => void run("google", auth.signInWithGoogle)}
          >
            <GoogleLogo />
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
