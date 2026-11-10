import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { crearRepositorioFalso } from '../datos/repositorioFalso'
import Inicio from './Inicio'

const reloj = () => new Date('2026-02-10T15:00:00Z')
const admin = { id: 1, nombre: 'Melissa', correo: 'admin@demo', rol: 'Administrador' }
const cifra = (etiqueta) => within(screen.getByLabelText(new RegExp(`^${etiqueta}:`))).getByText(/^\d+$/).textContent

describe('Inicio (CA25)', () => {
  test('saluda con el nombre y el rol', async () => {
    render(<Inicio repo={crearRepositorioFalso({ reloj, latencia: 0 })} usuario={admin} alNavegar={() => {}} />)
    expect(screen.getByText('Hola, Melissa')).toBeTruthy()
    expect(screen.getByText('Administrador')).toBeTruthy()
    expect(await screen.findByText('En sala')).toBeTruthy()
  })

  test('resume las citas de hoy sin contar las canceladas', async () => {
    render(<Inicio repo={crearRepositorioFalso({ reloj, latencia: 0 })} usuario={admin} alNavegar={() => {}} />)
    await screen.findByText('En sala')
    expect(cifra('Citas de hoy')).toBe('4')
    expect(cifra('En sala')).toBe('2')
    expect(cifra('En consulta')).toBe('0')
    expect(cifra('Atendidas')).toBe('0')
  })

  test('muestra lo que da el repositorio tal cual, aunque rompa la regla (P17)', async () => {
    const roto = {
      citasHoy: async () => ({
        ok: true,
        valor: ['en_consulta', 'en_consulta', 'en_consulta'].map((etapa, i) => ({ idCita: i, folio: 'C00' + i, paciente: 'X Y.', hora: '09:00', etapa })),
      }),
    }
    render(<Inicio repo={roto} usuario={admin} alNavegar={() => {}} />)
    await screen.findByText('En consulta')
    expect(cifra('En consulta')).toBe('3')
  })

  test('un error se muestra y se puede reintentar', async () => {
    let falla = true
    const repo = { citasHoy: vi.fn(async () => (falla ? { ok: false, mensaje: 'Sin conexión' } : { ok: true, valor: [] })) }
    render(<Inicio repo={repo} usuario={admin} alNavegar={() => {}} />)
    expect(await screen.findByText('Sin conexión')).toBeTruthy()
    falla = false
    fireEvent.click(screen.getByText('Reintentar'))
    expect(await screen.findByText('Citas de hoy', { selector: 'span' })).toBeTruthy()
    expect(repo.citasHoy).toHaveBeenCalledTimes(2)
  })

  test('las tarjetas llevan a escanear, citas y sala', async () => {
    const alNavegar = vi.fn()
    render(<Inicio repo={crearRepositorioFalso({ reloj, latencia: 0 })} usuario={admin} alNavegar={alNavegar} />)
    fireEvent.click(screen.getByText('Escanear QR'))
    fireEvent.click(screen.getByText('Sala'))
    expect(alNavegar.mock.calls.map((c) => c[0])).toEqual(['/escanear', '/sala'])
  })
})
