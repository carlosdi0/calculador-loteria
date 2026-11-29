import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { TicketsApp } from "@/components/TicketsApp";

export default function Home() {
  return (
    <main className="app">
      <Header />
      <TicketsApp />
      <Footer />
    </main>
  );
}
