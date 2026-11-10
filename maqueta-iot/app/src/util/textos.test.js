import { describe, expect, test } from 'vitest'
import { ETAPAS, MOTIVOS } from '../datos/constantes'
import { mensajeMotivo, textoEtapa } from './textos'

describe('textos de motivos (CA5, K2)', () => {
  test('los 7 motivos tienen textos e iconos distintos', () => {
    const mensajes = MOTIVOS.map(mensajeMotivo)
    expect(new Set(mensajes.map((m) => m.texto)).size).toBe(7)
    expect(new Set(mensajes.map((m) => m.icono)).size).toBe(7)
    mensajes.forEach((m) => expect(m.texto.length).toBeGreaterThan(5))
  })

  test('un motivo desconocido tiene un mensaje genérico distinto', () => {
    const generico = mensajeMotivo('otro')
    expect(MOTIVOS.map(mensajeMotivo).some((m) => m.texto === generico.texto)).toBe(false)
    expect(mensajeMotivo(null)).toEqual(generico)
  })
})

describe('textos de etapas', () => {
  test('las 5 etapas tienen textos e iconos distintos', () => {
    const textos = ETAPAS.map(textoEtapa)
    expect(new Set(textos.map((t) => t.texto)).size).toBe(5)
    expect(new Set(textos.map((t) => t.icono)).size).toBe(5)
  })

  test('una etapa desconocida se muestra como programada', () => {
    expect(textoEtapa(null).texto).toBe('Programada')
  })
})
