// Sesión del personal con @capacitor/preferences (SharedPreferences en Android, localStorage en el
// navegador). Solo token, id, nombre, correo y rol; nunca la contraseña. Sin respaldo en la nube
// (`allowBackup="false"`).
import { Preferences } from '@capacitor/preferences'
import { rolDe } from './contrato'

const CLAVE = 'sesion'
const oyentes = new Set()
const avisar = (sesion) => oyentes.forEach((f) => f(sesion))

/** Sesión guardada o null (también si está dañada o el rol ya no es del personal). */
export async function leerSesion() {
  const { value } = await Preferences.get({ key: CLAVE })
  if (!value) return null
  try {
    const s = JSON.parse(value)
    return s?.token && rolDe(s?.usuario?.rol) ? s : null
  } catch {
    return null
  }
}

export async function guardarSesion(sesion) {
  const { token, usuario } = sesion
  const limpia = { token, usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol } }
  await Preferences.set({ key: CLAVE, value: JSON.stringify(limpia) })
  avisar(limpia)
}

export async function borrarSesion() {
  await Preferences.remove({ key: CLAVE })
  avisar(null)
}

/** Avisa cada vez que la sesión cambia (entrar, salir o un 401). Devuelve la función para dejar de oír. */
export function alCambiarSesion(funcion) {
  oyentes.add(funcion)
  return () => oyentes.delete(funcion)
}
