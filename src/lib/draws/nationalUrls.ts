/** Pages the ordinary draws are read from. Also linked as the source. */
export function playLoteriasUrl(date: string): string {
  const [year, month, day] = date.split("-");
  return `https://www.playloterias.com/loteria-nacional-resultados/dia-${day}-${month}-${year}/`;
}

export function comprobarLoteriaUrl(date: string): string {
  return `https://comprobarloteria.com/loteria-nacional/${date}/`;
}
