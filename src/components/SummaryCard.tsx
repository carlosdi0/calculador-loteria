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
}

function currentPhase(info: DrawInfo, now: number, results: DrawResultsState): DrawPhase | null {
  if (results.status) return results.status.phase;
  if (results.loading) return null;
  return now < Date.parse(info.drawDate) ? "upcoming" : "awaiting_data";
}

function Totals({ tickets, results }: Pick<Props, "tickets" | "results">) {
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
  const balance = net - played;
  const finished = results.status?.phase === "finished";

  return (
    <>
      {gross > 0 ? (
        <>
          <p>¡Te ha tocado!</p>
          <p className="cifra">{formatEuros(gross)}</p>
        </>
      ) : (
        <p className="grande">{finished ? "Esta vez no ha habido suerte" : "De momento no te ha tocado nada"}</p>
      )}
      <dl className="cuentas">
        <dt>Has jugado</dt>
        <dd>{formatEuros(played)}</dd>
        {tax > 0 && (
          <>
            <dt>Hacienda se queda</dt>
            <dd>−{formatEuros(tax)}</dd>
            <dt>Te quedan</dt>
            <dd>{formatEuros(net)}</dd>
          </>
        )}
        <dt>Balance</dt>
        <dd className={balance >= 0 ? "positivo" : "negativo"}>
          {balance >= 0 ? "+" : "−"}
          {formatEuros(Math.abs(balance))}
        </dd>
      </dl>
    </>
  );
}

function Countdown({ info, now, tickets }: Pick<Props, "info" | "now" | "tickets">) {
  const drawDate = new Date(info.drawDate);
  const days = Math.ceil((drawDate.getTime() - now) / DAY_MS);
  const isToday = madridDayKey(drawDate) === madridDayKey(new Date(now));
  const played = tickets.reduce((sum, ticket) => sum + ticket.amountCents, 0);
  const headline = isToday ? "Hoy es el sorteo" : days === 1 ? "Mañana es el sorteo" : `Faltan ${days} días`;

  return (
    <>
      <p className="grande">{headline}</p>
      <p>
        {info.label}: {formatDate(drawDate)}, a las {formatTime(drawDate)}.
      </p>
      {tickets.length > 0 ? (
        <p className="jugado">Llevas jugados {formatEuros(played)}. Vuelve ese día para ver si te ha tocado.</p>
      ) : (
        <p className="jugado">Empieza añadiendo tus números aquí abajo.</p>
      )}
      <p className="ayuda">
        El día del sorteo los resultados pueden tardar entre 5 y 15 minutos en aparecer aquí.
      </p>
    </>
  );
}

export function SummaryCard({ info, now, results, tickets, demo = false }: Props) {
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
  const hasWinner = hasResults && tickets.some((ticket) => (results.prizeFor(ticket)?.grossCents ?? 0) > 0);

  return (
    <section className={`tarjeta resumen ${hasWinner ? "ganador" : ""}`} aria-live="polite">
      {phase === null && <p className="grande">Buscando resultados…</p>}
      {phase === "upcoming" && <Countdown info={info} now={now} tickets={tickets} />}

      {phase === "awaiting_data" && (
        <>
          <p className="grande">Aún no hay resultados</p>
          <p>
            Los resultados aparecen en cuanto empieza el sorteo, y pueden tardar entre 5 y 15 minutos en llegar.
            Lo volvemos a intentar cada minuto.
          </p>
        </>
      )}

      {hasResults && (
        <>
          <span className={`estado estado-${badgeClass}`}>{badge}</span>
          {tickets.length > 0 ? (
            <Totals tickets={tickets} results={results} />
          ) : (
            <p>Añade tus números y te decimos al momento si te ha tocado.</p>
          )}
          {phase === "in_progress" && (
            <p className="ayuda">
              Se actualiza solo cada minuto. Los resultados pueden tardar entre 5 y 15 minutos en aparecer desde
              que se canta cada premio.
            </p>
          )}
        </>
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
    </section>
  );
}
