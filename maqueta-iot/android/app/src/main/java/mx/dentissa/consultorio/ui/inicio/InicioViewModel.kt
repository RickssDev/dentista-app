package mx.dentissa.consultorio.ui.inicio

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import mx.dentissa.consultorio.data.model.Etapa
import mx.dentissa.consultorio.data.model.Usuario
import mx.dentissa.consultorio.data.repo.IotRepository
import mx.dentissa.consultorio.data.repo.Resultado

data class ResumenDia(val citas: Int, val enSala: Int, val enConsulta: Int, val atendidas: Int)

sealed interface InicioEstado {
    data object Cargando : InicioEstado
    data class Listo(val resumen: ResumenDia) : InicioEstado
    data class Error(val mensaje: String) : InicioEstado
}

/** Inicio: saludo por rol y resumen de las citas de hoy (design.md). */
class InicioViewModel(private val iot: IotRepository, val usuario: Usuario) : ViewModel() {

    private val _estado = MutableStateFlow<InicioEstado>(InicioEstado.Cargando)
    val estado: StateFlow<InicioEstado> = _estado.asStateFlow()

    init {
        cargar()
    }

    fun cargar() {
        _estado.value = InicioEstado.Cargando
        viewModelScope.launch {
            _estado.value = when (val r = iot.citasHoy()) {
                is Resultado.Exito -> {
                    val citas = r.valor
                    InicioEstado.Listo(
                        ResumenDia(
                            citas = citas.count { it.etapa != Etapa.CANCELADA },
                            enSala = citas.count { it.etapa == Etapa.EN_SALA },
                            enConsulta = citas.count { it.etapa == Etapa.EN_CONSULTA },
                            atendidas = citas.count { it.etapa == Etapa.ATENDIDA },
                        ),
                    )
                }
                is Resultado.Fallo -> InicioEstado.Error(r.mensaje)
            }
        }
    }
}
