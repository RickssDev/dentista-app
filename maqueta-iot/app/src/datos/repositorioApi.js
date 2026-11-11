// Repositorio contra la API real (fase 4 de la spec 019): mismas operaciones y misma forma de
// resultado que el repositorio falso ({ ok, valor } o { ok: false, mensaje, sesionVencida }),
// para que las pantallas no cambien. Rutas del contrato: maqueta-iot/docs/API_IOT.md.
import { aCita, aCitaCorta, aPaginaRegistros, aRecorrido, aSala, aValidacion } from './contrato'

/**
 * @param {{ api: { pedir: Function }, alVencerSesion?: () => (void|Promise<void>) }} opciones
 * `alVencerSesion` se llama ante un 401 (p. ej. borrar la sesión guardada, CA22).
 */
export function crearRepositorioApi({ api, alVencerSesion = () => {} }) {
  async function llamar(metodo, ruta, cuerpo, convertir) {
    const r = await api.pedir(metodo, ruta, cuerpo)
    if (r.ok) return { ok: true, valor: convertir(r.valor) }
    if (r.sesionVencida) await alVencerSesion()
    return { ok: false, mensaje: r.mensaje, sesionVencida: Boolean(r.sesionVencida) }
  }

  const consulta = (params) => {
    const texto = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '')).toString()
    return texto ? `?${texto}` : ''
  }

  return {
    citasHoy: (etapa = null) => llamar('GET', `/iot/citas-hoy${consulta({ etapa })}`, undefined, (lista) => (lista ?? []).map(aCitaCorta)),
    recorrido: (idCita) => llamar('GET', `/iot/citas/${encodeURIComponent(idCita)}/recorrido`, undefined, aRecorrido),
    validarQr: (texto) => llamar('POST', '/iot/qr/validar', { qr: String(texto) }, aValidacion),
    sala: () => llamar('GET', '/iot/sala', undefined, aSala),
    llamarSiguiente: () => llamar('POST', '/iot/consultorio/llamar-siguiente', {}, (v) => aCita(v.cita)),
    finalizar: () => llamar('POST', '/iot/consultorio/finalizar', {}, (v) => aCita(v.cita)),
    registros: (tipo, fecha, pagina = 1) =>
      llamar('GET', `/iot/registros/${encodeURIComponent(tipo)}${consulta({ fecha, pagina })}`, undefined, aPaginaRegistros),

    // Spec 020: modo de la sala y luces/ventiladores; la API responde con la sala actualizada
    cambiarModo: (modo) => llamar('PUT', '/iot/sala/modo', { modo }, aSala),
    cambiarDispositivo: (codigo, encendido) =>
      llamar('PUT', `/iot/sala/dispositivos/${encodeURIComponent(codigo)}`, { encendido }, aSala),
  }
}
