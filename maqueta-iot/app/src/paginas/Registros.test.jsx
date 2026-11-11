import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { crearRepositorioFalso } from '../datos/repositorioFalso'
import Registros from './Registros'

const reloj = () => new Date('2026-02-10T15:00:00Z')
const HOY = '2026-02-10'
const filas = () => [...document.querySelectorAll('.lista-registros li')].map((li) => li.textContent)

describe('registros históricos (CA17)', () => {
  test('cada pestaña muestra sus registros del día', async () => {
    const repo = crearRepositorioFalso({ reloj, latencia: 0 })
    await repo.llamarSiguiente()
    render(<Registros repo={repo} hoy={HOY} />)
    await waitFor(() => expect(filas()).toContain('8:15C001 · Juan P. · Aprobadopor Personal D.'))
    fireEvent.click(screen.getByText('Asientos'))
    await waitFor(() => expect(filas()).toContain('8:06A1 · Ocupado'))
    fireEvent.click(screen.getByText('Ventiladores'))
    await waitFor(() => expect(filas()).toContain('8:06V1 encendido'))
    fireEvent.click(screen.getByText('Consultorio'))
    await waitFor(() => expect(filas()).toEqual(['9:00C001 · Juan P. · Entradapor Personal D.']))
  })

  test('los cambios manuales de la sala muestran qué cambió y quién (020 CA12)', async () => {
    const repo = crearRepositorioFalso({ reloj, latencia: 0 })
    await repo.cambiarModo('manual')
    await repo.cambiarDispositivo('A2', true)
    await repo.cambiarDispositivo('V1', false)
    await repo.cambiarModo('automatico')
    render(<Registros repo={repo} hoy={HOY} />)
    fireEvent.click(await screen.findByText('Asientos'))
    await waitFor(() => expect(filas().slice(0, 3)).toEqual([
      '9:00Sala en modo automáticopor Personal D.',
      '9:00A2 · Luz encendidapor Personal D.',
      '9:00Sala en modo manualpor Personal D.',
    ]))
    fireEvent.click(screen.getByText('Ventiladores'))
    await waitFor(() => expect(filas()[0]).toBe('9:00V1 apagadopor Personal D.'))
  })

  test('muestra los rechazos con su motivo', async () => {
    const repo = crearRepositorioFalso({ reloj, latencia: 0 })
    await repo.validarQr('consultorio:v1:demo-c004')
    render(<Registros repo={repo} hoy={HOY} />)
    expect(await screen.findByText(/Rechazado · La cita está cancelada\./)).toBeTruthy()
  })

  test('el día anterior queda vacío y no se avanza más allá de hoy', async () => {
    const repo = crearRepositorioFalso({ reloj, latencia: 0 })
    const espia = vi.spyOn(repo, 'registros')
    render(<Registros repo={repo} hoy={HOY} />)
    expect(await screen.findByText('martes, 10 de febrero')).toBeTruthy()
    expect(screen.getByLabelText('Día siguiente').disabled).toBe(true)
    fireEvent.click(screen.getByLabelText('Día anterior'))
    expect(await screen.findByText('Sin registros este día')).toBeTruthy()
    expect(screen.getByText('lunes, 9 de febrero')).toBeTruthy()
    expect(espia).toHaveBeenLastCalledWith('entradas', '2026-02-09', 1)
  })

  test('"Cargar más" pide la página siguiente y acumula', async () => {
    const paginas = []
    const repo = {
      registros: async (_t, _f, pagina) => {
        paginas.push(pagina)
        const n = pagina === 1 ? 20 : 5
        return { ok: true, valor: { pagina, total: 25, registros: Array.from({ length: n }, () => ({ en: `${HOY}T08:00:00-06:00`, asiento: 'A1', estado: 'libre' })) } }
      },
    }
    render(<Registros repo={repo} hoy={HOY} />)
    fireEvent.click(await screen.findByText('Cargar más'))
    await waitFor(() => expect(filas()).toHaveLength(25))
    expect(paginas).toEqual([1, 2])
    expect(screen.queryByText('Cargar más')).toBeNull()
  })

  test('un error se muestra y se puede reintentar', async () => {
    let falla = true
    const falso = crearRepositorioFalso({ reloj, latencia: 0 })
    const repo = { registros: async (...a) => (falla ? { ok: false, mensaje: 'No tienes permisos para esta acción' } : falso.registros(...a)) }
    render(<Registros repo={repo} hoy={HOY} />)
    expect(await screen.findByText('No tienes permisos para esta acción')).toBeTruthy()
    falla = false
    fireEvent.click(screen.getByText('Reintentar'))
    await waitFor(() => expect(filas().length).toBeGreaterThan(0))
  })
})
