package mx.dentissa.consultorio.data.session

import android.content.Context
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.map
import mx.dentissa.consultorio.data.model.Rol
import mx.dentissa.consultorio.data.model.Usuario
import mx.dentissa.consultorio.data.repo.Sesion

/** Dónde se guarda la sesión. La app usa DataStore; las pruebas, la versión en memoria. */
interface AlmacenSesion {
    val sesion: Flow<Sesion?>
    suspend fun guardar(sesion: Sesion)
    suspend fun borrar()
}

private val Context.dataStoreSesion by preferencesDataStore(name = "sesion")

/**
 * Sesión en DataStore, dentro del espacio privado de la app (sin respaldo en la nube:
 * `allowBackup="false"`). Solo token, id, nombre, correo y rol; nunca la contraseña.
 */
class SessionStore(private val context: Context) : AlmacenSesion {

    private object Claves {
        val TOKEN = stringPreferencesKey("token")
        val ID = intPreferencesKey("id")
        val NOMBRE = stringPreferencesKey("nombre")
        val CORREO = stringPreferencesKey("correo")
        val ROL = stringPreferencesKey("rol")
    }

    override val sesion: Flow<Sesion?> = context.dataStoreSesion.data.map { it.aSesion() }

    override suspend fun guardar(sesion: Sesion) {
        context.dataStoreSesion.edit {
            it[Claves.TOKEN] = sesion.token
            it[Claves.ID] = sesion.usuario.id
            it[Claves.NOMBRE] = sesion.usuario.nombre
            it[Claves.CORREO] = sesion.usuario.correo
            it[Claves.ROL] = sesion.usuario.rol.texto
        }
    }

    override suspend fun borrar() {
        context.dataStoreSesion.edit { it.clear() }
    }

    private fun Preferences.aSesion(): Sesion? {
        val token = this[Claves.TOKEN] ?: return null
        val rol = Rol.deTexto(this[Claves.ROL]) ?: return null
        val usuario = Usuario(this[Claves.ID] ?: return null, this[Claves.NOMBRE].orEmpty(), this[Claves.CORREO].orEmpty(), rol)
        return Sesion(token, usuario)
    }
}

/** Sesión en memoria (pruebas y vistas previas). */
class AlmacenSesionEnMemoria(inicial: Sesion? = null) : AlmacenSesion {
    private val estado = MutableStateFlow(inicial)
    override val sesion: Flow<Sesion?> = estado
    override suspend fun guardar(sesion: Sesion) { estado.value = sesion }
    override suspend fun borrar() { estado.value = null }
}
