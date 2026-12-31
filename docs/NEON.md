# Activar el modo con cuenta (Neon)

Sin Neon la app funciona igual, pero los décimos solo se guardan en el
navegador. Estos pasos activan el inicio de sesión (Google o código por email)
y la sincronización entre dispositivos.

Cómo funciona: el navegador nunca habla con Neon. La autenticación pasa por
nuestro propio dominio (`/api/auth`, así la cookie de sesión es de primera
parte y funciona también en Safari/iPhone) y los datos los sirven rutas propias
(`/api/tickets`, `/api/share`, `/api/compartido`, `/api/account`) que leen la
sesión en el servidor y consultan Postgres. No se usa la Data API.

1. **Crea el proyecto.** En [neon.com](https://neon.com) crea un proyecto
   (Postgres) y deja la base de datos por defecto.

2. **Activa Managed Better Auth.** En la consola del proyecto, sección Auth,
   actívala (no hace falta la Data API). Copia la URL de Auth. Guía:
   <https://neon.com/docs/auth/overview>

3. **Ejecuta el SQL.** En el editor SQL de Neon ejecuta, por este orden,
   `db/migrations/0001_init.sql`, `db/migrations/0002_shares.sql` y
   `db/migrations/0003_national_draws.sql`. Crean las
   tablas `tickets` y `shares` (con clave foránea a los usuarios, en cascada),
   el límite de 300 décimos por usuario y activan RLS sin políticas: solo el
   rol propietario con el que se conecta el servidor puede tocarlas. Se pueden
   volver a ejecutar sin problema.

   También se pueden lanzar desde la terminal, una a una:
   `node --env-file=.env.local scripts/migrate.mjs db/migrations/0003_national_draws.sql`.
   **La 0003 va antes de desplegar** la versión que la usa.

4. **Variables de entorno.** En `.env.local` (y en el alojamiento), como en
   `.env.example`:

   - `DATABASE_URL`: cadena de conexión del rol propietario (solo servidor).
   - `NEON_AUTH_BASE_URL`: URL de Auth del paso 2 (solo servidor).
   - `NEON_AUTH_COOKIE_SECRET`: secreto aleatorio de 32+ caracteres, por
     ejemplo `openssl rand -base64 32` (solo servidor).
   - `NEXT_PUBLIC_ACCOUNTS_ENABLED=true`: avisa al navegador de que hay cuentas.

   Sin alguna de las tres primeras, las rutas responden 503 y la app sigue en
   modo "solo en este dispositivo". Reinicia el servidor tras cambiarlas. La
   variable pública se incrusta al compilar.

5. **Dominios de confianza.** Añade el dominio de producción (y localhost
   mientras desarrollas) a los dominios de confianza de Better Auth. Sin esto
   Google y el envío de códigos rechazan las peticiones. Guía:
   <https://neon.com/docs/auth/guides/configure-domains>

6. **Activa Google.** Para desarrollar sirven las credenciales compartidas de
   Neon. Para producción crea tu propio cliente OAuth en Google Cloud y copia
   su Client ID y Secret. Guía: <https://neon.com/docs/auth/guides/setup-oauth>

7. **Email con código.** Activa el inicio de sesión con email y el método de
   código de un solo uso. El remitente compartido de Neon es solo para pruebas
   y tiene límites; en producción configura tu propio proveedor SMTP. Guías:
   <https://neon.com/docs/auth/guides/plugins/email-otp> y
   <https://neon.com/docs/auth/production-checklist>

8. **Lista de producción.** Repasa
   <https://neon.com/docs/auth/production-checklist>: dominios de confianza,
   email propio, nombre de la aplicación, credenciales OAuth propias y
   desactivar el acceso desde localhost.

9. **Comprueba.** Entra con Google y con un código, añade un décimo y ábrelo
   desde otro navegador con la misma cuenta. Los décimos del dispositivo se
   copian a la cuenta al iniciar sesión. Con el servidor en marcha,
   `node --env-file=.env.local scripts/e2e-api.mjs http://localhost:3111`
   ejecuta las comprobaciones de la API con usuarios temporales y los borra.

## Borrar la cuenta

La ruta `DELETE /api/account` borra la fila del usuario en
`neon_auth."user"`; sus sesiones, décimos y enlace se van en cascada. Antes
prueba la llamada de borrado del servicio de autenticación, que hoy Neon
rechaza. Si tampoco pudiera borrar la fila, borra solo los décimos y el enlace
y la cuenta (el email) queda vacía. La respuesta indica cuál ocurrió con
`accountRemoved`.

Como la sesión se cachea unos minutos en una cookie firmada, cada petición con
sesión comprueba además que el usuario sigue existiendo.

## Qué se envía

Solo con sesión iniciada, los décimos (sorteo, número, importe, nota) viajan a
nuestro servidor y se guardan en Neon, siempre filtrados por el usuario de la
sesión. La comprobación de premios se hace siempre en el navegador. Un enlace
para compartir da acceso de solo lectura; el código va en el cuerpo de la
petición, no en la URL.
