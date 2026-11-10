// Datos falsos en memoria para la fase 2 (sin API), con las citas del pizarrón
// (maqueta-iot/docs/pizarron.jpg). Las reglas que simula (motivos, turno) son SOLO datos de
// demostración: en la app real las decide la API (P17). QR de prueba: consultorio:v1:demo-c001…c005.
import { PREFIJO_QR } from './constantes'

const ZONA = 'America/Mexico_City'
const POR_PAGINA = 20

const exito = (valor) => ({ ok: true, valor })
const fallo = (mensaje) => ({ ok: false, mensaje, sesionVencida: false })

/** Fecha, hora e instante ISO en la hora de Ciudad de México (sin horario de verano desde 2022). */
export function enMexico(fecha) {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(fecha).map((p) => [p.type, p.value]),
  )
  const dia = `${partes.year}-${partes.month}-${partes.day}`
  return { dia, instante: `${dia}T${partes.hour}:${partes.minute}:${partes.second}-06:00` }
}

const folioDe = (id) => 'C' + String(id).padStart(3, '0')
const tokenDe = (id) => 'demo-c' + String(id).padStart(3, '0')

export function crearRepositorioFalso({ reloj = () => new Date(), latencia = 300 } = {}) {
  const citas = [
    { id: 1, paciente: 'Juan P.', hora: '09:00', etapa: 'en_sala' },
    { id: 2, paciente: 'Luis S.', hora: '09:30', etapa: 'programada' },
    { id: 3, paciente: 'Carlos O.', hora: '10:00', etapa: 'programada' },
    { id: 4, paciente: 'Andrea L.', hora: '10:30', etapa: 'cancelada' },
    { id: 5, paciente: 'Sandra M.', hora: '11:00', etapa: 'en_sala' },
  ].map((c) => ({ ...c, entradaSala: null, entradaConsultorio: null, salidaConsultorio: null }))

  // Pizarrón: A1–A3 abajo y A4–A6 arriba; ventiladores físicos en A1 (V1) y A3 (V3)
  const asientos = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'].map((codigo) => ({
    codigo, habilitado: true, ocupado: false, ventilador: { A1: 'V1', A3: 'V3' }[codigo] ?? null,
  }))
  const eventos = [] // { idCita, evento }
  const registros = { entradas: [], asientos: [], ventiladores: [], consultorio: [] }

  const ahora = () => enMexico(reloj())
  const hoy = () => ahora().dia
  const corta = (c, conFecha = false) => ({
    idCita: c.id, folio: folioDe(c.id), paciente: c.paciente, hora: c.hora, fecha: conFecha ? hoy() : null, etapa: c.etapa,
  })
  const completa = (c) => ({
    ...corta(c, true), entradaSala: c.entradaSala, entradaConsultorio: c.entradaConsultorio, salidaConsultorio: c.salidaConsultorio,
  })

  function anotarEntrada(cita, aprobado, motivo, en) {
    eventos.push({ idCita: cita?.id ?? null, evento: { tipo: 'escaneo', en, aprobado, motivo } })
    registros.entradas.push({
      en, folio: cita ? folioDe(cita.id) : null, paciente: cita?.paciente ?? null, aprobado, motivo, usuario: 'Personal D.',
      asiento: null, ventilador: null, estado: null, tipo: null,
    })
  }
  function anotarAsiento(asiento, ocupado, en) {
    asiento.ocupado = ocupado
    registros.asientos.push({ en, asiento: asiento.codigo, estado: ocupado ? 'ocupado' : 'libre' })
    if (asiento.ventilador) {
      registros.ventiladores.push({ en, ventilador: asiento.ventilador, estado: ocupado ? 'encendido' : 'apagado' })
    }
  }
  function anotarConsultorio(cita, tipo, en) {
    eventos.push({ idCita: cita.id, evento: { tipo: `consultorio_${tipo}`, en, aprobado: null, motivo: null } })
    registros.consultorio.push({ en, folio: folioDe(cita.id), paciente: cita.paciente, usuario: 'Personal D.', tipo })
  }

  // Estado inicial del pizarrón: C005 y C001 entraron; A1 y A3 ocupados
  const inicio = new Date(reloj())
  const aLas = (h, m) => {
    const d = new Date(inicio)
    d.setUTCHours(h + 6, m, 0, 0) // hora de México = UTC-6
    return enMexico(d).instante
  }
  for (const [id, h, m] of [[5, 8, 0], [1, 8, 15]]) {
    const c = citas.find((x) => x.id === id)
    c.entradaSala = aLas(h, m)
    anotarEntrada(c, true, null, c.entradaSala)
  }
  anotarAsiento(asientos[0], true, aLas(8, 6))
  anotarAsiento(asientos[2], true, aLas(8, 16))

  const esperar = () => new Promise((r) => setTimeout(r, latencia))
  const operar = async (f) => {
    if (latencia > 0) await esperar()
    return f()
  }

  const salaActual = () => ({
    consultorio: 'C1',
    capacidad: asientos.filter((a) => a.habilitado).length,
    ocupacion: citas.filter((c) => c.etapa === 'en_sala').length,
    asientos: asientos.map((a) => ({
      codigo: a.codigo, habilitado: a.habilitado, ocupado: a.ocupado,
      ventilador: a.ventilador ? { codigo: a.ventilador, encendido: a.ocupado } : null,
    })),
    enEspera: citas.filter((c) => c.etapa === 'en_sala').sort((a, b) => a.hora.localeCompare(b.hora)).map((c) => corta(c)),
    enConsulta: citas.filter((c) => c.etapa === 'en_consulta').map(completa)[0] ?? null,
    dispositivo: { enLinea: true, ultimoLatido: enMexico(new Date(reloj().getTime() - 12000)).instante, comandosPendientes: 0 },
  })

  return {
    citasHoy: (etapa = null) => operar(() =>
      exito(citas.filter((c) => !etapa || c.etapa === etapa).sort((a, b) => a.hora.localeCompare(b.hora)).map((c) => corta(c)))),

    recorrido: (idCita) => operar(() => {
      const c = citas.find((x) => x.id === Number(idCita))
      if (!c) return fallo('Cita no encontrada')
      return exito({ cita: completa(c), eventos: eventos.filter((e) => e.idCita === c.id).map((e) => e.evento) })
    }),

    validarQr: (texto) => operar(() => {
      const en = ahora().instante
      if (!String(texto).startsWith(PREFIJO_QR)) {
        anotarEntrada(null, false, 'formato_invalido', en)
        return exito({ aprobado: false, motivo: 'formato_invalido', cita: null })
      }
      const cita = citas.find((c) => tokenDe(c.id) === String(texto).slice(PREFIJO_QR.length))
      let motivo = null
      if (!cita) motivo = 'no_existe'
      else if (cita.etapa === 'cancelada') motivo = 'cancelada'
      else if (cita.etapa !== 'programada') motivo = 'ya_usado'
      else if (citas.filter((c) => c.etapa === 'en_sala').length >= asientos.filter((a) => a.habilitado).length) motivo = 'sala_llena'
      anotarEntrada(cita, motivo === null, motivo, en)
      if (cita && motivo === null) {
        cita.etapa = 'en_sala'
        cita.entradaSala = en
        const libre = asientos.find((a) => a.habilitado && !a.ocupado) // simula que se sienta
        if (libre) anotarAsiento(libre, true, en)
      }
      return exito({ aprobado: motivo === null, motivo, cita: cita ? corta(cita, true) : null })
    }),

    sala: () => operar(() => exito(salaActual())),

    llamarSiguiente: () => operar(() => {
      if (citas.some((c) => c.etapa === 'en_consulta')) return fallo('Hay un paciente en consulta')
      const siguiente = citas.filter((c) => c.etapa === 'en_sala')
        .sort((a, b) => a.hora.localeCompare(b.hora) || String(a.entradaSala).localeCompare(String(b.entradaSala)))[0]
      if (!siguiente) return fallo('No hay pacientes en sala')
      const en = ahora().instante
      siguiente.etapa = 'en_consulta'
      siguiente.entradaConsultorio = en
      anotarConsultorio(siguiente, 'entrada', en)
      const ocupado = asientos.find((a) => a.ocupado) // al levantarse se libera un asiento
      if (ocupado) anotarAsiento(ocupado, false, en)
      return exito(completa(siguiente))
    }),

    finalizar: () => operar(() => {
      const c = citas.find((x) => x.etapa === 'en_consulta')
      if (!c) return fallo('No hay ningún paciente en consulta')
      const en = ahora().instante
      c.etapa = 'atendida'
      c.salidaConsultorio = en
      anotarConsultorio(c, 'salida', en)
      return exito(completa(c))
    }),

    registros: (tipo, fecha, pagina = 1) => operar(() => {
      const todos = (registros[tipo] ?? []).filter((r) => r.en.startsWith(fecha)).sort((a, b) => b.en.localeCompare(a.en))
      return exito({ pagina, total: todos.length, registros: todos.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA) })
    }),
  }
}
