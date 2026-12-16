# Plataforma de Gestión de Solicitudes Académicas — Evaluación Integral (EI)

**Curso:** Programación Web II (código 30690) · **Institución:** ISIL · **Periodo:** 202620
**Rama de entrega:** [`pa4-produccion`](https://github.com/Ing-DiegoSalva/Plataforma-de-Gestion-de-Solicitudes-Academicas/tree/pa4-produccion)

**Video público de YouTube:** [https://youtu.be/65zwh5zkLzM](https://youtu.be/65zwh5zkLzM)

> Este README solo declara como realizado lo que cuenta con evidencia en `docs/` o en el historial de commits.
> Lo que aún no tiene evidencia figura como pendiente en la sección 6.

## 1. Integrantes

| Integrante | Rol | Participación |
| --- | --- | --- |
| Diego Fernando Salva Puerta | Responsable técnico de la EI | Despliegue, seguridad (Helmet, CSRF, XSS), pruebas, auditoría Lighthouse y documentación de esta evaluación; módulo Next.js de la PA4 |
| Claudia Beatriz Guillen Baca | Integrante | Grabación y publicación del video de exposición en YouTube |
| Angel Anticona Gonza | Integrante | Elaboración del informe y edición del video de exposición |
| Fabian Marcelo Davila Herrera | Integrante | Miembro del equipo; su aporte previo puede verificarse en el historial de commits |
| Isaac Arturo Claudio Saldaña | Integrante | Toma de capturas de evidencia (`docs/evidencias/`) |

El aporte de cada persona en etapas anteriores puede contrastarse con el historial de commits del repositorio.

## 2. Descripción y objetivo

La plataforma permite registrar, consultar, editar y eliminar solicitudes académicas de estudiantes,
con inicio de sesión y rutas protegidas.

**Objetivo de la EI:** llevar la solución a la nube y demostrar operación full-stack, seguridad y auditoría:
frontend en Vercel, backend en Render y base de datos remota en MongoDB Atlas, protegidos con HTTPS,
medidas contra XSS y CSRF y Helmet.js, y revisados con Lighthouse.

## 3. Solución propuesta

| Capa | Tecnología | Despliegue |
| --- | --- | --- |
| Frontend | React, Vite, React Router, Context API, Redux Toolkit | Vercel |
| Backend | Node.js, Express 5, JWT en cookie HttpOnly, Helmet | Render |
| Base de datos | MongoDB, Mongoose | MongoDB Atlas |
| Complemento | Next.js (SSG, SSR, rutas dinámicas) — `plataforma-next/` | Vercel — https://plataforma-de-gestion-de-solicitude.vercel.app/ |

```text
Navegador ─HTTPS─▶ Vercel (React) ─rewrite /api/*─▶ Render (Express) ─TLS─▶ MongoDB Atlas
```

Detalle de URLs, variables de entorno y verificación: [`docs/despliegue.md`](docs/despliegue.md).

## 4. Desarrollo por actividad

### Actividad 1 — Despliegue full-stack en la nube
- Frontend: https://pa4-solicitudes-react.vercel.app/
- API: https://pa4-solicitudes-api.onrender.com/
- Variables de entorno documentadas sin secretos en `backend/.env.example` y en `docs/despliegue.md`.

### Actividad 2 — Integración funcional y configuración remota
Flujo de extremo a extremo con la solución desplegada: registro → inicio de sesión → crear, listar,
editar y eliminar solicitudes → recargar (F5) y comprobar persistencia en Atlas → cerrar sesión.
La autenticación JWT y las rutas protegidas se conservan de las etapas anteriores.
Evidencias: figuras 05 a 15 en [`docs/evidencias/`](docs/evidencias/) (inicio de sesión, registro, crear, editar, eliminar y persistencia tras F5). Los datos quedan guardados en MongoDB Atlas (figura 20).

![Colecciones en Atlas](docs/evidencias/20-atlas-colecciones.png)

![Persistencia tras recargar (F5)](docs/evidencias/15-persistencia-f5.png)

Durante las pruebas en la nube se detectó y corrigió un error: el formulario de edición enviaba estados inválidos
(«Aprobado»/«Rechazado») y la traducción automática del navegador alteraba las opciones; la API respondía 400.
Se corrigió en `SolicitudCard.jsx` (valores explícitos en cada `<option>`) y se añadió `notranslate` en `index.html`.

### Actividad 3 — Seguridad de la aplicación desplegada
Implementado y explicado en [`docs/seguridad.md`](docs/seguridad.md):

- **HTTPS/SSL:** certificados gestionados por Vercel y Render; HSTS de 1 año y cookie `Secure` con `NODE_ENV=production`.
- **Helmet.js** (`backend/src/server.js`): CSP estricta (`default-src 'none'`), HSTS, `nosniff`, `Referrer-Policy: no-referrer`. El frontend añade sus cabeceras con `plataforma-react/vercel.json` (CSP propia, `X-Frame-Options: DENY`, `Permissions-Policy`).
  ![Cabeceras en Vercel](docs/evidencias/16-cabeceras-vercel.png)
  ![Cabeceras de la API en Render](docs/evidencias/21-cabeceras-api-render.png)
- **XSS:** escape automático de React, sanitización en el servidor (`sanitizar.middleware.js`: elimina etiquetas HTML y caracteres de control), CSP y cookie `HttpOnly`.
- **CSRF** (`csrf.middleware.js`): cookie `SameSite=Lax` más token = HMAC-SHA256 del JWT de sesión, devuelto en login y `/api/auth/me`, guardado solo en memoria del cliente y enviado en `X-CSRF-Token` en POST/PUT/PATCH/DELETE. Se compara con `timingSafeEqual`.
  ![Token CSRF enviado](docs/evidencias/17-csrf-token-enviado.png)
  ![Rechazo 403 sin token](docs/evidencias/18-csrf-rechazo-403.png)
- **Otras medidas:** límite de intentos (20 por 15 min en login/registro, 300 por 15 min en la API), cuerpo JSON máximo de 10 KB, rechazo de claves con `$` o `.` (inyección NoSQL), regex escapado en filtros, `trust proxy` para Render y arranque abortado si falta `JWT_SECRET`.
- **Pruebas** (`backend/test/seguridad.test.js`): cabeceras Helmet, 401 sin sesión, JSON malformado (400), límite de login (429), casos CSRF y sanitización XSS/NoSQL. Suite completa: 38 de 38 pruebas.

### Actividad 4 — Auditoría con Lighthouse, evidencias y mejora
Auditoría del 15/12/2026 sobre https://pa4-solicitudes-react.vercel.app/ (móvil y escritorio):

| Rendimiento | Accesibilidad | Recomendaciones | SEO |
| --- | --- | --- | --- |
| 100 | 88 | 96 | 91 |

![Reporte Lighthouse](docs/evidencias/19-lighthouse-escritorio.jpg)

Hallazgos, correcciones aplicadas (botón de contraseña con `aria-label` y área táctil mayor) y plan de mejora en
[`docs/lighthouse.md`](docs/lighthouse.md). CI/CD con GitHub Actions es opcional y no se incluye.

## 5. Cómo ejecutar o revisar

### Revisión rápida (nube)
1. Abrir https://pa4-solicitudes-react.vercel.app/ (la API gratuita de Render puede tardar hasta un minuto
   en despertar en la primera petición).
2. Registrar un usuario de prueba, iniciar sesión y probar el CRUD de solicitudes.
3. Revisar las cabeceras en las herramientas de desarrollo del navegador (pestaña Network).

### Ejecución local

```bash
# Backend (requiere MongoDB local o una URI de Atlas en backend/.env)
cd backend
cp .env.example .env      # completar JWT_SECRET con un valor propio
npm install
npm start                 # http://localhost:3000
npm test                  # 38 pruebas automatizadas

# Frontend (en otra terminal)
cd plataforma-react
npm install
VITE_PROXY_TARGET=http://localhost:3000 npm run dev   # http://localhost:5173 (proxy /api → backend local)
npm run build
```

`plataforma-react/vite.config.js` redirige `/api` al backend. Sin `VITE_PROXY_TARGET` apunta a la API de
Render (esto modifica datos reales de Atlas: usar solo registros de prueba). No se debe subir ningún `.env`
ni credenciales.

## 6. Evidencias

| Evidencia | Estado |
| --- | --- |
| Pruebas automatizadas del backend (`npm test`): 38 pruebas, incluidas las de seguridad | Realizadas |
| Compilación de React (`npm run build`) | Realizada |
| Backend en Render y variables de entorno con valores ocultos (figuras 01, 02, 04) | Realizadas |
| Frontend en Vercel (figura 03) | Realizada |
| Flujo end-to-end en la nube: registro, login, crear, editar, eliminar, F5 (figuras 05 a 15) | Realizadas |
| Cabeceras de seguridad del frontend en Vercel (figura 16) | Realizada |
| Token CSRF enviado y rechazo 403 sin token (figuras 17 y 18) | Realizadas |
| Reporte Lighthouse móvil y escritorio ([`docs/lighthouse.md`](docs/lighthouse.md)) | Realizado |
| Cabeceras de la API en Render con `curl -I` (figura 21) | Realizada |
| Colecciones `solicitudes` y `usuarios` en MongoDB Atlas (figura 20) | Realizada |
| Captura del reporte Lighthouse (figura 19) | Realizada |
| Prueba XSS en la nube (captura) | PENDIENTE de captura; la sanitización está cubierta por pruebas automatizadas |

Índice completo de capturas en [`docs/evidencias/`](docs/evidencias/): 01 configuración de Render, 02 variables (ocultas), 03 despliegues Vercel, 04 logs de Render con conexión a MongoDB, 05 login, 06 inicio con sesión, 07 registro, 08 cuenta creada, 09 crear solicitud, 10 lista, 11 editar, 12 actualizada, 13 confirmación de eliminar, 14 eliminada, 15 persistencia tras F5, 16 cabeceras Vercel, 17 token CSRF, 18 rechazo 403, 19 reporte Lighthouse, 20 colecciones en Atlas, 21 cabeceras de la API en Render.

## 7. Conclusiones

- La arquitectura Vercel + Render + Atlas permite revisar frontend, API y persistencia por separado y en
  conjunto; el rewrite de Vercel mantiene la sesión en un único origen.
- La seguridad se aplicó por capas: transporte (HTTPS/HSTS), cabeceras (Helmet y `vercel.json`), entradas
  (sanitización y validación) y sesión (cookie `HttpOnly`, `SameSite` y token CSRF).
- Limitaciones: estilos en línea que exigen `'unsafe-inline'` en `style-src`, acceso a Atlas abierto por el
  plan gratuito, y arranque lento de Render tras inactividad.
- Lighthouse confirmó un rendimiento de 100 en móvil y escritorio gracias al servido estático por CDN; la accesibilidad (88) mejoró en el código al etiquetar el botón de contraseña y ampliar su área táctil, y queda por re-auditar. El 401 en consola y el `robots.txt` ausente son avisos esperables en una aplicación con sesión.
- Aprendizaje principal: el despliegue inicial servía código antiguo porque Vercel y Render apuntaban a la rama y al repositorio equivocados; verificar con `curl -I` las cabeceras reales evitó entregar una versión sin seguridad.

## 8. Estructura del repositorio

```text
backend/            API REST (Express), middleware de seguridad, pruebas
plataforma-react/   Frontend principal (React + Vite)
plataforma-next/    Módulo complementario Next.js (SSG, SSR, rutas dinámicas)
docs/               Despliegue, seguridad, Lighthouse y evidencias
```

## 9. Video de exposición

**Video público de YouTube:** [https://youtu.be/65zwh5zkLzM](https://youtu.be/65zwh5zkLzM)
