import Link from "next/link";

export const OFFICIAL_CHECK_URL = "https://www.loteriasyapuestas.es";

export function OfficialLink() {
  return (
    <a href={OFFICIAL_CHECK_URL} target="_blank" rel="noreferrer">
      loteriasyapuestas.es
    </a>
  );
}

export function Footer() {
  return (
    <footer className="pie">
      <div className="pie-dentro">
        <p>
          Los resultados vienen de una fuente no oficial y son orientativos: comprueba siempre tu décimo en{" "}
          <OfficialLink /> antes de cobrarlo.
        </p>
        <p>
          Los premios de más de 40.000 € por décimo pagan un 20 % a Hacienda por lo que exceda de esa cantidad. Los
          premios de más de 2.000 € se cobran en el banco.
        </p>
        <p className="pie-enlaces">
          <Link href="/privacidad">Privacidad: qué guardamos y dónde</Link>
        </p>
      </div>
    </footer>
  );
}
