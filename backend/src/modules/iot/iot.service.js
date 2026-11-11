// Reglas de negocio del módulo maqueta IoT (spec 019). Las vistas solo muestran lo que da este
// servicio (P17). Contrato: maqueta-iot/docs/API_IOT.md.
const crypto = require('crypto');
const AppError = require('../../utils/AppError');
const repo = require('./iot.repository');
const hora = require('./iot.hora');
const { COMANDO_VENCE_S, PREFIJO_QR, QR_MAXIMO, QR_VENTANA_MIN, TIPOS_COMANDO } = require('./iot.constants');

const FORMATO_TOKEN = /^[A-Za-z0-9_-]{43}$/;

/** Folio visible: 'C' + id con al menos 3 dígitos (C001, C042, C1234). */
const folio = (idCita) => `C${String(idCita).padStart(3, '0')}`;

/** Nombre + inicial del apellido ("Juan P."): nunca el apellido completo (CA18). */
function nombreCorto(nombre, apellido) {
  const primero = String(nombre ?? '').trim().split(/\s+/)[0] ?? '';
  const inicial = String(apellido ?? '').trim().charAt(0);
  return inicial ? `${primero} ${inicial.toUpperCase()}.` : primero;
}

/** Forma corta de la cita del contrato (validar y citas de hoy). */
const citaCorta = (c) => ({
  idCita: c.id_cita, folio: folio(c.id_cita), paciente: nombreCorto(c.nombre_usuario, c.apellido), fecha: c.fecha, hora: c.hora,
});

/** Ejecuta `trabajo(conn)` en una transacción; deshace ante cualquier error. */
async function enTransaccion(trabajo) {
  const conn = await repo.conexion();
  try {
    await conn.beginTransaction();
    const resultado = await trabajo(conn);
    await conn.commit();
    return resultado;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// ---- QR del paciente (CA1, CA2, CA19) ----

async function obtenerQr(idCita, idUsuario, ahora = new Date()) {
  const cita = await repo.citaDePaciente(idCita, idUsuario);
  if (!cita) throw new AppError('Cita no encontrada', 404); // ajena o inexistente: mismo mensaje
  if (cita.estado === 'cancelada') throw new AppError('La cita está cancelada', 409);
  if (cita.estado === 'completada') throw new AppError('La cita ya fue atendida', 409);
  if (cita.fecha < hora.enMexico(ahora).dia) throw new AppError('La cita ya pasó', 409);

  let token = cita.qr_token;
  if (!token) {
    const nuevo = crypto.randomBytes(32).toString('base64url');
    token = (await repo.guardarQrToken(idCita, nuevo)) ? nuevo : await repo.leerQrToken(idCita);
  }
  return { qr: `${PREFIJO_QR}${token}`, fecha: cita.fecha, hora: cita.hora };
}

// ---- Validación del QR en la entrada (CA3, CA5, CA6, CA20, CA21) ----

/** Primer motivo de rechazo en el orden del contrato, o null si se aprueba. */
async function motivoDeRechazo(conn, cita, ahora) {
  const { dia } = hora.enMexico(ahora);
  if (cita.estado === 'cancelada') return 'cancelada';
  if (cita.etapa_iot || cita.estado === 'completada') return 'ya_usado';
  if (cita.fecha !== dia) return 'otra_fecha';
  if (Math.abs(hora.minutosDesde(cita.fecha, cita.hora, ahora)) > QR_VENTANA_MIN) return 'fuera_de_ventana';
  if ((await repo.contarEnSala(conn, dia)) >= (await repo.contarAsientosHabilitados(conn))) return 'sala_llena';
  return null;
}

async function validarQr(texto, idUsuario, ahora = new Date()) {
  const momento = hora.enMexico(ahora).mysql;
  const token = texto.length <= QR_MAXIMO && texto.startsWith(PREFIJO_QR) ? texto.slice(PREFIJO_QR.length) : null;

  return enTransaccion(async (conn) => {
    const anotar = (idCita, motivo) => repo.insertarRegistroEntrada(conn, {
      idCita, idUsuario, resultado: motivo ? 'rechazado' : 'aprobado', motivo, fechaHora: momento,
    });

    if (!token || !FORMATO_TOKEN.test(token)) {
      await anotar(null, 'formato_invalido');
      return { aprobado: false, motivo: 'formato_invalido', cita: null };
    }
    const cita = await repo.buscarCitaPorTokenParaActualizar(conn, token);
    if (!cita) {
      await anotar(null, 'no_existe');
      return { aprobado: false, motivo: 'no_existe', cita: null };
    }

    const motivo = await motivoDeRechazo(conn, cita, ahora);
    if (!motivo) {
      await repo.cambiarEtapa(conn, cita.id_cita, 'en_sala');
      const idDispositivo = await repo.dispositivoActivo(conn);
      if (idDispositivo) {
        await repo.crearComando(conn, {
          idDispositivo, tipo: TIPOS_COMANDO.PUERTA_1, idCita: cita.id_cita,
          creadoEn: momento, venceEn: hora.enMexico(hora.sumarSegundos(ahora, COMANDO_VENCE_S)).mysql,
        });
      }
    }
    await anotar(cita.id_cita, motivo);
    return { aprobado: !motivo, motivo, cita: citaCorta(cita) };
  });
}

// ---- Citas de hoy y recorrido (CA18, CA25, CA26) ----

/** Etapa calculada: `cancelada` manda; si no, la etapa de la maqueta o `programada`. */
const etapaDe = (c) => (c.estado === 'cancelada' ? 'cancelada' : c.etapa_iot ?? 'programada');

async function citasHoy(etapa = null, ahora = new Date()) {
  const filas = await repo.citasDelDia(hora.enMexico(ahora).dia);
  return filas
    .map((c) => {
      const { idCita, folio: f, paciente, hora: h } = citaCorta(c);
      return { idCita, folio: f, paciente, hora: h, etapa: etapaDe(c) };
    })
    .filter((c) => !etapa || c.etapa === etapa);
}

/** Objeto `cita` completo del contrato, con los momentos tomados de sus eventos. */
function citaCompleta(c, eventos) {
  const primero = (tipo, aprobado) => eventos.find((e) => e.tipo === tipo && (!aprobado || e.resultado === 'aprobado'));
  return {
    ...citaCorta(c),
    etapa: etapaDe(c),
    entradaSala: hora.aInstante(primero('escaneo', true)?.en),
    entradaConsultorio: hora.aInstante(primero('consultorio_entrada')?.en),
    salidaConsultorio: hora.aInstante(primero('consultorio_salida')?.en),
  };
}

async function recorrido(idCita) {
  const cita = await repo.citaPorId(idCita);
  if (!cita) throw new AppError('Cita no encontrada', 404);
  const eventos = await repo.eventosDeCita(idCita);
  return {
    cita: citaCompleta(cita, eventos),
    eventos: eventos.map((e) => (e.tipo === 'escaneo'
      ? { tipo: e.tipo, resultado: e.resultado, motivo: e.motivo ?? null, en: hora.aInstante(e.en) }
      : { tipo: e.tipo, en: hora.aInstante(e.en) })),
  };
}

module.exports = {
  folio, nombreCorto, citaCorta, etapaDe, citaCompleta, enTransaccion, obtenerQr, validarQr, citasHoy, recorrido,
};
