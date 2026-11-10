// Estado de la maqueta (CA12): en línea o sin conexión (lo decide la API con SIN_SENAL_S), hora del
// último latido y órdenes pendientes. Se refresca solo mientras la página está activa.
import { IonIcon } from '@ionic/react'
import { cloudDoneOutline, cloudOfflineOutline } from 'ionicons/icons'
import { Cargando, ErrorConReintento } from '../componentes/Estados'
import { REFRESCO_APP_MS } from '../datos/constantes'
import { useSondeo } from '../datos/useSondeo'
import { horaDeInstante } from '../util/formato'

export default function EstadoMaqueta({ repo, activo = true, intervalo = REFRESCO_APP_MS }) {
  const { cargando, datos: sala, error, refrescar } = useSondeo(() => repo.sala(), intervalo, activo)

  if (cargando && !sala) return <Cargando />
  if (!sala) return <ErrorConReintento mensaje={error} alReintentar={refrescar} />

  const d = sala.dispositivo
  return (
    <div className="pagina">
      <div className={d.enLinea ? 'tarjeta-resultado aprobado' : 'tarjeta-resultado error'} role="status">
        <IonIcon icon={d.enLinea ? cloudDoneOutline : cloudOfflineOutline} className="tarjeta-resultado-icono" aria-hidden="true" />
        <h1>{d.enLinea ? 'En línea' : 'Maqueta sin conexión'}</h1>
        <p>Última señal: {horaDeInstante(d.ultimoLatido)}</p>
      </div>
      <p>Órdenes pendientes: {d.comandosPendientes}</p>
      <p className="texto-secundario">Si la maqueta deja de enviar señal, revisa su WiFi y su alimentación.</p>
    </div>
  )
}
