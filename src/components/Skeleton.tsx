type Screen = "home" | "numbers" | "account";

const TABS = ["Navidad", "El Niño"];
const TAB_DATES = ["22 dic", "6 ene"];

function CardSkeleton({ className }: { className: string }) {
  return (
    <div className={`tarjeta esqueleto-tarjeta ${className}`}>
      <span className="hueso hueso-titulo" />
      <span className="hueso" />
      <span className="hueso hueso-corto" />
    </div>
  );
}

/** Placeholder rows with the height of the real ones. */
export function ListSkeleton() {
  return (
    <div role="status">
      <span className="solo-lectores">Cargando tus números…</span>
      <div className="tarjeta tabla" aria-hidden="true">
        <ul className="tabla-filas esqueleto-filas">
          {[0, 1, 2].map((row) => (
            <li key={row}>
              <span className="hueso hueso-numero" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * The shape of a whole screen. It is what the server sends and it stays,
 * unchanged, until everything on the screen can be shown at once.
 */
export function ScreenSkeleton({ screen }: { screen: Screen }) {
  const list = (
    <div className="zona-lista">
      <div className="lista-cabecera" aria-hidden="true">
        <span className="hueso hueso-titulo" />
      </div>
      <ListSkeleton />
    </div>
  );

  return (
    <div className="esqueleto">
      {screen !== "account" && (
        <div className="pestanas esqueleto-pestanas" aria-hidden="true">
          {TABS.map((name, index) => (
            <span key={name}>
              {name}
              <small>{TAB_DATES[index]}</small>
            </span>
          ))}
        </div>
      )}
      {screen === "home" && (
        <div className="tablero tablero-inicio">
          <div className="zona-resumen" aria-hidden="true">
            <CardSkeleton className="esqueleto-resumen" />
          </div>
          {list}
          <div className="zona-lateral" aria-hidden="true">
            <CardSkeleton className="esqueleto-lateral" />
          </div>
        </div>
      )}
      {screen === "numbers" && (
        <div className="tablero tablero-numeros">
          <div className="zona-form esqueleto-form" aria-hidden="true">
            <CardSkeleton className="esqueleto-lateral" />
          </div>
          {list}
        </div>
      )}
      {screen === "account" && <CardSkeleton className="" />}
    </div>
  );
}
