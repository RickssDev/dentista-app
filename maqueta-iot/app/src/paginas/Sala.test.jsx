import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { REFRESCO_APP_MS } from '../datos/constantes'
import { crearRepositorioFalso } from '../datos/repositorioFalso'
import Sala, { cuadricula } from './Sala'

const reloj = () => new Date('2026-02-10T15:00:00Z')
const celda = (codigo) => document.querySelector(`[data-asiento="${codigo}"]`).textContent
const sala = (extra = {}) => ({
  consultorio: 'C1', capacidad: 6, ocupacion: 0, asientos: [], enEspera: [], enConsulta: null,
  dispositivo: { enLinea: true, ultimoLatido: '2026-02-10T08:59:00-06:00', comandosPendientes: 0 }, ...extra,
})

// Avanza el tiempo falso y deja resolver las promesas pendientes
const avanzar = async (ms) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms) }) }

describe('sala de espera (CA10, CA11, CA12)', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  test('cuadrícula como el pizarrón, ventilador solo donde existe', async () => {
    render(<Sala repo={crearRepositorioFalso({ reloj, latencia: 0 })} />)
    await avanzar(0)
    expect(screen.getByText('2 de 6 lugares ocupados')).toBeTruthy()
    const orden = [...document.querySelectorAll('[data-asiento]')].map((c) => c.dataset.asiento)
    expect(orden).toEqual(['A4', 'A5', 'A6', 'A1', 'A2', 'A3'])
    expect(celda('A1')).toBe('A1OcupadoLuz encendidaV1 encendido')
    expect(celda('A2')).toBe('A2LibreLuz apagada')
    expect(screen.getByText('Juan P.')).toBeTruthy()
  })

  test('refresca cada REFRESCO_APP_MS y deja de consultar al desactivarse', async () => {
    const repo = crearRepositorioFalso({ reloj, latencia: 0 })
    const espia = vi.spyOn(repo, 'sala')
    const { rerender } = render(<Sala repo={repo} />)
    await avanzar(0)
    expect(espia).toHaveBeenCalledTimes(1)
    await avanzar(REFRESCO_APP_MS)
    expect(espia).toHaveBeenCalledTimes(2)
    rerender(<Sala repo={repo} activo={false} />)
    await avanzar(REFRESCO_APP_MS * 5)
    expect(espia).toHaveBeenCalledTimes(2)
  })

  test('los asientos sin botón dicen "Sin sensor" y un código ausente es un hueco', async () => {
    const datos = sala({ asientos: [{ codigo: 'A1', habilitado: true, ocupado: false, ventilador: null }, { codigo: 'A5', habilitado: false, ocupado: false, ventilador: null }] })
    expect(cuadricula(datos)[0][0]).toBeNull()
    render(<Sala repo={{ sala: async () => ({ ok: true, valor: datos }) }} />)
    await avanzar(0)
    expect(celda('A5')).toBe('A5Sin sensor')
  })

  test('sin latido muestra "Maqueta sin conexión" con la hora de la última señal', async () => {
    const datos = sala({ dispositivo: { enLinea: false, ultimoLatido: '2026-02-10T08:57:00-06:00', comandosPendientes: 2 } })
    render(<Sala repo={{ sala: async () => ({ ok: true, valor: datos }) }} />)
    await avanzar(0)
    expect(screen.getByText('Maqueta sin conexión · última señal 8:57')).toBeTruthy()
    expect(screen.getByText('Nadie en la sala de espera')).toBeTruthy()
  })

  test('un fallo con datos previos los conserva y avisa; sin datos muestra el error', async () => {
    let falla = false
    const repo = { sala: async () => (falla ? { ok: false, mensaje: 'Sin conexión' } : { ok: true, valor: sala({ ocupacion: 1 }) }) }
    render(<Sala repo={repo} />)
    await avanzar(0)
    falla = true
    await avanzar(REFRESCO_APP_MS)
    expect(screen.getByText('1 de 6 lugares ocupados')).toBeTruthy()
    expect(screen.getByText(/se muestran los últimos datos/)).toBeTruthy()
  })

  test('un fallo sin datos previos muestra el error con reintento', async () => {
    render(<Sala repo={{ sala: async () => ({ ok: false, mensaje: 'Sin conexión' }) }} />)
    await avanzar(0)
    expect(screen.getByText('Sin conexión')).toBeTruthy()
    expect(screen.getByText('Reintentar')).toBeTruthy()
  })
})
