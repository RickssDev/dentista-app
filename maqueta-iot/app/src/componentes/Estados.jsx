// Estados comunes de las pantallas (design.md, spec-mode §6): una región de aviso siempre montada
// para lectores de pantalla, errores con qué pasó y "Reintentar", y estados con texto + icono.
import { IonButton, IonIcon, IonSpinner } from '@ionic/react'
import { alertCircleOutline, fileTrayOutline, informationCircleOutline } from 'ionicons/icons'

export function Cargando() {
  return (
    <div className="estado" role="status">
      <IonSpinner name="crescent" aria-hidden="true" />
      <p>Cargando…</p>
    </div>
  )
}

export function ErrorConReintento({ mensaje, alReintentar }) {
  return (
    <div className="estado estado-error" role="alert">
      <IonIcon icon={alertCircleOutline} aria-hidden="true" />
      <p>{mensaje}</p>
      <IonButton fill="outline" onClick={alReintentar}>
        Reintentar
      </IonButton>
    </div>
  )
}

export function Vacio({ texto, icono = fileTrayOutline }) {
  return (
    <div className="estado estado-vacio">
      <IonIcon icon={icono} aria-hidden="true" />
      <p>{texto}</p>
    </div>
  )
}

/** Banda de aviso (p. ej. "Maqueta sin conexión"); el texto se anuncia a lectores de pantalla. */
export function Aviso({ texto, icono = informationCircleOutline }) {
  return (
    <div className="aviso" role="status">
      <IonIcon icon={icono} aria-hidden="true" />
      <span>{texto}</span>
    </div>
  )
}
