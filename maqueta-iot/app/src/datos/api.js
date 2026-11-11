// Cliente HTTP de la app contra la API de Dentissa (spec 019, contrato maqueta-iot/docs/API_IOT.md).
// En Android las peticiones salen por CapacitorHttp: `capacitor.config.json` lo habilita y parchea
// `fetch`, así que el WebView no aplica CORS ni bloquea HTTP local. Devuelve siempre
// { ok: true, valor } o { ok: false, mensaje, sesionVencida, status }.
// P15: nunca escribe en consola (ni token, ni cabeceras, ni cuerpos).
import { TIEMPO_MAXIMO_MS } from './constantes'

const MENSAJE_SIN_RED = 'No se pudo conectar con el servidor'
const MENSAJE_TARDO = 'El servidor tardó demasiado en responder'

const fallo = (mensaje, status, sesionVencida = false) => ({ ok: false, mensaje, sesionVencida, status })

export function crearApi({
  base = import.meta.env.VITE_API_URL ?? '',
  obtenerToken = async () => null,
  fetchFn = (...args) => globalThis.fetch(...args),
  tiempoMaximo = TIEMPO_MAXIMO_MS,
} = {}) {
  const raiz = String(base).replace(/\/+$/, '')

  /**
   * @param {string} metodo GET, POST o PUT
   * @param {string} ruta   p. ej. '/iot/sala'
   * @param {object} [cuerpo]
   * @param {{ sinSesion?: boolean }} [opciones] sinSesion: un 401 es "credenciales inválidas" (login)
   */
  async function pedir(metodo, ruta, cuerpo, { sinSesion = false } = {}) {
    const headers = { Accept: 'application/json' }
    const token = sinSesion ? null : await obtenerToken()
    if (token) headers.Authorization = `Bearer ${token}`
    if (cuerpo !== undefined) headers['Content-Type'] = 'application/json'

    const control = new AbortController()
    const reloj = setTimeout(() => control.abort(), tiempoMaximo)
    let respuesta
    try {
      respuesta = await fetchFn(`${raiz}${ruta}`, {
        method: metodo,
        headers,
        body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
        signal: control.signal,
      })
    } catch (error) {
      return fallo(error?.name === 'AbortError' ? MENSAJE_TARDO : MENSAJE_SIN_RED, 0)
    } finally {
      clearTimeout(reloj)
    }

    let json = null
    try {
      json = await respuesta.json()
    } catch {
      json = null
    }
    if (respuesta.ok && json) return { ok: true, valor: json.payload ?? null }
    const mensaje = json?.message || `Error del servidor (${respuesta.status})`
    return fallo(mensaje, respuesta.status, respuesta.status === 401 && !sinSesion)
  }

  return { pedir }
}
