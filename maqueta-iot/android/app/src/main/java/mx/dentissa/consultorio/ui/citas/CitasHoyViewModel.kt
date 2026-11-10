package mx.dentissa.consultorio.ui.citas

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import mx.dentissa.consultorio.data.model.CitaResumen
import mx.dentissa.consultorio.data.model.Etapa
import mx.dentissa.consultorio.data.repo.IotRepository
import mx.dentissa.consultorio.data.repo.Resultado

data class CitasHoyEstado(
    val filtro: Etapa? = null,
    val cargando: Boolean = true,
    val citas: List<CitaResumen> = emptyList(),
    val error: String? = null,
)

/** Citas de hoy ordenadas por hora, con filtro por etapa (CA25). */
class CitasHoyViewModel(private val iot: IotRepository) : ViewModel() {

    private val _estado = MutableStateFlow(CitasHoyEstado())
    val estado: StateFlow<CitasHoyEstado> = _estado.asStateFlow()
    private var carga: Job? = null

    init {
        cargar()
    }

    fun filtrar(etapa: Etapa?) {
        if (etapa == _estado.value.filtro) return
        _estado.update { it.copy(filtro = etapa) }
        cargar()
    }

    fun cargar() {
        carga?.cancel() // solo cuenta la última petición
        val filtro = _estado.value.filtro
        _estado.update { it.copy(cargando = true, error = null) }
        carga = viewModelScope.launch {
            when (val r = iot.citasHoy(filtro)) {
                is Resultado.Exito -> _estado.update { it.copy(cargando = false, citas = r.valor.sortedBy { c -> c.hora }) }
                is Resultado.Fallo -> _estado.update { it.copy(cargando = false, error = r.mensaje) }
            }
        }
    }
}
