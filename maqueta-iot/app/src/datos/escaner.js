// Lectura del QR con vista de cámara propia (decisión del usuario, 2026-11-10): `startScan()` de
// @capacitor-mlkit/barcode-scanning dibuja la cámara DETRÁS del WebView y la app pone su propia
// interfaz encima (marco y ayuda). Descifra con ML Kit empaquetado en la app: sin la pantalla ni el
// módulo de Google Play. Fuera de Android/iOS (navegador) no hay cámara: se usa "pegar código".
// El texto leído SIEMPRE se envía a la API, tenga o no el formato (CA21).
import { Capacitor } from '@capacitor/core'
import { BarcodeFormat, BarcodeScanner } from '@capacitor-mlkit/barcode-scanning'

export const PROBLEMAS = Object.freeze({
  NO_SOPORTADO: 'no_soportado', // navegador o dispositivo sin cámara
  SIN_PERMISO: 'sin_permiso',
})

/** Clase del <body> que oculta la app y deja ver la cámara (ver tema.css). */
export const CLASE_CAMARA = 'barcode-scanner-active'

let oyente = null

/** ¿Hay cámara nativa? En el navegador, `false`. */
export const hayLectorNativo = () => Capacitor.isNativePlatform()

/**
 * Enciende la cámara y llama a `alLeer(texto)` con el PRIMER código leído (luego la apaga sola).
 * Devuelve `{ ok: true }` o `{ ok: false, problema }`.
 */
export async function iniciarCamara(alLeer) {
  if (!hayLectorNativo()) return { ok: false, problema: PROBLEMAS.NO_SOPORTADO }
  const { supported } = await BarcodeScanner.isSupported()
  if (!supported) return { ok: false, problema: PROBLEMAS.NO_SOPORTADO }

  let { camera } = await BarcodeScanner.checkPermissions()
  if (camera !== 'granted' && camera !== 'limited') ({ camera } = await BarcodeScanner.requestPermissions())
  if (camera !== 'granted' && camera !== 'limited') return { ok: false, problema: PROBLEMAS.SIN_PERMISO }

  document.body.classList.add(CLASE_CAMARA)
  let leido = false
  oyente = await BarcodeScanner.addListener('barcodeScanned', async ({ barcode }) => {
    if (leido || !barcode?.rawValue) return // una lectura = una validación
    leido = true
    await detenerCamara()
    alLeer(barcode.rawValue)
  })
  await BarcodeScanner.startScan({ formats: [BarcodeFormat.QrCode] })
  return { ok: true }
}

/** Apaga la cámara y vuelve a mostrar la app (también al salir de la página). */
export async function detenerCamara() {
  document.body.classList.remove(CLASE_CAMARA)
  if (oyente) {
    await oyente.remove().catch(() => {})
    oyente = null
  }
  if (hayLectorNativo()) await BarcodeScanner.stopScan().catch(() => {})
}

export const abrirAjustes = () => BarcodeScanner.openSettings().catch(() => {})

export const escanerNativo = { hayLectorNativo, iniciarCamara, detenerCamara, abrirAjustes }
