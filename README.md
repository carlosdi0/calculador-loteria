# Calculador de Lotería

Web sencilla para apuntar los décimos y participaciones de la **Lotería de
Navidad**, **El Niño** y los demás sorteos de **Lotería Nacional** (jueves,
sábados y especiales) y ver, tras el sorteo, cuánto has ganado: premio, lo que se queda Hacienda y el
balance frente a lo jugado.

- **Sin cuenta por defecto.** Los números se guardan solo en el navegador; no
  sale ningún dato del dispositivo.
- **Cuenta opcional** (Google o código por email) para verlos en varios
  dispositivos.
- **Compartir** (con cuenta): un enlace de solo lectura con tus números. Se
  puede apagar cuando quieras.
- En Navidad y El Niño los resultados se actualizan solos cada minuto. En los
  demás sorteos aparecen unas horas después.
- **Se puede instalar** en el móvil o el ordenador como una app (necesita
  conexión: no funciona sin internet).
- Incluye un ejemplo con los resultados reales de Navidad 2025.

El diseño completo y sus decisiones están en [`docs/PLAN.md`](docs/PLAN.md).

## Stack

Next.js 16 (App Router) + TypeScript, y Neon (Postgres + Managed Better Auth)
solo para el modo con cuenta. El navegador nunca habla con Neon: el inicio de
sesión pasa por `/api/auth` con una cookie propia y los datos por rutas del
servidor que comprueban la sesión en cada petición.

| Ruta | Qué hace |
| --- | --- |
| `/` | Inicio: cuenta atrás o lo ganado, tus números y los premios principales |
| `/numeros` | Apuntar, cambiar y quitar números |
| `/cuenta` | Cuenta opcional y enlace para compartir |
| `/compartido#<token>` | Vista de solo lectura de una lista compartida |
| `/privacidad` | Qué se guarda y dónde |
| `GET /api/sorteo/[draw]/estado` | Estado del sorteo (`navidad`, `nino` o el día de otro sorteo, `2026-12-31`) |
| `GET /api/sorteo/[draw]/premios` | Lista completa de premios por décimo |
| `/api/auth/*` | Inicio de sesión (proxy de Neon Auth) |
| `/api/tickets`, `/api/share`, `/api/account` | Números, enlace y cuenta del usuario con sesión |
| `POST /api/compartido` | Lectura pública de una lista compartida |

## Desarrollo

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # Vitest
npm run typecheck
npm run lint
npm run build
```

Sin variables de entorno la app funciona en modo "solo en este dispositivo".
Para activar las cuentas y el compartir, sigue
[`docs/NEON.md`](docs/NEON.md).

Pruebas contra el servidor en marcha y un proyecto real de Neon, con usuarios
temporales que se borran al terminar:

```bash
node --env-file=.env.local scripts/e2e-api.mjs http://localhost:3111
node --env-file=.env.local scripts/e2e-browser.mjs http://localhost:3111
```

El segundo abre Chrome y recorre la app como una persona: apuntar, entrar,
compartir, salir y borrar la cuenta.

Capturas de todas las pantallas en móvil y escritorio, con Chrome instalado y
un servidor en marcha (ver la cabecera del script):

```bash
node scripts/screenshots.mjs <carpeta-de-salida>
```

Los iconos de la app instalable salen de `src/app/icon.svg`. Si lo cambias,
vuelve a generarlos (necesita Chrome):

```bash
node scripts/make-icons.mjs
```

## Calendario de sorteos

Los jueves, sábados y especiales están en `src/lib/draws/calendar.ts`, con su
hora y el precio del décimo. SELAE los publica por trimestres, así que **hay que
ampliar ese fichero cada tres meses**. Ahora llega hasta el **31 de marzo de
2027**.

## Escáner de décimos

Lee la línea de números de la parte de abajo del décimo (`5001703012>0…`), que
lleva dentro el número y qué sorteo del año es. El formato no está documentado:
se dedujo de **un décimo real de El Niño**, así que conviene probarlo con otros
(`src/lib/scan/code.ts`). La persona confirma siempre antes de añadir.

Todo ocurre en el dispositivo con [Tesseract](https://github.com/naptha/tesseract.js).
`scripts/copy-ocr.mjs` copia sus ficheros a `public/ocr` antes de `npm run dev` y
`npm run build`; el navegador descarga unos 4 MB la primera vez que se escanea.

## Fuente de premios

### Navidad y El Niño

No hay API oficial pública: la web de SELAE bloquea las peticiones automáticas
y la API histórica de El País está cerrada. Se usa
`api-loteria.pabloclementeperez.com/output/`, un proyecto comunitario que
extrae los premios de RTVE cada 5 minutos el día del sorteo. Entre eso y su
caché, **los resultados llegan con 5 a 15 minutos de retraso**.

La fuente sigue mostrando el sorteo anterior hasta que se actualiza. Por eso
solo se confía en ella cuando el año que declara coincide con el del sorteo y
el fichero se ha modificado el mismo día. El acceso está aislado en
`src/lib/draws/source.ts` para poder cambiarla.

### Los demás sorteos

El servidor lee [Comprobar Lotería](https://comprobarloteria.com/loteria-nacional/),
que publica los premios grandes y las terminaciones sorteadas. Las centenas, las
aproximaciones y las terminaciones del primer premio se calculan con la tabla de
cada tipo de sorteo (`src/lib/draws/prizeTables.ts`), comprobada con 18 sorteos
reales.

La página solo se usa si encaja con la tabla: el número exacto de premios de cada
clase, sus importes y el total de cada premio grande. Si no, la app dice que aún
no puede comprobar los números, nunca que no hay premio. Se consulta como mucho
cada 5 minutos mientras no hay resultado y una vez por semana cuando ya lo hay.

**Los sorteos especiales tienen cada uno su tabla.** Mientras no se añada en
`calendar.ts`, dejan apuntar números pero no calculan premios. Tampoco se
contempla el premio especial a una fracción y serie de algunos extraordinarios.

### Comprobación

El navegador descarga la lista completa de premios y la cruza en local: los
números de cada persona no se envían a ningún sitio para comprobarlos.

Los resultados son orientativos: comprueba siempre el décimo en
[loteriasyapuestas.es](https://www.loteriasyapuestas.es).
