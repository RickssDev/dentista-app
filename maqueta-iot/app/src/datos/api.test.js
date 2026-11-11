// 019 · Cliente HTTP de la app contra la API IoT (T053).
import { afterEach, describe, expect, test, vi } from 'vitest'
import { crearApi } from './api'

const respuesta = (status, cuerpo) => ({ ok: status < 400, status, json: async () => cuerpo })
const preparar = (fetchFn, token = 'jwt-de-prueba') =>
  crearApi({ base: 'http://pc:3000/api/v1', obtenerToken: async () => token, fetchFn })

afterEach(() => vi.useRealTimers())

describe('019 · cliente HTTP', () => {
  test('lleva Bearer, envía JSON y devuelve el payload', async () => {
    const fetchFn = vi.fn(async () => respuesta(200, { success: true, message: 'ok', payload: { aprobado: true } }))
    const r = await preparar(fetchFn).pedir('POST', '/iot/qr/validar', { qr: 'x' })
    expect(r).toEqual({ ok: true, valor: { aprobado: true } })
    const [url, opciones] = fetchFn.mock.calls[0]
    expect(url).toBe('http://pc:3000/api/v1/iot/qr/validar')
    expect(opciones.method).toBe('POST')
    expect(opciones.headers).toMatchObject({ Authorization: 'Bearer jwt-de-prueba', 'Content-Type': 'application/json' })
    expect(JSON.parse(opciones.body)).toEqual({ qr: 'x' })
  })

  test('sin sesión no manda Authorization; un GET no lleva cuerpo', async () => {
    const fetchFn = vi.fn(async () => respuesta(200, { success: true, payload: [] }))
    await preparar(fetchFn, null).pedir('GET', '/iot/sala')
    const [, opciones] = fetchFn.mock.calls[0]
    expect(opciones.headers.Authorization).toBeUndefined()
    expect(opciones.body).toBeUndefined()
  })

  test('un error devuelve el message de la API', async () => {
    const fetchFn = vi.fn(async () => respuesta(409, { success: false, message: 'Hay un paciente en consulta' }))
    expect(await preparar(fetchFn).pedir('POST', '/iot/consultorio/llamar-siguiente', {}))
      .toEqual({ ok: false, mensaje: 'Hay un paciente en consulta', sesionVencida: false, status: 409 })
  })

  test('un 401 marca la sesión como vencida', async () => {
    const fetchFn = vi.fn(async () => respuesta(401, { message: 'El token ha expirado. Inicia sesion nuevamente.' }))
    expect(await preparar(fetchFn).pedir('GET', '/iot/sala')).toMatchObject({ ok: false, sesionVencida: true, status: 401 })
  })

  test('una respuesta sin JSON o sin red da un mensaje claro', async () => {
    const sinJson = vi.fn(async () => ({ ok: false, status: 502, json: async () => { throw new Error('html') } }))
    expect((await preparar(sinJson).pedir('GET', '/iot/sala')).mensaje).toBe('Error del servidor (502)')
    const sinRed = vi.fn(async () => { throw new TypeError('Failed to fetch') })
    expect(await preparar(sinRed).pedir('GET', '/iot/sala'))
      .toEqual({ ok: false, mensaje: 'No se pudo conectar con el servidor', sesionVencida: false, status: 0 })
  })

  test('corta a los 10 s', async () => {
    vi.useFakeTimers()
    const fetchFn = vi.fn((_url, { signal }) => new Promise((_r, rechazar) => {
      signal.addEventListener('abort', () => rechazar(Object.assign(new Error('abortado'), { name: 'AbortError' })))
    }))
    const promesa = preparar(fetchFn).pedir('GET', '/iot/sala')
    await vi.advanceTimersByTimeAsync(9999)
    expect(fetchFn.mock.results[0].value).toBeInstanceOf(Promise)
    await vi.advanceTimersByTimeAsync(1)
    expect(await promesa).toEqual({ ok: false, mensaje: 'El servidor tardó demasiado en responder', sesionVencida: false, status: 0 })
  })

  test('una ruta de login no marca la sesión como vencida con 401', async () => {
    const fetchFn = vi.fn(async () => respuesta(401, { message: 'Credenciales inválidas' }))
    expect(await preparar(fetchFn).pedir('POST', '/auth/login', {}, { sinSesion: true }))
      .toEqual({ ok: false, mensaje: 'Credenciales inválidas', sesionVencida: false, status: 401 })
  })
})
