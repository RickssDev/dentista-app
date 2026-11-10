import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { MOTIVOS } from '../datos/constantes'
import { mensajeMotivo } from '../util/textos'
import TarjetaResultado, { presentacion } from './TarjetaResultado'

const cita = { idCita: 2, folio: 'C002', paciente: 'Luis S.', hora: '09:30' }
const listo = (resultado) => ({ tipo: 'resultado', resultado })

describe('tarjeta de resultado (CA3, CA5, CA6, CA18, K2)', () => {
  test('aprobado muestra nombre e inicial, folio, hora y la puerta 1', () => {
    render(<TarjetaResultado fase={listo({ aprobado: true, motivo: null, cita })} alEscanearOtro={() => {}} alReintentar={() => {}} />)
    expect(screen.getByText('Aprobado')).toBeTruthy()
    expect(screen.getByText('Luis S. · C002 · cita de las 9:30')).toBeTruthy()
    expect(screen.getByText('Puerta 1 abriéndose')).toBeTruthy()
    expect(screen.queryByText('Reintentar')).toBeNull()
  })

  test('cada motivo de rechazo muestra su texto e icono y no abre la puerta', () => {
    for (const motivo of MOTIVOS) {
      const p = presentacion(listo({ aprobado: false, motivo, cita: null }))
      expect(p).toMatchObject({ tipo: 'rechazado', titulo: 'Rechazado', detalle: mensajeMotivo(motivo).texto, icono: mensajeMotivo(motivo).icono, puerta: false })
    }
    render(<TarjetaResultado fase={listo({ aprobado: false, motivo: 'sala_llena', cita })} alEscanearOtro={() => {}} alReintentar={() => {}} />)
    expect(screen.getByText('La sala está llena.')).toBeTruthy()
    expect(screen.queryByText('Puerta 1 abriéndose')).toBeNull()
  })

  test('un error de red ofrece reintentar y escanear otro', () => {
    const alReintentar = vi.fn()
    const alEscanearOtro = vi.fn()
    render(<TarjetaResultado fase={{ tipo: 'error', mensaje: 'No se pudo conectar' }} alEscanearOtro={alEscanearOtro} alReintentar={alReintentar} />)
    expect(screen.getByText('No se pudo validar')).toBeTruthy()
    expect(screen.getByText('No se pudo conectar')).toBeTruthy()
    fireEvent.click(screen.getByText('Reintentar'))
    fireEvent.click(screen.getByText('Escanear otro'))
    expect(alReintentar).toHaveBeenCalledTimes(1)
    expect(alEscanearOtro).toHaveBeenCalledTimes(1)
  })
})
