package mx.dentissa.consultorio.ui.citas

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import mx.dentissa.consultorio.data.model.Recorrido
import mx.dentissa.consultorio.data.repo.IotRepository
import mx.dentissa.consultorio.data.repo.Resultado

sealed interface DetalleEstado {
    data object Cargando : DetalleEstado
    data class Listo(val recorrido: Recorrido) : DetalleEstado
    data class Error(val mensaje: String) : DetalleEstado
}

/** Detalle de una cita con su recorrido: escaneos, entrada y salida del consultorio (CA26). */
class DetalleCitaViewModel(private val iot: IotRepository, private val idCita: Int) : ViewModel() {

    private val _estado = MutableStateFlow<DetalleEstado>(DetalleEstado.Cargando)
    val estado: StateFlow<DetalleEstado> = _estado.asStateFlow()

    init {
        cargar()
    }

    fun cargar() {
        _estado.value = DetalleEstado.Cargando
        viewModelScope.launch {
            _estado.value = when (val r = iot.recorrido(idCita)) {
                is Resultado.Exito -> DetalleEstado.Listo(r.valor.copy(eventos = r.valor.eventos.sortedBy { it.en }))
                is Resultado.Fallo -> DetalleEstado.Error(r.mensaje)
            }
        }
    }
}
