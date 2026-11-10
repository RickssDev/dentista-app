import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { PROBLEMAS } from '../datos/escaner'
import { crearRepositorioFalso } from '../datos/repositorioFalso'
import Escaner from './Escaner'

const reloj = () => new Date('2026-02-10T15:00:00Z')
const resultado = ({ fase, alEscanearOtro, alReintentar }) => (
  <div>
    <p>{fase.tipo === 'error' ? fase.mensaje : fase.resultado.aprobado ? 'Aprobado' : `Rechazado: ${fase.resultado.motivo}`}</p>
    <button onClick={alEscanearOtro}>Escanear otro</button>
    <button onClick={alReintentar}>Reintentar</button>
  </div>
)

/** Cámara simulada: guarda `alLeer` para "mostrarle" un código desde la prueba. */
function preparar({ nativo = true, inicio = { ok: true }, repo } = {}) {
  const falso = crearRepositorioFalso({ reloj, latencia: 0 })
  const enviados = []
  const repositorio = repo ?? { validarQr: async (t) => { enviados.push(t); return falso.validarQr(t) } }
  const camara = { alLeer: null }
  const escaner = {
    hayLectorNativo: () => nativo,
    iniciarCamara: vi.fn(async (alLeer) => { camara.alLeer = alLeer; return inicio }),
    detenerCamara: vi.fn(async () => {}),
    abrirAjustes: vi.fn(),
  }
  render(<Escaner repo={repositorio} escaner={escaner} renderResultado={resultado} />)
  const leer = async (texto) => { await act(async () => { await camara.alLeer(texto) }) }
  return { enviados, escaner, leer }
}

describe('escáner con cámara propia (CA3, CA21)', () => {
  test('abre la vista propia con el marco y un código produce una sola validación', async () => {
    const { enviados, leer } = preparar()
    fireEvent.click(screen.getByText('Escanear QR'))
    expect(await screen.findByText('Apunta al código QR de la cita')).toBeTruthy()
    await leer('consultorio:v1:demo-c002')
    await leer('consultorio:v1:demo-c002')
    expect(await screen.findByText('Aprobado')).toBeTruthy()
    expect(enviados).toEqual(['consultorio:v1:demo-c002'])
  })

  test('un código con formato inválido también se envía a validar', async () => {
    const { enviados, leer } = preparar()
    fireEvent.click(screen.getByText('Escanear QR'))
    await screen.findByText('Apunta al código QR de la cita')
    await leer('https://no-es-una-cita')
    expect(await screen.findByText('Rechazado: formato_invalido')).toBeTruthy()
    expect(enviados).toEqual(['https://no-es-una-cita'])
  })

  test('cancelar vuelve al instante aunque la cámara tarde en apagarse', async () => {
    const { escaner } = preparar()
    escaner.detenerCamara.mockImplementation(() => new Promise(() => {})) // nunca termina
    fireEvent.click(screen.getByText('Escanear QR'))
    fireEvent.click(await screen.findByText('Cancelar'))
    expect(await screen.findByText('Escanear QR')).toBeTruthy()
    expect(screen.queryByText('Apunta al código QR de la cita')).toBeNull()
    expect(escaner.detenerCamara).toHaveBeenCalled()
  })

  test('el botón atrás de Android cierra la cámara', async () => {
    const { escaner } = preparar()
    fireEvent.click(screen.getByText('Escanear QR'))
    await screen.findByText('Apunta al código QR de la cita')
    document.dispatchEvent(new CustomEvent('ionBackButton', { detail: { register: (_p, f) => f() } }))
    expect(await screen.findByText('Escanear QR')).toBeTruthy()
    expect(escaner.detenerCamara).toHaveBeenCalled()
  })

  test('sin permiso explica, ofrece abrir ajustes y pegar código, que valida igual', async () => {
    const { escaner, enviados } = preparar({ inicio: { ok: false, problema: PROBLEMAS.SIN_PERMISO } })
    fireEvent.click(screen.getByText('Escanear QR'))
    expect(await screen.findByText(/permite el uso de la cámara/)).toBeTruthy()
    fireEvent.click(screen.getByText('Abrir ajustes'))
    expect(escaner.abrirAjustes).toHaveBeenCalled()
    fireEvent.change(screen.getByText('Pegar código').closest('label').querySelector('input'), { target: { value: 'consultorio:v1:demo-c004' } })
    fireEvent.click(screen.getByText('Validar código'))
    expect(await screen.findByText('Rechazado: cancelada')).toBeTruthy()
    expect(enviados).toEqual(['consultorio:v1:demo-c004'])
  })

  test('en el navegador no hay botón de cámara y se pega el código', () => {
    preparar({ nativo: false })
    expect(screen.queryByText('Escanear QR')).toBeNull()
    expect(screen.getByText('Pegar código')).toBeTruthy()
  })

  test('en el celular con cámara no aparece "pegar código"', () => {
    preparar()
    expect(screen.queryByText('Pegar código')).toBeNull()
  })

  test('un error de red no reintenta solo y se reintenta a mano', async () => {
    let falla = true
    const falso = crearRepositorioFalso({ reloj, latencia: 0 })
    const validarQr = vi.fn(async (t) => (falla ? { ok: false, mensaje: 'No se pudo conectar' } : falso.validarQr(t)))
    const { leer } = preparar({ repo: { validarQr } })
    fireEvent.click(screen.getByText('Escanear QR'))
    await screen.findByText('Apunta al código QR de la cita')
    await leer('consultorio:v1:demo-c002')
    expect(await screen.findByText('No se pudo conectar')).toBeTruthy()
    expect(validarQr).toHaveBeenCalledTimes(1)
    falla = false
    fireEvent.click(screen.getByText('Reintentar'))
    expect(await screen.findByText('Aprobado')).toBeTruthy()
    expect(validarQr).toHaveBeenCalledTimes(2)
  })

  test('escanear otro reactiva la cámara', async () => {
    const { enviados, leer, escaner } = preparar()
    fireEvent.click(screen.getByText('Escanear QR'))
    await screen.findByText('Apunta al código QR de la cita')
    await leer('consultorio:v1:demo-c002')
    fireEvent.click(await screen.findByText('Escanear otro'))
    fireEvent.click(await screen.findByText('Escanear QR'))
    await screen.findByText('Apunta al código QR de la cita')
    await leer('consultorio:v1:demo-c003')
    await waitFor(() => expect(enviados).toHaveLength(2))
    expect(escaner.iniciarCamara).toHaveBeenCalledTimes(2)
  })
})
