// Formatos de texto de la app. Privacidad (CA18): del paciente solo nombre + inicial del apellido.

/** "Juan Pérez García" → "Juan P."; "Juan" → "Juan"; lo que ya viene recortado ("Luis S.") se deja. */
export function nombreCorto(nombreCompleto) {
  const partes = String(nombreCompleto ?? '').trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return ''
  if (partes.length === 1) return partes[0]
  return `${partes[0]} ${partes[1][0].toUpperCase()}.`
}

/** "09:00" → "9:00"; "14:30:00" → "14:30". */
export function hora(texto) {
  const [h = '0', m = '00'] = String(texto ?? '').split(':')
  return `${Number(h) || 0}:${m.padStart(2, '0')}`
}

/** Instante ISO con desfase ("2026-11-10T08:58:00-06:00") → "8:58" (hora local del instante); si no se entiende, "—". */
export function horaDeInstante(instante) {
  const m = /^\d{4}-\d{2}-\d{2}T(\d{2}):(\d{2})/.exec(String(instante ?? ''))
  return m ? `${Number(m[1])}:${m[2]}` : '—'
}

/** "2026-02-10" → "martes 10 de febrero". */
export function diaLegible(fechaIso) {
  const [a, mes, d] = fechaIso.split('-').map(Number)
  const fecha = new Date(Date.UTC(a, mes - 1, d, 12))
  return new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(fecha)
}
