process.env.JWT_SECRET = 'secreto-solo-para-pruebas';
process.env.AUTH_RATE_LIMIT_MAX = '3';

const { test, describe, before, after } = require('node:test');
const assert = require('node:assert');
const jwt = require('jsonwebtoken');

const { app } = require('../src/server');
const { generarTokenCsrf, verificarCsrf } = require('../src/middleware/csrf.middleware');
const { sanitizarEntrada, limpiarTexto } = require('../src/middleware/sanitizar.middleware');

function crearRes() {
    const res = {
        statusCode: 200,
        cuerpo: null,
        status(codigo) {
            this.statusCode = codigo;
            return this;
        },
        json(datos) {
            this.cuerpo = datos;
            return this;
        }
    };
    return res;
}

describe('Helmet.js: cabeceras de seguridad HTTP', () => {
    let servidor;
    let base;

    before(async () => {
        servidor = app.listen(0);
        await new Promise((resolver) => servidor.once('listening', resolver));
        base = `http://127.0.0.1:${servidor.address().port}`;
    });

    after(() => servidor.close());

    test('la respuesta incluye las cabeceras que aplica Helmet', async () => {
        const respuesta = await fetch(`${base}/`);

        assert.strictEqual(respuesta.status, 200);
        assert.strictEqual(respuesta.headers.get('x-powered-by'), null);
        assert.strictEqual(respuesta.headers.get('x-content-type-options'), 'nosniff');
        assert.match(respuesta.headers.get('strict-transport-security'), /max-age=31536000/);
        assert.match(respuesta.headers.get('content-security-policy'), /default-src 'none'/);
        assert.match(respuesta.headers.get('content-security-policy'), /frame-ancestors 'none'/);
        assert.strictEqual(respuesta.headers.get('referrer-policy'), 'no-referrer');
    });

    test('las rutas de solicitudes exigen sesión (401 sin cookie)', async () => {
        const respuesta = await fetch(`${base}/api/solicitudes`);
        assert.strictEqual(respuesta.status, 401);
    });

    test('un JSON mal formado responde 400 en formato JSON', async () => {
        const respuesta = await fetch(`${base}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: '{no es json'
        });

        assert.strictEqual(respuesta.status, 400);
        assert.deepStrictEqual(await respuesta.json(), { mensaje: 'JSON mal formado' });
    });

    test('el login limita los intentos repetidos (429)', async () => {
        const estados = [];

        for (let i = 0; i < 5; i += 1) {
            const respuesta = await fetch(`${base}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({})
            });
            estados.push(respuesta.status);
        }

        assert.deepStrictEqual(estados.slice(0, 3), [400, 400, 400]);
        assert.strictEqual(estados[4], 429);
    });
});

describe('CSRF: token ligado a la sesión', () => {
    const tokenSesion = jwt.sign({ id: 'abc', rol: 'estudiante' }, process.env.JWT_SECRET);

    function peticion(metodo, cabecera) {
        return {
            method: metodo,
            cookies: { token: tokenSesion },
            get: (nombre) => (nombre.toLowerCase() === 'x-csrf-token' ? cabecera : undefined)
        };
    }

    test('permite métodos seguros (GET) sin token', () => {
        let siguiente = false;
        verificarCsrf(peticion('GET'), crearRes(), () => { siguiente = true; });
        assert.strictEqual(siguiente, true);
    });

    for (const metodo of ['POST', 'PUT', 'PATCH', 'DELETE']) {
        test(`${metodo} sin token CSRF responde 403`, () => {
            const res = crearRes();
            let siguiente = false;
            verificarCsrf(peticion(metodo), res, () => { siguiente = true; });

            assert.strictEqual(siguiente, false);
            assert.strictEqual(res.statusCode, 403);
        });
    }

    test('rechaza un token CSRF incorrecto', () => {
        const res = crearRes();
        verificarCsrf(peticion('POST', 'a'.repeat(64)), res, () => {});
        assert.strictEqual(res.statusCode, 403);
    });

    test('rechaza el token de otra sesión', () => {
        const otraSesion = jwt.sign({ id: 'otro', rol: 'estudiante' }, process.env.JWT_SECRET);
        const res = crearRes();
        verificarCsrf(peticion('DELETE', generarTokenCsrf(otraSesion)), res, () => {});
        assert.strictEqual(res.statusCode, 403);
    });

    test('acepta el token CSRF válido de la sesión', () => {
        let siguiente = false;
        verificarCsrf(
            peticion('PUT', generarTokenCsrf(tokenSesion)),
            crearRes(),
            () => { siguiente = true; }
        );
        assert.strictEqual(siguiente, true);
    });
});

describe('XSS e inyección NoSQL: sanitización de entradas', () => {
    test('elimina etiquetas HTML de los textos', () => {
        assert.strictEqual(
            limpiarTexto('Hola <script>alert(1)</script> mundo'),
            'Hola alert(1) mundo'
        );
        assert.strictEqual(limpiarTexto('<img src=x onerror=alert(1)>Texto'), 'Texto');
    });

    test('limpia el body anidado pero no altera la contraseña', () => {
        const req = {
            body: {
                estudiante: '<b>Ana</b>',
                password: 'a<b>c'
            }
        };
        let siguiente = false;
        sanitizarEntrada(req, crearRes(), () => { siguiente = true; });

        assert.strictEqual(siguiente, true);
        assert.strictEqual(req.body.estudiante, 'Ana');
        assert.strictEqual(req.body.password, 'a<b>c');
    });

    test('rechaza claves con operadores de MongoDB', () => {
        const res = crearRes();
        let siguiente = false;
        sanitizarEntrada({ body: { email: { $ne: '' } } }, res, () => { siguiente = true; });

        assert.strictEqual(siguiente, false);
        assert.strictEqual(res.statusCode, 400);
    });
});
