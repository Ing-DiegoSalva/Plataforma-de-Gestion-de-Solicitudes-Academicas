/**
 * Sanitización de entradas (defensa en profundidad contra XSS almacenado e
 * inyección de operadores NoSQL).
 *
 * - Elimina etiquetas HTML y caracteres de control de los textos del body.
 * - Rechaza claves que empiecen con "$" o contengan "." (operadores de MongoDB).
 * - No toca el campo "password": se procesa solo con bcrypt y alterarlo
 *   cambiaría la contraseña elegida por el usuario.
 *
 * React ya escapa el contenido al renderizar; esto evita que HTML malicioso
 * llegue a la base de datos y sea reutilizado por otros clientes.
 */
const CAMPOS_SIN_LIMPIAR = new Set(['password']);
const PROFUNDIDAD_MAXIMA = 5;

function limpiarTexto(valor) {
    return valor
        .replace(/<[^>]*>/g, '')
        .replace(/[<>]/g, '')
        // eslint-disable-next-line no-control-regex
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
}

function claveInsegura(clave) {
    return clave.startsWith('$') || clave.includes('.');
}

function limpiarValor(valor, profundidad = 0) {
    if (profundidad > PROFUNDIDAD_MAXIMA) {
        throw new Error('Estructura demasiado profunda');
    }

    if (typeof valor === 'string') {
        return limpiarTexto(valor);
    }

    if (Array.isArray(valor)) {
        return valor.map((item) => limpiarValor(item, profundidad + 1));
    }

    if (valor && typeof valor === 'object') {
        const resultado = {};

        for (const [clave, contenido] of Object.entries(valor)) {
            if (claveInsegura(clave)) {
                throw new Error('Clave no permitida');
            }

            resultado[clave] = CAMPOS_SIN_LIMPIAR.has(clave)
                ? contenido
                : limpiarValor(contenido, profundidad + 1);
        }

        return resultado;
    }

    return valor;
}

const sanitizarEntrada = (req, res, next) => {
    if (!req.body || typeof req.body !== 'object') {
        return next();
    }

    try {
        req.body = limpiarValor(req.body);
        return next();
    } catch (error) {
        return res.status(400).json({
            mensaje: 'La solicitud contiene datos no permitidos'
        });
    }
};

module.exports = { sanitizarEntrada, limpiarTexto };
