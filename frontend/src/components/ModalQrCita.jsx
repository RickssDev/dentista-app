import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import ModalFormulario from "./ModalFormulario";
import { obtenerQrCita } from "../services/iotService";
import "../styles/MisCitas.css";

/**
 * Código de acceso de una cita (spec 019, CA1): el paciente lo muestra en la recepción y el
 * personal lo escanea con la app de la maqueta. Solo muestra el QR, la fecha y la hora: ningún
 * dato personal en texto. El color del QR sale del token --ink (P20), sin literales.
 *
 * Props: abierto, idCita, onCerrar
 */
const LADO_QR = 220; // px: cabe a 390 px de ancho sin desplazarse (K1)

const formatearFecha = (fecha) =>
  new Date(`${fecha}T12:00:00`).toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

const colorDeTinta = () =>
  getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || undefined;

function ModalQrCita({ abierto, idCita, onCerrar }) {
  const [estado, setEstado] = useState({ fase: "cargando" });

  const [intento, setIntento] = useState(0);

  // Pide el código al abrir y en cada "Reintentar"; el estado solo cambia al llegar la respuesta
  // (y no si el modal ya se cerró)
  useEffect(() => {
    if (!abierto) return undefined;
    let vivo = true;
    obtenerQrCita(idCita)
      .then(({ payload }) => vivo && setEstado({ fase: "listo", ...payload }))
      .catch((error) => vivo && setEstado({ fase: "error", mensaje: error.message || "No se pudo obtener el código" }));
    return () => {
      vivo = false;
    };
  }, [abierto, idCita, intento]);

  const reintentar = () => {
    setEstado({ fase: "cargando" });
    setIntento((n) => n + 1);
  };

  return (
    <ModalFormulario
      abierto={abierto}
      titulo="Código de acceso"
      onCerrar={onCerrar}
      onSubmit={onCerrar}
      textoEnviar="Cerrar"
      textoCancelar={null}
      ancho={420}
    >
      <div className="qr-cita">
        {estado.fase === "cargando" && (
          <p role="status" className="qr-cita-texto">Cargando el código…</p>
        )}

        {estado.fase === "error" && (
          <div className="qr-cita-error">
            <p role="alert">{estado.mensaje}</p>
            <button type="button" className="mf-btn mf-btn-sec" onClick={reintentar}>
              Reintentar
            </button>
          </div>
        )}

        {estado.fase === "listo" && (
          <>
            <p className="qr-cita-cuando">
              {formatearFecha(estado.fecha)} · {estado.hora}
            </p>
            <div className="qr-cita-marco">
              <QRCodeSVG
                value={estado.qr}
                size={LADO_QR}
                level="M"
                fgColor={colorDeTinta()}
                title="Código QR de acceso a la cita"
              />
            </div>
            <p className="qr-cita-texto">Muestra este código en la recepción</p>
          </>
        )}
      </div>
    </ModalFormulario>
  );
}

export default ModalQrCita;
