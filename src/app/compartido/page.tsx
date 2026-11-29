import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { SharedView } from "@/components/SharedView";

export const metadata: Metadata = {
  title: "Números compartidos",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function SharedPage() {
  return (
    <div className="pagina">
      <Header tagline="Números compartidos contigo. Solo puedes mirarlos." nav={false} />
      <main className="contenido">
        <SharedView />
      </main>
      <Footer />
    </div>
  );
}
