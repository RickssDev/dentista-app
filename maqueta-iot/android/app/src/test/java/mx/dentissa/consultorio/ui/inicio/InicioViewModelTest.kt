package mx.dentissa.consultorio.ui.inicio

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import mx.dentissa.consultorio.data.model.Rol
import mx.dentissa.consultorio.data.model.Usuario
import mx.dentissa.consultorio.data.repo.IotRepositoryFalso
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import java.time.LocalDateTime

@OptIn(ExperimentalCoroutinesApi::class)
class InicioViewModelTest {

    private val despachador = StandardTestDispatcher()
    private val repo = IotRepositoryFalso(ahora = { LocalDateTime.of(2026, 2, 10, 9, 0) }, latencia = 0)

    @Before
    fun preparar() = Dispatchers.setMain(despachador)

    @After
    fun limpiar() = Dispatchers.resetMain()

    @Test
    fun `saluda con el nombre y el rol del usuario`() = runTest(despachador) {
        val vm = InicioViewModel(repo, Usuario(2, "Diana", "asistente@demo", Rol.ASISTENTE))
        assertEquals("Diana", vm.usuario.nombre)
        assertEquals(Rol.ASISTENTE, vm.usuario.rol)
    }

    @Test
    fun `resume las citas de hoy sin contar las canceladas`() = runTest(despachador) {
        val vm = InicioViewModel(repo, Usuario(1, "Melissa", "admin@demo", Rol.ADMINISTRADOR))
        assertTrue(vm.estado.value is InicioEstado.Cargando)
        advanceUntilIdle()
        assertEquals(InicioEstado.Listo(ResumenDia(citas = 4, enSala = 2, enConsulta = 0, atendidas = 0)), vm.estado.value)
    }

    @Test
    fun `refleja el turno despues de llamar y finalizar`() = runTest(despachador) {
        repo.llamarSiguiente()
        repo.finalizar()
        repo.llamarSiguiente()
        val vm = InicioViewModel(repo, Usuario(1, "Melissa", "admin@demo", Rol.ADMINISTRADOR))
        advanceUntilIdle()
        assertEquals(ResumenDia(citas = 4, enSala = 0, enConsulta = 1, atendidas = 1), (vm.estado.value as InicioEstado.Listo).resumen)
    }
}
