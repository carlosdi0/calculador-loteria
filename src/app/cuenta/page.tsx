import type { Metadata } from "next";
import { AccountScreen } from "@/components/AccountScreen";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

export const metadata: Metadata = {
  title: "Mi cuenta",
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <div className="pagina con-menu">
      <Header title="Mi cuenta" tagline="Guarda tus números para verlos en cualquier dispositivo y compártelos, si quieres." />
      <main className="contenido">
        <AccountScreen />
      </main>
      <Footer />
    </div>
  );
}
