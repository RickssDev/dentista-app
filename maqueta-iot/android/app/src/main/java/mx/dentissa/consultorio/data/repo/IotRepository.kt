package mx.dentissa.consultorio.data.repo

import mx.dentissa.consultorio.data.model.Cita
import mx.dentissa.consultorio.data.model.CitaResumen
import mx.dentissa.consultorio.data.model.Etapa
import mx.dentissa.consultorio.data.model.PaginaRegistros
import mx.dentissa.consultorio.data.model.Recorrido
import mx.dentissa.consultorio.data.model.ResultadoValidacion
import mx.dentissa.consultorio.data.model.Sala
import mx.dentissa.consultorio.data.model.TipoRegistro

/** Resultado de una operación con la API (o con los datos falsos). */
sealed interface Resultado<out T> {
    data class Exito<T>(val valor: T) : Resultado<T>

    /**
     * Fallo con el `message` de la API en español. `sesionVencida` indica un 401: la app borra la
     * sesión y vuelve al login (como `frontend/src/services/api.js`).
     */
    data class Fallo(val mensaje: String, val sesionVencida: Boolean = false) : Resultado<Nothing>
}

/** Operaciones del personal sobre la maqueta (maqueta-iot/docs/API_IOT.md §5). */
interface IotRepository {
    /** `GET /iot/citas-hoy`, opcionalmente filtradas por etapa (CA25). */
    suspend fun citasHoy(etapa: Etapa? = null): Resultado<List<CitaResumen>>

    /** `GET /iot/citas/:idCita/recorrido` (CA26). */
    suspend fun recorrido(idCita: Int): Resultado<Recorrido>

    /** `POST /iot/qr/validar` con el texto leído tal cual, aunque no tenga el formato (CA21). */
    suspend fun validarQr(texto: String): Resultado<ResultadoValidacion>

    /** `GET /iot/sala` (CA11, CA12). */
    suspend fun sala(): Resultado<Sala>

    /** `POST /iot/consultorio/llamar-siguiente` (CA13, CA14). */
    suspend fun llamarSiguiente(): Resultado<Cita>

    /** `POST /iot/consultorio/finalizar` (CA15). */
    suspend fun finalizar(): Resultado<Cita>

    /** `GET /iot/registros/:tipo?fecha=&pagina=`, solo Administrador (CA17). */
    suspend fun registros(tipo: TipoRegistro, fecha: String, pagina: Int = 1): Resultado<PaginaRegistros>
}
