// P20 y P16 (spec 019): los colores de la app son los de docs/design/system.md y sus pares de texto
// cumplen el contraste de design.md. Vitest corre en maqueta-iot/app.
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'

const sistema = readFileSync('../../docs/design/system.md', 'utf8')
const tokens = readFileSync('src/estilos/tokens.css', 'utf8')
const tema = readFileSync('src/estilos/tema.css', 'utf8')

const escapar = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Valor de un token en system.md: fila de la tabla Color o variante de marca en prosa. */
function enSistema(token) {
  const fila = new RegExp('\\|\\s*`' + escapar(token) + '`\\s*\\|\\s*`(#[0-9a-fA-F]{6})`').exec(sistema)
  if (fila) return fila[1].toLowerCase()
  const prosa = new RegExp('`' + escapar(token) + '\\s+(#[0-9a-fA-F]{6})`').exec(sistema)
  return prosa ? prosa[1].toLowerCase() : null
}

/** Colores declarados en tokens.css (`--nombre: #rrggbb;`). */
const colores = Object.fromEntries(
  [...tokens.matchAll(/(--[a-z0-9-]+):\s*(#[0-9a-fA-F]{6});/g)].map((m) => [m[1], m[2].toLowerCase()]),
)

function luminancia(hex) {
  const canal = (i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5)
}
const contraste = (a, b) => {
  const [x, y] = [luminancia(colores[a]), luminancia(colores[b])]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

// Pares de design.md
const PARES_TEXTO = [
  ['--color-on-primary', '--primary-700'],
  ['--color-text', '--color-bg'],
  ['--color-text', '--color-surface'],
  ['--color-text', '--primary-100'],
  ['--color-text', '--primary-50'],
  ['--color-text-muted', '--color-bg'],
  ['--color-text-muted', '--color-surface'],
  ['--color-danger', '--color-bg'],
  ['--color-success', '--color-bg'],
]
const PARES_CONTORNO = [
  ['--color-text-muted', '--color-bg'],
  ['--color-focus', '--color-bg'],
]

describe('tokens del sistema de diseño', () => {
  test('cada color de tokens.css existe en system.md con el mismo valor', () => {
    expect(Object.keys(colores).length).toBeGreaterThanOrEqual(13)
    for (const [token, valor] of Object.entries(colores)) {
      expect(enSistema(token), token).toBe(valor)
    }
  })

  test('el lector de system.md detecta un valor distinto (control positivo)', () => {
    expect(enSistema('--color-bg')).not.toBe('#123456')
    expect(enSistema('--no-existe')).toBeNull()
  })

  test('los pares de texto dan al menos 4.5:1', () => {
    for (const [texto, fondo] of PARES_TEXTO) {
      expect(contraste(texto, fondo), `${texto} sobre ${fondo}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  test('los contornos de controles dan al menos 3:1', () => {
    for (const [borde, fondo] of PARES_CONTORNO) expect(contraste(borde, fondo)).toBeGreaterThanOrEqual(3)
  })

  test('el botón principal da 5.48:1 y el par prohibido se detecta', () => {
    expect(contraste('--color-on-primary', '--primary-700')).toBeCloseTo(5.48, 1)
    expect(contraste('--color-text-muted', '--primary-100')).toBeLessThan(4.5)
  })
})

describe('tema de Ionic', () => {
  test('conecta Ionic con los tokens', () => {
    expect(tema).toMatch(/--ion-color-primary:\s*var\(--primary-700\)/)
    expect(tema).toMatch(/--ion-color-primary-contrast:\s*var\(--color-on-primary\)/)
    expect(tema).toMatch(/--ion-background-color:\s*var\(--color-bg\)/)
    expect(tema).toMatch(/--ion-text-color:\s*var\(--color-text\)/)
    expect(tema).toMatch(/--ion-font-family:\s*var\(--font-sans\)/)
  })

  test('fija el toque mínimo de 48 px en los controles', () => {
    expect(tokens).toMatch(/--toque-minimo:\s*48px/)
    expect(tema).toMatch(/ion-button[\s\S]*?min-height:\s*var\(--toque-minimo\)/)
  })
})
