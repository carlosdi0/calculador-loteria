import type { DrawResultsState } from "@/lib/contracts";
import type { DrawId } from "@/lib/domain/types";
import { formatCount, formatEuros } from "@/lib/draws/format";
import { MAIN_PRIZE_TIERS, SMALL_PRIZE_TIERS, type PrizeTier } from "@/lib/draws/mainPrizes";

interface Props {
  draw: DrawId;
  results: DrawResultsState;
  /** Results are on their way. */
  waiting: boolean;
  /** Numbers of the person, to mark the ones that got a main prize. */
  ownNumbers: ReadonlySet<string>;
}

function TierName({ tier }: { tier: PrizeTier }) {
  return (
    <p className="premio-nombre">
      <strong>{tier.label}</strong>
      <span>
        {formatEuros(tier.perDecimoCents)} al décimo
        {tier.count > 1 && ` · ${formatCount(tier.count)} premios`}
      </span>
    </p>
  );
}

/** The big prizes of the draw: what they pay before the draw, the numbers once they come out. */
export function MainPrizes({ draw, results, waiting, ownNumbers }: Props) {
  const phase = results.status?.phase;
  const hasResults = waiting || phase === "in_progress" || phase === "finished";

  return (
    <section className="tarjeta premios" aria-labelledby="premios-titulo">
      <h2 id="premios-titulo">{hasResults ? "Números premiados" : "Premios principales"}</h2>
      <p className="ayuda">
        {hasResults
          ? waiting || phase === "in_progress"
            ? "Los premios grandes, según van saliendo."
            : "Los premios grandes del sorteo."
          : "El día del sorteo verás aquí los números premiados."}
      </p>
      <ul className="premios-lista">
        {MAIN_PRIZE_TIERS[draw].map((tier) => {
          const numbers = results.mainPrizes.filter((prize) => prize.tierId === tier.id);
          const pending = tier.count - numbers.length;
          return (
            <li key={tier.id} className={tier.count > 1 ? "varios" : undefined}>
              <TierName tier={tier} />
              {hasResults && (
                <p className="premio-numeros">
                  {waiting && <span className="hueso hueso-bola" aria-hidden="true" />}
                  {numbers.map(({ number }) => (
                    <span key={number} className={ownNumbers.has(number) ? "bola mia" : "bola"}>
                      {number}
                      {ownNumbers.has(number) && <small>¡Lo tienes!</small>}
                    </span>
                  ))}
                  {pending > 0 && phase === "in_progress" && (
                    <span className="pendiente">
                      {numbers.length === 0 ? "Aún no ha salido" : pending === 1 ? "Falta 1" : `Faltan ${pending}`}
                    </span>
                  )}
                </p>
              )}
            </li>
          );
        })}
        {SMALL_PRIZE_TIERS[draw].map((tier) => (
          <li key={tier.id}>
            <TierName tier={tier} />
          </li>
        ))}
      </ul>
    </section>
  );
}
