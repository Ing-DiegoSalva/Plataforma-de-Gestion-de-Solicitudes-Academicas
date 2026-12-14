// Token CSRF de la sesión actual.
// Se guarda solo en memoria (no en localStorage) y se obtiene del backend en
// el login y en /api/auth/me. Se envía en la cabecera X-CSRF-Token en cada
// petición que modifica datos (POST, PUT, PATCH, DELETE).
let tokenCsrf = "";

export function guardarTokenCsrf(token) {
  tokenCsrf = token || "";
}

export function cabecerasCsrf() {
  return tokenCsrf ? { "X-CSRF-Token": tokenCsrf } : {};
}
