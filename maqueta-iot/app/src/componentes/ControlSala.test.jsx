import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { PanelDispositivos, SelectorModo } from './ControlSala'

const asiento = (codigo, extra = {}) => ({ codigo, habilitado: true, ocupado: false, luz: false, ventilador: null, ...extra })
const sala = (extra = {}) => ({
  modo: 'manual',
  asientos: [
    asiento('A1', { ocupado: true, luz: true, ventilador: { codigo: 'V1', encendido: true } }),
    asiento('A2', { habilitado: false }),
    asiento('A3', { ventilador: { codigo: 'V3', encendido: false } }),
  ],
  dispositivo: { enLinea: true, ultimoLatido: null, comandosPendientes: 0 },
  ...extra,
})
const fila = (nombre) => screen.getByText(nombre).closest('[data-dispositivo]')

describe('selector de modo (CA1)', () => {
  test('marca el modo actual y avisa al elegir el otro', () => {
    const alCambiar = vi.fn()
    render(<SelectorModo modo="automatico" alCambiar={alCambiar} />)
    const auto = screen.getByText('Automático').closest('[role="radio"]')
    const manual = screen.getByText('Manual').closest('[role="radio"]')
    expect(auto.getAttribute('aria-checked')).toBe('true')
    expect(manual.getAttribute('aria-checked')).toBe('false')
    expect(screen.getByText('Automático').closest('[role="radiogroup"]')).toBeTruthy()
    fireEvent.click(auto)
    expect(alCambiar).not.toHaveBeenCalled()
    fireEvent.click(manual)
    expect(alCambiar).toHaveBeenCalledWith('manual')
  })

  test('mientras se cambia, no se puede volver a pulsar', () => {
    const alCambiar = vi.fn()
    render(<SelectorModo modo="automatico" alCambiar={alCambiar} enviando />)
    fireEvent.click(screen.getByText('Manual'))
    expect(alCambiar).not.toHaveBeenCalled()
  })
})

describe('panel de dispositivos (CA6, CA7, CA9)', () => {
  test('una fila por luz habilitada y por ventilador, sin puertas, con estado en texto', () => {
    render(<PanelDispositivos sala={sala()} alCambiar={vi.fn()} alCerrar={vi.fn()} />)
    expect(screen.getByText('Controlar dispositivos')).toBeTruthy()
    const nombres = [...document.querySelectorAll('[data-dispositivo]')].map((f) => f.dataset.dispositivo)
    expect(nombres).toEqual(['A1', 'A3', 'V1', 'V3'])
    expect(fila('Luz A1').textContent).toContain('Encendido')
    expect(fila('Luz A1').textContent).toContain('Apagar')
    expect(fila('Luz A3').textContent).toContain('Apagado')
    expect(fila('Ventilador V3').textContent).toContain('Encender')
    expect(screen.queryByText(/Puerta/)).toBeNull()
    expect(screen.queryByText('Luz A2')).toBeNull()
  })

  test('cambia un dispositivo con "Enviando…" y un solo envío', async () => {
    let terminar
    const alCambiar = vi.fn(() => new Promise((r) => { terminar = r }))
    render(<PanelDispositivos sala={sala()} alCambiar={alCambiar} alCerrar={vi.fn()} />)
    const boton = fila('Ventilador V3').querySelector('button')
    fireEvent.click(boton)
    fireEvent.click(boton)
    expect(alCambiar).toHaveBeenCalledTimes(1)
    expect(alCambiar).toHaveBeenCalledWith('V3', true)
    expect(fila('Ventilador V3').textContent).toContain('Enviando…')
    expect(boton.disabled).toBe(true)
    await act(async () => { terminar({ ok: true }) })
    expect(fila('Ventilador V3').textContent).not.toContain('Enviando…')
  })

  test('muestra el rechazo de la sala en automático (CA9)', async () => {
    const alCambiar = vi.fn(async () => ({ ok: false, mensaje: 'La sala está en automático' }))
    render(<PanelDispositivos sala={sala()} alCambiar={alCambiar} alCerrar={vi.fn()} />)
    fireEvent.click(fila('Luz A1').querySelector('button'))
    expect(await screen.findByText('La sala está en automático')).toBeTruthy()
  })

  test('sin conexión de la maqueta avisa y deja cambiar igual (A2)', () => {
    const alCambiar = vi.fn(async () => ({ ok: true }))
    render(<PanelDispositivos sala={sala({ dispositivo: { enLinea: false } })} alCambiar={alCambiar} alCerrar={vi.fn()} />)
    expect(screen.getByText('Se aplicará cuando la maqueta vuelva')).toBeTruthy()
    fireEvent.click(fila('Luz A3').querySelector('button'))
    expect(alCambiar).toHaveBeenCalledWith('A3', true)
  })

  test('se cierra con "Cerrar" y con el botón atrás', () => {
    const alCerrar = vi.fn()
    render(<PanelDispositivos sala={sala()} alCambiar={vi.fn()} alCerrar={alCerrar} />)
    fireEvent.click(screen.getByText('Cerrar'))
    document.dispatchEvent(new CustomEvent('ionBackButton', { detail: { register: (_p, f) => f() } }))
    expect(alCerrar).toHaveBeenCalledTimes(2)
  })
})
