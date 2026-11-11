// Los convertidores leen los ejemplos JSON del contrato y las constantes coinciden con su tabla §1.
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { REFRESCO_APP_MS } from './constantes'
import { aCita, aCitaCorta, aPaginaRegistros, aRecorrido, aSala, aSesion, aValidacion, rolDe } from './contrato'

const contrato = readFileSync('../docs/API_IOT.md', 'utf8')
const bloques = [...contrato.matchAll(/```json\s*\n([\s\S]*?)```/g)].map((m) => m[1].trim())
const bloqueCon = (clave) => JSON.parse(bloques.find((b) => b.includes(clave)))

describe('contrato de la API IoT', () => {
  test('el contrato tiene ejemplos JSON', () => {
    expect(bloques.length).toBeGreaterThanOrEqual(9)
  })

  test('REFRESCO_APP_MS coincide con la tabla de constantes', () => {
    const fila = /\|\s*`REFRESCO_APP_MS`\s*\|\s*(\d+)\s*\|/.exec(contrato)
    expect(Number(fila[1])).toBe(REFRESCO_APP_MS)
  })

  test('objeto cita completo', () => {
    const cita = aCita(bloqueCon('"entradaConsultorio"'))
    expect(cita.folio).toBe('C001')
    expect(cita.etapa).toBe('en_consulta')
    expect(cita.salidaConsultorio).toBeNull()
  })

  test('validación rechazada con motivo', () => {
    const v = aValidacion(bloqueCon('"aprobado"').payload)
    expect(v.aprobado).toBe(false)
    expect(v.motivo).toBe('fuera_de_ventana')
    expect(v.cita.paciente).toBe('Sandra M.')
  })

  test('citas de hoy', () => {
    const [cita] = bloqueCon('"etapa": "en_sala" } ]').payload.map(aCitaCorta)
    expect(cita.etapa).toBe('en_sala')
  })

  test('recorrido de la cita', () => {
    const r = aRecorrido(bloqueCon('"tipo": "escaneo"').payload)
    expect(r.eventos).toHaveLength(3)
    expect(r.eventos[0]).toMatchObject({ tipo: 'escaneo', aprobado: true })
    expect(r.eventos[1].aprobado).toBeNull()
  })

  test('sala con asientos, espera y dispositivo', () => {
    const s = aSala(bloqueCon('"capacidad"').payload)
    expect(s.capacidad).toBe(6)
    expect(s.asientos[0].ventilador.codigo).toBe('V1')
    expect(s.asientos[1].ventilador).toBeNull()
    expect(s.enConsulta).toBeNull()
    expect(s.dispositivo.enLinea).toBe(true)
  })

  test('sala con modo y luz (1.1.0)', () => {
    const s = aSala(bloqueCon('"capacidad"').payload)
    expect(s.modo).toBe('automatico')
    expect(s.asientos.map((a) => a.luz)).toEqual([true, false])
    expect(aSala({ ...bloqueCon('"capacidad"').payload, modo: 'otro' }).modo).toBe('automatico')
  })

  test('página de registros', () => {
    const p = aPaginaRegistros(bloqueCon('"registros"').payload)
    expect(p.pagina).toBe(1)
    expect(p.registros[0].aprobado).toBe(true)
  })

  test('motivos y etapas desconocidos se descartan', () => {
    expect(aValidacion({ aprobado: false, motivo: 'otro' }).motivo).toBeNull()
    expect(aCitaCorta({ idCita: 1, folio: 'C001', paciente: 'A B.', hora: '09:00', etapa: 'rara' }).etapa).toBeNull()
  })
})

describe('login del personal', () => {
  const login = (rol) => ({ token: 't', user: { id: 7, nombre_usuario: 'Ana', correo: 'a@b.c', rol, imagen: null }, tienePerfilPaciente: null })

  test('el user llega en snake_case y el rol del personal entra', () => {
    expect(aSesion(login('Asistente'))).toEqual({ token: 't', usuario: { id: 7, nombre: 'Ana', correo: 'a@b.c', rol: 'Asistente' } })
    expect(aSesion(login(' administrador ')).usuario.rol).toBe('Administrador')
  })

  test('un paciente u otro rol no es usuario de la app', () => {
    expect(aSesion(login('Paciente'))).toBeNull()
    expect(rolDe(undefined)).toBeNull()
    expect(aSesion({ user: { rol: 'Asistente' } })).toBeNull()
  })

  test('el error de la API trae su message', () => {
    const error = JSON.parse(bloques[0].split('\n')[1])
    expect(error.message).toBe('Texto en español')
  })
})
