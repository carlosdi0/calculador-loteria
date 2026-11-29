import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { TicketsApp } from "@/components/TicketsApp";

export default function Home() {
  return (
    <div className="pagina">
      <Header tagline="Apunta tus décimos y participaciones. El día del sorteo te decimos cuánto has ganado." />
      <main className="contenido">
        <TicketsApp />
      </main>
      <Footer />
    </div>
  );
}
