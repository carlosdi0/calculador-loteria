import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { HomeScreen } from "@/components/HomeScreen";

export default function Home() {
  return (
    <div className="pagina con-menu">
      <Header tagline="Apunta tus décimos y participaciones. El día del sorteo te decimos cuánto has ganado." />
      <main className="contenido">
        <HomeScreen />
      </main>
      <Footer />
    </div>
  );
}
