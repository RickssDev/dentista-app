// Texto e icono de cada motivo de rechazo y de cada etapa (CA5, K2): el estado nunca depende solo
// del color (P16).
import {
  alarmOutline, banOutline, calendarOutline, checkmarkCircleOutline, closeCircleOutline, helpCircleOutline,
  hourglassOutline, medkitOutline, peopleOutline, qrCodeOutline, repeatOutline, searchOutline, timeOutline,
} from 'ionicons/icons'

export const MENSAJE_MOTIVO = Object.freeze({
  formato_invalido: { texto: 'El código no es de una cita de la clínica.', icono: qrCodeOutline },
  no_existe: { texto: 'No existe ninguna cita con este código.', icono: searchOutline },
  cancelada: { texto: 'La cita está cancelada.', icono: banOutline },
  ya_usado: { texto: 'Este código ya se usó para entrar.', icono: repeatOutline },
  otra_fecha: { texto: 'La cita es de otro día.', icono: calendarOutline },
  fuera_de_ventana: { texto: 'Fuera del horario permitido (30 min antes o después de la cita).', icono: alarmOutline },
  sala_llena: { texto: 'La sala está llena.', icono: peopleOutline },
})

const MOTIVO_DESCONOCIDO = { texto: 'El código no se pudo validar.', icono: helpCircleOutline }

export const mensajeMotivo = (motivo) => MENSAJE_MOTIVO[motivo] ?? MOTIVO_DESCONOCIDO

export const TEXTO_ETAPA = Object.freeze({
  programada: { texto: 'Programada', icono: timeOutline },
  en_sala: { texto: 'En sala', icono: hourglassOutline },
  en_consulta: { texto: 'En consulta', icono: medkitOutline },
  atendida: { texto: 'Atendida', icono: checkmarkCircleOutline },
  cancelada: { texto: 'Cancelada', icono: closeCircleOutline },
})

export const textoEtapa = (etapa) => TEXTO_ETAPA[etapa] ?? TEXTO_ETAPA.programada
