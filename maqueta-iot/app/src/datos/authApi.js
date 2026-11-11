// Login del personal contra el endpoint existente de Dentissa (POST /auth/login). Un Paciente no
// entra a la app (CA22). Devuelve la sesión; quien llama la guarda (sesion.js).
import { SOLO_PERSONAL } from './constantes'
import { aSesion } from './contrato'

export function crearAuthApi({ api }) {
  return {
    async iniciarSesion(correo, contrasena) {
      const r = await api.pedir('POST', '/auth/login', { correo, contrasena }, { sinSesion: true })
      if (!r.ok) return { ok: false, mensaje: r.mensaje, sesionVencida: false }
      const sesion = aSesion(r.valor)
      if (!sesion) return { ok: false, mensaje: SOLO_PERSONAL, sesionVencida: false }
      return { ok: true, valor: sesion }
    },
  }
}
