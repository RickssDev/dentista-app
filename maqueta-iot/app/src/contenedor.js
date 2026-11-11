// Contenedor de la app (spec 019, T055): elige de dónde salen los datos y el login.
// - Desarrollo con VITE_USAR_DATOS_FALSOS distinto de "false": datos y login de demostración.
// - Desarrollo con VITE_USAR_DATOS_FALSOS=false y cualquier build de producción: la API de
//   VITE_API_URL. TM19: los módulos falsos solo se importan dentro de la rama
//   `import.meta.env.DEV`, que Vite reemplaza por `false` al construir, así que el build los elimina.
import { crearApi } from './datos/api'
import { crearAuthApi } from './datos/authApi'
import { crearRepositorioApi } from './datos/repositorioApi'
import { borrarSesion, leerSesion } from './datos/sesion'

export async function crearContenedor({
  usarFalsos = import.meta.env.VITE_USAR_DATOS_FALSOS !== 'false',
  produccion = import.meta.env.PROD,
  base = import.meta.env.VITE_API_URL,
  fetchFn,
} = {}) {
  if (import.meta.env.DEV && usarFalsos && !produccion) {
    const [{ crearRepositorioFalso }, { crearAuthFalso }] = await Promise.all([
      import('./datos/repositorioFalso'),
      import('./datos/authFalso'),
    ])
    return { repo: crearRepositorioFalso(), auth: crearAuthFalso(), mostrarAyudaDemo: true }
  }

  const api = crearApi({ base, obtenerToken: async () => (await leerSesion())?.token ?? null, ...(fetchFn ? { fetchFn } : {}) })
  return {
    repo: crearRepositorioApi({ api, alVencerSesion: borrarSesion }),
    auth: crearAuthApi({ api }),
    mostrarAyudaDemo: false,
  }
}
