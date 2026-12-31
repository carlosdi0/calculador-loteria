import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";

export const metadata: Metadata = {
  title: "Privacidad",
  alternates: { canonical: "/privacidad" },
  description: "Qué guardamos de tus números de lotería, dónde y cómo borrarlo todo.",
};

export default function PrivacyPage() {
  return (
    <div className="pagina pagina-estrecha con-menu">
      <Header title="Privacidad" tagline="Lo que guardamos, dónde y cómo borrarlo. Sin letra pequeña." />
      <main className="contenido">

      <section className="tarjeta texto-largo">
        <h2>Si no tienes cuenta</h2>
        <p>
          Tus números se guardan <strong>solo en este navegador</strong>, en este móvil u ordenador. No salen de
          aquí: no los recibimos ni los puede ver nadie. Si borras los datos del navegador, se borran también tus
          números.
        </p>
      </section>

      <section className="tarjeta texto-largo">
        <h2>Si creas una cuenta (es opcional)</h2>
        <p>
          La cuenta sirve para ver tus números en otro móvil u ordenador. Guardamos tu correo y tus números (el
          número, cuánto juegas y la nota) en una base de datos Neon situada en la Unión Europea (Fráncfort). La
          web llega a ella solo a través de su propio servidor, que comprueba en cada petición que los números son de
          la persona que ha entrado. Nadie más puede leerlos, tampoco otros usuarios de la web.
        </p>
        <p>Al entrar, los números que tenías en este dispositivo se copian a tu cuenta.</p>
      </section>

      <section className="tarjeta texto-largo">
        <h2>Si compartes tus números</h2>
        <p>
          Compartir está apagado hasta que pulsas «Compartir mis números», y solo es posible con cuenta. Se crea un
          enlace que muestra tus números, cuánto juegas en cada uno, tus notas y los premios. Quien tenga el enlace
          puede verlo, aunque no tenga cuenta, pero no puede cambiar nada.
        </p>
        <p>Para apagarlo, pulsa «Dejar de compartir»: el enlace deja de funcionar para todo el mundo.</p>
      </section>

      <section className="tarjeta texto-largo">
        <h2>Si escaneas un décimo</h2>
        <p>
          La cámara solo se enciende mientras escaneas, y el número se lee en tu propio dispositivo.{" "}
          <strong>La imagen no se envía ni se guarda</strong>, tampoco si eliges una foto.
        </p>
      </section>

      <section className="tarjeta texto-largo">
        <h2>Cómo comprobamos los premios</h2>
        <p>
          Tu navegador descarga la lista completa de premios y la compara con tus números en tu propio dispositivo.
          Así <strong>tus números nunca se envían a ningún sitio</strong> para comprobarlos.
        </p>
        <p>
          Los resultados vienen de fuentes no oficiales, que pueden equivocarse. Los de Navidad y El Niño tardan
          entre 5 y 15 minutos en llegar. Los de los demás sorteos, unas horas: nuestro servidor lee de{" "}
          <a href="https://comprobarloteria.com" target="_blank" rel="noreferrer">
            Comprobar Lotería
          </a>{" "}
          los números premiados y las terminaciones, y calcula el resto con la tabla de premios del sorteo. Comprueba siempre tu décimo en{" "}
          <a href="https://www.loteriasyapuestas.es" target="_blank" rel="noreferrer">
            loteriasyapuestas.es
          </a>{" "}
          antes de cobrarlo.
        </p>
      </section>

      <section className="tarjeta texto-largo">
        <h2>Cómo borrarlo todo</h2>
        <p>
          Sin cuenta: quita tus números uno a uno con el botón «Quitar», o borra los datos del sitio en los ajustes
          de tu navegador.
        </p>
        <p>
          Con cuenta: entra y pulsa «Borrar mi cuenta y mis números». Se eliminan tu correo, tus números y tu enlace
          para compartir, y no se puede deshacer.
        </p>
      </section>

      <p className="centrado">
        <Link className="boton-secundario enlace-boton" href="/">
          Volver a mis números
        </Link>
      </p>
      </main>
    </div>
  );
}
