const { rateLimit } = require('express-rate-limit');

const MINUTOS_15 = 15 * 60 * 1000;

function crearLimitador({ ventanaMs, maximo, mensaje }) {
    return rateLimit({
        windowMs: ventanaMs,
        limit: maximo,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        message: { mensaje }
    });
}

// Límite general para toda la API
const limitadorApi = crearLimitador({
    ventanaMs: MINUTOS_15,
    maximo: Number(process.env.API_RATE_LIMIT_MAX) || 300,
    mensaje: 'Demasiadas peticiones, intente nuevamente más tarde'
});

// Límite estricto para login y registro (frena fuerza bruta)
const limitadorAuth = crearLimitador({
    ventanaMs: MINUTOS_15,
    maximo: Number(process.env.AUTH_RATE_LIMIT_MAX) || 20,
    mensaje: 'Demasiados intentos, intente nuevamente en unos minutos'
});

module.exports = { limitadorApi, limitadorAuth };
