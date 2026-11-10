package mx.dentissa.consultorio.ui.login

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import mx.dentissa.consultorio.data.model.Usuario
import mx.dentissa.consultorio.data.repo.AuthRepository
import mx.dentissa.consultorio.data.repo.Resultado

/** Error que muestra el login: uno local (faltan datos) o el `message` de la API. */
sealed interface ErrorLogin {
    data object FaltanDatos : ErrorLogin
    data class DeLaApi(val mensaje: String) : ErrorLogin
}

data class LoginEstado(
    val correo: String = "",
    val contrasena: String = "",
    val enviando: Boolean = false,
    val error: ErrorLogin? = null,
    /** Usuario que entró; la navegación reacciona a este campo. */
    val usuario: Usuario? = null,
)

class LoginViewModel(private val auth: AuthRepository) : ViewModel() {

    private val _estado = MutableStateFlow(LoginEstado())
    val estado: StateFlow<LoginEstado> = _estado.asStateFlow()

    fun cambiarCorreo(valor: String) = _estado.update { it.copy(correo = valor, error = null) }

    fun cambiarContrasena(valor: String) = _estado.update { it.copy(contrasena = valor, error = null) }

    fun entrar() {
        val actual = _estado.value
        if (actual.enviando) return // sin doble envío
        if (actual.correo.isBlank() || actual.contrasena.isBlank()) {
            _estado.update { it.copy(error = ErrorLogin.FaltanDatos) }
            return
        }
        _estado.update { it.copy(enviando = true, error = null) }
        viewModelScope.launch {
            when (val r = auth.iniciarSesion(actual.correo.trim(), actual.contrasena)) {
                is Resultado.Exito -> _estado.update { it.copy(enviando = false, contrasena = "", usuario = r.valor) }
                is Resultado.Fallo -> _estado.update { it.copy(enviando = false, error = ErrorLogin.DeLaApi(r.mensaje)) }
            }
        }
    }
}
