import { api } from "./api";

// ==========================
// MAQUETA DEL CONSULTORIO (spec 019)
// Código de acceso (QR) de una cita propia del paciente.
// Respuesta: { payload: { qr, fecha, hora } }
// ==========================
export const obtenerQrCita = async (idCita) => {
  return await api(`/iot/mis-citas/${encodeURIComponent(idCita)}/qr`);
};
