// Rutas del módulo maqueta IoT (/api/v1/iot). Cada ruta lleva su autenticación: JWT + rol para
// personas y X-Device-Key para la maqueta. No hay rutas de edición ni borrado de registros (CA24).
const express = require('express');
const controller = require('./iot.controller');
const requestId = require('../../middlewares/requestId');
const verificarDispositivo = require('../../middlewares/verificarDispositivo');
const { verifyToken } = require('../../middlewares/verifyToken');
const { authorizeRoles } = require('../../middlewares/authorizeRoles');
const { limitadorQr, limitadorDispositivo } = require('../../middlewares/rateLimiters');

const router = express.Router();
const personal = [verifyToken, authorizeRoles('Administrador', 'Asistente')];

router.use(requestId); // X-Request-Id en toda respuesta de /iot (P14)

// Paciente: solo el QR de sus citas
router.get('/mis-citas/:idCita/qr', verifyToken, authorizeRoles('Paciente'), controller.obtenerQr);

// Personal
router.post('/qr/validar', limitadorQr, ...personal, controller.validarQr);
router.get('/citas-hoy', ...personal, controller.citasHoy);
router.get('/citas/:idCita/recorrido', ...personal, controller.recorrido);
router.get('/sala', ...personal, controller.sala);
router.post('/consultorio/llamar-siguiente', ...personal, controller.llamarSiguiente);
router.post('/consultorio/finalizar', ...personal, controller.finalizar);

// Administrador
router.get('/registros/:tipo', verifyToken, authorizeRoles('Administrador'), controller.registros);

// Dispositivo
const dispositivo = express.Router();
dispositivo.use(limitadorDispositivo, verificarDispositivo);
dispositivo.get('/config', controller.config);
dispositivo.get('/comandos', controller.comandos);
dispositivo.post('/comandos/:id/ack', controller.confirmarComando);
dispositivo.post('/eventos', controller.eventos);
dispositivo.post('/latido', controller.latido);
router.use('/dispositivo', dispositivo);

module.exports = router;
