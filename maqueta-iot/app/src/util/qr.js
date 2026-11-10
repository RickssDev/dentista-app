// Formato del QR de una cita: `consultorio:v1:<token>` (API_IOT.md §4).
// Solo sirve para un aviso inmediato ("no parece de una cita") mientras la API responde: la app
// SIEMPRE envía a validar lo que lee, para que todo intento quede registrado (CA21, /analyze A1, A28).
import { PREFIJO_QR } from '../datos/constantes'

const TOKEN = /^[A-Za-z0-9_-]{1,64}$/

/** Token si el texto tiene exactamente el formato, o null. */
export function parsearQr(texto) {
  if (typeof texto !== 'string' || !texto.startsWith(PREFIJO_QR)) return null
  const token = texto.slice(PREFIJO_QR.length)
  return TOKEN.test(token) ? token : null
}

export const pareceDeCita = (texto) => parsearQr(texto) !== null
