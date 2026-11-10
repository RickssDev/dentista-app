package mx.dentissa.consultorio.ui.theme

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/**
 * P16: todo control táctil de las pantallas declara `heightIn(min = Dimens.toqueMinimo)` (o
 * `sizeIn`/`defaultMinSize` con ese valor). Lee las fuentes de `ui/` porque la app no tiene
 * pruebas instrumentadas.
 */
class TamanoTactilTest {

    private val controles = listOf(
        "Button(", "OutlinedButton(", "TextButton(", "IconButton(", "FilledTonalButton(",
        "FloatingActionButton(", "ExtendedFloatingActionButton(", "NavigationDrawerItem(",
        "FilterChip(", ".clickable", "Tab(",
    )

    /** Devuelve los controles cuyo bloque (hasta el cierre de su paréntesis) no usa el mínimo. */
    fun infracciones(fuente: String): List<String> {
        val encontrados = mutableListOf<String>()
        for (control in controles) {
            var i = fuente.indexOf(control)
            while (i >= 0) {
                val antes = if (i > 0) fuente[i - 1] else ' '
                // Evita contar `IconButton(` dentro de `FilledIconButton(` o nombres más largos
                val esPalabra = control.startsWith(".") || !antes.isLetterOrDigit()
                if (esPalabra) {
                    val bloque = bloqueDesde(fuente, i)
                    if (!bloque.contains("toqueMinimo")) encontrados += "$control en ${linea(fuente, i)}"
                }
                i = fuente.indexOf(control, i + control.length)
            }
        }
        return encontrados
    }

    private fun bloqueDesde(fuente: String, inicio: Int): String {
        // Desde el control, toma hasta cerrar su primer paréntesis (incluye el Modifier y el contenido)
        val abre = fuente.indexOf('(', inicio)
        if (abre < 0) return fuente.substring(inicio)
        var nivel = 0
        for (j in abre until fuente.length) {
            when (fuente[j]) {
                '(' -> nivel++
                ')' -> { nivel--; if (nivel == 0) return fuente.substring(inicio, minOf(fuente.length, j + 200)) }
            }
        }
        return fuente.substring(inicio)
    }

    private fun linea(fuente: String, indice: Int) = fuente.substring(0, indice).count { it == '\n' } + 1

    @Test
    fun `el toque minimo es de al menos 48 dp`() {
        assertTrue(Dimens.toqueMinimo.value >= 48f)
    }

    @Test
    fun `cada control tactil de ui usa el toque minimo`() {
        val ui = File("src/main/java/mx/dentissa/consultorio/ui")
        val fallos = ui.walkTopDown()
            .filter { it.isFile && it.extension == "kt" && it.parentFile.name != "theme" }
            .flatMap { archivo -> infracciones(archivo.readText()).map { "${archivo.name}: $it" } }
            .toList()
        assertEquals(emptyList<String>(), fallos)
    }

    @Test
    fun `detecta un boton sin el minimo (control positivo)`() {
        val malo = """Button(onClick = {}, modifier = Modifier.fillMaxWidth()) { Text("Entrar") }"""
        val bueno = """Button(onClick = {}, modifier = Modifier.heightIn(min = Dimens.toqueMinimo)) { Text("Entrar") }"""
        assertEquals(1, infracciones(malo).size)
        assertEquals(0, infracciones(bueno).size)
    }
}
