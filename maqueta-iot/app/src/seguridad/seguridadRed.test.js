// TM13 y TM18 (spec 019): el build release nunca permite HTTP en claro ni respaldo en la nube, y
// Capacitor solo escribe logs en debug. Lee los archivos fuente: Vitest corre en maqueta-iot/app.
import { readFileSync, existsSync } from 'node:fs'
import { describe, expect, test } from 'vitest'

const leer = (ruta) => readFileSync(ruta, 'utf8')
const principal = leer('android/app/src/main/AndroidManifest.xml')

describe('seguridad de red de la app Android', () => {
  test('el manifiesto principal prohíbe HTTP en claro', () => {
    expect(principal).toContain('android:usesCleartextTraffic="false"')
    expect(principal).not.toContain('android:usesCleartextTraffic="true"')
    expect(principal).not.toContain('networkSecurityConfig')
  })

  test('la sesión no se respalda en la nube', () => {
    expect(principal).toContain('android:allowBackup="false"')
  })

  test('solo el build debug permite HTTP en claro', () => {
    expect(existsSync('android/app/src/main/res/xml/network_security_config.xml')).toBe(false)
    expect(existsSync('android/app/src/release')).toBe(false)
    expect(leer('android/app/src/debug/AndroidManifest.xml')).toContain('@xml/network_security_config')
    expect(leer('android/app/src/debug/res/xml/network_security_config.xml')).toContain('cleartextTrafficPermitted="true"')
  })

  test('Capacitor limita sus logs nativos a debug y usa peticiones nativas', () => {
    const config = JSON.parse(leer('capacitor.config.json'))
    expect(config.loggingBehavior).toBe('debug')
    expect(config.plugins?.CapacitorHttp?.enabled).toBe(true)
  })
})
