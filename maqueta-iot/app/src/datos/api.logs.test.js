// 019 P15 · El cliente HTTP de la app no escribe el QR, el JWT ni la cabecera Authorization (T058).
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { crearApi } from './api'

const JWT = 'eyJhbGciOiJIUzI1NiJ9.cGF5bG9hZA.firmaSecretaDelToken'
const QR = 'consultorio:v1:TokenSecretoDeLaCita_no_debe_salir_1234567'
let salida

beforeEach(() => {
  salida = []
  for (const nivel of ['log', 'info', 'warn', 'error', 'debug', 'trace']) {
    vi.spyOn(console, nivel).mockImplementation((...args) => salida.push(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')))
  }
})
afterEach(() => vi.restoreAllMocks())

const respuesta = (status, cuerpo) => ({ ok: status < 400, status, json: async () => cuerpo })

test.each([
  ['éxito', async () => respuesta(200, { success: true, payload: { aprobado: true } })],
  ['error de la API', async () => respuesta(409, { message: `Duplicado ${QR}` })],
  ['sesión vencida', async () => respuesta(401, { message: 'Token invalido.' })],
  ['sin red', async () => { throw new TypeError(`Failed to fetch Bearer ${JWT}`) }],
])('019 P15 · %s: nada del token, la cabecera ni el QR en la consola', async (_n, fetchFn) => {
  const api = crearApi({ base: 'http://pc:3000/api/v1', obtenerToken: async () => JWT, fetchFn: vi.fn(fetchFn) })
  await api.pedir('POST', '/iot/qr/validar', { qr: QR })
  const todo = salida.join('\n')
  expect(todo).not.toContain(JWT)
  expect(todo).not.toContain('Authorization')
  expect(todo).not.toContain(QR)
})
