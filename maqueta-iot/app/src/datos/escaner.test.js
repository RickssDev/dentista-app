// Lector del QR en el dispositivo (corrección 2026-11-10: en Android no se pedía bien el permiso).
import { beforeEach, describe, expect, test, vi } from 'vitest'

const plataforma = { nativa: true, nombre: 'android' }
const lector = {
  isSupported: vi.fn(async () => ({ supported: true })),
  checkPermissions: vi.fn(async () => ({ camera: 'denied' })),
  requestPermissions: vi.fn(async () => ({ camera: 'denied' })),
  isGoogleBarcodeScannerModuleAvailable: vi.fn(async () => ({ available: true })),
  installGoogleBarcodeScannerModule: vi.fn(async () => {}),
  scan: vi.fn(async () => ({ barcodes: [{ rawValue: 'consultorio:v1:demo-c002' }] })),
  openSettings: vi.fn(async () => {}),
}
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => plataforma.nativa, getPlatform: () => plataforma.nombre },
}))
vi.mock('@capacitor-mlkit/barcode-scanning', () => ({ BarcodeScanner: lector, BarcodeFormat: { QrCode: 'QR_CODE' } }))

const { escanear, PROBLEMAS } = await import('./escaner')

describe('lector del QR', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(plataforma, { nativa: true, nombre: 'android' })
    lector.isGoogleBarcodeScannerModuleAvailable.mockResolvedValue({ available: true })
  })

  test('en Android abre el lector de Google sin pedir el permiso de cámara de la app', async () => {
    expect(await escanear()).toEqual({ ok: true, texto: 'consultorio:v1:demo-c002' })
    expect(lector.checkPermissions).not.toHaveBeenCalled()
    expect(lector.requestPermissions).not.toHaveBeenCalled()
    expect(lector.scan).toHaveBeenCalledWith({ formats: ['QR_CODE'] })
  })

  test('en Android sin el módulo de Google pide instalarlo y avisa', async () => {
    lector.isGoogleBarcodeScannerModuleAvailable.mockResolvedValue({ available: false })
    expect(await escanear()).toEqual({ ok: false, problema: PROBLEMAS.SIN_MODULO })
    expect(lector.installGoogleBarcodeScannerModule).toHaveBeenCalled()
  })

  test('en iOS pide el permiso y, si se niega, lo dice', async () => {
    plataforma.nombre = 'ios'
    expect(await escanear()).toEqual({ ok: false, problema: PROBLEMAS.SIN_PERMISO })
    expect(lector.requestPermissions).toHaveBeenCalled()
    expect(lector.scan).not.toHaveBeenCalled()
    expect(lector.isGoogleBarcodeScannerModuleAvailable).not.toHaveBeenCalled()
  })

  test('en el navegador no hay lector', async () => {
    plataforma.nativa = false
    expect(await escanear()).toEqual({ ok: false, problema: PROBLEMAS.NO_SOPORTADO })
  })
})
