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
            Apunta el número de cada décimo o participación de la <strong>Lotería de Navidad</strong> (22 de
            diciembre) o del <strong>Sorteo de El Niño</strong> (6 de enero) y cuánto juegas en él. No hace falta
            cuenta: se guardan en tu navegador.
          </p>
          <p>
            El día del sorteo los resultados se actualizan solos cada minuto. Verás qué le ha tocado a cada número, lo
            que se queda Hacienda y si ganas o pierdes frente a lo que has jugado.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
