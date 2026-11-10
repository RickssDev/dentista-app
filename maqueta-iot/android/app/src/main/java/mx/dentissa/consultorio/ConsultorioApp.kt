package mx.dentissa.consultorio

import android.app.Application

/** Clase `Application` de la app: crea el contenedor de dependencias una sola vez. */
class ConsultorioApp : Application() {
    lateinit var contenedor: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        contenedor = AppContainer(this)
    }
}
