const express = require('express');

const {
    registrar,
    login,
    obtenerUsuario,
    logout
} = require('../controllers/auth.controller');

const {
    verificarToken
} = require('../middleware/auth.middleware');

const { limitadorAuth } = require('../middleware/rateLimit.middleware');

const router = express.Router();

// Login y registro con límite de intentos (fuerza bruta)
router.post('/register', limitadorAuth, registrar);
router.post('/login', limitadorAuth, login);
router.get('/me', verificarToken, obtenerUsuario);
router.post('/logout', logout);

module.exports = router;
