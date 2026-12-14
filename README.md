# Plataforma de Gestión de Solicitudes Académicas — Evaluación Integral (EI)

**Curso:** Programación Web II (código 30690) · **Institución:** ISIL · **Periodo:** 202620
**Rama de entrega:** [`pa4-produccion`](https://github.com/Ing-DiegoSalva/Plataforma-de-Gestion-de-Solicitudes-Academicas/tree/pa4-produccion)

**Video público de YouTube:** [PEGAR AQUÍ EL ENLACE]

> Las secciones marcadas como **PENDIENTE** se completan con evidencias del despliegue final
> (capturas y reporte de Lighthouse). No se presentan como realizadas pruebas que no lo estén.

## 1. Integrantes

| Integrante | Rol | Participación |
| --- | --- | --- |
| Diego Fernando Salva Puerta | Responsable técnico de la EI | Despliegue, seguridad (Helmet, CSRF, XSS), pruebas, auditoría Lighthouse y documentación de esta evaluación; módulo Next.js de la PA4 |
| Claudia Beatriz Guillen Baca | Integrante | PENDIENTE: completar con su participación real |
| Angel Anticona Gonza | Integrante | PENDIENTE: completar con su participación real |
| Fabian Marcelo Davila Herrera | Integrante | PENDIENTE: completar con su participación real |
| Isaac Arturo Claudio Saldaña | Integrante | PENDIENTE: completar con su participación real |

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
| Complemento | Next.js (SSG, SSR, rutas dinámicas) — `plataforma-next/` | Vercel |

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
Evidencias: **PENDIENTE** (capturas en `docs/evidencias/`).

### Actividad 3 — Seguridad de la aplicación desplegada
Implementado y explicado en [`docs/seguridad.md`](docs/seguridad.md):

- **HTTPS/SSL:** certificados gestionados por Vercel y Render, HSTS y cookie `Secure` en producción.
- **Helmet.js:** CSP estricta, HSTS, `nosniff`, `Referrer-Policy`, entre otras (`backend/src/server.js`).
- **XSS:** escape de React, sanitización de entradas en el servidor, CSP y cookie `HttpOnly`.
- **CSRF:** cookie `SameSite=Lax` y token CSRF ligado a la sesión (`X-CSRF-Token`).
- Límite de intentos en login/registro, rechazo de operadores NoSQL y regex escapado en filtros.

### Actividad 4 — Auditoría con Lighthouse, evidencias y mejora
Auditoría sobre la aplicación desplegada: **PENDIENTE** (reporte, resultados, conclusiones y plan de mejora
en [`docs/lighthouse.md`](docs/lighthouse.md)). CI/CD con GitHub Actions es opcional y no se incluye.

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
| Cabeceras de seguridad del backend verificadas localmente | Realizada |
| Capturas del flujo end-to-end en la nube (`docs/evidencias/`) | PENDIENTE |
| Capturas de HTTPS/certificado y cabeceras en el despliegue | PENDIENTE |
| Reporte Lighthouse (`docs/lighthouse.md`) | PENDIENTE |

## 7. Conclusiones

- La arquitectura Vercel + Render + Atlas permite revisar frontend, API y persistencia por separado y en
  conjunto; el rewrite de Vercel mantiene la sesión en un único origen.
- La seguridad se aplicó por capas: transporte (HTTPS/HSTS), cabeceras (Helmet y `vercel.json`), entradas
  (sanitización y validación) y sesión (cookie `HttpOnly`, `SameSite` y token CSRF).
- Limitaciones: estilos en línea que exigen `'unsafe-inline'` en `style-src`, acceso a Atlas abierto por el
  plan gratuito, y arranque lento de Render tras inactividad.
- **PENDIENTE:** conclusiones finales con base en los resultados de Lighthouse.

## 8. Estructura del repositorio

```text
backend/            API REST (Express), middleware de seguridad, pruebas
plataforma-react/   Frontend principal (React + Vite)
plataforma-next/    Módulo complementario Next.js (SSG, SSR, rutas dinámicas)
plataforma-gestion/ Prototipo Angular de etapas anteriores
docs/               Despliegue, seguridad, Lighthouse y evidencias
```

## 9. Video de exposición

**Video público de YouTube:** [PEGAR AQUÍ EL ENLACE]
