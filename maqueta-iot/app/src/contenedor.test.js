// 019 TM19 · Datos falsos solo en desarrollo; producción usa siempre la API y nunca el login falso (T055).
import { describe, expect, test, vi } from 'vitest'
import fuente from './contenedor.js?raw'
import { crearContenedor } from './contenedor'

describe('019 · contenedor', () => {
  test('en desarrollo con datos falsos usa el repositorio y el login de demostración', async () => {
    const c = await crearContenedor({ usarFalsos: true, produccion: false })
    expect(c.mostrarAyudaDemo).toBe(true)
    expect((await c.auth.iniciarSesion('admin@demo', 'demo1234')).ok).toBe(true)
  })

  test('con VITE_USAR_DATOS_FALSOS=false usa la API de VITE_API_URL', async () => {
    const fetchFn = vi.fn(async () => ({ ok: false, status: 401, json: async () => ({ message: 'Credenciales inválidas' }) }))
    const c = await crearContenedor({ usarFalsos: false, produccion: false, base: 'http://pc:3000/api/v1', fetchFn })
    expect(c.mostrarAyudaDemo).toBe(false)
    expect(await c.auth.iniciarSesion('admin@demo', 'demo1234')).toMatchObject({ ok: false, mensaje: 'Credenciales inválidas' })
    expect(fetchFn.mock.calls[0][0]).toBe('http://pc:3000/api/v1/auth/login')
  })

  test('TM19 · en producción usa la API aunque se pidan datos falsos', async () => {
    const fetchFn = vi.fn(async () => ({ ok: false, status: 401, json: async () => ({ message: 'Credenciales inválidas' }) }))
    const c = await crearContenedor({ usarFalsos: true, produccion: true, base: 'http://pc:3000/api/v1', fetchFn })
    expect(c.mostrarAyudaDemo).toBe(false)
    expect((await c.auth.iniciarSesion('admin@demo', 'demo1234')).ok).toBe(false)
    expect(fetchFn).toHaveBeenCalled()
  })

  test('TM19 · los módulos falsos solo se importan dentro de la rama de desarrollo, que el build elimina', () => {
    expect(fuente).not.toMatch(/^import .*(repositorioFalso|authFalso)/m)
    const rama = /if \(import\.meta\.env\.DEV && [^)]*\) \{[\s\S]*?\n {2}\}/.exec(fuente)
    expect(rama).not.toBeNull()
    const fuera = fuente.replace(rama[0], '')
    expect(fuera).not.toMatch(/repositorioFalso|authFalso/)
  })
})
