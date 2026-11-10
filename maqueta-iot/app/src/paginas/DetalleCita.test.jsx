import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { crearRepositorioFalso } from '../datos/repositorioFalso'
import DetalleCita from './DetalleCita'

let ms = Date.parse('2026-02-10T15:00:00Z')
const reloj = () => new Date(ms)
const textos = () => [...document.querySelectorAll('.recorrido li')].map((li) => li.textContent)

describe('Detalle de la cita (CA26)', () => {
  test('muestra escaneo, entrada y salida en orden con su hora', async () => {
    const repo = crearRepositorioFalso({ reloj, latencia: 0 })
    ms += 2 * 60000; await repo.llamarSiguiente()
    ms += 20 * 60000; await repo.finalizar()
    render(<DetalleCita repo={repo} idCita={1} />)
    expect(await screen.findByText('Juan P.')).toBeTruthy()
    expect(textos()).toEqual([
      '8:15QR aprobado · entró a la sala',
      '9:02Entró al consultorio',
      '9:22Salió del consultorio',
    ])
    expect(screen.getByText('Atendida')).toBeTruthy()
  })

  test('incluye los escaneos rechazados con su motivo', async () => {
    const repo = crearRepositorioFalso({ reloj, latencia: 0 })
    await repo.validarQr('consultorio:v1:demo-c004')
    render(<DetalleCita repo={repo} idCita={4} />)
    expect(await screen.findByText('QR rechazado · La cita está cancelada.')).toBeTruthy()
  })

  test('una cita sin movimientos lo dice', async () => {
    render(<DetalleCita repo={crearRepositorioFalso({ reloj, latencia: 0 })} idCita={3} />)
    expect(await screen.findByText('Sin movimientos todavía')).toBeTruthy()
    expect(screen.getByText('Folio C003 · 10:00')).toBeTruthy()
  })

  test('una cita inexistente muestra el error', async () => {
    render(<DetalleCita repo={crearRepositorioFalso({ reloj, latencia: 0 })} idCita={99} />)
    expect(await screen.findByText('Cita no encontrada')).toBeTruthy()
    expect(screen.getByText('Reintentar')).toBeTruthy()
  })
})
