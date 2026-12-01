import { useMemo } from "react";
import { countByEnding } from "@/lib/draws/endings";

interface Props {
  numbers: Iterable<string>;
}

/** How many of the numbers end in each digit, to see at a glance which endings are covered. */
export function EndingsCard({ numbers }: Props) {
  const counts = useMemo(() => countByEnding(numbers), [numbers]);
  const missing = counts.filter((count) => count === 0).length;

  return (
    <section className="tarjeta terminaciones" aria-labelledby="terminaciones-titulo">
      <h2 id="terminaciones-titulo">Terminaciones</h2>
      <p className="ayuda">
        {missing === 0
          ? "Tienes números acabados en todas las cifras."
          : `Números que tienes acabados en cada cifra. Te ${missing === 1 ? "falta 1" : `faltan ${missing}`}.`}
      </p>
      <ul className="terminaciones-lista">
        {counts.map((count, digit) => (
          <li key={digit} className={count === 0 ? "sin-numeros" : undefined}>
            <span className="terminacion-cifra">
              <span className="solo-lectores">Acabados en </span>
              {digit}
              <span className="solo-lectores">:</span>
            </span>
            <span className="terminacion-cuenta">
              {count}
              <span className="solo-lectores"> {count === 1 ? "número" : "números"}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
