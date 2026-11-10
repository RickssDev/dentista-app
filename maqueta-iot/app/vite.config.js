import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Política de contenido (TM17, spec 019). `connect-src` solo permite la API de `VITE_API_URL`.
 * En desarrollo, el plugin de React inyecta un script en línea y Vite usa WebSocket para recargar:
 * solo ahí se relaja `script-src` y se añade `ws:`.
 */
function politicaDeContenido(modo, apiUrl) {
  const origenApi = new URL(apiUrl).origin
  const desarrollo = modo === 'serve'
  return [
    "default-src 'self'",
    desarrollo ? "script-src 'self' 'unsafe-inline'" : "script-src 'self'",
    // Ionic inyecta estilos en línea en sus componentes
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    // ionicons lee sus SVG como `data:`
    `connect-src 'self' data: ${origenApi}${desarrollo ? ' ws:' : ''}`,
    "object-src 'none'",
    "base-uri 'self'",
  ].join('; ')
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const apiUrl = env.VITE_API_URL || 'http://localhost:3000/api/v1'
  return {
    plugins: [
      react(),
      {
        name: 'politica-de-contenido',
        transformIndexHtml: (html) => html.replace('%POLITICA_DE_CONTENIDO%', politicaDeContenido(command, apiUrl)),
      },
    ],
    test: {
      environment: 'jsdom',
      globals: true,
      passWithNoTests: true,
    },
  }
})
