// Constantes del módulo maqueta IoT. Fuente: maqueta-iot/docs/API_IOT.md §1 (único lugar del
// backend; el firmware y el simulador las reciben en GET /dispositivo/config).

const QR_VENTANA_MIN = 30; // minutos antes y después de la hora de la cita (CA3)
const PUERTA_ABIERTA_MS = 5000; // firmware y simulador (CA4)
const COMANDO_VENCE_S = 60; // una orden sin confirmar vence (CA7)
const CONSULTA_COMANDOS_MS = 2000; // firmware y simulador (CA4)
const LATIDO_MS = 30000; // firmware y simulador (CA12)
const SIN_SENAL_S = 90; // sin latido en este tiempo → maqueta sin conexión (CA12)
const ANTIRREBOTE_MS = 500; // firmware (CA8, CA9)

const PREFIJO_QR = 'consultorio:v1:';
const QR_MAXIMO = 200; // un qr más largo es formato_invalido (A35)
const EVENTOS_POR_LOTE = 50;
const REGISTROS_POR_PAGINA = 20;

const MOTIVOS = Object.freeze([
  'formato_invalido', 'no_existe', 'cancelada', 'ya_usado', 'otra_fecha', 'fuera_de_ventana', 'sala_llena',
]);
const ETAPAS = Object.freeze(['programada', 'en_sala', 'en_consulta', 'atendida', 'cancelada']);
const TIPOS_REGISTRO = Object.freeze(['entradas', 'asientos', 'ventiladores', 'consultorio']);
const TIPOS_COMANDO = Object.freeze({
  PUERTA_1: 'ABRIR_PUERTA_1', PUERTA_2: 'ABRIR_PUERTA_2', MODO: 'MODO', DISPOSITIVO: 'DISPOSITIVO',
});
// Modo de la sala (spec 020): en automático luz y ventilador siguen al asiento
const MODOS = Object.freeze(['automatico', 'manual']);

module.exports = {
  QR_VENTANA_MIN,
  PUERTA_ABIERTA_MS,
  COMANDO_VENCE_S,
  CONSULTA_COMANDOS_MS,
  LATIDO_MS,
  SIN_SENAL_S,
  ANTIRREBOTE_MS,
  PREFIJO_QR,
  QR_MAXIMO,
  EVENTOS_POR_LOTE,
  REGISTROS_POR_PAGINA,
  MOTIVOS,
  ETAPAS,
  TIPOS_REGISTRO,
  TIPOS_COMANDO,
  MODOS,
};
