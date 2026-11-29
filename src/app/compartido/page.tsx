import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { SharedView } from "@/components/SharedView";

export const metadata: Metadata = {
  title: "Números compartidos",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function SharedPage() {
  return (
    <main className="app">
      <header className="cabecera">
        <h1>Calculador de Lotería</h1>
        <p>Números compartidos contigo. Solo puedes mirarlos.</p>
      </header>
      <SharedView />
      <Footer />
    </main>
  );
}
