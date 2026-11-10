// Tarjeta grande de acción (design.md → TarjetaAccion): superficie, borde, icono + título, ≥ 72 px.
import { IonCard, IonIcon } from '@ionic/react'
import { chevronForwardOutline } from 'ionicons/icons'

export default function TarjetaAccion({ titulo, descripcion, icono, alPulsar }) {
  return (
    <IonCard button className="tarjeta-accion" onClick={alPulsar}>
      <div className="tarjeta-accion-contenido">
        <IonIcon icon={icono} className="tarjeta-accion-icono" aria-hidden="true" />
        <div className="tarjeta-accion-textos">
          <strong>{titulo}</strong>
          <span>{descripcion}</span>
        </div>
        <IonIcon icon={chevronForwardOutline} aria-hidden="true" />
      </div>
    </IonCard>
  )
}
