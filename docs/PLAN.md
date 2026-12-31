# Plan: Controla tu Lotería

Web para apuntar los décimos y participaciones de la **Lotería de Navidad**, de
**El Niño** y de los demás sorteos de **Lotería Nacional**, y ver si están
premiados.

## Punto de partida

Se parte del repo `carlosdi0/calculador-loteria` (Vite + React + Upstash). En
la rama `feat/next-neon` se sustituye por esta versión en Next. Se conservan
el diseño, los textos, el cálculo de premios y el ejemplo con Navidad 2025
(`public/demo/navidad-2025.json`). Se abandonan las listas con enlace
compartible y editable: las sustituyen el modo sin cuenta, la cuenta opcional y
un enlace de solo lectura.

## Decisiones

| Tema | Decisión | Por qué |
| --- | --- | --- |
| Estilos | La hoja de estilos del repo original, sin Tailwind. | Mantiene el diseño que ya existe. |
| Framework | Next.js 16 (App Router) + TypeScript | Preferencia del proyecto. |
| Anonimato | **Sin cuenta por defecto**: los décimos se guardan solo en el navegador (`localStorage`). | Es lo más anónimo posible: no sale ningún dato del dispositivo. |
| Cuenta (opcional) | Neon Auth (Managed Better Auth): Google o email con código de 6 dígitos. | Solo para quien quiera ver sus décimos en varios dispositivos. |
| Base de datos | Neon Postgres, tablas `tickets` y `shares`. | El plan gratuito de Supabase estaba lleno. |
| Sesión | Proxy de autenticación en `/api/auth` con cookie propia. | La cookie del dominio de Neon sería de terceros y Safari en iPhone la bloquea. |
| Acceso a datos | Rutas propias del servidor; cada consulta filtra por el usuario de la sesión. | El navegador nunca habla con la base de datos. RLS queda activado sin políticas como cierre de seguridad. |
| Resultados | Ruta propia `/api/sorteo/[draw]` que lee y cachea 60 s la fuente pública. | Una sola petición por minuto a la fuente, sea cual sea el tráfico. |
| Comprobación | El navegador descarga la lista completa de premios y cruza en local. | Los números del usuario nunca se envían para comprobarlos. |

## Fuente de resultados

No existe API oficial: `loteriasyapuestas.es` bloquea las peticiones
automáticas y la API histórica de El País (`api.elpais.com/ws/...`) responde
`{"error":1}` (cerrada).

Se usa `https://api-loteria.pabloclementeperez.com/output/` (proyecto
comunitario, JSON estático en GitHub Pages, CORS abierto, extrae de RTVE cada
5 minutos el día del sorteo):

| Fichero | Contenido |
| --- | --- |
| `LoteriaNavidadCurrentStatus.json`, `LoteriaElNinoCurrentStatus.json` | `{ year, status, state, drawDate, ... }` de la temporada actual. |
| `LoteriaNavidad.json`, `LoteriaElNino.json` | Mapa `número sin ceros a la izquierda -> euros por billete (10 décimos)`, más las claves `status` y, solo con datos de la temporada nueva, `year`. Todos los valores son cadenas. |

Estados: `0` no empezado, `1` en curso, `2` terminado sin verificar, `3` lista
oficial disponible, `4` verificado con la lista oficial.

Trampas conocidas:

- **Los ficheros de números muestran el sorteo anterior hasta que llega el
  nuevo.** Solo se confía en ellos si `CurrentStatus.year` y el `year` del
  fichero de números coinciden con el año esperado y el estado es `>= 1`.
- Los importes son por **billete** (200 € jugados). Premio por décimo =
  importe / 10.
- La CDN de la fuente cachea 10 minutos. El "directo" real va con **5 a 15
  minutos de retraso**. La interfaz lo dice.
- Es una fuente de un tercero y puede fallar. El acceso está aislado tras una
  interfaz (`ResultsSource`) para poder cambiarla, y la interfaz enlaza siempre
  a la comprobación oficial.

Los sorteos de jueves, sábados y especiales usan otras dos fuentes que se
contrastan entre sí. Ver «Fuente de premios» en el [`README`](../README.md).

## Modelo de datos

```
tickets
  id           uuid pk
  user_id      uuid -> neon_auth."user" (on delete cascade)
  draw         'navidad' | 'nino' | 'nacional'
  draw_date    día del sorteo; nunca hay dos el mismo día, así que lo identifica
  year         año del sorteo (Navidad 2026, El Niño 2027)
  number       5 dígitos con ceros a la izquierda
  amount_cents importe jugado en céntimos (el décimo va de 3 a 20 €)
  note         texto libre, máx. 200
  created_at
```

- Solo el servidor accede a las tablas, y siempre filtrando por el usuario de
  la sesión. RLS está activado sin políticas: ningún otro rol puede tocarlas.
- Se permiten números repetidos (un décimo propio y una participación).
- Máximo de 300 décimos por usuario, con un disparador en la base de datos.
- Borrar la cuenta borra el usuario; sesiones, décimos y enlace caen en cascada.

```
shares
  token   32 hex aleatorios (pk)
  user_id uuid -> neon_auth."user", único (un enlace por cuenta)
```

- Compartir exige cuenta. El enlace es `/compartido#<token>`: el token viaja
  en el fragmento y no llega a los registros del servidor.
- Quien abre el enlace lee con `POST /api/compartido` (token en el cuerpo) y
  no puede cambiar nada. Borrar la fila apaga el enlace.

Premio de un décimo apuntado = premio por décimo × importe jugado / precio
del décimo.
Retención de Hacienda: 20 % sobre lo que pase de 40.000 € por décimo,
prorrateado por la parte jugada.

## Arquitectura

```
src/lib/domain/types.ts     tipos compartidos (contrato)
src/lib/contracts.ts        contrato de los hooks que usa la interfaz
src/lib/draws/              temporada, validación, premios, premios principales, fuente
src/app/api/sorteo/[draw]/  estado y premios (cacheados)
src/lib/tickets/            almacén en dispositivo y almacén en la cuenta
src/lib/auth/, src/lib/server/  sesión y consultas en el servidor
src/lib/cloud/              llamadas del navegador a nuestras rutas
src/app/api/                auth, tickets, share, compartido, account
src/providers/              AppProviders (sesión + décimos)
src/hooks/                  useAuth, useTickets, useDrawResults
src/components/, src/app/   interfaz
db/migrations/              SQL
```

Temporada: cambia el 1 de febrero. Entre febrero y enero siguiente se muestran
Navidad del año en curso y El Niño del siguiente.

Sondeo en el cliente: cada 60 s pide `estado` (pequeño) desde 10 minutos antes
del sorteo hasta que termina; solo vuelve a descargar `premios` cuando cambia
`version`. Se pausa con la pestaña oculta.

Al iniciar sesión, los décimos guardados en el dispositivo se copian a la
cuenta y se borran del dispositivo.

## Interfaz

- Tres pantallas con un menú (barra inferior en móvil, enlaces en la cabecera
  en pantallas anchas):
  - **Inicio** (`/`): cuenta atrás y cuánto juegas; el día del sorteo, cuánto
    llevas ganado, tus números con su premio y los premios principales según
    van saliendo.
  - **Mis números** (`/numeros`): la lista de números y el formulario para
    apuntar (número, décimo o participación, cuántos o cuánto, nota). En
    pantallas anchas el formulario está al lado de la lista; en móvil se ve
    primero la lista y un botón flotante abre el formulario en un panel que
    sube desde abajo. "Editar" abre el mismo formulario con los datos del
    número para cambiarlo o quitarlo.
  - **Mi cuenta** (`/cuenta`): cuenta opcional, compartir y borrar.
- Las pestañas dejan a mano tres sorteos (el último, el siguiente y el próximo
  con números o especial). La cuarta, «Otros sorteos», abre la lista completa,
  separada en próximos y ya celebrados. El sorteo elegido se mantiene al cambiar
  de pantalla.
- Al abrir se ve el sorteo recién celebrado con números apuntados o, si no, el
  siguiente que los tenga.
- En pantallas anchas cada pantalla usa dos columnas; en móvil, una.
- Los números se listan en una tabla (número, lo que juegas, nota y, el día
  del sorteo, premio) pensada para leer muchos de un vistazo. En móvil cada
  fila ocupa dos líneas. Los premiados van resaltados y, en Inicio, primero.
- Para todas las edades: letra grande sin serifa, contraste alto, botones con
  texto, zonas táctiles de 48 px, castellano llano. La tipografía (Figtree) se
  aloja en la propia web: el navegador no pide nada a Google.
- Página `/privacidad` que explica qué se guarda y dónde.
- Instalable como app (manifest e iconos, pantalla completa). En Inicio hay
  una sugerencia que se puede descartar para siempre y en Mi cuenta una
  tarjeta fija. Donde el navegador ofrece su propio diálogo (Chrome, Edge,
  Android) el botón lo abre; en iPhone y iPad, que no lo tienen, se explican
  los pasos del menú Compartir. No hay service worker: la app no funciona sin
  conexión, a cambio de no arriesgar una versión antigua en caché el día del
  sorteo.
- "Ver un ejemplo" con Navidad 2025 (fichero incluido en el repo, sin red),
  para comprobar cómo se verá el día.

## Fases

1. Andamiaje, contratos y este plan.
2. En paralelo: (A) resultados y premios, (B) datos, cuenta y SQL.
3. Interfaz sobre los hooks reales.
4. Verificación: tipos, tests, build y capturas en móvil y escritorio.

## Fuera de alcance

- Notificaciones push o por email cuando sale un premio.
- Compartir sin cuenta (cuenta anónima creada al pulsar el botón).
- Escanear el décimo con la cámara.
