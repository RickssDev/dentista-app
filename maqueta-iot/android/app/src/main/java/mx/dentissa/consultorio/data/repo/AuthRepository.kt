package mx.dentissa.consultorio.data.repo

import kotlinx.coroutines.flow.Flow
import mx.dentissa.consultorio.data.model.Usuario

/** Sesión del personal: el JWT del login existente y el usuario con su rol. */
data class Sesion(val token: String, val usuario: Usuario)

/** Inicio y cierre de sesión con `POST /api/v1/auth/login` (endpoint existente). */
interface AuthRepository {
    /** Sesión guardada; `null` si no hay o se cerró. */
    val sesion: Flow<Sesion?>

    /**
     * Inicia sesión. Solo Administrador y Asistente; una cuenta de Paciente da
     * `Fallo("Esta app es solo para el personal")` y no se guarda nada (CA22).
     */
    suspend fun iniciarSesion(correo: String, contrasena: String): Resultado<Usuario>

    /** Borra la sesión del dispositivo. */
    suspend fun cerrarSesion()
}
