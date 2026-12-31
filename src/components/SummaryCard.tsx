import type { DrawResultsState } from "@/lib/contracts";
import type { DrawInfo, DrawPhase, Ticket } from "@/lib/domain/types";
import { canCheckPrizes, isSpecialDraw } from "@/lib/draws/calendar";
import { formatEuros } from "@/lib/draws/format";
import { comprobarLoteriaUrl } from "@/lib/draws/nationalUrls";
import { formatDate, formatTime, madridDayKey } from "./display";
import { OfficialLink } from "./Footer";

const DAY_MS = 86_400_000;

const pendingAmount = <span className="hueso hueso-premio" aria-hidden="true" />;

interface Props {
  info: DrawInfo;
  now: number;
  results: DrawResultsState;
  /** The draw has started and its first results are on their way. */
  waiting: boolean;
  tickets: Ticket[];
  ticketsLoading?: boolean;
  demo?: boolean;
  onShowDemo?: () => void;
}

/** Null only while waiting for results; before the draw the clock is enough. */
function currentPhase({ info, now, results, waiting }: Pick<Props, "info" | "now" | "results" | "waiting">): DrawPhase | null {
  if (results.status) return results.status.phase;
  if (waiting) return null;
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

export function SummaryCard({ info, now, results, waiting, tickets, ticketsLoading = false, demo = false, onShowDemo }: Props) {
  const phase = currentPhase({ info, now, results, waiting });
  const status = results.status;
  const hasResults = phase === "in_progress" || phase === "finished";
  const isNational = info.draw === "nacional";
  const canCheck = canCheckPrizes(info);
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
        {phase === null && (
          <>
            <span className="estado">Buscando resultados…</span>
            <span className="hueso hueso-grande" aria-hidden="true" />
          </>
        )}
        {phase === "upcoming" && <Countdown info={info} now={now} />}
        {phase === "awaiting_data" && <p className="grande">{canCheck ? "Aún no hay resultados" : "Sorteo celebrado"}</p>}
        {hasResults && (
          <>
            <span className={`estado estado-${badgeClass}`}>{badge}</span>
            {ticketsLoading ? (
              <span className="hueso hueso-grande" aria-hidden="true" />
            ) : tickets.length === 0 ? (
              <p className="grande">No hay números apuntados</p>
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
              {isSpecialDraw(info) ? info.label : "Lotería Nacional"}: {formatDate(drawDate)}, a las {formatTime(drawDate)}.
            </p>
            {tickets.length > 0 && (
              <p>
                Juegas <strong>{formatEuros(totals.played)}</strong> en{" "}
                <strong>{tickets.length === 1 ? "1 número" : `${tickets.length} números`}</strong>.
                {canCheck && " Vuelve ese día para ver si te ha tocado."}
              </p>
            )}
            <p className="ayuda">
              {!canCheck
                ? "Este sorteo especial tiene sus propios premios y aún no podemos calcularlos. Puedes apuntar tus números igualmente."
                : isNational
                  ? "Los resultados salen después del sorteo y pueden tardar unas horas en aparecer aquí."
                  : "El día del sorteo los resultados pueden tardar entre 5 y 15 minutos en aparecer aquí."}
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
            {!canCheck
              ? "Este sorteo especial tiene sus propios premios y no podemos calcular los de tus números. Míralos en la web oficial."
              : isNational
                ? "El sorteo ya se ha celebrado, pero todavía no podemos comprobar tus números. Los resultados pueden tardar unas horas."
                : "Los resultados aparecen en cuanto empieza el sorteo, y pueden tardar entre 5 y 15 minutos en llegar. Lo volvemos a intentar cada minuto."}
          </p>
        )}

        {(hasResults || phase === null) && (tickets.length > 0 || ticketsLoading) && (
          <dl className="cuentas">
            <dt>Has jugado</dt>
            <dd>{ticketsLoading ? pendingAmount : formatEuros(totals.played)}</dd>
            {totals.tax > 0 && (
              <>
                <dt>Hacienda se queda</dt>
                <dd>−{formatEuros(totals.tax)}</dd>
                <dt>Te quedan</dt>
                <dd>{formatEuros(totals.net)}</dd>
              </>
            )}
            <dt>Balance</dt>
            {phase === null || ticketsLoading ? (
              <dd>{pendingAmount}</dd>
            ) : (
              <dd className={totals.balance >= 0 ? "positivo" : "negativo"}>
                {totals.balance >= 0 ? "+" : "−"}
                {formatEuros(Math.abs(totals.balance))}
              </dd>
            )}
          </dl>
        )}
      </div>

      {phase !== "upcoming" && (
        <div className="resumen-notas">
          {!demo && canCheck && (
            <p>
              {results.lastCheckedAt ? `Actualizado a las ${formatTime(results.lastCheckedAt)}` : "Actualizando…"}
              {" · "}
              <button type="button" onClick={results.refresh} disabled={phase === null}>
                Actualizar
              </button>
            </p>
          )}
          <p>
            {phase === "in_progress" && "Los premios tardan entre 5 y 15 min en llegar. "}
            Confirma tu décimo en <OfficialLink />
          </p>
          {isNational && phase === "finished" && (
            <p>
              Fuente:{" "}
              <a href={comprobarLoteriaUrl(info.date)} target="_blank" rel="noreferrer">
                Comprobar Lotería
              </a>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
