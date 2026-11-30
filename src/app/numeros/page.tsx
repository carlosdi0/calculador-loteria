import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { NumbersScreen } from "@/components/NumbersScreen";

export const metadata: Metadata = {
  title: "Mis números",
  alternates: { canonical: "/numeros" },
};

export default function NumbersPage() {
  return (
    <div className="pagina con-menu">
      <Header title="Mis números" tagline="Apunta aquí tus décimos y participaciones." />
      <main className="contenido">
        <NumbersScreen />
      </main>
      <Footer />
    </div>
  );
}
