package mx.dentissa.consultorio.ui.dispositivo

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import mx.dentissa.consultorio.data.Constantes
import mx.dentissa.consultorio.data.model.EstadoDispositivo
import mx.dentissa.consultorio.data.repo.IotRepository
import mx.dentissa.consultorio.data.repo.Resultado

sealed interface EstadoMaquetaUi {
    data object Cargando : EstadoMaquetaUi
    data class Listo(val dispositivo: EstadoDispositivo) : EstadoMaquetaUi
    data class Error(val mensaje: String) : EstadoMaquetaUi
}

/**
 * Conexión de la maqueta: en línea o sin conexión (la API decide con `SIN_SENAL_S`), hora del
 * último latido y órdenes pendientes (CA12). Se refresca solo mientras la pantalla está visible.
 */
@OptIn(ExperimentalCoroutinesApi::class)
class EstadoMaquetaViewModel(
    private val iot: IotRepository,
    private val intervaloMs: Long = Constantes.REFRESCO_APP_MS,
) : ViewModel() {

    private val refrescos = MutableStateFlow(0)

    val estado: StateFlow<EstadoMaquetaUi> = refrescos
        .flatMapLatest {
            flow {
                while (true) {
                    emit(
                        when (val r = iot.sala()) {
                            is Resultado.Exito -> EstadoMaquetaUi.Listo(r.valor.dispositivo)
                            is Resultado.Fallo -> EstadoMaquetaUi.Error(r.mensaje)
                        },
                    )
                    delay(intervaloMs)
                }
            }
        }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), EstadoMaquetaUi.Cargando)

    fun refrescar() = refrescos.update { it + 1 }
}
