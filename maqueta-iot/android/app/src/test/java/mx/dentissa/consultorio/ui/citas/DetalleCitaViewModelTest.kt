package mx.dentissa.consultorio.ui.citas

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import mx.dentissa.consultorio.data.model.Motivo
import mx.dentissa.consultorio.data.model.TipoEvento
import mx.dentissa.consultorio.data.repo.IotRepositoryFalso
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import java.time.LocalDateTime

@OptIn(ExperimentalCoroutinesApi::class)
class DetalleCitaViewModelTest {

    private val despachador = StandardTestDispatcher()
    private var reloj = LocalDateTime.of(2026, 2, 10, 9, 0)
    private val falso = IotRepositoryFalso(ahora = { reloj }, latencia = 0)

    @Before
    fun preparar() = Dispatchers.setMain(despachador)

    @After
    fun limpiar() = Dispatchers.resetMain()

    private fun listo(vm: DetalleCitaViewModel) = (vm.estado.value as DetalleEstado.Listo).recorrido

    @Test
    fun `muestra escaneo, entrada y salida en orden`() = runTest(despachador) {
        reloj = reloj.plusMinutes(2); falso.llamarSiguiente()
        reloj = reloj.plusMinutes(20); falso.finalizar()
        val vm = DetalleCitaViewModel(falso, 1)
        advanceUntilIdle()
        assertEquals(
            listOf(TipoEvento.ESCANEO, TipoEvento.CONSULTORIO_ENTRADA, TipoEvento.CONSULTORIO_SALIDA),
            listo(vm).eventos.map { it.tipo },
        )
    }

    @Test
    fun `incluye los escaneos rechazados con su motivo`() = runTest(despachador) {
        falso.validarQr("consultorio:v1:demo-c004")
        val vm = DetalleCitaViewModel(falso, 4)
        advanceUntilIdle()
        val evento = listo(vm).eventos.single()
        assertEquals(false, evento.aprobado)
        assertEquals(Motivo.CANCELADA, evento.motivo)
    }

    @Test
    fun `una cita sin movimientos tiene el recorrido vacio`() = runTest(despachador) {
        val vm = DetalleCitaViewModel(falso, 3)
        advanceUntilIdle()
        assertTrue(listo(vm).eventos.isEmpty())
        assertEquals("C003", listo(vm).cita.folio)
    }

    @Test
    fun `una cita inexistente muestra error`() = runTest(despachador) {
        val vm = DetalleCitaViewModel(falso, 99)
        advanceUntilIdle()
        assertTrue(vm.estado.value is DetalleEstado.Error)
    }
}
