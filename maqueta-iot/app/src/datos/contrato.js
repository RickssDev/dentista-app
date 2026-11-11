// Convertidores de las respuestas de la API (maqueta-iot/docs/API_IOT.md v1.0.0) a los datos que
// usan las pantallas. Se escriben a mano contra el contrato; contrato.test.js lee sus ejemplos.
import { ETAPAS, MODOS, MOTIVOS, ROLES } from './constantes'

const etapaValida = (e) => (ETAPAS.includes(e) ? e : null)
const motivoValido = (m) => (MOTIVOS.includes(m) ? m : null)

/** Rol del personal o null (un Paciente u otro rol no entra a la app, CA22). */
export function rolDe(texto) {
  const limpio = String(texto ?? '').trim().toLowerCase()
  return Object.values(ROLES).find((r) => r.toLowerCase() === limpio) ?? null
}

/**
 * Respuesta del login existente (`POST /auth/login`, `user` en snake_case) a una sesión, o null si
 * el rol no es del personal.
 */
export function aSesion(payload) {
  const rol = rolDe(payload?.user?.rol)
  if (!payload?.token || !rol) return null
  return {
    token: payload.token,
    usuario: { id: payload.user.id, nombre: payload.user.nombre_usuario, correo: payload.user.correo, rol },
  }
}

/** Forma corta de cita: validación, citas de hoy y espera. `paciente` ya viene como "Nombre I.". */
export const aCitaCorta = (c) => ({
  idCita: c.idCita,
  folio: c.folio,
  paciente: c.paciente,
  hora: c.hora,
  fecha: c.fecha ?? null,
  etapa: etapaValida(c.etapa),
})

/** Objeto `cita` completo (API_IOT.md §4). */
export const aCita = (c) => ({
  ...aCitaCorta(c),
  etapa: etapaValida(c.etapa) ?? 'programada',
  entradaSala: c.entradaSala ?? null,
  entradaConsultorio: c.entradaConsultorio ?? null,
  salidaConsultorio: c.salidaConsultorio ?? null,
})

export const aValidacion = (v) => ({
  aprobado: Boolean(v.aprobado),
  motivo: motivoValido(v.motivo),
  cita: v.cita ? aCitaCorta(v.cita) : null,
})

export const aRecorrido = (r) => ({
  cita: aCita(r.cita),
  eventos: (r.eventos ?? [])
    .filter((e) => ['escaneo', 'consultorio_entrada', 'consultorio_salida'].includes(e.tipo))
    .map((e) => ({
      tipo: e.tipo,
      en: e.en,
      aprobado: e.resultado == null ? null : e.resultado === 'aprobado',
      motivo: motivoValido(e.motivo),
    })),
})

export const aSala = (s) => ({
  consultorio: s.consultorio,
  modo: s.modo === MODOS.MANUAL ? MODOS.MANUAL : MODOS.AUTOMATICO,
  capacidad: s.capacidad,
  ocupacion: s.ocupacion,
  asientos: (s.asientos ?? []).map((a) => ({
    codigo: a.codigo,
    habilitado: Boolean(a.habilitado),
    ocupado: Boolean(a.ocupado),
    luz: Boolean(a.luz),
    ventilador: a.ventilador ? { codigo: a.ventilador.codigo, encendido: Boolean(a.ventilador.encendido) } : null,
  })),
  enEspera: (s.enEspera ?? []).map(aCitaCorta),
  enConsulta: s.enConsulta ? aCita(s.enConsulta) : null,
  dispositivo: {
    enLinea: Boolean(s.dispositivo?.enLinea),
    ultimoLatido: s.dispositivo?.ultimoLatido ?? null,
    comandosPendientes: s.dispositivo?.comandosPendientes ?? 0,
  },
})

export const aPaginaRegistros = (p) => ({
  pagina: p.pagina,
  total: p.total,
  registros: (p.registros ?? []).map((r) => ({
    en: r.en,
    folio: r.folio ?? null,
    paciente: r.paciente ?? null,
    aprobado: r.resultado == null ? null : r.resultado === 'aprobado',
    motivo: motivoValido(r.motivo),
    usuario: r.usuario ?? null,
    asiento: r.asiento ?? null,
    ventilador: r.ventilador ?? null,
    estado: r.estado ?? null,
    tipo: r.tipo ?? null,
  })),
})
