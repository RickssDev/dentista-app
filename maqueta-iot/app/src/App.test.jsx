import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import App from './App'
import { crearAuthFalso } from './datos/authFalso'
import { crearRepositorioFalso } from './datos/repositorioFalso'

const almacen = new Map()
vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: async ({ key }) => ({ value: almacen.get(key) ?? null }),
    set: async ({ key, value }) => { almacen.set(key, value) },
    remove: async ({ key }) => { almacen.delete(key) },
  },
}))

const reloj = () => new Date('2026-02-10T15:00:00Z')
const conSesion = (rol, nombre) =>
  almacen.set('sesion', JSON.stringify({ token: 't', usuario: { id: 1, nombre, correo: 'x@demo', rol } }))
const abrir = (ruta) => {
  window.history.pushState({}, '', ruta)
  render(<App repo={crearRepositorioFalso({ reloj, latencia: 0 })} auth={crearAuthFalso({ latencia: 0 })} />)
}

describe('rutas y guardas de la app (CA22, TM3)', () => {
  beforeEach(() => almacen.clear())

  test('sin sesión se ve el login', async () => {
    abrir('/sala')
    expect(await screen.findByText('Acceso del personal')).toBeTruthy()
  })

  test('con sesión entra a la página pedida con su barra', async () => {
    conSesion('Asistente', 'Diana')
    abrir('/inicio')
    expect(await screen.findByText('Hola, Diana')).toBeTruthy()
  })

  test('un Asistente que abre /registros no ve la página y vuelve a Inicio', async () => {
    conSesion('Asistente', 'Diana')
    abrir('/registros')
    expect(await screen.findByText('Hola, Diana')).toBeTruthy()
    await waitFor(() => expect(window.location.pathname).toBe('/inicio'))
    expect(screen.queryByText('Sin registros este día')).toBeNull()
    expect(document.querySelector('.pestanas')).toBeNull()
  })

  test('el Administrador sí abre /registros', async () => {
    conSesion('Administrador', 'Melissa')
    abrir('/registros')
    await waitFor(() => expect(document.querySelector('.pestanas')).not.toBeNull())
  })
})
