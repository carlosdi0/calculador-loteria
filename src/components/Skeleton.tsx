/** Placeholder rows with the height of the real ones, so nothing jumps when the numbers arrive. */
export function ListSkeleton() {
  return (
    <div role="status">
      <span className="solo-lectores">Cargando tus números…</span>
      <div className="esqueleto-orden" aria-hidden="true" />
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

export function EndingsSkeleton() {
  return (
    <div className="tarjeta esqueleto-terminaciones" aria-hidden="true">
      <span className="hueso hueso-titulo" />
    </div>
  );
}

/** What the server sends: the shape of a screen before the browser knows the date. */
export function ScreenSkeleton({ tabs = false }: { tabs?: boolean }) {
  return (
    <div className="esqueleto" role="status">
      <span className="solo-lectores">Cargando…</span>
      {tabs && <div className="pestanas esqueleto-pestanas" aria-hidden="true" />}
      <div className="tarjeta esqueleto-tarjeta" aria-hidden="true">
        <span className="hueso hueso-titulo" />
        <span className="hueso" />
        <span className="hueso hueso-corto" />
      </div>
    </div>
  );
}
