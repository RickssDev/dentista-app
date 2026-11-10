package mx.dentissa.consultorio.ui.escaner

import mx.dentissa.consultorio.R
import mx.dentissa.consultorio.data.model.CitaResumen
import mx.dentissa.consultorio.data.model.Motivo
import mx.dentissa.consultorio.data.model.ResultadoValidacion
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** CA3, CA5, CA6, CA18 y K2: lo que muestra la tarjeta de resultado. */
class ResultadoEstadoTest {

    private val cita = CitaResumen(2, "C002", "Luis S.", "09:30")

    @Test
    fun `aprobado muestra el titulo, la cita y la puerta 1`() {
        val p = presentacion(EscanerEstado.Listo(ResultadoValidacion(true, null, cita)))!!
        assertEquals(TipoResultado.APROBADO, p.tipo)
        assertEquals(R.string.resultado_aprobado, p.titulo)
        assertTrue(p.mostrarPuerta)
        assertEquals("Luis S.", p.cita!!.paciente)
        assertNull(p.detalle)
    }

    @Test
    fun `rechazado muestra el motivo con su texto e icono y no abre la puerta`() {
        Motivo.entries.forEach { motivo ->
            val p = presentacion(EscanerEstado.Listo(ResultadoValidacion(false, motivo, null)))!!
            assertEquals(TipoResultado.RECHAZADO, p.tipo)
            assertEquals(R.string.resultado_rechazado, p.titulo)
            assertEquals(MotivoMensaje.de(motivo).texto, p.detalle)
            assertEquals(MotivoMensaje.de(motivo).icono, p.icono)
            assertFalse(p.mostrarPuerta)
        }
    }

    @Test
    fun `sala llena tiene su propio mensaje`() {
        val p = presentacion(EscanerEstado.Listo(ResultadoValidacion(false, Motivo.SALA_LLENA, cita)))!!
        assertEquals(R.string.motivo_sala_llena, p.detalle)
    }

    @Test
    fun `error de red ofrece el mensaje y no muestra cita`() {
        val p = presentacion(EscanerEstado.Error("No se pudo conectar"))!!
        assertEquals(TipoResultado.ERROR, p.tipo)
        assertEquals("No se pudo conectar", p.mensajeError)
        assertNull(p.cita)
        assertFalse(p.mostrarPuerta)
    }

    @Test
    fun `mientras escanea o valida no hay tarjeta`() {
        assertNull(presentacion(EscanerEstado.Escaneando))
        assertNull(presentacion(EscanerEstado.Validando(false)))
    }
}
