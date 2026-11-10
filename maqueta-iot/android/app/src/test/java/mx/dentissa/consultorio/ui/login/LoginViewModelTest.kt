package mx.dentissa.consultorio.ui.login

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import mx.dentissa.consultorio.data.model.Rol
import mx.dentissa.consultorio.data.repo.AuthRepositoryFalso
import mx.dentissa.consultorio.data.session.AlmacenSesionEnMemoria
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class LoginViewModelTest {

    private val despachador = StandardTestDispatcher()
    private val almacen = AlmacenSesionEnMemoria()
    private lateinit var vm: LoginViewModel

    @Before
    fun preparar() {
        Dispatchers.setMain(despachador)
        vm = LoginViewModel(AuthRepositoryFalso(almacen, latencia = 10))
    }

    @After
    fun limpiar() = Dispatchers.resetMain()

    @Test
    fun `sin datos no llama al login y pide correo y contrasena`() = runTest(despachador) {
        vm.entrar()
        assertEquals(ErrorLogin.FaltanDatos, vm.estado.value.error)
        assertFalse(vm.estado.value.enviando)
    }

    @Test
    fun `muestra enviando y luego entra con un rol del personal`() = runTest(despachador) {
        vm.cambiarCorreo("asistente@demo")
        vm.cambiarContrasena(AuthRepositoryFalso.CONTRASENA_DEMO)
        vm.entrar()
        assertTrue(vm.estado.value.enviando)
        advanceUntilIdle()
        assertEquals(Rol.ASISTENTE, vm.estado.value.usuario?.rol)
        assertEquals("", vm.estado.value.contrasena)
        assertTrue(almacen.sesion.first() != null)
    }

    @Test
    fun `muestra el message de la API con credenciales invalidas`() = runTest(despachador) {
        vm.cambiarCorreo("admin@demo")
        vm.cambiarContrasena("mala")
        vm.entrar()
        advanceUntilIdle()
        assertEquals(ErrorLogin.DeLaApi("Credenciales inválidas"), vm.estado.value.error)
        assertNull(vm.estado.value.usuario)
    }

    @Test
    fun `un paciente es rechazado y no se guarda la sesion`() = runTest(despachador) {
        vm.cambiarCorreo("paciente@demo")
        vm.cambiarContrasena(AuthRepositoryFalso.CONTRASENA_DEMO)
        vm.entrar()
        advanceUntilIdle()
        assertEquals(ErrorLogin.DeLaApi(AuthRepositoryFalso.SOLO_PERSONAL), vm.estado.value.error)
        assertNull(vm.estado.value.usuario)
        assertNull(almacen.sesion.first())
    }

    @Test
    fun `no envia dos veces mientras espera`() = runTest(despachador) {
        vm.cambiarCorreo("admin@demo")
        vm.cambiarContrasena(AuthRepositoryFalso.CONTRASENA_DEMO)
        vm.entrar()
        vm.entrar()
        advanceUntilIdle()
        assertEquals(Rol.ADMINISTRADOR, vm.estado.value.usuario?.rol)
    }
}
