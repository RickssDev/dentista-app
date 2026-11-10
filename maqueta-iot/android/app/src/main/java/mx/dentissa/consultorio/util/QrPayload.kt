package mx.dentissa.consultorio.util

import mx.dentissa.consultorio.data.Constantes

/**
 * Formato del QR de una cita: `consultorio:v1:<token>` (API_IOT.md §4).
 *
 * Solo sirve para mostrar un aviso inmediato ("Este código no parece de una cita") mientras la
 * API responde: la app **siempre** envía a validar lo que lee, para que todo intento quede
 * registrado (CA21, /analyze A1 y A28). La decisión final es de la API.
 */
object QrPayload {
    private val TOKEN = Regex("^[A-Za-z0-9_-]{1,64}$")

    /** Devuelve el token si el texto tiene exactamente el formato, o null. */
    fun parse(texto: String?): String? {
        if (texto == null || !texto.startsWith(Constantes.PREFIJO_QR)) return null
        val token = texto.removePrefix(Constantes.PREFIJO_QR)
        return token.takeIf { TOKEN.matches(it) }
    }

    fun pareceDeCita(texto: String?): Boolean = parse(texto) != null
}
