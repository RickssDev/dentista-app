// Constantes de la app según maqueta-iot/docs/API_IOT.md §1 (fuente única del contrato).
// Este es el único lugar de la app donde se definen; contrato.test.js las compara con la tabla.

/** Cada cuánto se refrescan Sala, Consultorio y Estado de la maqueta (CA11). */
export const REFRESCO_APP_MS = 3000

/** Prefijo del texto del QR de una cita (API_IOT.md §4). */
export const PREFIJO_QR = 'consultorio:v1:'

/** Tiempo máximo de espera de una petición a la API. */
export const TIEMPO_MAXIMO_MS = 10000

export const ROLES = Object.freeze({ ADMINISTRADOR: 'Administrador', ASISTENTE: 'Asistente' })

export const ETAPAS = Object.freeze(['programada', 'en_sala', 'en_consulta', 'atendida', 'cancelada'])

/** Motivos de rechazo del QR en su orden de evaluación (API_IOT.md §4). */
export const MOTIVOS = Object.freeze([
  'formato_invalido',
  'no_existe',
  'cancelada',
  'ya_usado',
  'otra_fecha',
  'fuera_de_ventana',
  'sala_llena',
])

export const TIPOS_REGISTRO = Object.freeze(['entradas', 'asientos', 'ventiladores', 'consultorio'])
