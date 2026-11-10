package mx.dentissa.consultorio.data.repo

import kotlinx.coroutines.test.runTest
import mx.dentissa.consultorio.data.model.Etapa
import mx.dentissa.consultorio.data.model.Motivo
import mx.dentissa.consultorio.data.model.TipoRegistro
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDateTime

class IotRepositoryFalsoTest {

    private val momento = LocalDateTime.of(2026, 2, 10, 9, 0)
    private val repo = IotRepositoryFalso(ahora = { momento }, latencia = 0)

    private fun <T> Resultado<T>.valor(): T = (this as Resultado.Exito).valor

    @Test
    fun `tiene las 5 citas del pizarron ordenadas por hora`() = runTest {
        val citas = repo.citasHoy().valor()
        assertEquals(listOf("C001", "C002", "C003", "C004", "C005"), citas.map { it.folio })
        assertEquals("Juan P.", citas.first().paciente)
    }

    @Test
    fun `A1 y A3 ocupados con V1 y V3 encendidos y el consultorio libre`() = runTest {
        val sala = repo.sala().valor()
        val ocupados = sala.asientos.filter { it.ocupado }.map { it.codigo }
        assertEquals(listOf("A1", "A3"), ocupados)
        assertTrue(sala.asientos.first { it.codigo == "A1" }.ventilador!!.encendido)
        assertTrue(sala.asientos.first { it.codigo == "A3" }.ventilador!!.encendido)
        assertNull(sala.asientos.first { it.codigo == "A2" }.ventilador)
        assertNull(sala.enConsulta)
        assertEquals(6, sala.capacidad)
        assertEquals(2, sala.ocupacion)
    }

    @Test
    fun `filtra por etapa`() = runTest {
        val enSala = repo.citasHoy(Etapa.EN_SALA).valor()
        assertEquals(listOf("C001", "C005"), enSala.map { it.folio })
    }

    @Test
    fun `aprueba un QR valido y rechaza los demas con su motivo`() = runTest {
        val ok = repo.validarQr("consultorio:v1:demo-c002").valor()
        assertTrue(ok.aprobado)
        assertEquals("Luis S.", ok.cita!!.paciente)

        assertEquals(Motivo.YA_USADO, repo.validarQr("consultorio:v1:demo-c002").valor().motivo)
        assertEquals(Motivo.CANCELADA, repo.validarQr("consultorio:v1:demo-c004").valor().motivo)
        assertEquals(Motivo.NO_EXISTE, repo.validarQr("consultorio:v1:inventado").valor().motivo)
        val raro = repo.validarQr("https://otra-cosa").valor()
        assertEquals(Motivo.FORMATO_INVALIDO, raro.motivo)
        assertNull(raro.cita)
    }

    @Test
    fun `todo intento queda en el registro de entradas`() = runTest {
        repo.validarQr("cualquier-cosa")
        val entradas = repo.registros(TipoRegistro.ENTRADAS, "2026-02-10").valor().registros
        assertTrue(entradas.any { it.motivo == Motivo.FORMATO_INVALIDO })
    }

    @Test
    fun `llamar al siguiente elige la hora mas temprana y finalizar lo deja atendido`() = runTest {
        val llamado = repo.llamarSiguiente().valor()
        assertEquals("C001", llamado.folio)
        assertEquals(Etapa.EN_CONSULTA, llamado.etapa)
        assertNotNull(repo.sala().valor().enConsulta)

        assertTrue(repo.llamarSiguiente() is Resultado.Fallo)

        val atendido = repo.finalizar().valor()
        assertEquals(Etapa.ATENDIDA, atendido.etapa)
        assertNull(repo.sala().valor().enConsulta)
        assertTrue(repo.finalizar() is Resultado.Fallo)
    }

    @Test
    fun `el recorrido muestra escaneo, entrada y salida`() = runTest {
        repo.llamarSiguiente()
        repo.finalizar()
        val eventos = repo.recorrido(1).valor().eventos
        assertEquals(3, eventos.size)
        assertFalse(repo.recorrido(2).valor().eventos.isNotEmpty())
    }
}
