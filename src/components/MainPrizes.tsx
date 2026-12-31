import type { DrawResultsState } from "@/lib/contracts";
import type { DrawInfo, PrizeEnding } from "@/lib/domain/types";
import { canCheckPrizes } from "@/lib/draws/calendar";
import { formatCount, formatEuros } from "@/lib/draws/format";
import { getSmallTiers, getTiers, type PrizeTier } from "@/lib/draws/mainPrizes";

interface Props {
  info: DrawInfo;
  results: DrawResultsState;
  /** Results are on their way. */
  waiting: boolean;
  /** Numbers of the person, to mark the ones that got a prize. */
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

interface EndingGroup {
  id: string;
  label: string;
  cents: number;
  /** Ending -> times it was drawn. */
  endings: Map<string, number>;
}

function groupEndings(endings: PrizeEnding[]): EndingGroup[] {
  const groups = new Map<string, EndingGroup>();
  const sorted = [...endings].sort(
    (a, b) => b.digits.length - a.digits.length || b.cents - a.cents || a.digits.localeCompare(b.digits),
  );
  for (const { digits, cents } of sorted) {
    const id = `${digits.length}-${cents}`;
    const label = digits.length === 1 ? "Reintegro" : `Últimas ${digits.length} cifras`;
    const group = groups.get(id) ?? { id, label, cents, endings: new Map<string, number>() };
    group.endings.set(digits, (group.endings.get(digits) ?? 0) + 1);
    groups.set(id, group);
  }
  return [...groups.values()];
}

function Endings({ endings, ownNumbers }: { endings: PrizeEnding[]; ownNumbers: ReadonlySet<string> }) {
  const isOwn = (digits: string) => [...ownNumbers].some((number) => number.endsWith(digits));
  return groupEndings(endings).map((group) => (
    <li key={group.id} className="varios">
      <p className="premio-nombre">
        <strong>{group.label}</strong>
        <span>{formatEuros(group.cents)} al décimo</span>
      </p>
      <p className="premio-numeros terminacion">
        {[...group.endings].map(([digits, times]) => (
          <span key={digits} className={isOwn(digits) ? "bola mia" : "bola"}>
            {digits}
            {times > 1 && (
              <small>
                <span aria-hidden="true">×{times}</span>
                <span className="solo-lectores"> ha salido {times} veces y paga {times} veces</span>
              </small>
            )}
            {isOwn(digits) && <span className="solo-lectores"> ¡La tienes!</span>}
          </span>
        ))}
      </p>
    </li>
  ));
}

/** The big prizes of the draw: what they pay before the draw, the numbers once they come out. */
export function MainPrizes({ info, results, waiting, ownNumbers }: Props) {
  const phase = results.status?.phase;
  const hasResults = waiting || phase === "in_progress" || phase === "finished";
  const isNational = info.draw === "nacional";
  const whenOut = isNational
    ? "Los números y las terminaciones con premio."
    : waiting || phase === "in_progress"
      ? "Los premios grandes, según van saliendo."
      : "Los premios grandes del sorteo.";

  return (
    <section className="tarjeta premios" aria-labelledby="premios-titulo">
      <h2 id="premios-titulo">{hasResults ? "Números premiados" : "Premios principales"}</h2>
      <p className="ayuda">
        {hasResults
          ? whenOut
          : !canCheckPrizes(info)
            ? "Los demás premios de este sorteo especial aún no los conocemos."
            : isNational
              ? "Tras el sorteo verás aquí los números y las terminaciones con premio."
              : "El día del sorteo verás aquí los números premiados."}
      </p>
      <ul className="premios-lista">
        {getTiers(info, results.mainPrizes).map((tier) => {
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
        <Endings endings={results.endings} ownNumbers={ownNumbers} />
        {getSmallTiers(info.draw).map((tier) => (
          <li key={tier.id}>
            <TierName tier={tier} />
          </li>
        ))}
      </ul>
    </section>
  );
}
