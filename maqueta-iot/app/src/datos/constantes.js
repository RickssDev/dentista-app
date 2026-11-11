// Constantes de la app según maqueta-iot/docs/API_IOT.md §1 (fuente única del contrato).
// Este es el único lugar de la app donde se definen; contrato.test.js las compara con la tabla.

/** Cada cuánto se refrescan Sala, Consultorio y Estado de la maqueta (CA11). */
export const REFRESCO_APP_MS = 3000

/** Prefijo del texto del QR de una cita (API_IOT.md §4). */
export const PREFIJO_QR = 'consultorio:v1:'

/** Tiempo máximo de espera de una petición a la API. */
export const TIEMPO_MAXIMO_MS = 10000

/** Mensaje cuando una cuenta que no es del personal intenta entrar (CA22). */
export const SOLO_PERSONAL = 'Esta app es solo para el personal'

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

/** Modo de la sala (API_IOT.md 1.1.0, spec 020): en automático luz y ventilador siguen al asiento. */
export const MODOS = Object.freeze({ AUTOMATICO: 'automatico', MANUAL: 'manual' })

export const TIPOS_REGISTRO = Object.freeze(['entradas', 'asientos', 'ventiladores', 'consultorio'])
