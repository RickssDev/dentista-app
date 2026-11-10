package mx.dentissa.consultorio.ui.theme

import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

/** P16: contraste de los pares que usan las pantallas de la app (WCAG 2.1). */
class ColoresContrasteTest {

    private fun luminancia(argb: Long): Double {
        fun canal(desplazamiento: Int): Double {
            val v = ((argb shr desplazamiento) and 0xFF) / 255.0
            return if (v <= 0.03928) v / 12.92 else ((v + 0.055) / 1.055).pow(2.4)
        }
        return 0.2126 * canal(16) + 0.7152 * canal(8) + 0.0722 * canal(0)
    }

    private fun contraste(a: Long, b: Long): Double {
        val la = luminancia(a)
        val lb = luminancia(b)
        return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)
    }

    @Test
    fun `los pares de texto dan al menos 4_5 a 1`() {
        Tokens.paresDeTexto.forEach { (texto, fondo) ->
            val c = contraste(texto, fondo)
            assertTrue("%08X sobre %08X = %.2f".format(texto, fondo, c), c >= 4.5)
        }
    }

    @Test
    fun `los contornos de controles dan al menos 3 a 1`() {
        Tokens.paresDeContorno.forEach { (borde, fondo) ->
            assertTrue(contraste(borde, fondo) >= 3.0)
        }
    }

    @Test
    fun `el boton principal blanco sobre primary-700 da 5_48 a 1`() {
        val c = contraste(Tokens.COLOR_ON_PRIMARY, Tokens.PRIMARY_700)
        assertTrue("%.2f".format(c), c in 5.47..5.49)
    }

    @Test
    fun `el par prohibido se detecta por debajo de 4_5 (control positivo)`() {
        val (texto, fondo) = Tokens.parProhibido
        assertTrue(contraste(texto, fondo) < 4.5)
        assertTrue(Tokens.parProhibido !in Tokens.paresDeTexto)
    }
}
