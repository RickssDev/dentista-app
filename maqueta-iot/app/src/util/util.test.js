import { describe, expect, test } from 'vitest'
import { diaLegible, hora, horaDeInstante, nombreCorto } from './formato'
import { parsearQr, pareceDeCita } from './qr'

const token43 = 'Xy0_-abcdefghijklmnopqrstuvwxyzABCDEFGHIJKL'.slice(0, 43)

describe('QR de la cita (CA21)', () => {
  test('acepta el formato exacto y devuelve el token', () => {
    expect(parsearQr(`consultorio:v1:${token43}`)).toBe(token43)
    expect(parsearQr('consultorio:v1:demo-c001')).toBe('demo-c001')
  })

  test('rechaza otro prefijo u otra versión', () => {
    expect(parsearQr(`clinica:v1:${token43}`)).toBeNull()
    expect(parsearQr(`consultorio:v2:${token43}`)).toBeNull()
    expect(parsearQr(`https://consultorio/v1/${token43}`)).toBeNull()
  })

  test('rechaza vacío, nulo y token vacío', () => {
    expect(parsearQr('')).toBeNull()
    expect(parsearQr(null)).toBeNull()
    expect(parsearQr('consultorio:v1:')).toBeNull()
  })

  test('rechaza espacios y caracteres fuera de base64url', () => {
    expect(parsearQr(` consultorio:v1:${token43}`)).toBeNull()
    expect(parsearQr(`consultorio:v1:${token43} `)).toBeNull()
    expect(parsearQr('consultorio:v1:abc def')).toBeNull()
    expect(parsearQr('consultorio:v1:abc/def+=')).toBeNull()
  })

  test('rechaza tokens demasiado largos', () => {
    expect(pareceDeCita('consultorio:v1:' + 'a'.repeat(64))).toBe(true)
    expect(pareceDeCita('consultorio:v1:' + 'a'.repeat(65))).toBe(false)
  })
})

describe('formato del paciente (CA18)', () => {
  test('nombre y apellidos quedan en nombre e inicial', () => {
    expect(nombreCorto('Juan Pérez')).toBe('Juan P.')
    expect(nombreCorto('  Juan   Pérez   García ')).toBe('Juan P.')
    expect(nombreCorto('Andrea lópez')).toBe('Andrea L.')
  })

  test('nunca muestra el apellido completo', () => {
    const corto = nombreCorto('Sandra Martínez Ruiz')
    expect(corto).not.toContain('Martínez')
    expect(corto).not.toContain('Ruiz')
  })

  test('respeta lo que ya viene recortado de la API', () => {
    expect(nombreCorto('Luis S.')).toBe('Luis S.')
    expect(nombreCorto('Carlos')).toBe('Carlos')
    expect(nombreCorto('   ')).toBe('')
  })

  test('horas y días legibles', () => {
    expect(hora('09:00')).toBe('9:00')
    expect(hora('14:30:00')).toBe('14:30')
    expect(horaDeInstante('2026-11-10T08:58:00-06:00')).toBe('8:58')
    expect(horaDeInstante('…')).toBe('—')
    expect(horaDeInstante(null)).toBe('—')
    expect(diaLegible('2026-02-10')).toBe('martes, 10 de febrero')
  })
})
