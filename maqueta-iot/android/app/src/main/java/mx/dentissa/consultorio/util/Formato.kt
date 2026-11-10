package mx.dentissa.consultorio.util

import java.time.OffsetDateTime
import java.time.format.DateTimeParseException

/** Formatos de texto de la app. Privacidad (CA18): del paciente solo nombre + inicial del apellido. */
object Formato {

    /**
     * "Juan Pérez García" → "Juan P."; "Juan" → "Juan". Si ya viene recortado por la API
     * ("Juan P."), se deja igual. Nunca devuelve un apellido completo.
     */
    fun nombreCorto(nombreCompleto: String): String {
        val partes = nombreCompleto.trim().split(Regex("\\s+")).filter { it.isNotEmpty() }
        if (partes.isEmpty()) return ""
        if (partes.size == 1) return partes[0]
        val inicial = partes[1].first().uppercaseChar()
        return "${partes[0]} $inicial."
    }

    /** "09:00" → "9:00"; "14:30:00" → "14:30". */
    fun hora(hora: String): String {
        val (h, m) = hora.split(":").let { (it.getOrNull(0) ?: "0") to (it.getOrNull(1) ?: "00") }
        return "${h.toIntOrNull() ?: 0}:${m.padStart(2, '0')}"
    }

    /** Instante ISO con desfase ("2026-11-10T08:58:00-06:00") → "8:58"; si no se entiende, "—". */
    fun horaDeInstante(instante: String?): String {
        if (instante == null) return "—"
        return try {
            val t = OffsetDateTime.parse(instante)
            "${t.hour}:${t.minute.toString().padStart(2, '0')}"
        } catch (e: DateTimeParseException) {
            "—"
        }
    }
}
