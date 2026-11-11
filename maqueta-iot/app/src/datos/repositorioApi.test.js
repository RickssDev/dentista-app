// 019 · Repositorios contra la API real con fetch simulado (T054; CA22).
import { describe, expect, test, vi } from 'vitest'
import { crearApi } from './api'
import { crearAuthApi } from './authApi'
import { crearRepositorioApi } from './repositorioApi'

const cita = { idCita: 2, folio: 'C002', paciente: 'Luis S.', fecha: '2026-02-10', hora: '09:30', etapa: 'en_consulta',
  entradaSala: '2026-02-10T09:02:00-06:00', entradaConsultorio: '2026-02-10T09:10:00-06:00', salidaConsultorio: null }

// API falsa: responde según "MÉTODO ruta"
function montar(rutas, { token = 'jwt' } = {}) {
  const fetchFn = vi.fn(async (url, { method }) => {
    const clave = `${method} ${url.replace('http://pc:3000/api/v1', '')}`
    const [status, cuerpo] = rutas[clave] ?? [404, { message: `sin ruta ${clave}` }]
    return { ok: status < 400, status, json: async () => cuerpo }
  })
  const api = crearApi({ base: 'http://pc:3000/api/v1', obtenerToken: async () => token, fetchFn })
  const alVencerSesion = vi.fn()
  return { fetchFn, alVencerSesion, repo: crearRepositorioApi({ api, alVencerSesion }), auth: crearAuthApi({ api }) }
}
const ok = (payload) => [200, { success: true, message: 'ok', payload }]

describe('019 · repositorio contra la API', () => {
  test('cada operación llama a su ruta del contrato y convierte la respuesta', async () => {
    const { repo, fetchFn } = montar({
      'GET /iot/citas-hoy': ok([{ idCita: 1, folio: 'C001', paciente: 'Juan P.', hora: '09:00', etapa: 'en_sala' }]),
      'GET /iot/citas-hoy?etapa=en_sala': ok([]),
      'GET /iot/citas/1/recorrido': ok({ cita, eventos: [{ tipo: 'escaneo', resultado: 'aprobado', motivo: null, en: 'x' }] }),
      'POST /iot/qr/validar': ok({ aprobado: false, motivo: 'fuera_de_ventana', cita: { idCita: 5, folio: 'C005', paciente: 'Sandra M.', fecha: '2026-02-10', hora: '11:00' } }),
      'GET /iot/sala': ok({ consultorio: 'C1', modo: 'manual', capacidad: 6, ocupacion: 0, asientos: [], enEspera: [], enConsulta: null, dispositivo: { enLinea: true } }),
      'POST /iot/consultorio/llamar-siguiente': ok({ cita }),
      'POST /iot/consultorio/finalizar': ok({ cita: { ...cita, etapa: 'atendida' } }),
      'GET /iot/registros/entradas?fecha=2026-02-10&pagina=2': ok({ pagina: 2, total: 21, registros: [{ en: 'x', resultado: 'rechazado', motivo: 'no_existe' }] }),
    })
    expect((await repo.citasHoy()).valor[0]).toMatchObject({ folio: 'C001', etapa: 'en_sala' })
    expect((await repo.citasHoy('en_sala')).valor).toEqual([])
    expect((await repo.recorrido(1)).valor.eventos[0]).toMatchObject({ tipo: 'escaneo', aprobado: true })
    expect((await repo.validarQr('consultorio:v1:x')).valor).toMatchObject({ aprobado: false, motivo: 'fuera_de_ventana', cita: { folio: 'C005' } })
    expect((await repo.sala()).valor).toMatchObject({ modo: 'manual', capacidad: 6, dispositivo: { enLinea: true } })
    expect((await repo.llamarSiguiente()).valor).toMatchObject({ idCita: 2, etapa: 'en_consulta' })
    expect((await repo.finalizar()).valor.etapa).toBe('atendida')
    expect((await repo.registros('entradas', '2026-02-10', 2)).valor.registros[0]).toMatchObject({ aprobado: false, motivo: 'no_existe' })
    const validar = fetchFn.mock.calls.find(([url]) => url.endsWith('/qr/validar'))
    expect(JSON.parse(validar[1].body)).toEqual({ qr: 'consultorio:v1:x' })
  })

  test('un error devuelve el mensaje de la API sin tocar la sesión', async () => {
    const { repo, alVencerSesion } = montar({ 'POST /iot/consultorio/llamar-siguiente': [409, { message: 'No hay pacientes en sala' }] })
    expect(await repo.llamarSiguiente()).toEqual({ ok: false, mensaje: 'No hay pacientes en sala', sesionVencida: false })
    expect(alVencerSesion).not.toHaveBeenCalled()
  })

  test('019 CA22 · un 401 borra la sesión', async () => {
    const { repo, alVencerSesion } = montar({ 'GET /iot/sala': [401, { message: 'Tu cuenta está desactivada o ya no existe.' }] })
    expect(await repo.sala()).toMatchObject({ ok: false, sesionVencida: true })
    expect(alVencerSesion).toHaveBeenCalledTimes(1)
  })
})

describe('019 CA22 · login contra la API', () => {
  test('entra el personal con la sesión convertida y sin mandar token', async () => {
    const { auth, fetchFn } = montar({
      'POST /auth/login': ok({ token: 'jwt-nuevo', user: { id: 34, nombre_usuario: 'Ana', correo: 'ana@example.test', rol: 'Asistente' } }),
    })
    expect(await auth.iniciarSesion('ana@example.test', 'clave')).toEqual({
      ok: true, valor: { token: 'jwt-nuevo', usuario: { id: 34, nombre: 'Ana', correo: 'ana@example.test', rol: 'Asistente' } },
    })
    expect(fetchFn.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })

  test('un Paciente no entra y unas credenciales malas dan el mensaje de la API', async () => {
    const paciente = montar({ 'POST /auth/login': ok({ token: 't', user: { id: 51, nombre_usuario: 'Juan', rol: 'Paciente' } }) })
    expect(await paciente.auth.iniciarSesion('p@example.test', 'x')).toEqual({ ok: false, mensaje: 'Esta app es solo para el personal', sesionVencida: false })
    const malas = montar({ 'POST /auth/login': [401, { message: 'Credenciales inválidas' }] })
    expect(await malas.auth.iniciarSesion('x@example.test', 'y')).toEqual({ ok: false, mensaje: 'Credenciales inválidas', sesionVencida: false })
  })
})

describe('020 · control manual contra la API', () => {
  const salaManual = { consultorio: 'C1', modo: 'manual', capacidad: 6, ocupacion: 0, enEspera: [], enConsulta: null, dispositivo: { enLinea: false },
    asientos: [{ codigo: 'A2', habilitado: true, ocupado: false, luz: true, ventilador: null }] }

  test('CA7 · cambiar el modo y un dispositivo usa las rutas PUT del contrato y devuelve la sala', async () => {
    const { repo, fetchFn } = montar({ 'PUT /iot/sala/modo': ok(salaManual), 'PUT /iot/sala/dispositivos/A2': ok(salaManual) })
    expect((await repo.cambiarModo('manual')).valor.modo).toBe('manual')
    expect((await repo.cambiarDispositivo('A2', true)).valor.asientos[0]).toMatchObject({ codigo: 'A2', luz: true })
    const cuerpos = fetchFn.mock.calls.map(([, o]) => JSON.parse(o.body))
    expect(cuerpos).toEqual([{ modo: 'manual' }, { encendido: true }])
  })

  test('CA9 · en automático llega el rechazo con su mensaje', async () => {
    const { repo } = montar({ 'PUT /iot/sala/dispositivos/V1': [409, { message: 'La sala está en automático' }] })
    expect(await repo.cambiarDispositivo('V1', false)).toEqual({ ok: false, mensaje: 'La sala está en automático', sesionVencida: false })
  })
})
