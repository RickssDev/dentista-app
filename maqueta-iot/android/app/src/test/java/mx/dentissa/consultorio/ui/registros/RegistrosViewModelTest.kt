package mx.dentissa.consultorio.ui.registros

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import mx.dentissa.consultorio.data.model.PaginaRegistros
import mx.dentissa.consultorio.data.model.Registro
import mx.dentissa.consultorio.data.model.TipoRegistro
import mx.dentissa.consultorio.data.repo.IotRepository
import mx.dentissa.consultorio.data.repo.IotRepositoryFalso
import mx.dentissa.consultorio.data.repo.Resultado
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import java.time.LocalDate
import java.time.LocalDateTime

@OptIn(ExperimentalCoroutinesApi::class)
class RegistrosViewModelTest {

    private val despachador = StandardTestDispatcher()
    private val hoy = LocalDate.of(2026, 2, 10)
    private val falso = IotRepositoryFalso(ahora = { LocalDateTime.of(2026, 2, 10, 9, 0) }, latencia = 0)

    @Before
    fun preparar() = Dispatchers.setMain(despachador)

    @After
    fun limpiar() = Dispatchers.resetMain()

    @Test
    fun `cada pestana muestra sus registros del dia`() = runTest(despachador) {
        falso.llamarSiguiente()
        val vm = RegistrosViewModel(falso, hoy)
        advanceUntilIdle()
        assertEquals(TipoRegistro.ENTRADAS, vm.estado.value.tipo)
        assertTrue(vm.estado.value.registros.all { it.aprobado != null })

        vm.elegirTipo(TipoRegistro.ASIENTOS)
        advanceUntilIdle()
        assertTrue(vm.estado.value.registros.isNotEmpty())
        assertTrue(vm.estado.value.registros.all { it.asiento != null })

        vm.elegirTipo(TipoRegistro.VENTILADORES)
        advanceUntilIdle()
        assertTrue(vm.estado.value.registros.all { it.ventilador != null })

        vm.elegirTipo(TipoRegistro.CONSULTORIO)
        advanceUntilIdle()
        assertEquals("entrada", vm.estado.value.registros.single().tipo)
    }

    @Test
    fun `otro dia sin registros queda vacio y no se avanza mas alla de hoy`() = runTest(despachador) {
        val vm = RegistrosViewModel(falso, hoy)
        advanceUntilIdle()
        assertFalse(vm.estado.value.puedeAvanzarDia)
        vm.diaSiguiente()
        assertEquals(hoy, vm.estado.value.fecha)

        vm.diaAnterior()
        advanceUntilIdle()
        assertEquals(hoy.minusDays(1), vm.estado.value.fecha)
        assertTrue(vm.estado.value.registros.isEmpty())
        assertTrue(vm.estado.value.puedeAvanzarDia)
    }

    @Test
    fun `cargar mas pide la pagina siguiente y acumula`() = runTest(despachador) {
        val paginas = mutableListOf<Int>()
        val paginado = object : IotRepository by falso {
            override suspend fun registros(tipo: TipoRegistro, fecha: String, pagina: Int): Resultado<PaginaRegistros> {
                paginas += pagina
                return Resultado.Exito(PaginaRegistros(pagina, 25, List(if (pagina == 1) 20 else 5) { Registro("2026-02-10T08:00:00-06:00") }))
            }
        }
        val vm = RegistrosViewModel(paginado, hoy)
        advanceUntilIdle()
        assertTrue(vm.estado.value.hayMas)
        vm.cargarMas()
        advanceUntilIdle()
        assertEquals(listOf(1, 2), paginas)
        assertEquals(25, vm.estado.value.registros.size)
        assertFalse(vm.estado.value.hayMas)
    }

    @Test
    fun `un error se muestra y se puede reintentar`() = runTest(despachador) {
        var falla = true
        val inestable = object : IotRepository by falso {
            override suspend fun registros(tipo: TipoRegistro, fecha: String, pagina: Int): Resultado<PaginaRegistros> =
                if (falla) Resultado.Fallo("No tienes permisos para esta acción") else falso.registros(tipo, fecha, pagina)
        }
        val vm = RegistrosViewModel(inestable, hoy)
        advanceUntilIdle()
        assertEquals("No tienes permisos para esta acción", vm.estado.value.error)
        falla = false
        vm.reintentar()
        advanceUntilIdle()
        assertEquals(null, vm.estado.value.error)
    }
}
