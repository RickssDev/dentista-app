package mx.dentissa.consultorio.ui.consultorio

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import mx.dentissa.consultorio.data.Constantes
import mx.dentissa.consultorio.data.model.Cita
import mx.dentissa.consultorio.data.model.CitaResumen
import mx.dentissa.consultorio.data.model.Sala
import mx.dentissa.consultorio.data.repo.IotRepository
import mx.dentissa.consultorio.data.repo.Resultado

/** Por qué no se puede llamar al siguiente (CA14); la pantalla lo explica. */
enum class MotivoNoLlamar { HAY_PACIENTE, SALA_VACIA }

sealed interface AvisoConsultorio {
    data class Llamado(val paciente: String) : AvisoConsultorio
    /** "Salida registrada. La cita se completa cuando la doctora capture el expediente" (CA15). */
    data object Finalizado : AvisoConsultorio
    data class Fallo(val mensaje: String) : AvisoConsultorio
}

data class ConsultorioEstado(
    val cargando: Boolean = true,
    val consultorio: String = "C1",
    val enConsulta: Cita? = null,
    val siguiente: CitaResumen? = null,
    val error: String? = null,
    val enviando: Boolean = false,
    val pedirConfirmacion: Boolean = false,
    val aviso: AvisoConsultorio? = null,
) {
    val motivoNoLlamar: MotivoNoLlamar?
        get() = when {
            enConsulta != null -> MotivoNoLlamar.HAY_PACIENTE
            siguiente == null -> MotivoNoLlamar.SALA_VACIA
            else -> null
        }
    val puedeLlamar get() = !cargando && !enviando && motivoNoLlamar == null
    val puedeFinalizar get() = !cargando && !enviando && enConsulta != null
}

private data class Interaccion(
    val enviando: Boolean = false,
    val pedirConfirmacion: Boolean = false,
    val aviso: AvisoConsultorio? = null,
)

/** Turno del consultorio (CA13–CA15). La regla de quién sigue la decide la API; aquí solo se muestra. */
@OptIn(ExperimentalCoroutinesApi::class)
class ConsultorioViewModel(
    private val iot: IotRepository,
    private val intervaloMs: Long = Constantes.REFRESCO_APP_MS,
) : ViewModel() {

    private val refrescos = MutableStateFlow(0)
    private val interaccion = MutableStateFlow(Interaccion())

    private val sala = refrescos.flatMapLatest {
        flow {
            while (true) {
                emit(iot.sala())
                delay(intervaloMs)
            }
        }
    }

    val estado: StateFlow<ConsultorioEstado> = combine(sala, interaccion) { r, i ->
        val base = when (r) {
            is Resultado.Exito -> desdeSala(r.valor)
            is Resultado.Fallo -> ConsultorioEstado(cargando = false, error = r.mensaje)
        }
        base.copy(enviando = i.enviando, pedirConfirmacion = i.pedirConfirmacion, aviso = i.aviso)
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), ConsultorioEstado())

    fun refrescar() = refrescos.update { it + 1 }

    fun llamarSiguiente() {
        // La bandera se lee directo: el estado combinado se actualiza después (sin doble envío)
        if (interaccion.value.enviando || !estado.value.puedeLlamar) return
        interaccion.update { it.copy(enviando = true, aviso = null) }
        viewModelScope.launch {
            val aviso = when (val r = iot.llamarSiguiente()) {
                is Resultado.Exito -> AvisoConsultorio.Llamado(r.valor.paciente)
                is Resultado.Fallo -> AvisoConsultorio.Fallo(r.mensaje)
            }
            interaccion.update { it.copy(enviando = false, aviso = aviso) }
            refrescar()
        }
    }

    /** "Finalizar" siempre pide confirmación antes de registrar la salida. */
    fun pedirFinalizar() {
        if (estado.value.puedeFinalizar) interaccion.update { it.copy(pedirConfirmacion = true) }
    }

    fun cancelarFinalizar() = interaccion.update { it.copy(pedirConfirmacion = false) }

    fun confirmarFinalizar() {
        if (interaccion.value.enviando || !estado.value.puedeFinalizar) return
        interaccion.update { it.copy(enviando = true, pedirConfirmacion = false, aviso = null) }
        viewModelScope.launch {
            val aviso = when (val r = iot.finalizar()) {
                is Resultado.Exito -> AvisoConsultorio.Finalizado
                is Resultado.Fallo -> AvisoConsultorio.Fallo(r.mensaje)
            }
            interaccion.update { it.copy(enviando = false, aviso = aviso) }
            refrescar()
        }
    }

    fun avisoMostrado() = interaccion.update { it.copy(aviso = null) }

    private fun desdeSala(s: Sala) = ConsultorioEstado(
        cargando = false,
        consultorio = s.consultorio,
        enConsulta = s.enConsulta,
        siguiente = s.enEspera.minByOrNull { it.hora },
    )
}
