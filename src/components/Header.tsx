import Link from "next/link";
import { MainNav } from "./MainNav";

const APP_NAME = "Calculador de Lotería";

function Emblem() {
  return (
    <svg className="emblema" viewBox="0 0 40 28" aria-hidden="true">
      <path d="M4 0h32a4 4 0 0 1 4 4v6a4 4 0 0 0 0 8v6a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4v-6a4 4 0 0 0 0-8V4a4 4 0 0 1 4-4Z" />
      <path className="emblema-corte" d="M27 4v20" />
    </svg>
  );
}

interface Props {
  /** Page title. Without it the app name is the heading (home and shared list). */
  title?: string;
  tagline: string;
  /** False on pages opened by someone who is not the owner of the list. */
  nav?: boolean;
}

export function Header({ title, tagline, nav = true }: Props) {
  return (
    <header className="hero">
      <div className="hero-dentro">
        <div className="hero-barra">
          {title ? (
            <Link className="marca" href="/">
              <Emblem />
              {APP_NAME}
            </Link>
          ) : (
            <h1 className="marca">
              <Emblem />
              {APP_NAME}
            </h1>
          )}
          {nav && <MainNav />}
        </div>
        {title && <h1 className="hero-titulo">{title}</h1>}
        <p>{tagline}</p>
      </div>
    </header>
  );
}
