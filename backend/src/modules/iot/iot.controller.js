// Controller del módulo maqueta IoT: valida la entrada (listas blancas), llama al servicio y
// responde con HandleResponse. Contrato: maqueta-iot/docs/API_IOT.md.
const catchAsync = require('../../utils/catchAsync');
const HandleResponse = require('../../utils/HandleResponse');
const servicio = require('./iot.service');
const v = require('./iot.validacion');

const ok = (res, mensaje, payload) => HandleResponse.success(res, 200, mensaje, payload);

// ---- Paciente ----
exports.obtenerQr = catchAsync(async (req, res) => {
  ok(res, 'Código de acceso de la cita', await servicio.obtenerQr(v.idCita(req.params.idCita), req.user.id));
});

// ---- Personal ----
exports.validarQr = catchAsync(async (req, res) => {
  const { qr } = v.cuerpoValidarQr(req.body);
  ok(res, 'Código validado', await servicio.validarQr(qr, req.user.id));
});

exports.citasHoy = catchAsync(async (req, res) => {
  const { etapa } = v.consultaCitasHoy(req.query);
  ok(res, 'Citas de hoy', await servicio.citasHoy(etapa));
});

exports.recorrido = catchAsync(async (req, res) => {
  ok(res, 'Recorrido de la cita', await servicio.recorrido(v.idCita(req.params.idCita)));
});

exports.sala = catchAsync(async (_req, res) => {
  ok(res, 'Estado de la sala', await servicio.sala());
});

exports.llamarSiguiente = catchAsync(async (req, res) => {
  v.cuerpoVacio(req.body);
  ok(res, 'Paciente llamado al consultorio', await servicio.llamarSiguiente(req.user.id));
});

exports.finalizar = catchAsync(async (req, res) => {
  v.cuerpoVacio(req.body);
  ok(res, 'Consulta finalizada', await servicio.finalizar(req.user.id));
});

exports.cambiarModo = catchAsync(async (req, res) => {
  const { modo } = v.cuerpoModo(req.body);
  ok(res, 'Modo de la sala actualizado', await servicio.cambiarModo(modo, req.user.id));
});

exports.cambiarDispositivo = catchAsync(async (req, res) => {
  const codigo = v.codigoDispositivo(req.params.codigo);
  const { encendido } = v.cuerpoDispositivo(req.body);
  ok(res, 'Dispositivo actualizado', await servicio.cambiarDispositivo(codigo, encendido, req.user.id));
});

// ---- Administrador ----
exports.registros = catchAsync(async (req, res) => {
  ok(res, 'Registros', await servicio.registros(v.consultaRegistros(req.params.tipo, req.query)));
});

// ---- Dispositivo ----
exports.config = catchAsync(async (req, res) => {
  ok(res, 'Configuración', await servicio.configDispositivo(req.dispositivo));
});

exports.comandos = catchAsync(async (req, res) => {
  ok(res, 'Órdenes pendientes', await servicio.comandos(req.dispositivo));
});

exports.confirmarComando = catchAsync(async (req, res) => {
  v.cuerpoVacio(req.body);
  ok(res, 'Orden confirmada', await servicio.confirmarComando(req.dispositivo, v.idComando(req.params.id)));
});

exports.eventos = catchAsync(async (req, res) => {
  ok(res, 'Eventos recibidos', await servicio.recibirEventos(req.dispositivo, v.cuerpoEventos(req.body)));
});

exports.latido = catchAsync(async (req, res) => {
  v.cuerpoVacio(req.body);
  ok(res, 'Latido recibido', await servicio.latido(req.dispositivo));
});
