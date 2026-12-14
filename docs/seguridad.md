# Seguridad de la aplicación desplegada

Cada medida indica el riesgo que atiende y dónde está implementada.

| Medida | Riesgo que atiende | Implementación |
| --- | --- | --- |
| HTTPS / certificados SSL-TLS | Interceptación y alteración del tráfico (ataque de intermediario) | Vercel y Render emiten y renuevan certificados automáticamente y sirven solo por HTTPS; Atlas exige TLS. HSTS fuerza HTTPS en el navegador. |
| Helmet.js | Cabeceras ausentes: clickjacking, MIME sniffing, fuga de referer, descarga sin HTTPS | `backend/src/server.js` |
| XSS | Ejecución de scripts inyectados en la página | React escapa el contenido; no se usa `dangerouslySetInnerHTML`; el servidor elimina HTML de las entradas; CSP en frontend y API; cookie `HttpOnly` |
| CSRF | Que un sitio externo ejecute acciones usando la sesión del usuario | Cookie `SameSite=Lax` + token CSRF ligado a la sesión en `X-CSRF-Token` |
| Otros controles | Fuerza bruta, inyección NoSQL, ReDoS, cuerpos enormes | Límite de intentos, rechazo de claves `$`/`.`, regex escapado, `express.json({ limit: '10kb' })` |

## HTTPS / SSL

- Frontend: `https://pa4-solicitudes-react.vercel.app` y API: `https://pa4-solicitudes-api.onrender.com`
  usan certificados TLS gestionados por la plataforma.
- `Strict-Transport-Security` (Helmet en Express y `vercel.json` en el frontend) indica al navegador que
  solo use HTTPS durante un año.
- `NODE_ENV=production` activa el atributo `Secure` de la cookie de sesión, de modo que nunca viaja por HTTP.
- `app.set('trust proxy', 1)` permite que Express reconozca la conexión HTTPS original detrás del proxy de Render.

## Helmet.js (Express)

`helmet()` agrega, entre otras:

- `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; ...` — la API solo devuelve JSON,
  por lo que se bloquea cualquier recurso activo.
- `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`,
  `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, y elimina `X-Powered-By`.

El frontend recibe un conjunto equivalente desde `plataforma-react/vercel.json` (CSP para la SPA,
`X-Frame-Options: DENY`, `Permissions-Policy`), porque Helmet solo afecta las respuestas de Express.

## XSS (Cross-Site Scripting)

Capas de defensa:

1. **Escape en la salida:** React escapa por defecto todo texto renderizado; se verificó que el código
   no usa `dangerouslySetInnerHTML`, `innerHTML` ni `eval`.
2. **Sanitización en la entrada:** `sanitizar.middleware.js` elimina etiquetas HTML y caracteres de control
   de los campos de texto antes de guardarlos (evita XSS almacenado).
3. **CSP:** `script-src 'self'` impide ejecutar scripts inline o de otros dominios.
4. **Cookie `HttpOnly`:** aunque ocurriera una inyección, el JavaScript no puede leer el JWT.

## CSRF (Cross-Site Request Forgery)

Como la sesión viaja en una cookie, el navegador la adjunta automáticamente. Para evitar peticiones
forjadas desde otro sitio:

1. La cookie usa `SameSite=Lax`: no se envía en peticiones POST/PUT/DELETE originadas en otro sitio.
2. En el login y en `/api/auth/me` el servidor entrega un **token CSRF** = HMAC-SHA256 del JWT de la sesión
   con `JWT_SECRET`. El frontend lo guarda solo en memoria.
3. En `POST`, `PUT`, `PATCH` y `DELETE` sobre `/api/solicitudes` el frontend envía el token en
   `X-CSRF-Token`; `csrf.middleware.js` lo recalcula y lo compara en tiempo constante. Sin token válido
   responde `403`.
4. Un sitio atacante no puede leer el token (política de mismo origen y CORS restringido a `FRONTEND_URL`).

## Pruebas automatizadas

`cd backend && npm test` ejecuta 38 pruebas; `backend/test/seguridad.test.js` verifica las cabeceras de
Helmet, el rechazo `403` sin token CSRF (POST/PUT/PATCH/DELETE), el rechazo del token de otra sesión,
la limpieza de HTML, el rechazo de operadores NoSQL y el límite de intentos de login (`429`).

## Limitaciones conocidas

- `style-src` incluye `'unsafe-inline'` porque la interfaz usa estilos en línea de React; los scripts sí
  están restringidos a `'self'`.
- Atlas permite acceso desde cualquier IP por limitaciones del plan gratuito de Render.
- La autorización es por sesión: todos los usuarios autenticados ven todas las solicitudes (decisión de diseño
  del equipo).
