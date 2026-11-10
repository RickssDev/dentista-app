package mx.dentissa.consultorio.ui.menu

import mx.dentissa.consultorio.data.model.Rol
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** CA22 y TM3: el menú depende del rol; Registros solo para el Administrador. */
class MenuPorRolTest {

    @Test
    fun `el administrador ve las 7 opciones en el orden del diseno`() {
        assertEquals(
            listOf(
                Destino.INICIO, Destino.CITAS, Destino.ESCANEAR, Destino.SALA,
                Destino.CONSULTORIO, Destino.REGISTROS, Destino.MAQUETA,
            ),
            Destino.opcionesPara(Rol.ADMINISTRADOR),
        )
    }

    @Test
    fun `el asistente ve 6 opciones sin registros`() {
        val opciones = Destino.opcionesPara(Rol.ASISTENTE)
        assertEquals(6, opciones.size)
        assertFalse(Destino.REGISTROS in opciones)
        assertFalse(Destino.REGISTROS.permitidoPara(Rol.ASISTENTE))
        assertTrue(Destino.REGISTROS.permitidoPara(Rol.ADMINISTRADOR))
    }

    @Test
    fun `las rutas son unicas y se pueden leer de vuelta`() {
        assertEquals(Destino.entries.size, Destino.entries.map { it.ruta }.toSet().size)
        Destino.entries.forEach { assertEquals(it, Destino.deRuta(it.ruta)) }
        assertNull(Destino.deRuta("desconocida"))
    }

    @Test
    fun `un paciente no tiene rol en la app`() {
        assertNull(Rol.deTexto("Paciente"))
    }
}
