package mx.dentissa.consultorio.ui.citas

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import mx.dentissa.consultorio.data.model.CitaResumen
import mx.dentissa.consultorio.data.model.Etapa
import mx.dentissa.consultorio.data.repo.IotRepository
import mx.dentissa.consultorio.data.repo.IotRepositoryFalso
import mx.dentissa.consultorio.data.repo.Resultado
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import java.time.LocalDateTime

@OptIn(ExperimentalCoroutinesApi::class)
class CitasHoyViewModelTest {

    private val despachador = StandardTestDispatcher()
    private val falso = IotRepositoryFalso(ahora = { LocalDateTime.of(2026, 2, 10, 9, 0) }, latencia = 0)

    @Before
    fun preparar() = Dispatchers.setMain(despachador)

    @After
    fun limpiar() = Dispatchers.resetMain()

    @Test
    fun `lista las citas de hoy ordenadas por hora`() = runTest(despachador) {
        val vm = CitasHoyViewModel(falso)
        advanceUntilIdle()
        val estado = vm.estado.value
        assertFalse(estado.cargando)
        assertEquals(listOf("09:00", "09:30", "10:00", "10:30", "11:00"), estado.citas.map { it.hora })
    }

    @Test
    fun `filtra por etapa`() = runTest(despachador) {
        val vm = CitasHoyViewModel(falso)
        advanceUntilIdle()
        vm.filtrar(Etapa.EN_SALA)
        advanceUntilIdle()
        assertEquals(Etapa.EN_SALA, vm.estado.value.filtro)
        assertTrue(vm.estado.value.citas.all { it.etapa == Etapa.EN_SALA })
        assertEquals(2, vm.estado.value.citas.size)
    }

    @Test
    fun `un dia sin citas queda vacio sin error`() = runTest(despachador) {
        val vacio = object : IotRepository by falso {
            override suspend fun citasHoy(etapa: Etapa?): Resultado<List<CitaResumen>> = Resultado.Exito(emptyList())
        }
        val vm = CitasHoyViewModel(vacio)
        advanceUntilIdle()
        assertTrue(vm.estado.value.citas.isEmpty())
        assertEquals(null, vm.estado.value.error)
    }

    @Test
    fun `muestra el error y permite reintentar`() = runTest(despachador) {
        var falla = true
        val inestable = object : IotRepository by falso {
            override suspend fun citasHoy(etapa: Etapa?): Resultado<List<CitaResumen>> =
                if (falla) Resultado.Fallo("Sin conexión") else falso.citasHoy(etapa)
        }
        val vm = CitasHoyViewModel(inestable)
        advanceUntilIdle()
        assertEquals("Sin conexión", vm.estado.value.error)
        falla = false
        vm.cargar()
        advanceUntilIdle()
        assertEquals(null, vm.estado.value.error)
        assertEquals(5, vm.estado.value.citas.size)
    }
}
