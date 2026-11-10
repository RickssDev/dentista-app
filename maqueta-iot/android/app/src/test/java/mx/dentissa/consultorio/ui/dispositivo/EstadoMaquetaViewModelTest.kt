package mx.dentissa.consultorio.ui.dispositivo

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceTimeBy
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import mx.dentissa.consultorio.data.Constantes
import mx.dentissa.consultorio.data.model.EstadoDispositivo
import mx.dentissa.consultorio.data.model.Sala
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
class EstadoMaquetaViewModelTest {

    private val despachador = StandardTestDispatcher()
    private val falso = IotRepositoryFalso(ahora = { LocalDateTime.of(2026, 2, 10, 9, 0) }, latencia = 0)
    private var dispositivo = EstadoDispositivo(true, "2026-02-10T08:59:48-06:00", 0)
    private var fallar = false
    private val repo = object : IotRepository by falso {
        override suspend fun sala(): Resultado<Sala> =
            if (fallar) Resultado.Fallo("Sin conexión")
            else Resultado.Exito((falso.sala() as Resultado.Exito).valor.copy(dispositivo = dispositivo))
    }

    @Before
    fun preparar() = Dispatchers.setMain(despachador)

    @After
    fun limpiar() = Dispatchers.resetMain()

    @Test
    fun `en linea con la hora del ultimo latido y las ordenes pendientes`() = runTest(despachador) {
        val vm = EstadoMaquetaViewModel(repo)
        backgroundScope.launch { vm.estado.collect {} }
        runCurrent()
        assertEquals(EstadoMaquetaUi.Listo(dispositivo), vm.estado.value)
    }

    @Test
    fun `pasa a sin conexion en el siguiente refresco`() = runTest(despachador) {
        val vm = EstadoMaquetaViewModel(repo)
        backgroundScope.launch { vm.estado.collect {} }
        runCurrent()
        dispositivo = EstadoDispositivo(false, "2026-02-10T08:57:00-06:00", 2)
        advanceTimeBy(Constantes.REFRESCO_APP_MS)
        runCurrent()
        val listo = vm.estado.value as EstadoMaquetaUi.Listo
        assertEquals(false, listo.dispositivo.enLinea)
        assertEquals("2026-02-10T08:57:00-06:00", listo.dispositivo.ultimoLatido)
        assertEquals(2, listo.dispositivo.comandosPendientes)
    }

    @Test
    fun `un error de la API se muestra`() = runTest(despachador) {
        fallar = true
        val vm = EstadoMaquetaViewModel(repo)
        backgroundScope.launch { vm.estado.collect {} }
        runCurrent()
        assertTrue(vm.estado.value is EstadoMaquetaUi.Error)
    }
}
