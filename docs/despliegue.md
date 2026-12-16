# Despliegue full-stack en la nube

## Arquitectura

```text
Navegador ──HTTPS──▶ Vercel (React + Vite, SPA)
                       │  rewrite /api/*  (vercel.json)
                       ▼
                    Render (Node.js + Express, API REST)  ──TLS──▶  MongoDB Atlas
```

| Capa | Servicio | URL |
| --- | --- | --- |
| Frontend (React) | Vercel | https://pa4-solicitudes-react.vercel.app/ |
| Backend (Express) | Render | https://pa4-solicitudes-api.onrender.com/ |
| Base de datos | MongoDB Atlas | Clúster remoto (la cadena de conexión no se publica) |
| Frontend complementario (Next.js) | Vercel | https://plataforma-de-gestion-de-solicitude.vercel.app/ |

Como el navegador solo habla con el dominio de Vercel, la cookie de sesión se emite
para ese dominio y las llamadas a `/api/*` son del mismo origen. Vercel las reenvía
a Render mediante la regla de reescritura de `plataforma-react/vercel.json`.

## Variables de entorno (sin valores reales)

### Render — servicio del backend (`backend/`)

| Variable | Descripción |
| --- | --- |
| `NODE_ENV` | `production` (activa la cookie `Secure`) |
| `MONGODB_URI` | Cadena de conexión de MongoDB Atlas (`mongodb+srv://...`) |
| `JWT_SECRET` | Secreto largo y aleatorio; firma el JWT y el token CSRF |
| `JWT_EXPIRES_IN` | Duración de la sesión, por ejemplo `1h` |
| `FRONTEND_URL` | URL del frontend en Vercel (orígenes permitidos por CORS) |

Comandos en Render: _Root Directory_ `backend`, _Build_ `npm install`, _Start_ `npm start`.

### Vercel — proyecto del frontend (`plataforma-react/`)

No requiere variables: el frontend usa rutas relativas (`/api/auth`, `/api/solicitudes`).
Opcionalmente pueden definirse `VITE_AUTH_URL` y `VITE_API_URL`.

### MongoDB Atlas

- Usuario de base de datos con permisos solo sobre la base `solicitudes_academicas`.
- Acceso de red permitido para Render (en el plan gratuito de Render se usa `0.0.0.0/0`;
  en un entorno real se restringiría a IP fijas).

## Verificación del despliegue

1. `GET /` en la API devuelve `{"estado":"OK"}`.
2. Registro e inicio de sesión desde el frontend de Vercel.
3. Crear, listar, editar y eliminar solicitudes; recargar con F5 y comprobar que los datos
   persisten (se leen de MongoDB Atlas).
4. Las capturas de cada paso se guardan en `docs/evidencias/`.

> Nota: la API en el plan gratuito de Render se suspende por inactividad; la primera
> petición puede tardar hasta un minuto en responder.
