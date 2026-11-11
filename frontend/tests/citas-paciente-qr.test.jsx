// 019 CA1, CA2 · "Ver QR" solo en citas pendientes de hoy o futuras, y abre el código (T052).
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const HOY = '2030-01-07'
const cita = (id, fecha, estado) => ({
  id, fecha_agendada: `${fecha}T00:00:00.000Z`, hora: '09:30:00', estado, nombre_servicio: `Servicio ${id}`, comentado: false,
})
const CITAS = [
  cita(1, HOY, 'pendiente'), cita(2, '2030-02-01', 'pendiente'), cita(3, '2030-01-06', 'pendiente'),
  cita(4, '2030-02-02', 'cancelada'), cita(5, '2030-01-01', 'completada'),
]

vi.mock('../src/utils/fechas', async (original) => ({ ...(await original()), hoyClave: () => HOY }))
vi.mock('../src/services/api', () => ({
  api: vi.fn(async (ruta) => ({ payload: ruta === '/citas/miscitas' ? CITAS : [] })),
  getImageUrl: (ruta) => ruta,
}))
vi.mock('../src/services/iotService', () => ({
  obtenerQrCita: vi.fn(async () => ({ payload: { qr: 'consultorio:v1:x', fecha: HOY, hora: '09:30' } })),
}))

import { obtenerQrCita } from '../src/services/iotService'
import CitasPaciente from '../src/pages/paciente/CitasPaciente.jsx'

beforeEach(() => {
  localStorage.setItem('rol', 'Paciente')
  localStorage.setItem('user', JSON.stringify({ nombre_usuario: 'Ana', rol: 'Paciente' }))
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const tarjeta = (id) => screen.getByText(`Servicio ${id}`).closest('article')

test('019 CA1, CA2 · el botón aparece solo en pendientes de hoy o futuras y abre el código', async () => {
  render(<MemoryRouter><CitasPaciente /></MemoryRouter>)
  await screen.findByText('Servicio 1')
  const conBoton = [1, 2, 3, 4, 5].filter((id) => within(tarjeta(id)).queryByText('Ver QR'))
  expect(conBoton).toEqual([1, 2])
  fireEvent.click(within(tarjeta(2)).getByText('Ver QR'))
  expect(await screen.findByText('Código de acceso')).toBeTruthy()
  expect(obtenerQrCita).toHaveBeenCalledWith(2)
})
