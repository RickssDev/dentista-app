package mx.dentissa.consultorio.util

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class QrPayloadTest {

    private val token43 = "Xy0_-abcdefghijklmnopqrstuvwxyzABCDEFGHIJKL".take(43)

    @Test
    fun `acepta el formato exacto y devuelve el token`() {
        assertEquals(token43, QrPayload.parse("consultorio:v1:$token43"))
        assertEquals("demo-c001", QrPayload.parse("consultorio:v1:demo-c001"))
    }

    @Test
    fun `rechaza otro prefijo u otra version`() {
        assertNull(QrPayload.parse("clinica:v1:$token43"))
        assertNull(QrPayload.parse("consultorio:v2:$token43"))
        assertNull(QrPayload.parse("https://consultorio/v1/$token43"))
    }

    @Test
    fun `rechaza vacio, nulo y token vacio`() {
        assertNull(QrPayload.parse(""))
        assertNull(QrPayload.parse(null))
        assertNull(QrPayload.parse("consultorio:v1:"))
    }

    @Test
    fun `rechaza espacios y caracteres fuera de base64url`() {
        assertNull(QrPayload.parse(" consultorio:v1:$token43"))
        assertNull(QrPayload.parse("consultorio:v1:$token43 "))
        assertNull(QrPayload.parse("consultorio:v1:abc def"))
        assertNull(QrPayload.parse("consultorio:v1:abc/def+="))
    }

    @Test
    fun `rechaza tokens demasiado largos`() {
        assertNull(QrPayload.parse("consultorio:v1:" + "a".repeat(65)))
        assertTrue(QrPayload.pareceDeCita("consultorio:v1:" + "a".repeat(64)))
        assertFalse(QrPayload.pareceDeCita("consultorio:v1:" + "a".repeat(250)))
    }
}
