package mx.dentissa.consultorio.data.remote.dto

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import mx.dentissa.consultorio.data.model.Asiento
import mx.dentissa.consultorio.data.model.Cita
import mx.dentissa.consultorio.data.model.CitaResumen
import mx.dentissa.consultorio.data.model.EstadoDispositivo
import mx.dentissa.consultorio.data.model.Etapa
import mx.dentissa.consultorio.data.model.EventoRecorrido
import mx.dentissa.consultorio.data.model.Motivo
import mx.dentissa.consultorio.data.model.PaginaRegistros
import mx.dentissa.consultorio.data.model.Recorrido
import mx.dentissa.consultorio.data.model.Registro
import mx.dentissa.consultorio.data.model.ResultadoValidacion
import mx.dentissa.consultorio.data.model.Rol
import mx.dentissa.consultorio.data.model.Sala
import mx.dentissa.consultorio.data.model.TipoEvento
import mx.dentissa.consultorio.data.model.Usuario
import mx.dentissa.consultorio.data.model.Ventilador

// DTOs escritos a mano contra maqueta-iot/docs/API_IOT.md v1.0.0

// ---- Login (endpoint existente POST /auth/login; `user` llega en snake_case) ----
@Serializable
data class LoginRequest(val correo: String, val contrasena: String)

@Serializable
data class UsuarioDto(
    val id: Int,
    @SerialName("nombre_usuario") val nombreUsuario: String,
    val correo: String,
    val rol: String,
    val imagen: String? = null,
)

@Serializable
data class LoginPayload(val token: String, val user: UsuarioDto, val tienePerfilPaciente: Boolean? = null)

/** Devuelve null si el rol no es del personal (Paciente u otro). */
fun UsuarioDto.aModelo(): Usuario? = Rol.deTexto(rol)?.let { Usuario(id, nombreUsuario, correo, it) }

// ---- QR ----
@Serializable
data class QrValidarRequest(val qr: String)

@Serializable
data class QrCitaDto(val qr: String, val fecha: String, val hora: String)

@Serializable
data class CitaCortaDto(
    val idCita: Int,
    val folio: String,
    val paciente: String,
    val hora: String,
    val fecha: String? = null,
    val etapa: String? = null,
)

fun CitaCortaDto.aModelo() = CitaResumen(idCita, folio, paciente, hora, fecha, Etapa.deCodigo(etapa))

@Serializable
data class ValidacionDto(val aprobado: Boolean, val motivo: String? = null, val cita: CitaCortaDto? = null)

fun ValidacionDto.aModelo() = ResultadoValidacion(aprobado, Motivo.deCodigo(motivo), cita?.aModelo())

// ---- Cita completa ----
@Serializable
data class CitaDto(
    val idCita: Int,
    val folio: String,
    val paciente: String,
    val fecha: String,
    val hora: String,
    val etapa: String,
    val entradaSala: String? = null,
    val entradaConsultorio: String? = null,
    val salidaConsultorio: String? = null,
)

fun CitaDto.aModelo() = Cita(
    idCita, folio, paciente, fecha, hora, Etapa.deCodigo(etapa) ?: Etapa.PROGRAMADA,
    entradaSala, entradaConsultorio, salidaConsultorio,
)

@Serializable
data class CitaPayload(val cita: CitaDto)

// ---- Recorrido ----
@Serializable
data class EventoDto(val tipo: String, val en: String, val resultado: String? = null, val motivo: String? = null)

@Serializable
data class RecorridoDto(val cita: CitaDto, val eventos: List<EventoDto>)

fun RecorridoDto.aModelo() = Recorrido(
    cita.aModelo(),
    eventos.mapNotNull { e ->
        TipoEvento.deCodigo(e.tipo)?.let { tipo ->
            EventoRecorrido(tipo, e.en, e.resultado?.let { it == "aprobado" }, Motivo.deCodigo(e.motivo))
        }
    },
)

// ---- Sala ----
@Serializable
data class VentiladorDto(val codigo: String, val encendido: Boolean)

@Serializable
data class AsientoDto(val codigo: String, val habilitado: Boolean, val ocupado: Boolean, val ventilador: VentiladorDto? = null)

@Serializable
data class DispositivoDto(val enLinea: Boolean, val ultimoLatido: String? = null, val comandosPendientes: Int = 0)

@Serializable
data class SalaDto(
    val consultorio: String,
    val capacidad: Int,
    val ocupacion: Int,
    val asientos: List<AsientoDto>,
    val enEspera: List<CitaCortaDto>,
    val enConsulta: CitaDto? = null,
    val dispositivo: DispositivoDto,
)

fun SalaDto.aModelo() = Sala(
    consultorio, capacidad, ocupacion,
    asientos.map { Asiento(it.codigo, it.habilitado, it.ocupado, it.ventilador?.let { v -> Ventilador(v.codigo, v.encendido) }) },
    enEspera.map { it.aModelo() },
    enConsulta?.aModelo(),
    EstadoDispositivo(dispositivo.enLinea, dispositivo.ultimoLatido, dispositivo.comandosPendientes),
)

// ---- Registros (Administrador) ----
@Serializable
data class RegistroDto(
    val en: String,
    val folio: String? = null,
    val paciente: String? = null,
    val resultado: String? = null,
    val motivo: String? = null,
    val usuario: String? = null,
    val asiento: String? = null,
    val ventilador: String? = null,
    val estado: String? = null,
    val tipo: String? = null,
)

@Serializable
data class PaginaRegistrosDto(val pagina: Int, val total: Int, val registros: List<RegistroDto>)

fun PaginaRegistrosDto.aModelo() = PaginaRegistros(
    pagina, total,
    registros.map {
        Registro(
            it.en, it.folio, it.paciente, it.resultado?.let { r -> r == "aprobado" }, Motivo.deCodigo(it.motivo),
            it.usuario, it.asiento, it.ventilador, it.estado, it.tipo,
        )
    },
)
