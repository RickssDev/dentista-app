// Rutas del módulo maqueta IoT (/api/v1/iot). Cada ruta lleva su autenticación: JWT + rol para
// personas y X-Device-Key para la maqueta. No hay rutas de edición ni borrado de registros (CA24);
// los únicos PUT son los del control manual de la sala (spec 020).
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
// Control manual de la sala (spec 020): luces y ventiladores, nunca puertas
router.put('/sala/modo', ...personal, controller.cambiarModo);
router.put('/sala/dispositivos/:codigo', ...personal, controller.cambiarDispositivo);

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

// Log de errores de /iot (P14, P15): una línea con el requestId, el método, la ruta sin consulta y
// el estado. De un error propio (AppError) se escribe su mensaje; de cualquier otro, solo su tipo y
// código, porque el mensaje de la base o de una librería puede llevar valores (token, clave, JWT).
// El manejador global responde como siempre y no lo vuelve a registrar.
router.use((err, req, _res, next) => {
  const detalle = err.isOperational ? err.message : [err.name ?? 'Error', err.code].filter(Boolean).join(' ');
  console.error(`[iot] ${req.requestId} ${req.method} ${req.originalUrl.split('?')[0]} -> ${err.statusCode ?? 500} ${detalle}`);
  err.registrado = true;
  next(err);
});

module.exports = router;
