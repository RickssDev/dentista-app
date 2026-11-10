package mx.dentissa.consultorio.data.repo

import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import mx.dentissa.consultorio.data.model.Rol
import mx.dentissa.consultorio.data.model.Usuario
import mx.dentissa.consultorio.data.session.AlmacenSesion

/**
 * Login falso para la fase 2. Cuentas de prueba (contraseña `demo1234`):
 * `admin@demo` (Administrador), `asistente@demo` (Asistente) y `paciente@demo` (Paciente, rechazada).
 * Los mensajes son los del backend real (`auth.service.js`).
 */
class AuthRepositoryFalso(
    private val almacen: AlmacenSesion,
    private val latencia: Long = 400,
) : AuthRepository {

    private data class Cuenta(val id: Int, val nombre: String, val rol: String)

    private val cuentas = mapOf(
        "admin@demo" to Cuenta(1, "Melissa", "Administrador"),
        "asistente@demo" to Cuenta(2, "Diana", "Asistente"),
        "paciente@demo" to Cuenta(3, "Juan", "Paciente"),
    )

    override val sesion: Flow<Sesion?> = almacen.sesion

    override suspend fun iniciarSesion(correo: String, contrasena: String): Resultado<Usuario> {
        if (latencia > 0) delay(latencia)
        val clave = correo.trim().lowercase()
        val cuenta = cuentas[clave]
        if (cuenta == null || contrasena != CONTRASENA_DEMO) return Resultado.Fallo("Credenciales inválidas")
        val rol = Rol.deTexto(cuenta.rol) ?: return Resultado.Fallo(SOLO_PERSONAL)
        val usuario = Usuario(cuenta.id, cuenta.nombre, clave, rol)
        almacen.guardar(Sesion("token-demo-${cuenta.id}", usuario))
        return Resultado.Exito(usuario)
    }

    override suspend fun cerrarSesion() = almacen.borrar()

    companion object {
        const val CONTRASENA_DEMO = "demo1234"
        const val SOLO_PERSONAL = "Esta app es solo para el personal"
    }
}
