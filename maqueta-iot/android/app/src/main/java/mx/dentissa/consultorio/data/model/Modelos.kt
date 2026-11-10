package mx.dentissa.consultorio.data.model

/** Modelos de dominio de la app; los DTOs de la API se convierten a estos (data/remote/dto). */

enum class Rol(val texto: String) {
    ADMINISTRADOR("Administrador"),
    ASISTENTE("Asistente");

    companion object {
        /** Solo el personal entra a la app; cualquier otro rol (p. ej. Paciente) da null (CA22). */
        fun deTexto(texto: String?): Rol? = entries.firstOrNull { it.texto.equals(texto?.trim(), ignoreCase = true) }
    }
}

data class Usuario(val id: Int, val nombre: String, val correo: String, val rol: Rol)

enum class Etapa(val codigo: String) {
    PROGRAMADA("programada"),
    EN_SALA("en_sala"),
    EN_CONSULTA("en_consulta"),
    ATENDIDA("atendida"),
    CANCELADA("cancelada");

    companion object {
        fun deCodigo(codigo: String?): Etapa? = entries.firstOrNull { it.codigo == codigo }
    }
}

/** Motivos de rechazo del QR en su orden de evaluación (API_IOT.md §4). */
enum class Motivo(val codigo: String) {
    FORMATO_INVALIDO("formato_invalido"),
    NO_EXISTE("no_existe"),
    CANCELADA("cancelada"),
    YA_USADO("ya_usado"),
    OTRA_FECHA("otra_fecha"),
    FUERA_DE_VENTANA("fuera_de_ventana"),
    SALA_LLENA("sala_llena");

    companion object {
        fun deCodigo(codigo: String?): Motivo? = entries.firstOrNull { it.codigo == codigo }
    }
}

/** Forma corta de una cita: listas, validación y espera. `paciente` ya viene como "Nombre I.". */
data class CitaResumen(
    val idCita: Int,
    val folio: String,
    val paciente: String,
    val hora: String,
    val fecha: String? = null,
    val etapa: Etapa? = null,
)

/** Objeto `cita` completo (API_IOT.md §4). */
data class Cita(
    val idCita: Int,
    val folio: String,
    val paciente: String,
    val fecha: String,
    val hora: String,
    val etapa: Etapa,
    val entradaSala: String? = null,
    val entradaConsultorio: String? = null,
    val salidaConsultorio: String? = null,
)

data class ResultadoValidacion(val aprobado: Boolean, val motivo: Motivo?, val cita: CitaResumen?)

data class Ventilador(val codigo: String, val encendido: Boolean)

data class Asiento(val codigo: String, val habilitado: Boolean, val ocupado: Boolean, val ventilador: Ventilador?)

data class EstadoDispositivo(val enLinea: Boolean, val ultimoLatido: String?, val comandosPendientes: Int)

data class Sala(
    val consultorio: String,
    val capacidad: Int,
    val ocupacion: Int,
    val asientos: List<Asiento>,
    val enEspera: List<CitaResumen>,
    val enConsulta: Cita?,
    val dispositivo: EstadoDispositivo,
)

enum class TipoEvento(val codigo: String) {
    ESCANEO("escaneo"),
    CONSULTORIO_ENTRADA("consultorio_entrada"),
    CONSULTORIO_SALIDA("consultorio_salida");

    companion object {
        fun deCodigo(codigo: String?): TipoEvento? = entries.firstOrNull { it.codigo == codigo }
    }
}

data class EventoRecorrido(val tipo: TipoEvento, val en: String, val aprobado: Boolean? = null, val motivo: Motivo? = null)

data class Recorrido(val cita: Cita, val eventos: List<EventoRecorrido>)

enum class TipoRegistro(val codigo: String) {
    ENTRADAS("entradas"),
    ASIENTOS("asientos"),
    VENTILADORES("ventiladores"),
    CONSULTORIO("consultorio"),
}

/** Fila de un registro histórico; cada tipo usa sus campos (API_IOT.md §5, Administrador). */
data class Registro(
    val en: String,
    val folio: String? = null,
    val paciente: String? = null,
    val aprobado: Boolean? = null,
    val motivo: Motivo? = null,
    val usuario: String? = null,
    val asiento: String? = null,
    val ventilador: String? = null,
    val estado: String? = null,
    val tipo: String? = null,
)

data class PaginaRegistros(val pagina: Int, val total: Int, val registros: List<Registro>)
