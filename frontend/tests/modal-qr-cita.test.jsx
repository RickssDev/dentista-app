// 019 CA1 · Modal "Código de acceso" del portal del paciente (T051).
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { readFileSync } from 'node:fs'

vi.mock('../src/services/iotService', () => ({ obtenerQrCita: vi.fn() }))

import { obtenerQrCita } from '../src/services/iotService'
import ModalQrCita from '../src/components/ModalQrCita.jsx'

const QR = { qr: `consultorio:v1:${'a'.repeat(43)}`, fecha: '2030-01-07', hora: '09:30' }

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('019 · modal Código de acceso', () => {
  test('muestra el QR con la fecha, la hora y la instrucción, sin datos personales', async () => {
    obtenerQrCita.mockResolvedValue({ payload: QR })
    render(<ModalQrCita idCita={5} abierto onCerrar={() => {}} />)
    expect(screen.getByText('Código de acceso')).toBeTruthy()
    expect(screen.getByRole('status').textContent).toMatch(/Cargando/)
    await waitFor(() => expect(document.querySelector('[role="dialog"] svg')).toBeTruthy())
    expect(obtenerQrCita).toHaveBeenCalledWith(5)
    expect(screen.getByText('Muestra este código en la recepción')).toBeTruthy()
    expect(screen.getByText(/09:30/)).toBeTruthy()
    expect(document.querySelector('[role="dialog"]').textContent).not.toContain(QR.qr)
  })

  test('el foco inicial está en "Cerrar" y Escape cierra', async () => {
    obtenerQrCita.mockResolvedValue({ payload: QR })
    const onCerrar = vi.fn()
    render(<ModalQrCita idCita={5} abierto onCerrar={onCerrar} />)
    expect(document.activeElement.textContent).toBe('Cerrar')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onCerrar).toHaveBeenCalledTimes(1)
  })

  test('un error se muestra con "Reintentar", que vuelve a pedir el código', async () => {
    obtenerQrCita.mockRejectedValueOnce(new Error('La cita ya pasó')).mockResolvedValueOnce({ payload: QR })
    render(<ModalQrCita idCita={5} abierto onCerrar={() => {}} />)
    expect((await screen.findByRole('alert')).textContent).toMatch('La cita ya pasó')
    fireEvent.click(screen.getByText('Reintentar'))
    await waitFor(() => expect(document.querySelector('[role="dialog"] svg')).toBeTruthy())
    expect(obtenerQrCita).toHaveBeenCalledTimes(2)
  })

  test('P20 · el componente no tiene literales de color', () => {
    const fuente = readFileSync(new URL('../src/components/ModalQrCita.jsx', import.meta.url), 'utf8')
    expect(fuente).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/)
  })
})
