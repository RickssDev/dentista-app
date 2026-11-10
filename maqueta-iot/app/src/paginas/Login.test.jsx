import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { crearAuthFalso, CONTRASENA_DEMO, SOLO_PERSONAL } from '../datos/authFalso'
import { leerSesion } from '../datos/sesion'
import Login from './Login'

// Preferences en memoria (en el navegador real usa localStorage)
const almacen = new Map()
vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: async ({ key }) => ({ value: almacen.get(key) ?? null }),
    set: async ({ key, value }) => { almacen.set(key, value) },
    remove: async ({ key }) => { almacen.delete(key) },
  },
}))

const escribir = (etiqueta, valor) =>
  fireEvent.change(screen.getByText(etiqueta).closest('label').querySelector('input'), { target: { value: valor } })

describe('login del personal (CA22)', () => {
  beforeEach(() => almacen.clear())

  test('sin datos no llama al login y pide correo y contraseña', async () => {
    const auth = { iniciarSesion: vi.fn() }
    render(<Login auth={auth} />)
    fireEvent.click(screen.getByText('Entrar'))
    expect(await screen.findByText('Escribe tu correo y tu contraseña.')).toBeTruthy()
    expect(auth.iniciarSesion).not.toHaveBeenCalled()
  })

  test('muestra "Entrando…" y luego entra y guarda la sesión', async () => {
    const alEntrar = vi.fn()
    render(<Login auth={crearAuthFalso({ latencia: 10 })} alEntrar={alEntrar} />)
    escribir('Correo', 'asistente@demo')
    escribir('Contraseña', CONTRASENA_DEMO)
    fireEvent.click(screen.getByText('Entrar'))
    expect(await screen.findByText('Entrando…')).toBeTruthy()
    await waitFor(() => expect(alEntrar).toHaveBeenCalledTimes(1))
    expect(alEntrar.mock.calls[0][0].usuario.rol).toBe('Asistente')
    expect((await leerSesion()).usuario.nombre).toBe('Diana')
  })

  test('muestra el message de la API con credenciales inválidas', async () => {
    render(<Login auth={crearAuthFalso({ latencia: 0 })} />)
    escribir('Correo', 'admin@demo')
    escribir('Contraseña', 'mala')
    fireEvent.click(screen.getByText('Entrar'))
    expect(await screen.findByText('Credenciales inválidas')).toBeTruthy()
  })

  test('un paciente es rechazado y no se guarda la sesión', async () => {
    const alEntrar = vi.fn()
    render(<Login auth={crearAuthFalso({ latencia: 0 })} alEntrar={alEntrar} />)
    escribir('Correo', 'paciente@demo')
    escribir('Contraseña', CONTRASENA_DEMO)
    fireEvent.click(screen.getByText('Entrar'))
    expect(await screen.findByText(SOLO_PERSONAL)).toBeTruthy()
    expect(alEntrar).not.toHaveBeenCalled()
    expect(await leerSesion()).toBeNull()
  })

  test('no envía dos veces mientras espera', async () => {
    const auth = crearAuthFalso({ latencia: 20 })
    const espia = vi.spyOn(auth, 'iniciarSesion')
    const alEntrar = vi.fn()
    render(<Login auth={auth} alEntrar={alEntrar} />)
    escribir('Correo', 'admin@demo')
    escribir('Contraseña', CONTRASENA_DEMO)
    const boton = screen.getByText('Entrar').closest('ion-button')
    fireEvent.click(boton)
    fireEvent.click(boton)
    await waitFor(() => expect(alEntrar).toHaveBeenCalledTimes(1))
    expect(espia).toHaveBeenCalledTimes(1)
  })

  test('la ayuda con cuentas de prueba solo aparece si se pide', () => {
    const { rerender } = render(<Login auth={crearAuthFalso()} />)
    expect(screen.queryByText(/Datos de prueba/)).toBeNull()
    rerender(<Login auth={crearAuthFalso()} mostrarAyudaDemo />)
    expect(screen.getByText(/Datos de prueba/)).toBeTruthy()
  })
})
