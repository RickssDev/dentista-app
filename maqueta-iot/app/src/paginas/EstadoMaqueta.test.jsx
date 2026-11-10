import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { REFRESCO_APP_MS } from '../datos/constantes'
import EstadoMaqueta from './EstadoMaqueta'

const conDispositivo = (dispositivo) => ({
  consultorio: 'C1', capacidad: 6, ocupacion: 0, asientos: [], enEspera: [], enConsulta: null, dispositivo,
})
const avanzar = async (ms) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms) }) }

describe('estado de la maqueta (CA12)', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  test('en línea con la hora del último latido y las órdenes pendientes', async () => {
    const repo = { sala: async () => ({ ok: true, valor: conDispositivo({ enLinea: true, ultimoLatido: '2026-02-10T08:59:48-06:00', comandosPendientes: 0 }) }) }
    render(<EstadoMaqueta repo={repo} />)
    await avanzar(0)
    expect(screen.getByText('En línea')).toBeTruthy()
    expect(screen.getByText('Última señal: 8:59')).toBeTruthy()
    expect(screen.getByText('Órdenes pendientes: 0')).toBeTruthy()
  })

  test('pasa a sin conexión en el siguiente refresco', async () => {
    let dispositivo = { enLinea: true, ultimoLatido: '2026-02-10T08:59:48-06:00', comandosPendientes: 0 }
    render(<EstadoMaqueta repo={{ sala: async () => ({ ok: true, valor: conDispositivo(dispositivo) }) }} />)
    await avanzar(0)
    dispositivo = { enLinea: false, ultimoLatido: '2026-02-10T08:57:00-06:00', comandosPendientes: 2 }
    await avanzar(REFRESCO_APP_MS)
    expect(screen.getByText('Maqueta sin conexión')).toBeTruthy()
    expect(screen.getByText('Última señal: 8:57')).toBeTruthy()
    expect(screen.getByText('Órdenes pendientes: 2')).toBeTruthy()
  })

  test('un error de la API se muestra con reintento', async () => {
    render(<EstadoMaqueta repo={{ sala: async () => ({ ok: false, mensaje: 'Sin conexión' }) }} />)
    await avanzar(0)
    expect(screen.getByText('Sin conexión')).toBeTruthy()
    expect(screen.getByText('Reintentar')).toBeTruthy()
  })
})
