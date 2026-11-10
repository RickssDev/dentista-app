package mx.dentissa.consultorio.ui.escaner

import mx.dentissa.consultorio.data.model.Motivo
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/** CA5 y K2: cada motivo de rechazo tiene su propio texto e icono. */
class MotivoMensajeTest {

    @Test
    fun `los 7 motivos tienen textos distintos`() {
        val textos = Motivo.entries.map { MotivoMensaje.de(it).texto }
        assertEquals(7, textos.size)
        assertEquals(7, textos.toSet().size)
    }

    @Test
    fun `los 7 motivos tienen iconos distintos`() {
        val iconos = Motivo.entries.map { MotivoMensaje.de(it).icono.name }
        assertEquals(7, iconos.toSet().size)
    }

    @Test
    fun `un motivo desconocido tiene un mensaje generico distinto`() {
        val generico = MotivoMensaje.de(null).texto
        assertTrue(Motivo.entries.none { MotivoMensaje.de(it).texto == generico })
    }

    @Test
    fun `cada texto existe en strings xml y no esta vacio`() {
        val strings = File("src/main/res/values/strings.xml").readText()
        Motivo.entries.forEach { motivo ->
            val nombre = "motivo_${motivo.codigo}"
            val valor = Regex("""<string name="$nombre">([^<]+)</string>""").find(strings)?.groupValues?.get(1)
            assertTrue("$nombre falta o está vacío", !valor.isNullOrBlank())
        }
    }
}
