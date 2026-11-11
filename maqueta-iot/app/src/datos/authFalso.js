// Login falso para la fase 2. Cuentas de prueba (contraseña demo1234): admin@demo (Administrador),
// asistente@demo (Asistente) y paciente@demo (Paciente, rechazada). Mensajes del backend real.
// Devuelve la sesión; quien llama la guarda (sesion.js). Solo existe en desarrollo (TM19).
import { SOLO_PERSONAL } from './constantes'
import { aSesion } from './contrato'

export { SOLO_PERSONAL }
export const CONTRASENA_DEMO = 'demo1234'

const CUENTAS = {
  'admin@demo': { id: 1, nombre_usuario: 'Melissa', rol: 'Administrador' },
  'asistente@demo': { id: 2, nombre_usuario: 'Diana', rol: 'Asistente' },
  'paciente@demo': { id: 3, nombre_usuario: 'Juan', rol: 'Paciente' },
}

export function crearAuthFalso({ latencia = 400 } = {}) {
  return {
    async iniciarSesion(correo, contrasena) {
      if (latencia > 0) await new Promise((r) => setTimeout(r, latencia))
      const clave = String(correo).trim().toLowerCase()
      const cuenta = CUENTAS[clave]
      if (!cuenta || contrasena !== CONTRASENA_DEMO) return { ok: false, mensaje: 'Credenciales inválidas', sesionVencida: false }
      const sesion = aSesion({ token: `token-demo-${cuenta.id}`, user: { ...cuenta, correo: clave } })
      if (!sesion) return { ok: false, mensaje: SOLO_PERSONAL, sesionVencida: false }
      return { ok: true, valor: sesion }
    },
  }
}
