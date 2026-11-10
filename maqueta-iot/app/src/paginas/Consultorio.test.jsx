import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { crearRepositorioFalso } from '../datos/repositorioFalso'
import Consultorio from './Consultorio'

const reloj = () => new Date('2026-02-10T15:00:00Z')
const boton = (texto) => screen.getByText(texto).closest('ion-button')
const deshabilitado = (texto) => boton(texto).hasAttribute('disabled') && boton(texto).getAttribute('disabled') !== 'false'

describe('consultorio (CA13, CA14, CA15)', () => {
  test('libre y con gente en sala: se puede llamar y muestra al siguiente', async () => {
    render(<Consultorio repo={crearRepositorioFalso({ reloj, latencia: 0 })} />)
    expect(await screen.findByText('Consultorio libre')).toBeTruthy()
    expect(screen.getByText('Siguiente: Juan P. · 9:00')).toBeTruthy()
    expect(deshabilitado('Llamar siguiente')).toBe(false)
    expect(deshabilitado('Finalizar consulta')).toBe(true)
  })

  test('llamar envía una sola vez y avisa a quién pasa', async () => {
    const repo = crearRepositorioFalso({ reloj, latencia: 10 })
    const espia = vi.spyOn(repo, 'llamarSiguiente')
    render(<Consultorio repo={repo} />)
    await screen.findByText('Consultorio libre')
    fireEvent.click(boton('Llamar siguiente'))
    fireEvent.click(boton('Llamar siguiente'))
    expect(await screen.findByText('Pasa Juan P. · Puerta 2 abriéndose')).toBeTruthy()
    expect(espia).toHaveBeenCalledTimes(1)
    expect(await screen.findByText('En consulta')).toBeTruthy()
  })

  test('con alguien en consulta el botón queda deshabilitado con su motivo', async () => {
    const repo = crearRepositorioFalso({ reloj, latencia: 0 })
    await repo.llamarSiguiente()
    render(<Consultorio repo={repo} />)
    expect(await screen.findByText('No se puede llamar: hay un paciente en consulta.')).toBeTruthy()
    expect(deshabilitado('Llamar siguiente')).toBe(true)
  })

  test('la disponibilidad sale de lo que da el repositorio, aunque rompa la regla (P17)', async () => {
    const sala = {
      consultorio: 'C1', capacidad: 6, ocupacion: 0, asientos: [], enEspera: [],
      enConsulta: null, dispositivo: { enLinea: true, ultimoLatido: null, comandosPendientes: 0 },
    }
    render(<Consultorio repo={{ sala: async () => ({ ok: true, valor: sala }) }} />)
    expect(await screen.findByText('No se puede llamar: no hay nadie en la sala.')).toBeTruthy()
    expect(screen.getByText('Nadie en espera')).toBeTruthy()
    expect(deshabilitado('Llamar siguiente')).toBe(true)
  })

  test('finalizar pide confirmación, registra la salida y avisa del expediente pendiente', async () => {
    const repo = crearRepositorioFalso({ reloj, latencia: 0 })
    await repo.llamarSiguiente()
    const espia = vi.spyOn(repo, 'finalizar')
    render(<Consultorio repo={repo} />)
    await screen.findByText('En consulta')
    fireEvent.click(boton('Finalizar consulta'))
    expect(screen.getByText('¿Finalizar la consulta?')).toBeTruthy()
    expect(espia).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Confirmar'))
    expect(await screen.findByText(/La cita se completa cuando la doctora capture el expediente/)).toBeTruthy()
    expect(espia).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.getByText('Consultorio libre')).toBeTruthy())
  })

  test('cancelar la confirmación no finaliza', async () => {
    const repo = crearRepositorioFalso({ reloj, latencia: 0 })
    await repo.llamarSiguiente()
    const espia = vi.spyOn(repo, 'finalizar')
    render(<Consultorio repo={repo} />)
    await screen.findByText('En consulta')
    fireEvent.click(boton('Finalizar consulta'))
    fireEvent.click(screen.getByText('Cancelar'))
    expect(screen.queryByText('¿Finalizar la consulta?')).toBeNull()
    expect(espia).not.toHaveBeenCalled()
  })
})
