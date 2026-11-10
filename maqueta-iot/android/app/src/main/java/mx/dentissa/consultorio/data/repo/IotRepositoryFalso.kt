package mx.dentissa.consultorio.data.repo

import kotlinx.coroutines.delay
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import mx.dentissa.consultorio.data.Constantes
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
import mx.dentissa.consultorio.data.model.Sala
import mx.dentissa.consultorio.data.model.TipoEvento
import mx.dentissa.consultorio.data.model.TipoRegistro
import mx.dentissa.consultorio.data.model.Ventilador
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.OffsetDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter

/**
 * Datos falsos en memoria para la fase 2 (sin API), con las citas del pizarrón
 * (maqueta-iot/docs/pizarron.jpg). Simula las reglas de la API para poder recorrer la app:
 * QR de prueba `consultorio:v1:demo-c001` … `demo-c005`.
 */
class IotRepositoryFalso(
    private val ahora: () -> LocalDateTime = { LocalDateTime.now(ZONA) },
    private val latencia: Long = 300,
) : IotRepository {

    private data class CitaFalsa(
        val id: Int,
        val paciente: String,
        val hora: String,
        var etapa: Etapa,
        var entradaSala: String? = null,
        var entradaConsultorio: String? = null,
        var salidaConsultorio: String? = null,
    ) {
        val folio get() = "C" + id.toString().padStart(3, '0')
        val token get() = "demo-c" + id.toString().padStart(3, '0')
    }

    private data class AsientoFalso(val codigo: String, val habilitado: Boolean, val ventilador: String?, var ocupado: Boolean)

    private val candado = Mutex()
    private val hoy: LocalDate get() = ahora().toLocalDate()

    private val citas = mutableListOf(
        CitaFalsa(1, "Juan P.", "09:00", Etapa.EN_SALA),
        CitaFalsa(2, "Luis S.", "09:30", Etapa.PROGRAMADA),
        CitaFalsa(3, "Carlos O.", "10:00", Etapa.PROGRAMADA),
        CitaFalsa(4, "Andrea L.", "10:30", Etapa.CANCELADA),
        CitaFalsa(5, "Sandra M.", "11:00", Etapa.EN_SALA),
    )

    // Pizarrón: A1–A3 abajo y A4–A6 arriba; ventiladores físicos en A1 (V1) y A3 (V3)
    private val asientos = listOf(
        AsientoFalso("A1", true, "V1", ocupado = true),
        AsientoFalso("A2", true, null, ocupado = false),
        AsientoFalso("A3", true, "V3", ocupado = true),
        AsientoFalso("A4", true, null, ocupado = false),
        AsientoFalso("A5", true, null, ocupado = false),
        AsientoFalso("A6", true, null, ocupado = false),
    )

    private val eventos = mutableListOf<Pair<Int?, EventoRecorrido>>()
    private val registros = mutableMapOf<TipoRegistro, MutableList<Registro>>().withDefault { mutableListOf() }

    init {
        val inicio = ahora().withHour(8).withMinute(0)
        listOf(5 to 0L, 1 to 15L).forEach { (id, min) ->
            val en = instante(inicio.plusMinutes(min))
            citas.first { it.id == id }.entradaSala = en
            anotarEntrada(id, true, null, en)
        }
        anotarAsiento("A1", true, instante(inicio.plusMinutes(6)))
        anotarAsiento("A3", true, instante(inicio.plusMinutes(16)))
    }

    override suspend fun citasHoy(etapa: Etapa?): Resultado<List<CitaResumen>> = operacion {
        Resultado.Exito(citas.filter { etapa == null || it.etapa == etapa }.sortedBy { it.hora }.map { it.resumen() })
    }

    override suspend fun recorrido(idCita: Int): Resultado<Recorrido> = operacion {
        val cita = citas.firstOrNull { it.id == idCita } ?: return@operacion Resultado.Fallo("Cita no encontrada")
        Resultado.Exito(Recorrido(cita.completa(), eventos.filter { it.first == idCita }.map { it.second }))
    }

    override suspend fun validarQr(texto: String): Resultado<ResultadoValidacion> = operacion {
        val en = instante(ahora())
        if (!texto.startsWith(Constantes.PREFIJO_QR)) {
            anotarEntrada(null, false, Motivo.FORMATO_INVALIDO, en)
            return@operacion Resultado.Exito(ResultadoValidacion(false, Motivo.FORMATO_INVALIDO, null))
        }
        val token = texto.removePrefix(Constantes.PREFIJO_QR)
        val cita = citas.firstOrNull { it.token == token }
        val motivo = when {
            cita == null -> Motivo.NO_EXISTE
            cita.etapa == Etapa.CANCELADA -> Motivo.CANCELADA
            cita.etapa != Etapa.PROGRAMADA -> Motivo.YA_USADO
            citas.count { it.etapa == Etapa.EN_SALA } >= asientos.count { it.habilitado } -> Motivo.SALA_LLENA
            else -> null
        }
        anotarEntrada(cita?.id, motivo == null, motivo, en)
        if (cita != null && motivo == null) {
            cita.etapa = Etapa.EN_SALA
            cita.entradaSala = en
            // Simula que el paciente se sienta en el primer asiento libre
            asientos.firstOrNull { it.habilitado && !it.ocupado }?.let { anotarAsiento(it.codigo, true, en) }
        }
        Resultado.Exito(ResultadoValidacion(motivo == null, motivo, cita?.resumen(conFecha = true)))
    }

    override suspend fun sala(): Resultado<Sala> = operacion { Resultado.Exito(salaActual()) }

    override suspend fun llamarSiguiente(): Resultado<Cita> = operacion {
        if (citas.any { it.etapa == Etapa.EN_CONSULTA }) {
            return@operacion Resultado.Fallo("Hay un paciente en consulta")
        }
        val siguiente = citas.filter { it.etapa == Etapa.EN_SALA }
            .sortedWith(compareBy({ it.hora }, { it.entradaSala }))
            .firstOrNull() ?: return@operacion Resultado.Fallo("No hay pacientes en sala")
        val en = instante(ahora())
        siguiente.etapa = Etapa.EN_CONSULTA
        siguiente.entradaConsultorio = en
        anotarConsultorio(siguiente.id, "entrada", en)
        // Al levantarse se libera un asiento ocupado
        asientos.firstOrNull { it.ocupado }?.let { anotarAsiento(it.codigo, false, en) }
        Resultado.Exito(siguiente.completa())
    }

    override suspend fun finalizar(): Resultado<Cita> = operacion {
        val enConsulta = citas.firstOrNull { it.etapa == Etapa.EN_CONSULTA }
            ?: return@operacion Resultado.Fallo("No hay ningún paciente en consulta")
        val en = instante(ahora())
        enConsulta.etapa = Etapa.ATENDIDA
        enConsulta.salidaConsultorio = en
        anotarConsultorio(enConsulta.id, "salida", en)
        Resultado.Exito(enConsulta.completa())
    }

    override suspend fun registros(tipo: TipoRegistro, fecha: String, pagina: Int): Resultado<PaginaRegistros> = operacion {
        val todos = registros.getValue(tipo).filter { it.en.startsWith(fecha) }.sortedByDescending { it.en }
        val pagina20 = todos.drop((pagina - 1) * POR_PAGINA).take(POR_PAGINA)
        Resultado.Exito(PaginaRegistros(pagina, todos.size, pagina20))
    }

    // ---- Apoyo ----

    private suspend fun <T> operacion(bloque: () -> Resultado<T>): Resultado<T> {
        if (latencia > 0) delay(latencia)
        return candado.withLock { bloque() }
    }

    private fun salaActual() = Sala(
        consultorio = "C1",
        capacidad = asientos.count { it.habilitado },
        ocupacion = citas.count { it.etapa == Etapa.EN_SALA },
        asientos = asientos.map { a ->
            Asiento(a.codigo, a.habilitado, a.ocupado, a.ventilador?.let { Ventilador(it, a.ocupado) })
        },
        enEspera = citas.filter { it.etapa == Etapa.EN_SALA }.sortedBy { it.hora }.map { it.resumen() },
        enConsulta = citas.firstOrNull { it.etapa == Etapa.EN_CONSULTA }?.completa(),
        dispositivo = EstadoDispositivo(true, instante(ahora().minusSeconds(12)), 0),
    )

    private fun CitaFalsa.resumen(conFecha: Boolean = false) =
        CitaResumen(id, folio, paciente, hora, if (conFecha) hoy.toString() else null, etapa)

    private fun CitaFalsa.completa() =
        Cita(id, folio, paciente, hoy.toString(), hora, etapa, entradaSala, entradaConsultorio, salidaConsultorio)

    private fun anotarEntrada(idCita: Int?, aprobado: Boolean, motivo: Motivo?, en: String) {
        eventos += idCita to EventoRecorrido(TipoEvento.ESCANEO, en, aprobado, motivo)
        val cita = citas.firstOrNull { it.id == idCita }
        registros.getOrPut(TipoRegistro.ENTRADAS) { mutableListOf() } +=
            Registro(en, cita?.folio, cita?.paciente, aprobado, motivo, usuario = "Personal D.")
    }

    private fun anotarAsiento(codigo: String, ocupado: Boolean, en: String) {
        val asiento = asientos.first { it.codigo == codigo }
        asiento.ocupado = ocupado
        registros.getOrPut(TipoRegistro.ASIENTOS) { mutableListOf() } +=
            Registro(en, asiento = codigo, estado = if (ocupado) "ocupado" else "libre")
        asiento.ventilador?.let {
            registros.getOrPut(TipoRegistro.VENTILADORES) { mutableListOf() } +=
                Registro(en, ventilador = it, estado = if (ocupado) "encendido" else "apagado")
        }
    }

    private fun anotarConsultorio(idCita: Int, tipo: String, en: String) {
        val cita = citas.first { it.id == idCita }
        val tipoEvento = if (tipo == "entrada") TipoEvento.CONSULTORIO_ENTRADA else TipoEvento.CONSULTORIO_SALIDA
        eventos += idCita to EventoRecorrido(tipoEvento, en)
        registros.getOrPut(TipoRegistro.CONSULTORIO) { mutableListOf() } +=
            Registro(en, cita.folio, cita.paciente, usuario = "Personal D.", tipo = tipo)
    }

    private fun instante(momento: LocalDateTime): String =
        OffsetDateTime.of(momento, ZONA.rules.getOffset(momento)).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME)

    companion object {
        val ZONA: ZoneId = ZoneId.of("America/Mexico_City")
        private const val POR_PAGINA = 20
    }
}
