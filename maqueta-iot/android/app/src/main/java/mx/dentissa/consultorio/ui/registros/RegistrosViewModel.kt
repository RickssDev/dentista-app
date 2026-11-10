package mx.dentissa.consultorio.ui.registros

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import mx.dentissa.consultorio.data.model.Registro
import mx.dentissa.consultorio.data.model.TipoRegistro
import mx.dentissa.consultorio.data.repo.IotRepository
import mx.dentissa.consultorio.data.repo.Resultado
import java.time.LocalDate
import java.time.ZoneId

data class RegistrosEstado(
    val hoy: LocalDate,
    val fecha: LocalDate = hoy,
    val tipo: TipoRegistro = TipoRegistro.ENTRADAS,
    val registros: List<Registro> = emptyList(),
    val pagina: Int = 0,
    val total: Int = 0,
    val cargando: Boolean = true,
    val error: String? = null,
) {
    val hayMas get() = registros.size < total
    val puedeAvanzarDia get() = fecha < hoy
}

/** Registros históricos del Administrador por tipo y día, paginados (CA17). */
class RegistrosViewModel(
    private val iot: IotRepository,
    hoy: LocalDate = LocalDate.now(ZoneId.of("America/Mexico_City")),
) : ViewModel() {

    private val _estado = MutableStateFlow(RegistrosEstado(hoy = hoy))
    val estado: StateFlow<RegistrosEstado> = _estado.asStateFlow()
    private var carga: Job? = null

    init {
        cargar(reiniciar = true)
    }

    fun elegirTipo(tipo: TipoRegistro) {
        if (tipo == _estado.value.tipo) return
        _estado.update { it.copy(tipo = tipo) }
        cargar(reiniciar = true)
    }

    fun diaAnterior() {
        _estado.update { it.copy(fecha = it.fecha.minusDays(1)) }
        cargar(reiniciar = true)
    }

    fun diaSiguiente() {
        if (!_estado.value.puedeAvanzarDia) return
        _estado.update { it.copy(fecha = it.fecha.plusDays(1)) }
        cargar(reiniciar = true)
    }

    fun cargarMas() {
        if (_estado.value.cargando || !_estado.value.hayMas) return
        cargar(reiniciar = false)
    }

    fun reintentar() = cargar(reiniciar = _estado.value.registros.isEmpty())

    private fun cargar(reiniciar: Boolean) {
        carga?.cancel() // solo cuenta la última petición
        val actual = _estado.value
        val pagina = if (reiniciar) 1 else actual.pagina + 1
        _estado.update {
            (if (reiniciar) it.copy(registros = emptyList(), pagina = 0, total = 0) else it).copy(cargando = true, error = null)
        }
        carga = viewModelScope.launch {
            when (val r = iot.registros(actual.tipo, actual.fecha.toString(), pagina)) {
                is Resultado.Exito -> _estado.update {
                    it.copy(registros = it.registros + r.valor.registros, pagina = r.valor.pagina, total = r.valor.total, cargando = false)
                }
                is Resultado.Fallo -> _estado.update { it.copy(cargando = false, error = r.mensaje) }
            }
        }
    }
}
