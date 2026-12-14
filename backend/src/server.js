require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const conectarDB = require('./database');
const solicitudesRoutes = require('./routes/solicitudes.routes');
const authRoutes = require('./routes/auth.routes');
const { sanitizarEntrada } = require('./middleware/sanitizar.middleware');
const { limitadorApi } = require('./middleware/rateLimit.middleware');

const app = express();
const PORT = process.env.PORT || 3000;

// Render y Vercel actúan como proxy: necesario para identificar la IP real
// (límite de peticiones) y detectar que la conexión original es HTTPS.
app.set('trust proxy', 1);

const origenesPermitidos = (process.env.FRONTEND_URL ||
    'http://localhost:5173,http://localhost:4200')
    .split(',')
    .map((origen) => origen.trim())
    .filter(Boolean);

// Helmet.js: cabeceras HTTP de seguridad.
// Esta API solo devuelve JSON, por lo que la CSP bloquea cualquier recurso.
app.use(helmet({
    contentSecurityPolicy: {
        useDefaults: false,
        directives: {
            defaultSrc: ["'none'"],
            baseUri: ["'none'"],
            formAction: ["'none'"],
            frameAncestors: ["'none'"]
        }
    },
    hsts: {
        maxAge: 31536000,
        includeSubDomains: true
    },
    referrerPolicy: { policy: 'no-referrer' }
}));

app.use(cors({
    origin: origenesPermitidos,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token']
}));

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use(sanitizarEntrada);
app.use('/api', limitadorApi);

// Ruta principal
app.get('/', (req, res) => {
    res.json({
        mensaje: 'API de Gestion de Solicitudes Academicas',
        estado: 'OK'
    });
});

// Rutas de autenticación
app.use('/api/auth', authRoutes);

// Rutas del CRUD de solicitudes
app.use('/api/solicitudes', solicitudesRoutes);

// Middleware para rutas inexistentes
app.use((req, res) => {
    res.status(404).json({
        mensaje: 'Ruta no encontrada'
    });
});

// Manejo de errores (JSON mal formado, cuerpo demasiado grande, etc.)
// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
    if (error.type === 'entity.too.large') {
        return res.status(413).json({ mensaje: 'Solicitud demasiado grande' });
    }

    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({ mensaje: 'JSON mal formado' });
    }

    console.error('Error no controlado:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor' });
});

// Conectar a MongoDB e iniciar el servidor
async function iniciarServidor() {
    if (!process.env.JWT_SECRET) {
        console.error('Falta la variable de entorno JWT_SECRET');
        process.exit(1);
    }

    await conectarDB();

    return app.listen(PORT, () => {
        console.log(`Servidor ejecutandose en http://localhost:${PORT}`);
    });
}

if (require.main === module) {
    iniciarServidor();
}

module.exports = { app, iniciarServidor };
