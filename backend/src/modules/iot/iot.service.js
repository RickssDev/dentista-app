// Reglas de negocio del módulo maqueta IoT (spec 019). Las vistas solo muestran lo que da este
// servicio (P17). Contrato: maqueta-iot/docs/API_IOT.md.
const crypto = require('crypto');
const AppError = require('../../utils/AppError');
const repo = require('./iot.repository');
const hora = require('./iot.hora');
const {
  ANTIRREBOTE_MS, COMANDO_VENCE_S, CONSULTA_COMANDOS_MS, LATIDO_MS, PREFIJO_QR, PUERTA_ABIERTA_MS, QR_MAXIMO,
  QR_VENTANA_MIN, REGISTROS_POR_PAGINA, SIN_SENAL_S, TIPOS_COMANDO,
} = require('./iot.constants');

const CONSULTORIO = 'C1'; // la maqueta tiene un consultorio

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

// ---- Sala y consultorio (CA11–CA16, CA24, CA27) ----

/** Momentos de una cita en curso como eventos, para armar el objeto `cita` completo. */
const momentos = (c, extra = []) => [
  ...(c.entrada_sala ? [{ tipo: 'escaneo', resultado: 'aprobado', en: c.entrada_sala }] : []),
  ...(c.entrada_consultorio ? [{ tipo: 'consultorio_entrada', en: c.entrada_consultorio }] : []),
  ...extra,
];

/** En espera: hoy, en sala y no cancelada (CA27), por hora, luego por llegada y por id. */
function enEspera(citas, dia) {
  return citas
    .filter((c) => c.etapa_iot === 'en_sala' && c.estado !== 'cancelada' && c.fecha === dia)
    .sort((a, b) => a.hora.localeCompare(b.hora)
      || String(a.entrada_sala ?? '').localeCompare(String(b.entrada_sala ?? ''))
      || a.id_cita - b.id_cita);
}

/** En consulta: cualquier cita con esa etapa, aunque se haya cancelado después (A27). */
const enConsultaDe = (citas) => citas.find((c) => c.etapa_iot === 'en_consulta') ?? null;

function estadoDelDispositivo(d, ahora) {
  const ultimo = d?.ultimo_latido ? new Date(hora.aInstante(d.ultimo_latido)) : null;
  return {
    enLinea: Boolean(ultimo) && (ahora.getTime() - ultimo.getTime()) / 1000 <= SIN_SENAL_S,
    ultimoLatido: hora.aInstante(d?.ultimo_latido ?? null),
    comandosPendientes: Number(d?.pendientes ?? 0),
  };
}

async function sala(ahora = new Date()) {
  const { dia, mysql } = hora.enMexico(ahora);
  const [asientos, enCurso, dispositivo, modo] = await Promise.all([
    repo.asientosDeSala(), repo.citasEnCurso(), repo.estadoDispositivo(mysql), repo.modoSala(CONSULTORIO),
  ]);
  const espera = enEspera(enCurso, dia);
  const consulta = enConsultaDe(enCurso);
  return {
    consultorio: CONSULTORIO,
    modo: modo === 'manual' ? 'manual' : 'automatico',
    capacidad: asientos.filter((a) => a.habilitado).length,
    ocupacion: espera.length,
    asientos: asientos.map((a) => ({
      codigo: a.codigo,
      habilitado: Boolean(a.habilitado),
      ocupado: Boolean(a.ocupado),
      luz: Boolean(a.luz_encendida),
      ventilador: a.ventilador ? { codigo: a.ventilador, encendido: Boolean(a.encendido) } : null,
    })),
    enEspera: espera.map((c) => {
      const { idCita, folio: f, paciente, hora: h } = citaCorta(c);
      return { idCita, folio: f, paciente, hora: h };
    }),
    enConsulta: consulta ? citaCompleta(consulta, momentos(consulta)) : null,
    dispositivo: estadoDelDispositivo(dispositivo, ahora),
  };
}

async function llamarSiguiente(idUsuario, ahora = new Date()) {
  const { dia, mysql } = hora.enMexico(ahora);
  return enTransaccion(async (conn) => {
    const enCurso = await repo.citasEnCursoParaActualizar(conn);
    if (enConsultaDe(enCurso)) throw new AppError('Hay un paciente en consulta', 409);
    const siguiente = enEspera(enCurso, dia)[0];
    if (!siguiente) throw new AppError('No hay pacientes en sala', 409);

    await repo.cambiarEtapa(conn, siguiente.id_cita, 'en_consulta');
    await repo.insertarRegistroConsultorio(conn, {
      idConsultorio: await repo.idConsultorio(conn, CONSULTORIO), idCita: siguiente.id_cita, idUsuario, tipo: 'entrada', fechaHora: mysql,
    });
    const idDispositivo = await repo.dispositivoActivo(conn);
    if (idDispositivo) {
      await repo.crearComando(conn, {
        idDispositivo, tipo: TIPOS_COMANDO.PUERTA_2, idCita: siguiente.id_cita,
        creadoEn: mysql, venceEn: hora.enMexico(hora.sumarSegundos(ahora, COMANDO_VENCE_S)).mysql,
      });
    }
    const actualizada = { ...siguiente, etapa_iot: 'en_consulta', entrada_consultorio: mysql.replace(' ', 'T') };
    return { cita: citaCompleta(actualizada, momentos(actualizada)) };
  });
}

/** Registra la salida del consultorio; `citas.estado` no cambia: la cita se completa con el expediente (CA16). */
async function finalizar(idUsuario, ahora = new Date()) {
  const { mysql } = hora.enMexico(ahora);
  return enTransaccion(async (conn) => {
    const consulta = enConsultaDe(await repo.citasEnCursoParaActualizar(conn));
    if (!consulta) throw new AppError('No hay ningún paciente en consulta', 409);

    await repo.cambiarEtapa(conn, consulta.id_cita, 'atendida');
    await repo.insertarRegistroConsultorio(conn, {
      idConsultorio: await repo.idConsultorio(conn, CONSULTORIO), idCita: consulta.id_cita, idUsuario, tipo: 'salida', fechaHora: mysql,
    });
    const actualizada = { ...consulta, etapa_iot: 'atendida' };
    return { cita: citaCompleta(actualizada, momentos(actualizada, [{ tipo: 'consultorio_salida', en: mysql.replace(' ', 'T') }])) };
  });
}

// ---- Dispositivo (CA4, CA7, CA10, CA11, CA12) ----

async function configDispositivo(dispositivo) {
  const [asientos, ultima, modo] = await Promise.all([
    repo.asientosConfig(), repo.ultimaSecuencia(dispositivo.id), repo.modoSala(CONSULTORIO),
  ]);
  return {
    consultorio: CONSULTORIO,
    ultimaSecuencia: ultima,
    modo: modo === 'manual' ? 'manual' : 'automatico', // al reconectar aplica el modo de la sala (020)
    asientos: asientos.map((a) => ({ codigo: a.codigo, habilitado: Boolean(a.habilitado), ventilador: a.ventilador ?? null })),
    constantes: { PUERTA_ABIERTA_MS, CONSULTA_COMANDOS_MS, LATIDO_MS, ANTIRREBOTE_MS },
  };
}

async function comandos(dispositivo, ahora = new Date()) {
  const filas = await repo.comandosPendientes(dispositivo.id, hora.enMexico(ahora).mysql);
  return filas.map((c) => ({
    id: c.id_comando,
    tipo: c.tipo,
    venceEn: hora.aInstante(c.vence_en),
    ...(c.tipo === TIPOS_COMANDO.MODO ? { modo: c.modo } : {}),
    ...(c.tipo === TIPOS_COMANDO.DISPOSITIVO ? { codigo: c.codigo, encendido: Boolean(c.encendido) } : {}),
  }));
}

/** Confirma una orden: 404 si no es suya, 409 si ya se confirmó o venció (CA7). */
async function confirmarComando(dispositivo, idComando, ahora = new Date()) {
  const { mysql } = hora.enMexico(ahora);
  return enTransaccion(async (conn) => {
    const comando = await repo.comandoParaActualizar(conn, idComando, dispositivo.id);
    if (!comando) throw new AppError('Orden no encontrada', 404);
    if (comando.ejecutado_en) throw new AppError('La orden ya se confirmó', 409);
    if (comando.vence_en <= mysql) throw new AppError('La orden ya venció', 409);
    await repo.marcarComandoEjecutado(conn, idComando, mysql);
    return {};
  });
}

/** Lote atómico: aplica solo las secuencias nuevas y en orden; un código inexistente anula todo. */
async function recibirEventos(dispositivo, eventos, ahora = new Date()) {
  const { mysql } = hora.enMexico(ahora);
  return enTransaccion(async (conn) => {
    let ultima = await repo.ultimaSecuenciaParaActualizar(conn, dispositivo.id);
    const nuevos = [...eventos].sort((a, b) => a.secuencia - b.secuencia).filter((e) => e.secuencia > ultima);
    for (const e of nuevos) {
      // El asiento solo registra la ocupación: luz y ventilador los reporta la maqueta (020 CA8)
      const aplicado = e.tipo === 'asiento' ? await repo.anotarAsiento(conn, e.codigo, e.estado === 'ocupado', mysql)
        : e.tipo === 'luz' ? await repo.actualizarLuz(conn, e.codigo, e.estado === 'encendido', mysql)
          : await repo.anotarVentilador(conn, e.codigo, e.estado === 'encendido', mysql);
      if (!aplicado) throw new AppError(`Código desconocido: ${e.codigo}`, 400);
      ultima = e.secuencia;
    }
    if (nuevos.length > 0) await repo.guardarSecuencia(conn, dispositivo.id, ultima);
    return { ultimaSecuencia: ultima };
  });
}

async function latido(dispositivo, ahora = new Date()) {
  await repo.registrarLatido(dispositivo.id, hora.enMexico(ahora).mysql);
  return {};
}

// ---- Registros históricos del Administrador (CA17) ----

const diaSiguiente = (dia) => new Date(Date.parse(`${dia}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);

// Quién hizo un cambio manual (020); null si lo decidió el asiento o la maqueta
const quien = (r) => (r.usuario_nombre ? nombreCorto(r.usuario_nombre, r.usuario_apellido) : null);

const DTO_REGISTRO = {
  entradas: (r) => ({
    en: hora.aInstante(r.en), folio: r.id_cita ? folio(r.id_cita) : null,
    paciente: r.id_cita ? nombreCorto(r.nombre_usuario, r.apellido) : null,
    resultado: r.resultado, motivo: r.motivo ?? null, usuario: nombreCorto(r.usuario_nombre, r.usuario_apellido),
  }),
  asientos: (r) => ({ en: hora.aInstante(r.en), asiento: r.asiento ?? null, estado: r.estado, usuario: quien(r) }),
  ventiladores: (r) => ({ en: hora.aInstante(r.en), ventilador: r.ventilador, estado: r.estado, usuario: quien(r) }),
  consultorio: (r) => ({
    en: hora.aInstante(r.en), folio: folio(r.id_cita), paciente: nombreCorto(r.nombre_usuario, r.apellido),
    tipo: r.tipo, usuario: nombreCorto(r.usuario_nombre, r.usuario_apellido),
  }),
};

async function registros({ tipo, fecha, pagina }) {
  const { total, filas } = await repo.registrosDelDia(
    tipo, `${fecha} 00:00:00`, `${diaSiguiente(fecha)} 00:00:00`, REGISTROS_POR_PAGINA, (pagina - 1) * REGISTROS_POR_PAGINA,
  );
  return { pagina, total, registros: filas.map(DTO_REGISTRO[tipo]) };
}

// ---- Control manual de la sala (spec 020: CA3–CA5, CA7, CA9, CA12) ----

/** Crea una orden para la maqueta si hay un dispositivo registrado. */
async function ordenar(conn, ahora, datos) {
  const idDispositivo = await repo.dispositivoActivo(conn);
  if (!idDispositivo) return;
  await repo.crearComando(conn, {
    idDispositivo, ...datos,
    creadoEn: hora.enMexico(ahora).mysql, venceEn: hora.enMexico(hora.sumarSegundos(ahora, COMANDO_VENCE_S)).mysql,
  });
}

/** Cambia el modo de toda la sala; pasar a manual conserva el estado de cada luz y ventilador. */
async function cambiarModo(modo, idUsuario, ahora = new Date()) {
  const { mysql } = hora.enMexico(ahora);
  await enTransaccion(async (conn) => {
    const actual = await repo.modoSalaParaActualizar(conn, CONSULTORIO);
    if (!actual) throw new AppError('La sala no está configurada', 409);
    if (actual.modo === modo) return;
    await repo.guardarModo(conn, actual.id_consultorio, modo);
    await repo.insertarRegistroModo(conn, modo, idUsuario, mysql);
    if (modo === 'automatico') await repo.recalcularAutomatico(conn, mysql);
    await ordenar(conn, ahora, { tipo: TIPOS_COMANDO.MODO, modo });
  });
  return sala(ahora);
}

/** Enciende o apaga una luz de asiento o un ventilador; solo en manual (CA9). */
async function cambiarDispositivo(codigo, encendido, idUsuario, ahora = new Date()) {
  const { mysql } = hora.enMexico(ahora);
  await enTransaccion(async (conn) => {
    const actual = await repo.modoSalaParaActualizar(conn, CONSULTORIO);
    const dispositivo = await repo.dispositivoDeSala(conn, codigo);
    if (!dispositivo) throw new AppError('Dispositivo no encontrado', 404);
    if (actual?.modo !== 'manual') throw new AppError('La sala está en automático', 409);
    if (dispositivo.tipo === 'luz') await repo.anotarLuzManual(conn, codigo, encendido, idUsuario, mysql);
    else await repo.anotarVentiladorManual(conn, codigo, encendido, idUsuario, mysql);
    await ordenar(conn, ahora, { tipo: TIPOS_COMANDO.DISPOSITIVO, codigo, encendido });
  });
  return sala(ahora);
}

module.exports = {
  folio, nombreCorto, citaCorta, etapaDe, citaCompleta, enTransaccion, obtenerQr, validarQr, citasHoy, recorrido,
  sala, llamarSiguiente, finalizar, configDispositivo, comandos, confirmarComando, recibirEventos, latido,
  registros,
  cambiarModo,
  cambiarDispositivo,
};
