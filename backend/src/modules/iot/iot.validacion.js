// Listas blancas de entrada del módulo IoT (P9, plan 019 TM). Cada función devuelve solo los
// campos permitidos ya convertidos, o lanza AppError 400. Un `qr` de texto con otro formato no es
// 400: el servicio lo registra como `formato_invalido` (A28, A35).
const AppError = require('../../utils/AppError');
const { ETAPAS, EVENTOS_POR_LOTE, MODOS, TIPOS_REGISTRO } = require('./iot.constants');

const MAX_ID = 2147483647; // INT de MySQL

const invalido = (mensaje = 'Datos de entrada inválidos') => {
  throw new AppError(mensaje, 400);
};

const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

/** Solo las llaves permitidas; cualquier otra → 400. */
function soloLlaves(obj, permitidas) {
  if (!esObjeto(obj)) invalido();
  for (const llave of Object.keys(obj)) {
    if (!permitidas.includes(llave)) invalido(`Campo no permitido: ${llave}`);
  }
  return obj;
}

function enteroPositivo(texto, mensaje) {
  if (typeof texto !== 'string' || !/^[1-9]\d{0,9}$/.test(texto)) invalido(mensaje);
  const n = Number(texto);
  if (n > MAX_ID) invalido(mensaje);
  return n;
}

const esEntero = (n, minimo) => Number.isSafeInteger(n) && n >= minimo;

function fechaValida(texto) {
  if (typeof texto !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const d = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texto;
}

function cuerpoValidarQr(cuerpo) {
  const { qr } = soloLlaves(cuerpo, ['qr']);
  if (typeof qr !== 'string' || qr.length === 0) invalido('El código QR es obligatorio');
  return { qr };
}

const idCita = (texto) => enteroPositivo(texto, 'Cita inválida');
const idComando = (texto) => enteroPositivo(texto, 'Orden inválida');

function consultaCitasHoy(consulta) {
  const { etapa } = soloLlaves(consulta ?? {}, ['etapa']);
  if (etapa === undefined) return { etapa: null };
  if (!ETAPAS.includes(etapa)) invalido('Etapa no válida');
  return { etapa };
}

function consultaRegistros(tipo, consulta) {
  if (!TIPOS_REGISTRO.includes(tipo)) invalido('Tipo de registro no válido');
  const { fecha, pagina } = soloLlaves(consulta ?? {}, ['fecha', 'pagina']);
  if (!fechaValida(fecha)) invalido('Fecha no válida (AAAA-MM-DD)');
  return { tipo, fecha, pagina: pagina === undefined ? 1 : enteroPositivo(pagina, 'Página no válida') };
}

// Códigos y estados permitidos por tipo de evento del dispositivo
const EVENTOS = {
  asiento: { codigo: /^A[1-6]$/, estados: ['ocupado', 'libre'] },
  ventilador: { codigo: /^V[1-6]$/, estados: ['encendido', 'apagado'] },
  luz: { codigo: /^A[1-6]$/, estados: ['encendido', 'apagado'] }, // estado real de la luz (spec 020)
};

function evento(e) {
  const { secuencia, tipo, codigo, estado, ocurridoEn } = soloLlaves(e, ['secuencia', 'tipo', 'codigo', 'estado', 'ocurridoEn']);
  const regla = Object.prototype.hasOwnProperty.call(EVENTOS, tipo) ? EVENTOS[tipo] : null;
  if (!regla) invalido('Tipo de evento no válido');
  if (typeof codigo !== 'string' || !regla.codigo.test(codigo)) invalido('Código no válido');
  if (!regla.estados.includes(estado)) invalido('Estado no válido');
  if (!esEntero(secuencia, 1)) invalido('Secuencia no válida');
  if (!esEntero(ocurridoEn, 0)) invalido('Momento no válido');
  return { secuencia, tipo, codigo, estado, ocurridoEn };
}

function cuerpoEventos(cuerpo) {
  const { eventos } = soloLlaves(cuerpo, ['eventos']);
  if (!Array.isArray(eventos) || eventos.length === 0 || eventos.length > EVENTOS_POR_LOTE) {
    invalido(`Se esperan de 1 a ${EVENTOS_POR_LOTE} eventos`);
  }
  return eventos.map(evento);
}

// ---- Control manual de la sala (spec 020) ----

function cuerpoModo(cuerpo) {
  const { modo } = soloLlaves(cuerpo, ['modo']);
  if (!MODOS.includes(modo)) invalido('Modo no válido');
  return { modo };
}

/** Código de luz (asiento A1–A6) o ventilador (V1–V6); cualquier otro (puertas incluidas) no existe. */
function codigoDispositivo(texto) {
  if (typeof texto !== 'string' || !/^[AV][1-6]$/.test(texto)) throw new AppError('Dispositivo no encontrado', 404);
  return texto;
}

function cuerpoDispositivo(cuerpo) {
  const { encendido } = soloLlaves(cuerpo, ['encendido']);
  if (typeof encendido !== 'boolean') invalido('El estado debe ser encendido: true o false');
  return { encendido };
}

function cuerpoVacio(cuerpo) {
  soloLlaves(cuerpo ?? {}, []);
  return {};
}

module.exports = {
  cuerpoValidarQr,
  idCita,
  idComando,
  consultaCitasHoy,
  consultaRegistros,
  cuerpoEventos,
  cuerpoVacio,
  cuerpoModo,
  codigoDispositivo,
  cuerpoDispositivo,
};
