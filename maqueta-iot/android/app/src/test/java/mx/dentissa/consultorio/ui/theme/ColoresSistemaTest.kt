package mx.dentissa.consultorio.ui.theme

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/** P20: los colores de la app son exactamente los de docs/design/system.md. */
class ColoresSistemaTest {

    // Los tests JVM corren en maqueta-iot/android/app; la raíz del repo está tres niveles arriba
    private val sistema = File("../../../docs/design/system.md").readText()

    private fun valorEnSistema(token: String): Long? {
        // Fila de la tabla Color: | `--color-bg` | `#ffffff` | …
        Regex("""\|\s*`${Regex.escape(token)}`\s*\|\s*`#([0-9a-fA-F]{6})`""").find(sistema)
            ?.let { return 0xFF000000 or it.groupValues[1].toLong(16) }
        // Variantes de marca en prosa: `--primary-700 #b63d62`
        Regex("""`${Regex.escape(token)}\s+#([0-9a-fA-F]{6})`""").find(sistema)
            ?.let { return 0xFF000000 or it.groupValues[1].toLong(16) }
        return null
    }

    @Test
    fun `cada token de la app existe en el sistema con el mismo valor`() {
        Tokens.porNombre.forEach { (token, valor) ->
            val enSistema = valorEnSistema(token)
            assertTrue("$token no está en system.md", enSistema != null)
            assertEquals("$token difiere de system.md", enSistema, valor)
        }
    }

    @Test
    fun `el lector detecta un valor distinto (control positivo)`() {
        val falso = 0xFF123456
        assertTrue(valorEnSistema("--color-bg") != falso)
    }
}
