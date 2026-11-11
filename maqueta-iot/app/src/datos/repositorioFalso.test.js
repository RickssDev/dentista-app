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

describe('control manual de la sala (spec 020)', () => {
  const luces = (sala) => Object.fromEntries(sala.asientos.map((a) => [a.codigo, a.luz]))
  const ventiladores = (sala) => sala.asientos.filter((a) => a.ventilador).map((a) => `${a.ventilador.codigo}:${a.ventilador.encendido}`)

  test('arranca en automático con la luz siguiendo al asiento', async () => {
    const sala = await valor(nuevo().sala())
    expect(sala.modo).toBe('automatico')
    expect(luces(sala)).toEqual({ A1: true, A2: false, A3: true, A4: false, A5: false, A6: false })
  })

  test('en automático rechaza cambiar un dispositivo (CA9)', async () => {
    const r = await nuevo().cambiarDispositivo('A2', true)
    expect(r).toMatchObject({ ok: false, mensaje: 'La sala está en automático' })
  })

  test('a manual conserva el estado y sala() refleja el modo (CA3, CA5)', async () => {
    const repo = nuevo()
    const sala = await valor(repo.cambiarModo('manual'))
    expect(sala.modo).toBe('manual')
    expect((await valor(repo.sala())).modo).toBe('manual')
    expect(luces(sala)).toEqual({ A1: true, A2: false, A3: true, A4: false, A5: false, A6: false })
    expect(ventiladores(sala)).toEqual(['V1:true', 'V3:true'])
  })

  test('en manual cambia luces y ventiladores sin tocar la ocupación', async () => {
    const repo = nuevo()
    await valor(repo.cambiarModo('manual'))
    await valor(repo.cambiarDispositivo('A1', false))
    const sala = await valor(repo.cambiarDispositivo('V3', false))
    expect(sala.asientos[0]).toMatchObject({ codigo: 'A1', ocupado: true, luz: false })
    expect(ventiladores(sala)).toEqual(['V1:true', 'V3:false'])
    expect((await valor(repo.cambiarDispositivo('A5', true))).asientos[4].luz).toBe(true)
  })

  test('en manual sentarse no cambia luz ni ventilador (CA8)', async () => {
    const repo = nuevo()
    await valor(repo.cambiarModo('manual'))
    await valor(repo.validarQr('consultorio:v1:demo-c002')) // se sienta en A2
    const sala = await valor(repo.sala())
    expect(sala.asientos[1]).toMatchObject({ codigo: 'A2', ocupado: true, luz: false })
  })

  test('volver a automático recalcula todo desde los asientos (CA4)', async () => {
    const repo = nuevo()
    await valor(repo.cambiarModo('manual'))
    await valor(repo.cambiarDispositivo('A1', false))
    await valor(repo.cambiarDispositivo('A6', true))
    await valor(repo.cambiarDispositivo('V1', false))
    const sala = await valor(repo.cambiarModo('automatico'))
    expect(luces(sala)).toEqual({ A1: true, A2: false, A3: true, A4: false, A5: false, A6: false })
    expect(ventiladores(sala)).toEqual(['V1:true', 'V3:true'])
  })

  test('rechaza modos, códigos, puertas y estados inválidos sin cambiar nada (CA11)', async () => {
    const repo = nuevo()
    expect((await repo.cambiarModo('turbo')).ok).toBe(false)
    await valor(repo.cambiarModo('manual'))
    for (const [codigo, estado] of [['P1', true], ['A9', true], ['V2', true], ['A1', 'si'], ['', true]]) {
      const r = await repo.cambiarDispositivo(codigo, estado)
      expect(r.ok, `${codigo}`).toBe(false)
    }
    const sala = await valor(repo.sala())
    expect(luces(sala)).toEqual({ A1: true, A2: false, A3: true, A4: false, A5: false, A6: false })
  })

  test('cada cambio queda en los registros con quién lo hizo (CA12)', async () => {
    const repo = nuevo()
    await valor(repo.cambiarModo('manual'))
    await valor(repo.cambiarDispositivo('A2', true))
    await valor(repo.cambiarDispositivo('V1', false))
    const asientos = (await valor(repo.registros('asientos', '2026-02-10'))).registros
    expect(asientos.slice(0, 2)).toEqual([
      expect.objectContaining({ asiento: 'A2', estado: 'luz_encendida', usuario: 'Personal D.' }),
      expect.objectContaining({ asiento: null, estado: 'modo_manual', usuario: 'Personal D.' }),
    ])
    const vents = (await valor(repo.registros('ventiladores', '2026-02-10'))).registros
    expect(vents[0]).toMatchObject({ ventilador: 'V1', estado: 'apagado', usuario: 'Personal D.' })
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
