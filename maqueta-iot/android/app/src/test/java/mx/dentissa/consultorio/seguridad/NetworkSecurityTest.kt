package mx.dentissa.consultorio.seguridad

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/**
 * TM13 (spec 019): el build release nunca permite HTTP en claro; solo el debug, para la red local.
 * Lee los manifiestos fuente (los tests JVM corren con el módulo `app` como directorio de trabajo).
 */
class NetworkSecurityTest {

    private val principal = File("src/main/AndroidManifest.xml").readText()
    private val debug = File("src/debug/AndroidManifest.xml")
    private val configDebug = File("src/debug/res/xml/network_security_config.xml")

    @Test
    fun `el manifiesto principal prohibe HTTP en claro`() {
        assertTrue(principal.contains("""android:usesCleartextTraffic="false""""))
        assertFalse(principal.contains("""android:usesCleartextTraffic="true""""))
    }

    @Test
    fun `el manifiesto principal no define una configuracion de red permisiva`() {
        assertFalse(principal.contains("networkSecurityConfig"))
        assertFalse(File("src/main/res/xml/network_security_config.xml").exists())
        assertFalse(File("src/release").exists())
    }

    @Test
    fun `solo el build debug permite HTTP en claro`() {
        assertTrue(debug.exists())
        assertTrue(configDebug.readText().contains("""cleartextTrafficPermitted="true""""))
    }

    @Test
    fun `la sesion no se respalda en la nube`() {
        assertTrue(principal.contains("""android:allowBackup="false""""))
    }
}
