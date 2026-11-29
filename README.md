# Calculador de Lotería

Web sencilla para apuntar los décimos y participaciones de la **Lotería de
Navidad** (22 de diciembre) y del **Sorteo de El Niño** (6 de enero) y ver, el
día del sorteo, cuánto has ganado: premio, lo que se queda Hacienda y el
balance frente a lo jugado.

- **Sin cuenta por defecto.** Los números se guardan solo en el navegador; no
  sale ningún dato del dispositivo.
- **Cuenta opcional** (Google o código por email) para verlos en varios
  dispositivos.
- **Compartir** (con cuenta): un enlace de solo lectura con tus números. Se
  puede apagar cuando quieras.
- Durante el sorteo los resultados se actualizan solos cada minuto.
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
| `GET /api/sorteo/[draw]/estado` | Estado del sorteo (`navidad` o `nino`) |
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

## Fuente de premios

No hay API oficial pública: la web de SELAE bloquea las peticiones automáticas
y la API histórica de El País está cerrada. Se usa
`api-loteria.pabloclementeperez.com/output/`, un proyecto comunitario que
extrae los premios de RTVE cada 5 minutos el día del sorteo. Entre eso y su
caché, **los resultados llegan con 5 a 15 minutos de retraso**.

La fuente sigue mostrando el sorteo anterior hasta que se actualiza. Por eso
solo se confía en ella cuando el año que declara coincide con el del sorteo y
el fichero se ha modificado el mismo día. El acceso está aislado en
`src/lib/draws/source.ts` para poder cambiarla.

El navegador descarga la lista completa de premios y la cruza en local: los
números de cada persona no se envían a ningún sitio para comprobarlos.

Los resultados son orientativos: comprueba siempre el décimo en
[loteriasyapuestas.es](https://www.loteriasyapuestas.es).
