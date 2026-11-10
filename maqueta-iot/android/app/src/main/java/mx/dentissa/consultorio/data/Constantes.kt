package mx.dentissa.consultorio.data

/**
 * Constantes de la app según maqueta-iot/docs/API_IOT.md §1 (fuente única del contrato).
 * Este es el único lugar de la app donde se definen.
 */
object Constantes {
    /** Cada cuánto se refrescan Sala, Consultorio y Estado de la maqueta (CA11). */
    const val REFRESCO_APP_MS = 3_000L

    /** Prefijo del texto del QR de una cita (API_IOT.md §4). */
    const val PREFIJO_QR = "consultorio:v1:"
}
