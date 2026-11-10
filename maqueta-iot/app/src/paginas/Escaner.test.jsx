import { fireEvent, render, screen, waitFor } from '@testing-library/react'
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

function preparar({ nativo = true, lectura = { ok: true, texto: 'consultorio:v1:demo-c002' }, repo } = {}) {
  const falso = crearRepositorioFalso({ reloj, latencia: 0 })
  const enviados = []
  const repositorio = repo ?? { validarQr: async (t) => { enviados.push(t); return falso.validarQr(t) } }
  const escaner = { hayLectorNativo: () => nativo, escanear: vi.fn(async () => lectura), abrirAjustes: vi.fn() }
  render(<Escaner repo={repositorio} escaner={escaner} renderResultado={resultado} />)
  return { enviados, escaner }
}

describe('escáner del QR (CA3, CA21)', () => {
  test('el botón abre el lector y un código produce una sola validación', async () => {
    const { enviados, escaner } = preparar()
    const boton = screen.getByText('Escanear QR').closest('ion-button')
    fireEvent.click(boton)
    fireEvent.click(boton)
    expect(await screen.findByText('Aprobado')).toBeTruthy()
    expect(enviados).toEqual(['consultorio:v1:demo-c002'])
    expect(escaner.escanear.mock.calls.length).toBeLessThanOrEqual(2)
  })

  test('un código con formato inválido también se envía a validar', async () => {
    const { enviados } = preparar({ lectura: { ok: true, texto: 'https://no-es-una-cita' } })
    fireEvent.click(screen.getByText('Escanear QR'))
    expect(await screen.findByText('Rechazado: formato_invalido')).toBeTruthy()
    expect(enviados).toEqual(['https://no-es-una-cita'])
  })

  test('sin permiso explica, ofrece abrir ajustes y pegar código', async () => {
    const { escaner } = preparar({ lectura: { ok: false, problema: PROBLEMAS.SIN_PERMISO } })
    fireEvent.click(screen.getByText('Escanear QR'))
    expect(await screen.findByText(/permite el uso de la cámara/)).toBeTruthy()
    fireEvent.click(screen.getByText('Abrir ajustes'))
    expect(escaner.abrirAjustes).toHaveBeenCalled()
    expect(screen.getByText('Pegar código')).toBeTruthy()
  })

  test('sin el módulo de Google ofrece pegar código, que valida igual', async () => {
    const { enviados } = preparar({ lectura: { ok: false, problema: PROBLEMAS.SIN_MODULO } })
    fireEvent.click(screen.getByText('Escanear QR'))
    expect(await screen.findByText(/lector de códigos de Google/)).toBeTruthy()
    fireEvent.change(screen.getByText('Pegar código').closest('label').querySelector('input'), { target: { value: 'consultorio:v1:demo-c004' } })
    fireEvent.click(screen.getByText('Validar código'))
    expect(await screen.findByText('Rechazado: cancelada')).toBeTruthy()
    expect(enviados).toEqual(['consultorio:v1:demo-c004'])
  })

  test('en el navegador no hay botón de lector y se pega el código', () => {
    preparar({ nativo: false })
    expect(screen.queryByText('Escanear QR')).toBeNull()
    expect(screen.getByText('Pegar código')).toBeTruthy()
  })

  test('en Android con lector no aparece "pegar código" hasta que haga falta', () => {
    preparar()
    expect(screen.queryByText('Pegar código')).toBeNull()
  })

  test('un error de red no reintenta solo y se reintenta a mano', async () => {
    let falla = true
    const falso = crearRepositorioFalso({ reloj, latencia: 0 })
    const validarQr = vi.fn(async (t) => (falla ? { ok: false, mensaje: 'No se pudo conectar' } : falso.validarQr(t)))
    preparar({ repo: { validarQr } })
    fireEvent.click(screen.getByText('Escanear QR'))
    expect(await screen.findByText('No se pudo conectar')).toBeTruthy()
    expect(validarQr).toHaveBeenCalledTimes(1)
    falla = false
    fireEvent.click(screen.getByText('Reintentar'))
    expect(await screen.findByText('Aprobado')).toBeTruthy()
    expect(validarQr).toHaveBeenCalledTimes(2)
  })

  test('escanear otro reactiva el lector', async () => {
    const { enviados } = preparar()
    fireEvent.click(screen.getByText('Escanear QR'))
    await screen.findByText('Aprobado')
    fireEvent.click(screen.getByText('Escanear otro'))
    fireEvent.click(await screen.findByText('Escanear QR'))
    await waitFor(() => expect(enviados).toHaveLength(2))
  })
})
