package mx.dentissa.consultorio.ui.escaner

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import mx.dentissa.consultorio.data.model.ResultadoValidacion
import mx.dentissa.consultorio.data.repo.IotRepository
import mx.dentissa.consultorio.data.repo.Resultado
import mx.dentissa.consultorio.util.QrPayload

sealed interface EscanerEstado {
    /** La cámara analiza; es el único estado que acepta un código nuevo. */
    data object Escaneando : EscanerEstado

    /** Esperando a la API. `noPareceDeCita` muestra un aviso inmediato (no decide nada). */
    data class Validando(val noPareceDeCita: Boolean) : EscanerEstado

    data class Listo(val resultado: ResultadoValidacion) : EscanerEstado

    /** Error de red o de la API; se reintenta solo si el personal lo pide. */
    data class Error(val mensaje: String) : EscanerEstado
}

/**
 * Lectura y validación del QR (CA3, CA5, CA21). Un código leído produce **una** sola validación
 * (el análisis queda en pausa hasta "Escanear otro") y **todo** lo leído se envía a la API, aunque
 * no tenga el formato, para que el intento quede registrado (/analyze A1).
 */
class EscanerViewModel(private val iot: IotRepository) : ViewModel() {

    private val _estado = MutableStateFlow<EscanerEstado>(EscanerEstado.Escaneando)
    val estado: StateFlow<EscanerEstado> = _estado.asStateFlow()

    private var ultimoTexto: String? = null

    /** El analizador de la cámara puede llamar muchas veces por segundo: solo cuenta la primera. */
    fun codigoLeido(texto: String) {
        if (_estado.value != EscanerEstado.Escaneando) return
        ultimoTexto = texto
        validar(texto)
    }

    fun reintentar() {
        val texto = ultimoTexto ?: return
        if (_estado.value is EscanerEstado.Error) validar(texto)
    }

    fun escanearOtro() {
        ultimoTexto = null
        _estado.value = EscanerEstado.Escaneando
    }

    private fun validar(texto: String) {
        _estado.value = EscanerEstado.Validando(noPareceDeCita = !QrPayload.pareceDeCita(texto))
        viewModelScope.launch {
            _estado.value = when (val r = iot.validarQr(texto)) {
                is Resultado.Exito -> EscanerEstado.Listo(r.valor)
                is Resultado.Fallo -> EscanerEstado.Error(r.mensaje)
            }
        }
    }
}
