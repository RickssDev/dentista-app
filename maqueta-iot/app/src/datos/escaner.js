// Lectura del QR con @capacitor-mlkit/barcode-scanning (ADR 0008): el lector de ML Kit se abre a
// pantalla completa y devuelve el texto. Fuera de Android (navegador) no hay lector: se usa
// "pegar código". El texto leído SIEMPRE se envía a la API, tenga o no el formato (CA21).
import { Capacitor } from '@capacitor/core'
import { BarcodeFormat, BarcodeScanner } from '@capacitor-mlkit/barcode-scanning'

export const PROBLEMAS = Object.freeze({
  NO_SOPORTADO: 'no_soportado', // navegador o dispositivo sin lector
  SIN_PERMISO: 'sin_permiso',
  SIN_MODULO: 'sin_modulo', // falta el módulo de Google Play; se pidió instalarlo
  CANCELADO: 'cancelado',
})

/** ¿Hay lector nativo? En el navegador, `false`. */
export const hayLectorNativo = () => Capacitor.isNativePlatform()

/** Abre el lector y devuelve `{ ok: true, texto }` o `{ ok: false, problema }`. */
export async function escanear() {
  if (!hayLectorNativo()) return { ok: false, problema: PROBLEMAS.NO_SOPORTADO }
  const { supported } = await BarcodeScanner.isSupported()
  if (!supported) return { ok: false, problema: PROBLEMAS.NO_SOPORTADO }

  // En Android, `scan()` usa el lector de Google, que abre su propia cámara y NO necesita el permiso
  // CAMERA de la app (no está declarado en el manifiesto). En iOS el plugin sí lo necesita.
  if (Capacitor.getPlatform() === 'ios') {
    let { camera } = await BarcodeScanner.checkPermissions()
    if (camera !== 'granted' && camera !== 'limited') ({ camera } = await BarcodeScanner.requestPermissions())
    if (camera !== 'granted' && camera !== 'limited') return { ok: false, problema: PROBLEMAS.SIN_PERMISO }
  }

  // El módulo de Google Play solo existe en Android; la primera vez se descarga en segundo plano
  if (Capacitor.getPlatform() === 'android') {
    const { available } = await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable()
    if (!available) {
      BarcodeScanner.installGoogleBarcodeScannerModule().catch(() => {})
      return { ok: false, problema: PROBLEMAS.SIN_MODULO }
    }
  }

  try {
    const { barcodes } = await BarcodeScanner.scan({ formats: [BarcodeFormat.QrCode] })
    const texto = barcodes?.[0]?.rawValue
    return texto ? { ok: true, texto } : { ok: false, problema: PROBLEMAS.CANCELADO }
  } catch {
    return { ok: false, problema: PROBLEMAS.CANCELADO }
  }
}

export const abrirAjustes = () => BarcodeScanner.openSettings().catch(() => {})

export const escanerNativo = { hayLectorNativo, escanear, abrirAjustes }
