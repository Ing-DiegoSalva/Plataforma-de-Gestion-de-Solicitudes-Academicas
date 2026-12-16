# Auditoría con Lighthouse

Auditoría ejecutada el **15 de diciembre de 2026 (10:28 p. m., GMT-5)** sobre la aplicación desplegada en producción:
https://pa4-solicitudes-react.vercel.app/ (pantalla de inicio de sesión).

Herramienta: PageSpeed Insights (motor Lighthouse 13.8.0, Chromium headless), en modo _Navigation_ (carga inicial), con emulación de **móvil** y de **escritorio**.

## Resultados

| Categoría | Móvil | Escritorio |
| --- | --- | --- |
| Rendimiento (Performance) | 100 | 100 |
| Accesibilidad (Accessibility) | 88 | 88 |
| Recomendaciones (Best Practices) | 96 | 96 |
| SEO | 91 | 91 |
| Navegación con agentes (categoría experimental) | 1/4 | 1/4 |

Métricas de rendimiento en escritorio: FCP 0,2 s · LCP 0,4 s · TBT 0 ms · CLS 0 · Speed Index 0,3 s.

## Hallazgos y análisis

**Rendimiento (100).** La aplicación es una SPA React compilada con Vite, servida como estáticos por la CDN de Vercel. El único aviso informativo es JavaScript sin usar (≈45 KiB), propio del bundle de React; no afecta el puntaje.

**Accesibilidad (88).** Dos hallazgos, ambos en el botón de mostrar/ocultar contraseña del formulario de login (`button.login-mostrar`):
1. _Los botones no tienen nombres accesibles_: el botón no tenía texto ni `aria-label`, por lo que un lector de pantalla no podía anunciarlo.
2. _Los objetivos táctiles no tienen suficiente tamaño ni separación_: el botón era muy pequeño y estaba pegado al campo de contraseña.

**Recomendaciones / Best Practices (96).** El único punto descontado es _errores del navegador en la consola_: una respuesta `401 (Unauthorized)` a `/api/auth/me`. Es un **comportamiento esperado**: al abrir la página sin sesión, la aplicación consulta si existe una sesión activa y el backend responde 401 porque no hay cookie. No es una falla de seguridad; es el control de autenticación funcionando.
Las auditorías de confianza y seguridad (HSTS, COOP, Trusted Types) aparecen como sugerencias informativas. HSTS, CSP, `X-Content-Type-Options`, `X-Frame-Options` y `Referrer-Policy` ya están configurados (ver [seguridad.md](seguridad.md)).

**SEO (91).** Único hallazgo: _robots.txt no es válido_. El sitio no define un `robots.txt`, por lo que Vercel devuelve la página `index.html` (HTML) en esa ruta y el validador lo interpreta como un robots.txt con errores. Es irrelevante para una aplicación privada que exige inicio de sesión.

**Navegación con agentes (1/4).** Categoría nueva y experimental de Lighthouse (archivos `llms.txt`, manifiesto ARD, árbol de accesibilidad para agentes de IA). No forma parte de la rúbrica ni de los requisitos del proyecto.

## Correcciones aplicadas tras la auditoría

- Se añadió `aria-label` ("Mostrar contraseña" / "Ocultar contraseña"), `aria-pressed` y texto visible al botón de contraseña de `Login.jsx`.
- Se aumentó el área táctil del botón (`min-width: 48px`, `min-height: 44px`) en `Login.css`.

Estas correcciones se publican con el siguiente despliegue; se espera que la categoría de Accesibilidad suba al volver a auditar.

## Plan de mejora breve

| Prioridad | Mejora | Justificación |
| --- | --- | --- |
| Alta | Validar el cambio de accesibilidad (re-auditar tras el despliegue) | Cierra los dos hallazgos que descuentan puntaje |
| Media | Añadir `robots.txt` mínimo en `public/` | Elimina el único aviso de SEO |
| Baja | Evitar la consulta inicial a `/api/auth/me` cuando no hay indicio de sesión | Evita el 401 en consola, aunque es un comportamiento correcto |
| Baja | _Code splitting_ de rutas con `React.lazy` | Reduce el JavaScript sin usar (~45 KiB) |

## Evidencia

Las capturas de los reportes (móvil y escritorio) están en `docs/evidencias/` (pendientes de añadir) y se referencian en el [README](../README.md).
