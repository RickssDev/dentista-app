// Hora de negocio del módulo IoT: America/Mexico_City (AGENTS.md). El contenedor de MySQL está en
// UTC, así que el servicio escribe las fechas ya convertidas (nunca NOW()) y las lee como texto.
// México no tiene horario de verano desde 2022: el desfase es siempre -06:00.

const ZONA = 'America/Mexico_City';
const DESFASE = '-06:00';

const formato = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** Fecha, hora, valor DATETIME para MySQL e instante ISO con desfase, en hora de México. */
function enMexico(fecha = new Date()) {
  const p = Object.fromEntries(formato.formatToParts(fecha).map((x) => [x.type, x.value]));
  const dia = `${p.year}-${p.month}-${p.day}`;
  const hora = `${p.hour}:${p.minute}:${p.second}`;
  return { dia, hora, mysql: `${dia} ${hora}`, instante: `${dia}T${hora}${DESFASE}` };
}

const sumarSegundos = (fecha, segundos) => new Date(fecha.getTime() + segundos * 1000);

/** 'AAAA-MM-DDTHH:MM:SS' leído de MySQL (con DATE_FORMAT) → instante ISO con desfase. */
const aInstante = (texto) => (texto ? `${texto}${DESFASE}` : null);

/** Minutos transcurridos desde la fecha y hora de la cita (negativo si aún no llega). */
function minutosDesde(dia, hora, ahora = new Date()) {
  const [h, m, s = '00'] = String(hora).split(':');
  const cita = new Date(`${dia}T${h.padStart(2, '0')}:${m}:${s}${DESFASE}`);
  return Math.round((ahora.getTime() - cita.getTime()) / 60000);
}

module.exports = { ZONA, enMexico, sumarSegundos, aInstante, minutosDesde };
