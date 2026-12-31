import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { HomeScreen } from "@/components/HomeScreen";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <div className="pagina con-menu con-rotulo">
      <Header tagline="Apunta tus décimos y participaciones. El día del sorteo te decimos cuánto has ganado." />
      <main className="contenido">
        <HomeScreen />
        {/* Rendered on the server: the only text a crawler sees before the app loads. */}
        <section className="tarjeta texto-largo" aria-labelledby="como-funciona">
          <h2 id="como-funciona">Cómo funciona</h2>
          <p>
            Elige el sorteo y apunta el número de cada décimo o participación: <strong>Lotería de Navidad</strong>,{" "}
            <strong>El Niño</strong> o cualquier sorteo de <strong>Lotería Nacional</strong> de los jueves, los sábados
            y los especiales. También puedes escanear el décimo con la cámara. No hace falta cuenta: se guardan en tu navegador.
          </p>
          <p>
            En Navidad y El Niño los resultados se actualizan solos cada minuto. En los demás sorteos aparecen unas
            horas después. Verás qué le ha tocado a cada número, lo
            que se queda Hacienda y si ganas o pierdes frente a lo que has jugado.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
