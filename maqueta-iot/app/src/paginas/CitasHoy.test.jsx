import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { crearRepositorioFalso } from '../datos/repositorioFalso'
import CitasHoy from './CitasHoy'

const reloj = () => new Date('2026-02-10T15:00:00Z')
const folios = () => [...document.querySelectorAll('.fila-cita')].map((b) => b.textContent.match(/C\d{3}/)[0])

describe('Citas de hoy (CA25, CA18)', () => {
  test('lista las citas con hora, nombre e inicial, folio y etapa', async () => {
    render(<CitasHoy repo={crearRepositorioFalso({ reloj, latencia: 0 })} alAbrirCita={() => {}} alEscanear={() => {}} />)
    expect(await screen.findByText('Juan P.')).toBeTruthy()
    expect(screen.getByText('Folio C001')).toBeTruthy()
    expect(folios()).toEqual(['C001', 'C002', 'C003', 'C004', 'C005'])
    expect(screen.getAllByText('Cancelada').length).toBeGreaterThan(0)
  })

  test('muestra el orden que da el repositorio, aunque no sea por hora (P17)', async () => {
    const cita = (id, h) => ({ idCita: id, folio: `C00${id}`, paciente: 'X Y.', hora: h, etapa: 'programada' })
    const repo = { citasHoy: async () => ({ ok: true, valor: [cita(3, '11:00'), cita(1, '09:00'), cita(2, '10:00')] }) }
    render(<CitasHoy repo={repo} alAbrirCita={() => {}} alEscanear={() => {}} />)
    await waitFor(() => expect(folios()).toEqual(['C003', 'C001', 'C002']))
  })

  test('filtra por etapa y avisa si no hay citas en ella', async () => {
    const repo = crearRepositorioFalso({ reloj, latencia: 0 })
    const espia = vi.spyOn(repo, 'citasHoy')
    render(<CitasHoy repo={repo} alAbrirCita={() => {}} alEscanear={() => {}} />)
    await screen.findByText('Juan P.')
    fireEvent.click(screen.getAllByText('En sala')[0].closest('ion-chip'))
    await waitFor(() => expect(folios()).toEqual(['C001', 'C005']))
    expect(espia).toHaveBeenLastCalledWith('en_sala')
    fireEvent.click(screen.getAllByText('Atendida')[0].closest('ion-chip'))
    expect(await screen.findByText('No hay citas en esta etapa')).toBeTruthy()
  })

  test('un día sin citas muestra "No hay citas para hoy"', async () => {
    render(<CitasHoy repo={{ citasHoy: async () => ({ ok: true, valor: [] }) }} alAbrirCita={() => {}} alEscanear={() => {}} />)
    expect(await screen.findByText('No hay citas para hoy')).toBeTruthy()
  })

  test('un error se muestra y se puede reintentar', async () => {
    let falla = true
    const falso = crearRepositorioFalso({ reloj, latencia: 0 })
    const repo = { citasHoy: async (e) => (falla ? { ok: false, mensaje: 'Sin conexión' } : falso.citasHoy(e)) }
    render(<CitasHoy repo={repo} alAbrirCita={() => {}} alEscanear={() => {}} />)
    expect(await screen.findByText('Sin conexión')).toBeTruthy()
    falla = false
    fireEvent.click(screen.getByText('Reintentar'))
    expect(await screen.findByText('Juan P.')).toBeTruthy()
  })

  test('abrir una cita y escanear', async () => {
    const alAbrirCita = vi.fn()
    const alEscanear = vi.fn()
    render(<CitasHoy repo={crearRepositorioFalso({ reloj, latencia: 0 })} alAbrirCita={alAbrirCita} alEscanear={alEscanear} />)
    fireEvent.click(await screen.findByText('Sandra M.'))
    expect(alAbrirCita).toHaveBeenCalledWith(5)
    fireEvent.click(document.querySelector('ion-fab-button'))
    expect(alEscanear).toHaveBeenCalledTimes(1)
  })
})
