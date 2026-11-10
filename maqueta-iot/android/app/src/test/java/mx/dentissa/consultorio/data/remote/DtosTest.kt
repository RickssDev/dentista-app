package mx.dentissa.consultorio.data.remote

import kotlinx.serialization.builtins.ListSerializer
import mx.dentissa.consultorio.data.model.Etapa
import mx.dentissa.consultorio.data.model.Motivo
import mx.dentissa.consultorio.data.model.Rol
import mx.dentissa.consultorio.data.model.TipoEvento
import mx.dentissa.consultorio.data.remote.dto.CitaCortaDto
import mx.dentissa.consultorio.data.remote.dto.CitaDto
import mx.dentissa.consultorio.data.remote.dto.LoginPayload
import mx.dentissa.consultorio.data.remote.dto.PaginaRegistrosDto
import mx.dentissa.consultorio.data.remote.dto.QrCitaDto
import mx.dentissa.consultorio.data.remote.dto.RecorridoDto
import mx.dentissa.consultorio.data.remote.dto.SalaDto
import mx.dentissa.consultorio.data.remote.dto.ValidacionDto
import mx.dentissa.consultorio.data.remote.dto.aModelo
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/** Los DTOs de la app leen los ejemplos JSON del contrato (maqueta-iot/docs/API_IOT.md). */
class DtosTest {

    // Los tests JVM corren en maqueta-iot/android/app
    private val bloques: List<String> = Regex("```json\\s*\\n(.*?)```", RegexOption.DOT_MATCHES_ALL)
        .findAll(File("../../docs/API_IOT.md").readText())
        .map { it.groupValues[1].trim() }
        .toList()

    private fun bloqueCon(clave: String) = bloques.first { it.contains(clave) }

    @Test
    fun `el contrato tiene ejemplos JSON`() {
        assertTrue(bloques.size >= 9)
    }

    @Test
    fun `objeto cita completo`() {
        val cita = JsonApi.decodeFromString(CitaDto.serializer(), bloqueCon("\"entradaConsultorio\"")).aModelo()
        assertEquals("C001", cita.folio)
        assertEquals(Etapa.EN_CONSULTA, cita.etapa)
        assertNull(cita.salidaConsultorio)
    }

    @Test
    fun `qr del paciente`() {
        val r = JsonApi.decodeFromString(ApiResponse.serializer(QrCitaDto.serializer()), bloqueCon("\"qr\": \"consultorio:v1:"))
        assertTrue(r.payload!!.qr.startsWith("consultorio:v1:"))
    }

    @Test
    fun `validacion rechazada con motivo`() {
        val v = JsonApi.decodeFromString(ApiResponse.serializer(ValidacionDto.serializer()), bloqueCon("\"aprobado\""))
            .payload!!.aModelo()
        assertFalse(v.aprobado)
        assertEquals(Motivo.FUERA_DE_VENTANA, v.motivo)
        assertEquals("Sandra M.", v.cita!!.paciente)
    }

    @Test
    fun `citas de hoy`() {
        val lista = JsonApi.decodeFromString(
            ApiResponse.serializer(ListSerializer(CitaCortaDto.serializer())),
            bloqueCon("\"etapa\": \"en_sala\" } ]"),
        ).payload!!
        assertEquals(Etapa.EN_SALA, lista.first().aModelo().etapa)
    }

    @Test
    fun `recorrido de la cita`() {
        val r = JsonApi.decodeFromString(ApiResponse.serializer(RecorridoDto.serializer()), bloqueCon("\"tipo\": \"escaneo\""))
            .payload!!.aModelo()
        assertEquals(3, r.eventos.size)
        assertEquals(TipoEvento.ESCANEO, r.eventos.first().tipo)
        assertEquals(true, r.eventos.first().aprobado)
    }

    @Test
    fun `sala con asientos, espera y dispositivo`() {
        val s = JsonApi.decodeFromString(ApiResponse.serializer(SalaDto.serializer()), bloqueCon("\"capacidad\""))
            .payload!!.aModelo()
        assertEquals(6, s.capacidad)
        assertEquals("V1", s.asientos.first().ventilador!!.codigo)
        assertNull(s.asientos[1].ventilador)
        assertNull(s.enConsulta)
        assertTrue(s.dispositivo.enLinea)
    }

    @Test
    fun `pagina de registros`() {
        val p = JsonApi.decodeFromString(ApiResponse.serializer(PaginaRegistrosDto.serializer()), bloqueCon("\"registros\""))
            .payload!!.aModelo()
        assertEquals(1, p.pagina)
        assertEquals(true, p.registros.first().aprobado)
    }

    @Test
    fun `login con user en snake_case y rol del personal`() {
        val json = """{"success":true,"message":"Login exitoso","payload":{"token":"t","user":{"id":7,"nombre_usuario":"Ana","correo":"a@b.c","rol":"Asistente","imagen":null},"tienePerfilPaciente":null}}"""
        val u = JsonApi.decodeFromString(ApiResponse.serializer(LoginPayload.serializer()), json).payload!!.user.aModelo()
        assertEquals("Ana", u!!.nombre)
        assertEquals(Rol.ASISTENTE, u.rol)
    }

    @Test
    fun `un paciente no es usuario de la app`() {
        val json = """{"token":"t","user":{"id":9,"nombre_usuario":"Luis","correo":"l@b.c","rol":"Paciente"}}"""
        assertNull(JsonApi.decodeFromString(LoginPayload.serializer(), json).user.aModelo())
    }

    @Test
    fun `error de la API`() {
        val e = JsonApi.decodeFromString(ApiError.serializer(), bloques.first().lines()[1])
        assertEquals("Texto en español", e.message)
    }
}
