import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import MenuLateral from './MenuLateral'
import { OPCIONES_MENU, opcionesPara, puedeVer } from './opcionesMenu'

const TITULOS = ['Inicio', 'Citas de hoy', 'Escanear QR', 'Sala', 'Consultorio', 'Registros', 'Estado de la maqueta']

describe('menú lateral por rol (CA22, TM3)', () => {
  test('el Administrador ve las 7 opciones en el orden del diseño', () => {
    expect(opcionesPara('Administrador').map((o) => o.titulo)).toEqual(TITULOS)
  })

  test('el Asistente ve 6 opciones sin Registros', () => {
    const titulos = opcionesPara('Asistente').map((o) => o.titulo)
    expect(titulos).toHaveLength(6)
    expect(titulos).not.toContain('Registros')
    expect(puedeVer('Asistente', '/registros')).toBe(false)
    expect(puedeVer('Administrador', '/registros')).toBe(true)
    expect(puedeVer('Asistente', '/citas/3')).toBe(true)
  })

  test('un paciente u otro rol no ve nada', () => {
    expect(opcionesPara('Paciente')).toEqual([])
    expect(new Set(OPCIONES_MENU.map((o) => o.ruta)).size).toBe(OPCIONES_MENU.length)
  })

  test('muestra nombre y rol, navega y cierra sesión', () => {
    const alElegir = vi.fn()
    const alCerrarSesion = vi.fn()
    render(<MenuLateral nombre="Diana" rol="Asistente" rutaActual="/sala" alElegir={alElegir} alCerrarSesion={alCerrarSesion} />)
    expect(screen.getByText('Diana')).toBeTruthy()
    expect(screen.getByText('Asistente')).toBeTruthy()
    expect(screen.queryByText('Registros')).toBeNull()
    fireEvent.click(screen.getByText('Consultorio'))
    expect(alElegir).toHaveBeenCalledWith('/consultorio')
    fireEvent.click(screen.getByText('Cerrar sesión'))
    expect(alCerrarSesion).toHaveBeenCalledTimes(1)
  })

  test('marca la opción activa', () => {
    render(<MenuLateral nombre="Melissa" rol="Administrador" rutaActual="/registros" alElegir={() => {}} alCerrarSesion={() => {}} />)
    expect(screen.getByText('Registros').closest('ion-item').getAttribute('aria-current')).toBe('page')
    expect(screen.getByText('Sala').closest('ion-item').getAttribute('aria-current')).toBeNull()
  })
})
