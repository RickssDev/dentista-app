import { describe, expect, test } from 'vitest'
import { crearAuthFalso, CONTRASENA_DEMO, SOLO_PERSONAL } from './authFalso'
import { crearRepositorioFalso, enMexico } from './repositorioFalso'

// 10 de febrero de 2026, 9:00 en Ciudad de México (15:00 UTC)
const reloj = () => new Date('2026-02-10T15:00:00Z')
const nuevo = () => crearRepositorioFalso({ reloj, latencia: 0 })
const valor = async (promesa) => {
  const r = await promesa
  expect(r.ok).toBe(true)
  return r.valor
}

describe('repositorio falso con los datos del pizarrón', () => {
  test('hora de México con desfase', () => {
    expect(enMexico(reloj())).toEqual({ dia: '2026-02-10', instante: '2026-02-10T09:00:00-06:00' })
  })

  test('tiene las 5 citas ordenadas por hora', async () => {
    const citas = await valor(nuevo().citasHoy())
    expect(citas.map((c) => c.folio)).toEqual(['C001', 'C002', 'C003', 'C004', 'C005'])
    expect(citas[0].paciente).toBe('Juan P.')
  })

  test('A1 y A3 ocupados con V1 y V3 encendidos y el consultorio libre', async () => {
    const sala = await valor(nuevo().sala())
    expect(sala.asientos.filter((a) => a.ocupado).map((a) => a.codigo)).toEqual(['A1', 'A3'])
    expect(sala.asientos[0].ventilador).toEqual({ codigo: 'V1', encendido: true })
    expect(sala.asientos[1].ventilador).toBeNull()
    expect(sala).toMatchObject({ capacidad: 6, ocupacion: 2, enConsulta: null })
  })

  test('filtra por etapa', async () => {
    expect((await valor(nuevo().citasHoy('en_sala'))).map((c) => c.folio)).toEqual(['C001', 'C005'])
  })

  test('aprueba un QR válido y rechaza los demás con su motivo', async () => {
    const repo = nuevo()
    const ok = await valor(repo.validarQr('consultorio:v1:demo-c002'))
    expect(ok).toMatchObject({ aprobado: true, motivo: null })
    expect(ok.cita.paciente).toBe('Luis S.')
    expect((await valor(repo.validarQr('consultorio:v1:demo-c002'))).motivo).toBe('ya_usado')
    expect((await valor(repo.validarQr('consultorio:v1:demo-c004'))).motivo).toBe('cancelada')
    expect((await valor(repo.validarQr('consultorio:v1:inventado'))).motivo).toBe('no_existe')
    const raro = await valor(repo.validarQr('https://otra-cosa'))
    expect(raro).toEqual({ aprobado: false, motivo: 'formato_invalido', cita: null })
  })

  test('cada QR aprobado suma a la ocupación de la sala', async () => {
    const repo = nuevo()
    await repo.validarQr('consultorio:v1:demo-c002')
    await repo.validarQr('consultorio:v1:demo-c003')
    const sala = await valor(repo.sala())
    expect(sala.ocupacion).toBe(4)
  })

  test('todo intento queda en el registro de entradas', async () => {
    const repo = nuevo()
    await repo.validarQr('cualquier-cosa')
    const { registros } = await valor(repo.registros('entradas', '2026-02-10'))
    expect(registros.some((r) => r.motivo === 'formato_invalido')).toBe(true)
  })

  test('llamar elige la hora más temprana y finalizar lo deja atendido', async () => {
    const repo = nuevo()
    const llamado = await valor(repo.llamarSiguiente())
    expect(llamado).toMatchObject({ folio: 'C001', etapa: 'en_consulta' })
    expect((await repo.llamarSiguiente()).ok).toBe(false)
    expect((await valor(repo.finalizar())).etapa).toBe('atendida')
    expect((await valor(repo.sala())).enConsulta).toBeNull()
    expect((await repo.finalizar()).ok).toBe(false)
  })

  test('el recorrido muestra escaneo, entrada y salida', async () => {
    const repo = nuevo()
    await repo.llamarSiguiente()
    await repo.finalizar()
    const { eventos } = await valor(repo.recorrido(1))
    expect(eventos.map((e) => e.tipo)).toEqual(['escaneo', 'consultorio_entrada', 'consultorio_salida'])
    expect((await valor(repo.recorrido(2))).eventos).toEqual([])
    expect((await repo.recorrido(99)).ok).toBe(false)
  })
})

describe('login falso', () => {
  const auth = crearAuthFalso({ latencia: 0 })

  test('entra el personal y devuelve la sesión', async () => {
    const r = await auth.iniciarSesion(' Asistente@demo ', CONTRASENA_DEMO)
    expect(r).toEqual({ ok: true, valor: { token: 'token-demo-2', usuario: { id: 2, nombre: 'Diana', correo: 'asistente@demo', rol: 'Asistente' } } })
  })

  test('rechaza credenciales inválidas y pacientes', async () => {
    expect(await auth.iniciarSesion('admin@demo', 'mala')).toMatchObject({ ok: false, mensaje: 'Credenciales inválidas' })
    expect(await auth.iniciarSesion('paciente@demo', CONTRASENA_DEMO)).toMatchObject({ ok: false, mensaje: SOLO_PERSONAL })
  })
})
