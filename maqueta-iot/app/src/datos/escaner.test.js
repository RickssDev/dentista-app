// Cámara propia del escáner: startScan() con la interfaz de la app encima (decisión del usuario).
import { beforeEach, describe, expect, test, vi } from 'vitest'

const plataforma = { nativa: true }
let alEscanear = null
const quitarOyente = vi.fn(async () => {})
const lector = {
  isSupported: vi.fn(async () => ({ supported: true })),
  checkPermissions: vi.fn(async () => ({ camera: 'prompt' })),
  requestPermissions: vi.fn(async () => ({ camera: 'granted' })),
  addListener: vi.fn(async (_evento, f) => { alEscanear = f; return { remove: quitarOyente } }),
  startScan: vi.fn(async () => {}),
  stopScan: vi.fn(async () => {}),
  openSettings: vi.fn(async () => {}),
}
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => plataforma.nativa } }))
vi.mock('@capacitor-mlkit/barcode-scanning', () => ({ BarcodeScanner: lector, BarcodeFormat: { QrCode: 'QR_CODE' } }))

const { CLASE_CAMARA, detenerCamara, iniciarCamara, PROBLEMAS } = await import('./escaner')

describe('cámara propia del escáner', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    plataforma.nativa = true
    lector.requestPermissions.mockResolvedValue({ camera: 'granted' })
    document.body.className = ''
  })

  test('pide el permiso, enciende la cámara detrás de la app y lee solo el primer código', async () => {
    const alLeer = vi.fn()
    expect(await iniciarCamara(alLeer)).toEqual({ ok: true })
    expect(lector.requestPermissions).toHaveBeenCalled()
    expect(lector.startScan).toHaveBeenCalledWith({ formats: ['QR_CODE'] })
    expect(document.body.classList.contains(CLASE_CAMARA)).toBe(true)

    await alEscanear({ barcode: { rawValue: 'consultorio:v1:demo-c002' } })
    await alEscanear({ barcode: { rawValue: 'consultorio:v1:demo-c003' } })
    expect(alLeer).toHaveBeenCalledTimes(1)
    expect(alLeer).toHaveBeenCalledWith('consultorio:v1:demo-c002')
    expect(lector.stopScan).toHaveBeenCalled()
    expect(quitarOyente).toHaveBeenCalled()
    expect(document.body.classList.contains(CLASE_CAMARA)).toBe(false)
  })

  test('sin permiso no enciende la cámara y lo dice', async () => {
    lector.requestPermissions.mockResolvedValue({ camera: 'denied' })
    expect(await iniciarCamara(() => {})).toEqual({ ok: false, problema: PROBLEMAS.SIN_PERMISO })
    expect(lector.startScan).not.toHaveBeenCalled()
    expect(document.body.classList.contains(CLASE_CAMARA)).toBe(false)
  })

  test('detener apaga la cámara y vuelve a mostrar la app', async () => {
    await iniciarCamara(() => {})
    await detenerCamara()
    expect(lector.stopScan).toHaveBeenCalled()
    expect(document.body.classList.contains(CLASE_CAMARA)).toBe(false)
  })

  test('en el navegador no hay cámara', async () => {
    plataforma.nativa = false
    expect(await iniciarCamara(() => {})).toEqual({ ok: false, problema: PROBLEMAS.NO_SOPORTADO })
  })
})
