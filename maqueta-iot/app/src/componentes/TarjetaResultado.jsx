// Resultado del escaneo (design.md → TarjetaResultado; CA3, CA5, CA6, CA18, K2): borde e icono de
// color, pero el estado siempre va en texto. "Escanear otro" y, si fue un error, "Reintentar".
import { IonButton, IonIcon } from '@ionic/react'
import { checkmarkCircleOutline, cloudOfflineOutline, enterOutline, qrCodeOutline } from 'ionicons/icons'
import { hora } from '../util/formato'
import { mensajeMotivo } from '../util/textos'

/** Lo que muestra la tarjeta, sin React, para poder probarlo. */
export function presentacion(fase) {
  if (fase.tipo === 'error') {
    return { tipo: 'error', titulo: 'No se pudo validar', detalle: fase.mensaje, icono: cloudOfflineOutline, cita: null, puerta: false }
  }
  const { aprobado, motivo, cita } = fase.resultado
  if (aprobado) return { tipo: 'aprobado', titulo: 'Aprobado', detalle: null, icono: checkmarkCircleOutline, cita, puerta: true }
  const m = mensajeMotivo(motivo)
  return { tipo: 'rechazado', titulo: 'Rechazado', detalle: m.texto, icono: m.icono, cita, puerta: false }
}

export default function TarjetaResultado({ fase, alEscanearOtro, alReintentar }) {
  const p = presentacion(fase)
  return (
    <div className="pagina">
      <div className={`tarjeta-resultado ${p.tipo}`} role="status">
        <IonIcon icon={p.icono} className="tarjeta-resultado-icono" aria-hidden="true" />
        <h1>{p.titulo}</h1>
        {p.detalle && <p>{p.detalle}</p>}
        {p.cita && (
          <p className="texto-secundario">{p.cita.paciente} · {p.cita.folio} · cita de las {hora(p.cita.hora)}</p>
        )}
        {p.puerta && (
          <p className="etiqueta-etapa">
            <IonIcon icon={enterOutline} aria-hidden="true" />
            Puerta 1 abriéndose
          </p>
        )}
      </div>
      {p.tipo === 'error' && (
        <IonButton fill="outline" expand="block" onClick={alReintentar}>Reintentar</IonButton>
      )}
      <IonButton expand="block" onClick={alEscanearOtro}>
        <IonIcon icon={qrCodeOutline} slot="start" aria-hidden="true" />
        Escanear otro
      </IonButton>
    </div>
  )
}
