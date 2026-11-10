package mx.dentissa.consultorio.ui.escaner

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import mx.dentissa.consultorio.data.model.Motivo
import mx.dentissa.consultorio.data.model.ResultadoValidacion
import mx.dentissa.consultorio.data.repo.IotRepository
import mx.dentissa.consultorio.data.repo.IotRepositoryFalso
import mx.dentissa.consultorio.data.repo.Resultado
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import java.time.LocalDateTime

@OptIn(ExperimentalCoroutinesApi::class)
class EscanerViewModelTest {

    private val despachador = StandardTestDispatcher()
    private val falso = IotRepositoryFalso(ahora = { LocalDateTime.of(2026, 2, 10, 9, 0) }, latencia = 0)

    /** Cuenta las llamadas a validar para comprobar que no se repiten. */
    private val enviados = mutableListOf<String>()
    private var fallar = false
    private val repo = object : IotRepository by falso {
        override suspend fun validarQr(texto: String): Resultado<ResultadoValidacion> {
            enviados += texto
            return if (fallar) Resultado.Fallo("No se pudo conectar") else falso.validarQr(texto)
        }
    }

    @Before
    fun preparar() = Dispatchers.setMain(despachador)

    @After
    fun limpiar() = Dispatchers.resetMain()

    @Test
    fun `un QR produce una sola validacion aunque la camara lo lea varias veces`() = runTest(despachador) {
        val vm = EscanerViewModel(repo)
        repeat(5) { vm.codigoLeido("consultorio:v1:demo-c002") }
        advanceUntilIdle()
        vm.codigoLeido("consultorio:v1:demo-c003")
        advanceUntilIdle()
        assertEquals(listOf("consultorio:v1:demo-c002"), enviados)
        val listo = vm.estado.value as EscanerEstado.Listo
        assertTrue(listo.resultado.aprobado)
    }

    @Test
    fun `un codigo con formato invalido tambien se envia a validar y queda registrado`() = runTest(despachador) {
        val vm = EscanerViewModel(repo)
        vm.codigoLeido("https://no-es-una-cita")
        assertEquals(EscanerEstado.Validando(noPareceDeCita = true), vm.estado.value)
        advanceUntilIdle()
        assertEquals(listOf("https://no-es-una-cita"), enviados)
        assertEquals(Motivo.FORMATO_INVALIDO, (vm.estado.value as EscanerEstado.Listo).resultado.motivo)
    }

    @Test
    fun `un codigo con formato correcto no muestra el aviso previo`() = runTest(despachador) {
        val vm = EscanerViewModel(repo)
        vm.codigoLeido("consultorio:v1:demo-c004")
        assertEquals(EscanerEstado.Validando(noPareceDeCita = false), vm.estado.value)
        advanceUntilIdle()
        assertEquals(Motivo.CANCELADA, (vm.estado.value as EscanerEstado.Listo).resultado.motivo)
    }

    @Test
    fun `escanear otro reactiva la lectura`() = runTest(despachador) {
        val vm = EscanerViewModel(repo)
        vm.codigoLeido("consultorio:v1:demo-c002")
        advanceUntilIdle()
        vm.escanearOtro()
        assertEquals(EscanerEstado.Escaneando, vm.estado.value)
        vm.codigoLeido("consultorio:v1:demo-c003")
        advanceUntilIdle()
        assertEquals(2, enviados.size)
    }

    @Test
    fun `un error de red no reintenta solo y se puede reintentar a mano`() = runTest(despachador) {
        fallar = true
        val vm = EscanerViewModel(repo)
        vm.codigoLeido("consultorio:v1:demo-c003")
        advanceUntilIdle()
        assertEquals(EscanerEstado.Error("No se pudo conectar"), vm.estado.value)
        assertEquals(1, enviados.size)
        fallar = false
        vm.reintentar()
        advanceUntilIdle()
        assertEquals(2, enviados.size)
        assertTrue((vm.estado.value as EscanerEstado.Listo).resultado.aprobado)
    }
}
