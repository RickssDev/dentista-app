package mx.dentissa.consultorio.util

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test

/** CA18: del paciente solo se muestra el nombre y la inicial del apellido. */
class FormatoPacienteTest {

    @Test
    fun `nombre y apellidos quedan en nombre e inicial`() {
        assertEquals("Juan P.", Formato.nombreCorto("Juan Pérez"))
        assertEquals("Juan P.", Formato.nombreCorto("  Juan   Pérez   García "))
        assertEquals("Andrea L.", Formato.nombreCorto("Andrea lópez"))
    }

    @Test
    fun `nunca muestra el apellido completo`() {
        val corto = Formato.nombreCorto("Sandra Martínez Ruiz")
        assertFalse(corto.contains("Martínez"))
        assertFalse(corto.contains("Ruiz"))
    }

    @Test
    fun `respeta lo que ya viene recortado de la API`() {
        assertEquals("Luis S.", Formato.nombreCorto("Luis S."))
        assertEquals("Carlos", Formato.nombreCorto("Carlos"))
        assertEquals("", Formato.nombreCorto("   "))
    }

    @Test
    fun `horas legibles`() {
        assertEquals("9:00", Formato.hora("09:00"))
        assertEquals("14:30", Formato.hora("14:30:00"))
        assertEquals("8:58", Formato.horaDeInstante("2026-11-10T08:58:00-06:00"))
        assertEquals("—", Formato.horaDeInstante("…"))
        assertEquals("—", Formato.horaDeInstante(null))
    }
}
