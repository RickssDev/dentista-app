package mx.dentissa.consultorio.ui.sala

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
import mx.dentissa.consultorio.data.model.Asiento
import mx.dentissa.consultorio.data.model.Sala
import mx.dentissa.consultorio.data.repo.IotRepository
import mx.dentissa.consultorio.data.repo.Resultado

data class SalaEstado(
    val cargando: Boolean = true,
    val sala: Sala? = null,
    val error: String? = null,
    /** Falló el último refresco pero hay datos anteriores: se muestran con un aviso. */
    val desactualizada: Boolean = false,
)

/** Orden de la cuadrícula como el pizarrón: A4–A6 arriba y A1–A3 abajo (design.md). */
val FILAS_SALA = listOf(listOf("A4", "A5", "A6"), listOf("A1", "A2", "A3"))

/** Asientos de la sala en el orden de la cuadrícula; un código que falte queda como null. */
fun cuadricula(sala: Sala): List<List<Asiento?>> =
    FILAS_SALA.map { fila -> fila.map { codigo -> sala.asientos.firstOrNull { it.codigo == codigo } } }

/**
 * Estado de la sala con refresco cada `REFRESCO_APP_MS` (CA11). Solo consulta mientras alguien la
 * observa: `WhileSubscribed` detiene el bucle cuando la pantalla deja de estar visible.
 */
@OptIn(ExperimentalCoroutinesApi::class)
class SalaViewModel(
    private val iot: IotRepository,
    private val intervaloMs: Long = Constantes.REFRESCO_APP_MS,
) : ViewModel() {

    private val refrescos = MutableStateFlow(0)

    val estado: StateFlow<SalaEstado> = refrescos
        .flatMapLatest { sondeo() }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), SalaEstado())

    /** Refresca ya (p. ej. al pulsar "Reintentar") y reinicia el intervalo. */
    fun refrescar() = refrescos.update { it + 1 }

    private fun sondeo() = flow {
        var ultima: Sala? = estado.value.sala
        while (true) {
            when (val r = iot.sala()) {
                is Resultado.Exito -> {
                    ultima = r.valor
                    emit(SalaEstado(cargando = false, sala = r.valor))
                }
                is Resultado.Fallo -> emit(
                    if (ultima == null) SalaEstado(cargando = false, error = r.mensaje)
                    else SalaEstado(cargando = false, sala = ultima, desactualizada = true),
                )
            }
            delay(intervaloMs)
        }
    }
}
