// Reglas de la app (spec 019): solo tokens (P20), toque mínimo de 48 px (P16), política de contenido
// y sin HTML inyectado (TM17). Lee las fuentes porque jsdom no mide ni aplica CSS.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { createElement as h, Fragment } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { Cargando, ErrorConReintento, Vacio } from '../componentes/Estados'
import TarjetaAccion from '../componentes/TarjetaAccion'

function archivos(dir) {
  return readdirSync(dir).flatMap((n) => {
    const ruta = join(dir, n)
    return statSync(ruta).isDirectory() ? archivos(ruta) : [ruta]
  })
}

const fuentes = archivos('src').filter((r) => /\.(jsx|css)$/.test(r) && !r.endsWith('tokens.css'))

/** Colores o tamaños literales: `#abc`, `rgb(`, `hsl(` o un número con unidad (salvo 0). */
function literales(texto) {
  const sinComentarios = texto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const hallados = []
  for (const m of sinComentarios.matchAll(/#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla)\(|\b[1-9]\d*(?:\.\d+)?(?:px|rem|em|vh|vw)\b/g)) {
    hallados.push(m[0])
  }
  return hallados
}

describe('solo tokens (P20)', () => {
  test('ningún .jsx ni .css fuera de tokens.css tiene colores o tamaños literales', () => {
    const fallos = fuentes.flatMap((r) => literales(readFileSync(r, 'utf8')).map((l) => `${r}: ${l}`))
    expect(fallos).toEqual([])
  })

  test('el detector encuentra literales (control positivo)', () => {
    expect(literales('color: #e94b6a; padding: 12px; color: rgb(1,2,3)')).toEqual(['#e94b6a', '12px', 'rgb('])
    expect(literales('padding: var(--espacio); margin: 0;')).toEqual([])
  })

  test('ningún componente usa estilos en línea', () => {
    const fallos = fuentes.filter((r) => r.endsWith('.jsx') && /\sstyle=\{/.test(readFileSync(r, 'utf8')))
    expect(fallos).toEqual([])
  })
})

describe('toque mínimo (P16)', () => {
  test('tema.css fija 48 px en los controles y nadie más toca min-height', () => {
    const tema = readFileSync('src/estilos/tema.css', 'utf8')
    expect(tema).toMatch(/ion-button,[\s\S]*?min-height:\s*var\(--toque-minimo\)/)
    const otros = fuentes.filter((r) => !r.endsWith('tema.css') && /min-height/.test(readFileSync(r, 'utf8')))
    expect(otros).toEqual([])
  })
})

describe('contenido seguro (TM17)', () => {
  test('index.html declara la política de contenido', () => {
    expect(readFileSync('index.html', 'utf8')).toMatch(/http-equiv="Content-Security-Policy"/)
    expect(readFileSync('vite.config.js', 'utf8')).toMatch(/default-src 'self'/)
  })

  test('ningún componente inserta HTML', () => {
    const fallos = fuentes.filter((r) => readFileSync(r, 'utf8').includes('dangerouslySetInnerHTML'))
    expect(fallos).toEqual([])
  })
})

describe('componentes comunes', () => {
  test('cargando se anuncia y el error permite reintentar', () => {
    const reintentar = vi.fn()
    render(h(Fragment, null, h(Cargando), h(ErrorConReintento, { mensaje: 'Sin conexión', alReintentar: reintentar })))
    expect(screen.getByText('Cargando…')).toBeTruthy()
    expect(screen.getByText('Sin conexión')).toBeTruthy()
    fireEvent.click(screen.getByText('Reintentar'))
    expect(reintentar).toHaveBeenCalledTimes(1)
  })

  test('vacío muestra su texto y la tarjeta responde al toque', () => {
    const pulsar = vi.fn()
    render(h(Fragment, null, h(Vacio, { texto: 'No hay citas para hoy' }), h(TarjetaAccion, { titulo: 'Sala', descripcion: 'Asientos', icono: '', alPulsar: pulsar })))
    expect(screen.getByText('No hay citas para hoy')).toBeTruthy()
    fireEvent.click(screen.getByText('Sala'))
    expect(pulsar).toHaveBeenCalledTimes(1)
  })
})
