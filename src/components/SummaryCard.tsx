import type { DrawResultsState } from "@/lib/contracts";
import type { DrawInfo, DrawPhase, Ticket } from "@/lib/domain/types";
import { formatEuros } from "@/lib/draws/format";
import { formatDate, formatTime, madridDayKey } from "./display";
import { OfficialLink } from "./Footer";

const DAY_MS = 86_400_000;

interface Props {
  info: DrawInfo;
  now: number;
  results: DrawResultsState;
  tickets: Ticket[];
  demo?: boolean;
  /** False on read-only lists: there is no form to point at. */
  canAdd?: boolean;
  onShowDemo?: () => void;
}

function currentPhase(info: DrawInfo, now: number, results: DrawResultsState): DrawPhase | null {
  if (results.status) return results.status.phase;
  if (results.loading) return null;
  return now < Date.parse(info.drawDate) ? "upcoming" : "awaiting_data";
}

function sumTotals(tickets: Ticket[], results: DrawResultsState) {
  let played = 0;
  let gross = 0;
  let tax = 0;
  let net = 0;
  for (const ticket of tickets) {
    played += ticket.amountCents;
    const prize = results.prizeFor(ticket);
    if (!prize) continue;
    gross += prize.grossCents;
    tax += prize.taxCents;
    net += prize.netCents;
  }
  return { played, gross, tax, net, balance: net - played };
}

function Countdown({ info, now }: Pick<Props, "info" | "now">) {
  const drawDate = new Date(info.drawDate);
  const days = Math.ceil((drawDate.getTime() - now) / DAY_MS);
  const isToday = madridDayKey(drawDate) === madridDayKey(new Date(now));

  if (isToday) return <p className="grande">Hoy es el sorteo</p>;
  if (days === 1) return <p className="grande">Mañana es el sorteo</p>;
  return (
    <p className="grande contador">
      <span>Faltan</span> <strong>{days}</strong> <span>días</span>
    </p>
  );
}

export function SummaryCard({ info, now, results, tickets, demo = false, canAdd = false, onShowDemo }: Props) {
  const phase = currentPhase(info, now, results);
  const status = results.status;
  const hasResults = phase === "in_progress" || phase === "finished";
  const badge =
    phase === "in_progress"
      ? "Sorteo en marcha"
      : status?.official
        ? "Lista oficial"
        : "Resultados provisionales";
  const badgeClass = phase === "in_progress" ? "en_curso" : status?.official ? "oficial" : "provisional";
  const totals = sumTotals(tickets, results);
  const hasWinner = hasResults && totals.gross > 0;
  const drawDate = new Date(info.drawDate);

  return (
    <section className={`tarjeta resumen ${hasWinner ? "ganador" : ""}`} aria-live="polite">
      <div className="resumen-principal">
        {phase === null && <p className="grande">Buscando resultados…</p>}
        {phase === "upcoming" && <Countdown info={info} now={now} />}
        {phase === "awaiting_data" && <p className="grande">Aún no hay resultados</p>}
        {hasResults && (
          <>
            <span className={`estado estado-${badgeClass}`}>{badge}</span>
            {tickets.length === 0 ? (
              <p className="grande">{canAdd ? "Añade tus números" : "No hay números apuntados"}</p>
            ) : hasWinner ? (
              <>
                <p className="tocado">¡Te ha tocado!</p>
                <p className="cifra">{formatEuros(totals.gross)}</p>
              </>
            ) : (
              <p className="grande">
                {phase === "finished" ? "Esta vez no ha habido suerte" : "De momento no te ha tocado nada"}
              </p>
            )}
          </>
        )}
      </div>

      <div className="resumen-detalle">
        {phase === "upcoming" && (
          <>
            <p className="sorteo">
              {info.label}: {formatDate(drawDate)}, a las {formatTime(drawDate)}.
            </p>
            {tickets.length > 0 ? (
              <p>
                Llevas jugados <strong>{formatEuros(totals.played)}</strong>. Vuelve ese día para ver si te ha tocado.
              </p>
            ) : (
              canAdd && <p>Empieza añadiendo tu primer número.</p>
            )}
            <p className="ayuda">
              El día del sorteo los resultados pueden tardar entre 5 y 15 minutos en aparecer aquí.
            </p>
            {onShowDemo && (
              <button type="button" className="enlace" onClick={onShowDemo}>
                Ver un ejemplo con el sorteo de 2025
              </button>
            )}
          </>
        )}

        {phase === "awaiting_data" && (
          <p>
            Los resultados aparecen en cuanto empieza el sorteo, y pueden tardar entre 5 y 15 minutos en llegar. Lo
            volvemos a intentar cada minuto.
          </p>
        )}

        {hasResults && tickets.length === 0 && canAdd && <p>Te decimos al momento si te ha tocado.</p>}
        {hasResults && tickets.length > 0 && (
          <dl className="cuentas">
            <dt>Has jugado</dt>
            <dd>{formatEuros(totals.played)}</dd>
            {totals.tax > 0 && (
              <>
                <dt>Hacienda se queda</dt>
                <dd>−{formatEuros(totals.tax)}</dd>
                <dt>Te quedan</dt>
                <dd>{formatEuros(totals.net)}</dd>
              </>
            )}
            <dt>Balance</dt>
            <dd className={totals.balance >= 0 ? "positivo" : "negativo"}>
              {totals.balance >= 0 ? "+" : "−"}
              {formatEuros(Math.abs(totals.balance))}
            </dd>
          </dl>
        )}
        {phase === "in_progress" && (
          <p className="ayuda">
            Se actualiza solo cada minuto. Los resultados pueden tardar entre 5 y 15 minutos en aparecer desde que
            se canta cada premio.
          </p>
        )}

        {phase !== null && phase !== "upcoming" && (
          <>
            {!demo && (
              <button type="button" className="boton-secundario" onClick={results.refresh}>
                {phase === "awaiting_data" ? "Reintentar ahora" : "Actualizar ahora"}
              </button>
            )}
            <p className="ayuda">
              Comprueba siempre tu décimo en la web oficial: <OfficialLink />.
              {!demo && results.lastCheckedAt && <> Última consulta a las {formatTime(results.lastCheckedAt)}.</>}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
