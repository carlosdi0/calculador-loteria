import { useMemo } from "react";
import type { Ticket } from "@/lib/domain/types";
import { countByEnding } from "@/lib/draws/endings";

interface Props {
  tickets: Ticket[];
}

/** One line with how many different numbers end in each digit, to see which endings are covered. */
export function EndingsBar({ tickets }: Props) {
  const counts = useMemo(() => countByEnding(new Set(tickets.map(({ number }) => number))), [tickets]);
  const missing = counts.filter((count) => count === 0).length;

  return (
    <section className="terminaciones" aria-labelledby="terminaciones-titulo">
      <h3 id="terminaciones-titulo">
        Terminaciones
        <small>{missing === 0 ? "Las tienes todas" : missing === 1 ? "Te falta 1" : `Te faltan ${missing}`}</small>
      </h3>
      <ul>
        {counts.map((count, digit) => (
          <li key={digit} className={count === 0 ? "sin-numeros" : undefined}>
            <span className="solo-lectores">Acabados en </span>
            <strong>{digit}</strong>
            <span className="solo-lectores">:</span>
            <span>
              {count}
              <span className="solo-lectores"> {count === 1 ? "número" : "números"}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
