package mx.dentissa.consultorio.ui.consultorio

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import mx.dentissa.consultorio.data.model.Cita
import mx.dentissa.consultorio.data.model.Etapa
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
class ConsultorioViewModelTest {

    private val despachador = StandardTestDispatcher()
    private val falso = IotRepositoryFalso(ahora = { LocalDateTime.of(2026, 2, 10, 9, 0) }, latencia = 0)
    private var llamadas = 0
    private var finalizaciones = 0
    private val repo = object : IotRepository by falso {
        override suspend fun llamarSiguiente(): Resultado<Cita> { llamadas++; return falso.llamarSiguiente() }
        override suspend fun finalizar(): Resultado<Cita> { finalizaciones++; return falso.finalizar() }
    }

    @Before
    fun preparar() = Dispatchers.setMain(despachador)

    @After
    fun limpiar() = Dispatchers.resetMain()

    private fun TestScope.observar(vm: ConsultorioViewModel) {
        backgroundScope.launch { vm.estado.collect {} }
        runCurrent()
    }

    @Test
    fun `con el consultorio libre y gente en sala se puede llamar y muestra al siguiente`() = runTest(despachador) {
        val vm = ConsultorioViewModel(repo)
        observar(vm)
        val e = vm.estado.value
        assertNull(e.enConsulta)
        assertEquals("C001", e.siguiente!!.folio)
        assertTrue(e.puedeLlamar)
        assertNull(e.motivoNoLlamar)
    }

    @Test
    fun `llamar envia una sola vez y avisa a quien pasa`() = runTest(despachador) {
        val vm = ConsultorioViewModel(repo)
        observar(vm)
        vm.llamarSiguiente()
        vm.llamarSiguiente()
        runCurrent()
        assertEquals(1, llamadas)
        assertEquals(AvisoConsultorio.Llamado("Juan P."), vm.estado.value.aviso)
        assertEquals(Etapa.EN_CONSULTA, vm.estado.value.enConsulta!!.etapa)
    }

    @Test
    fun `con alguien en consulta el boton queda deshabilitado con su motivo`() = runTest(despachador) {
        falso.llamarSiguiente()
        val vm = ConsultorioViewModel(repo)
        observar(vm)
        assertFalse(vm.estado.value.puedeLlamar)
        assertEquals(MotivoNoLlamar.HAY_PACIENTE, vm.estado.value.motivoNoLlamar)
        vm.llamarSiguiente()
        runCurrent()
        assertEquals(0, llamadas)
    }

    @Test
    fun `con la sala vacia el boton queda deshabilitado con su motivo`() = runTest(despachador) {
        repeat(2) { falso.llamarSiguiente(); falso.finalizar() }
        val vm = ConsultorioViewModel(repo)
        observar(vm)
        assertEquals(MotivoNoLlamar.SALA_VACIA, vm.estado.value.motivoNoLlamar)
        assertFalse(vm.estado.value.puedeLlamar)
    }

    @Test
    fun `finalizar pide confirmacion, registra la salida y avisa del expediente pendiente`() = runTest(despachador) {
        falso.llamarSiguiente()
        val vm = ConsultorioViewModel(repo)
        observar(vm)
        vm.pedirFinalizar()
        runCurrent()
        assertTrue(vm.estado.value.pedirConfirmacion)
        assertEquals(0, finalizaciones)

        vm.confirmarFinalizar()
        vm.confirmarFinalizar()
        runCurrent()
        assertEquals(1, finalizaciones)
        assertEquals(AvisoConsultorio.Finalizado, vm.estado.value.aviso)
        assertNull(vm.estado.value.enConsulta)
        assertFalse(vm.estado.value.pedirConfirmacion)
    }

    @Test
    fun `cancelar la confirmacion no finaliza`() = runTest(despachador) {
        falso.llamarSiguiente()
        val vm = ConsultorioViewModel(repo)
        observar(vm)
        vm.pedirFinalizar()
        vm.cancelarFinalizar()
        runCurrent()
        assertFalse(vm.estado.value.pedirConfirmacion)
        assertEquals(0, finalizaciones)
        assertEquals(Etapa.EN_CONSULTA, vm.estado.value.enConsulta!!.etapa)
    }
}
