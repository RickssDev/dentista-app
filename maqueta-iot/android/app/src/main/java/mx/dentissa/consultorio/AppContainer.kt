package mx.dentissa.consultorio

import android.content.Context
import mx.dentissa.consultorio.data.repo.AuthRepository
import mx.dentissa.consultorio.data.repo.AuthRepositoryFalso
import mx.dentissa.consultorio.data.repo.IotRepository
import mx.dentissa.consultorio.data.repo.IotRepositoryFalso
import mx.dentissa.consultorio.data.session.AlmacenSesion
import mx.dentissa.consultorio.data.session.SessionStore

/**
 * Inyección manual de dependencias (sin Hilt). `USAR_DATOS_FALSOS` sale de `local.properties`
 * (`datos.falsos`, por defecto `true` en debug). Los repositorios remotos se conectan en T055.
 */
class AppContainer(context: Context, val usarDatosFalsos: Boolean = BuildConfig.USAR_DATOS_FALSOS) {

    val almacenSesion: AlmacenSesion = SessionStore(context.applicationContext)

    // Fase 2: solo hay datos falsos; T055 elige el remoto cuando `usarDatosFalsos` es false
    val authRepository: AuthRepository = AuthRepositoryFalso(almacenSesion)

    val iotRepository: IotRepository = IotRepositoryFalso()
}
