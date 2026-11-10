package mx.dentissa.consultorio.ui.sala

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
import mx.dentissa.consultorio.data.model.Asiento
import mx.dentissa.consultorio.data.model.EstadoDispositivo
import mx.dentissa.consultorio.data.model.Sala
import mx.dentissa.consultorio.data.model.Ventilador
import mx.dentissa.consultorio.data.repo.IotRepository
import mx.dentissa.consultorio.data.repo.IotRepositoryFalso
import mx.dentissa.consultorio.data.repo.Resultado
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import java.time.LocalDateTime

@OptIn(ExperimentalCoroutinesApi::class)
class SalaViewModelTest {

    private val despachador = StandardTestDispatcher()
    private val falso = IotRepositoryFalso(ahora = { LocalDateTime.of(2026, 2, 10, 9, 0) }, latencia = 0)
    private var consultas = 0
    private var respuesta: (() -> Resultado<Sala>)? = null
    private val repo = object : IotRepository by falso {
        override suspend fun sala(): Resultado<Sala> {
            consultas++
            return respuesta?.invoke() ?: falso.sala()
        }
    }

    @Before
    fun preparar() = Dispatchers.setMain(despachador)

    @After
    fun limpiar() = Dispatchers.resetMain()

    @Test
    fun `refresca cada REFRESCO_APP_MS mientras se observa y se detiene al dejar de observar`() = runTest(despachador) {
        val vm = SalaViewModel(repo)
        val observador = backgroundScope.launch { vm.estado.collect {} }
        runCurrent()
        assertEquals(1, consultas)
        assertFalse(vm.estado.value.cargando)

        advanceTimeBy(Constantes.REFRESCO_APP_MS)
        runCurrent()
        assertEquals(2, consultas)

        observador.cancel()
        advanceTimeBy(Constantes.REFRESCO_APP_MS * 10)
        runCurrent()
        assertTrue("dejó de consultar tras WhileSubscribed", consultas <= 4)
        val tras = consultas
        advanceTimeBy(Constantes.REFRESCO_APP_MS * 10)
        assertEquals(tras, consultas)
    }

    @Test
    fun `la cuadricula sigue el pizarron y el ventilador solo aparece donde existe`() = runTest(despachador) {
        val sala = (falso.sala() as Resultado.Exito).valor
        val filas = cuadricula(sala)
        assertEquals(listOf("A4", "A5", "A6"), filas[0].map { it?.codigo })
        assertEquals(listOf("A1", "A2", "A3"), filas[1].map { it?.codigo })
        assertEquals("V1", filas[1][0]!!.ventilador!!.codigo)
        assertNull(filas[1][1]!!.ventilador)
    }

    @Test
    fun `los asientos deshabilitados se conservan para mostrar Sin sensor`() = runTest(despachador) {
        val sala = Sala(
            "C1", 4, 0,
            listOf(Asiento("A1", true, false, Ventilador("V1", false)), Asiento("A5", false, false, null)),
            emptyList(), null, EstadoDispositivo(true, null, 0),
        )
        val filas = cuadricula(sala)
        assertFalse(filas[0][1]!!.habilitado)
        assertNull(filas[0][0]) // A4 no viene en la respuesta: hueco en la cuadrícula
    }

    @Test
    fun `sin conexion de la maqueta conserva la hora del ultimo latido`() = runTest(despachador) {
        respuesta = {
            Resultado.Exito(
                Sala("C1", 6, 0, emptyList(), emptyList(), null, EstadoDispositivo(false, "2026-02-10T08:57:00-06:00", 2)),
            )
        }
        val vm = SalaViewModel(repo)
        backgroundScope.launch { vm.estado.collect {} }
        runCurrent()
        val dispositivo = vm.estado.value.sala!!.dispositivo
        assertFalse(dispositivo.enLinea)
        assertEquals("2026-02-10T08:57:00-06:00", dispositivo.ultimoLatido)
    }

    @Test
    fun `un fallo con datos previos los conserva y avisa`() = runTest(despachador) {
        val vm = SalaViewModel(repo)
        backgroundScope.launch { vm.estado.collect {} }
        runCurrent()
        respuesta = { Resultado.Fallo("Sin conexión") }
        advanceTimeBy(Constantes.REFRESCO_APP_MS)
        runCurrent()
        assertTrue(vm.estado.value.desactualizada)
        assertEquals("C1", vm.estado.value.sala!!.consultorio)
    }

    @Test
    fun `un fallo sin datos muestra el error`() = runTest(despachador) {
        respuesta = { Resultado.Fallo("Sin conexión") }
        val vm = SalaViewModel(repo)
        backgroundScope.launch { vm.estado.collect {} }
        runCurrent()
        assertEquals("Sin conexión", vm.estado.value.error)
        assertNull(vm.estado.value.sala)
    }
}
