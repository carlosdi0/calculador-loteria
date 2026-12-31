"use client";

import { useEffect, useRef, useState } from "react";
import { isSameCode, type TicketCode } from "@/lib/scan/code";
import { grabStrip, readPhoto } from "@/lib/scan/image";
import { createCodeReader, type CodeReader } from "@/lib/scan/reader";

const PAUSE_MS = 120;
const HINT_AFTER_MS = 9_000;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Camera = "starting" | "on" | "off";
type Message = "loading" | "aim" | "hint" | "photo" | "photoFailed" | "readerFailed" | "noCamera";

const MESSAGES: Record<Message, string> = {
  loading: "Preparando el lector…",
  aim: "Encaja el décimo en el marco.",
  hint: "Acércalo hasta llenar el marco y busca buena luz, sin reflejos.",
  photo: "Leyendo la foto…",
  photoFailed: "No hemos podido leer esa foto. Prueba con otra más cerca y sin reflejos, o escribe el número.",
  readerFailed: "No hemos podido preparar el lector. Mira tu conexión o escribe el número.",
  noCamera: "No podemos usar la cámara. Haz una foto al décimo o elige una que ya tengas.",
};

interface Props {
  titleId: string;
  onRead(code: TicketCode): void;
  onTypeInstead(): void;
}

/** Reads a décimo with the camera or from a photo. Nothing leaves the device. */
export function Scanner({ titleId, onRead, onTypeInstead }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const readerRef = useRef<Promise<CodeReader> | null>(null);
  const busyWithPhoto = useRef(false);
  const onReadRef = useRef(onRead);
  const [camera, setCamera] = useState<Camera>("starting");
  const [message, setMessage] = useState<Message>("loading");

  useEffect(() => {
    onReadRef.current = onRead;
  });

  useEffect(() => {
    let closed = false;
    let stream: MediaStream | null = null;
    const loading = createCodeReader();
    readerRef.current = loading;

    async function startCamera(): Promise<boolean> {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } },
        });
        const video = videoRef.current;
        if (closed || !video) return false;
        video.srcObject = stream;
        await video.play();
        if (!closed) setCamera("on");
        return true;
      } catch {
        if (!closed) setCamera("off");
        return false;
      }
    }

    async function run() {
      const [hasCamera, reader] = await Promise.all([startCamera(), loading.catch(() => null)]);
      if (closed) return;
      if (!reader) return setMessage("readerFailed");
      if (!hasCamera) return setMessage((current) => (current === "loading" ? "noCamera" : current));
      setMessage((current) => (current === "loading" ? "aim" : current));

      const startedAt = performance.now();
      let last: TicketCode | null = null;
      let attempt = 0;
      while (!closed) {
        const video = videoRef.current;
        const frame = frameRef.current;
        if (video && frame && video.videoWidth > 0 && !busyWithPhoto.current) {
          const code = await reader.read(grabStrip(video, frame, attempt++)).catch(() => null);
          if (closed) return;
          // Two readings in a row must match: a blurred digit rarely fails twice the same way.
          if (isSameCode(code, last) && code && !busyWithPhoto.current) return onReadRef.current(code);
          if (code) last = code;
          if (performance.now() - startedAt > HINT_AFTER_MS) {
            setMessage((current) => (current === "aim" ? "hint" : current));
          }
        }
        await pause(PAUSE_MS);
      }
    }

    void run();
    return () => {
      closed = true;
      stream?.getTracks().forEach((track) => track.stop());
      loading.then((reader) => reader.close()).catch(() => {});
    };
  }, []);

  async function pickPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !readerRef.current) return;
    busyWithPhoto.current = true;
    setMessage("photo");
    const reader = await readerRef.current.catch(() => null);
    const code = reader && (await readPhoto(file, reader).catch(() => null));
    busyWithPhoto.current = false;
    if (code) onReadRef.current(code);
    else setMessage(reader ? "photoFailed" : "readerFailed");
  }

  const reading = message === "photo";
  return (
    <div className="escaner">
      <h2 id={titleId}>Escanear un décimo</h2>
      <p className="ayuda">Leemos la línea de números de abajo. La imagen no sale de este dispositivo.</p>

      {camera !== "off" && (
        <div className="visor">
          <video ref={videoRef} playsInline muted aria-label="Lo que ve la cámara" />
          <div ref={frameRef} className="visor-marco" aria-hidden="true">
            <span className="visor-linea" />
          </div>
        </div>
      )}

      <p className="escaner-estado" role="status">
        {MESSAGES[message]}
      </p>

      <label className={`boton-secundario enlace-boton elegir-foto ${reading ? "ocupado" : ""}`}>
        <input type="file" accept="image/*" disabled={reading} onChange={(event) => void pickPhoto(event)} />
        {camera === "off" ? "Hacer o elegir una foto" : "Usar una foto"}
      </label>
      <button type="button" className="enlace escaner-manual" onClick={onTypeInstead}>
        Escribir el número
      </button>
    </div>
  );
}
