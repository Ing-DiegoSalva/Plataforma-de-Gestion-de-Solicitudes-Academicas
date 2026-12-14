const crypto = require('crypto');

const METODOS_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Protección CSRF con token ligado a la sesión.
 *
 * El token se calcula como HMAC-SHA256 del JWT de la sesión con JWT_SECRET.
 * - Se entrega al cliente en la respuesta de login y de /api/auth/me
 *   (cuerpo JSON, no cookie).
 * - El cliente lo reenvía en la cabecera X-CSRF-Token en cada petición que
 *   modifica datos (POST, PUT, PATCH, DELETE).
 * - Un sitio externo no puede leerlo (same-origin policy / CORS restringido),
 *   por lo que no puede forjar peticiones aunque el navegador adjunte la cookie.
 */
function generarTokenCsrf(tokenSesion) {
    return crypto
        .createHmac('sha256', process.env.JWT_SECRET)
        .update(`csrf:${tokenSesion}`)
        .digest('hex');
}

function tokensIguales(a, b) {
    const bufferA = Buffer.from(String(a));
    const bufferB = Buffer.from(String(b));

    if (bufferA.length !== bufferB.length) {
        return false;
    }

    return crypto.timingSafeEqual(bufferA, bufferB);
}

const verificarCsrf = (req, res, next) => {
    if (METODOS_SEGUROS.has(req.method)) {
        return next();
    }

    const tokenSesion = req.cookies && req.cookies.token;
    const tokenRecibido = req.get('x-csrf-token');

    if (!tokenSesion || !tokenRecibido
        || !tokensIguales(tokenRecibido, generarTokenCsrf(tokenSesion))) {
        return res.status(403).json({
            mensaje: 'Token CSRF inválido o ausente'
        });
    }

    return next();
};

module.exports = { generarTokenCsrf, verificarCsrf };
