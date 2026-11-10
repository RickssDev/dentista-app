// Menú lateral de la app (design.md → MenuLateral): cabecera rosa con el logo blanco, opciones del
// rol con icono y texto, la activa resaltada en --primary-100 y "Cerrar sesión" al final.
import { IonContent, IonIcon, IonItem, IonList, IonMenu } from '@ionic/react'
import { useRef } from 'react'
import { logOutOutline } from 'ionicons/icons'
import { opcionesPara } from './opcionesMenu'

export default function MenuLateral({ nombre, rol, rutaActual, alElegir, alCerrarSesion }) {
  const menu = useRef(null)
  // Cierra el menú y luego actúa (IonMenuToggle oculta sus hijos fuera de un menú activo)
  const cerrarY = (accion) => () => {
    Promise.resolve(menu.current?.close?.()).catch(() => {})
    accion()
  }
  return (
    <IonMenu ref={menu} contentId="principal" type="overlay">
      <IonContent>
        <div className="menu-cabecera">
          <img src="/logos/logo-melissa-blanco.png" alt="Melissa López N. Odontología Integral" />
          <strong>{nombre}</strong>
          <span>{rol}</span>
        </div>
        <nav aria-label="Menú principal">
          <IonList lines="none">
            {opcionesPara(rol).map((o) => (
                <IonItem
                  button
                  detail={false}
                  className={rutaActual?.startsWith(o.ruta) ? 'menu-opcion activa' : 'menu-opcion'}
                  aria-current={rutaActual?.startsWith(o.ruta) ? 'page' : undefined}
                  onClick={cerrarY(() => alElegir(o.ruta))}
                >
                  <IonIcon icon={o.icono} slot="start" aria-hidden="true" />
                  <span className="menu-texto">{o.titulo}</span>
                </IonItem>
            ))}
          </IonList>
          <IonList lines="none" className="menu-pie">
              <IonItem button detail={false} className="menu-opcion" onClick={cerrarY(alCerrarSesion)}>
                <IonIcon icon={logOutOutline} slot="start" aria-hidden="true" />
                <span className="menu-texto">Cerrar sesión</span>
              </IonItem>
          </IonList>
        </nav>
      </IonContent>
    </IonMenu>
  )
}
