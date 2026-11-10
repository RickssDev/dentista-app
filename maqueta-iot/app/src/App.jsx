// Raíz de la app: login si no hay sesión; si la hay, menú lateral (como el sidebar del panel web),
// barra superior y páginas. Registros solo existe para el Administrador (CA22, TM3); la API también
// lo exige (P8). El repositorio y el login llegan por props (falsos o la API, ver main.jsx).
import {
  IonApp, IonButtons, IonContent, IonHeader, IonIcon, IonMenuButton, IonPage, IonRouterOutlet, IonTitle, IonToolbar, useIonRouter,
} from '@ionic/react'
import { IonReactRouter } from '@ionic/react-router'
import { arrowBackOutline } from 'ionicons/icons'
import { useEffect, useState } from 'react'
import { Navigate, Route, useLocation, useParams } from 'react-router-dom'
import MenuLateral from './componentes/MenuLateral'
import { OPCIONES_MENU, puedeVer } from './componentes/opcionesMenu'
import TarjetaResultado from './componentes/TarjetaResultado'
import { alCambiarSesion, borrarSesion, leerSesion } from './datos/sesion'
import CitasHoy from './paginas/CitasHoy'
import Consultorio from './paginas/Consultorio'
import DetalleCita from './paginas/DetalleCita'
import Escaner from './paginas/Escaner'
import EstadoMaqueta from './paginas/EstadoMaqueta'
import Inicio from './paginas/Inicio'
import Login from './paginas/Login'
import Registros from './paginas/Registros'
import Sala from './paginas/Sala'

export default function App({ repo, auth, mostrarAyudaDemo = false }) {
  const [sesion, setSesion] = useState(undefined) // undefined = leyendo la sesión guardada

  useEffect(() => {
    leerSesion().then(setSesion)
    return alCambiarSesion(setSesion)
  }, [])

  return (
    <IonApp>
      {sesion === undefined ? null : sesion ? (
        <IonReactRouter>
          <Principal repo={repo} usuario={sesion.usuario} />
        </IonReactRouter>
      ) : (
        <Login auth={auth} alEntrar={setSesion} mostrarAyudaDemo={mostrarAyudaDemo} />
      )}
    </IonApp>
  )
}

function Principal({ repo, usuario }) {
  const router = useIonRouter()
  const { pathname } = useLocation()
  const ir = (ruta) => router.push(ruta, 'root', 'replace')
  const permitida = (ruta, elemento) => (puedeVer(usuario.rol, ruta) ? elemento : <Navigate to="/inicio" replace />)
  const titulo = (ruta) => OPCIONES_MENU.find((o) => o.ruta === ruta)?.titulo ?? ''
  const pagina = (ruta, contenido) => permitida(ruta, <Pagina titulo={titulo(ruta)}>{contenido}</Pagina>)

  return (
    <>
      <MenuLateral nombre={usuario.nombre} rol={usuario.rol} rutaActual={pathname} alElegir={ir} alCerrarSesion={() => borrarSesion()} />
      <IonRouterOutlet id="principal">
        <Route path="/inicio" element={pagina('/inicio', <Inicio repo={repo} usuario={usuario} alNavegar={ir} />)} />
        <Route path="/citas" element={pagina('/citas', <CitasHoy repo={repo} alAbrirCita={(id) => router.push(`/citas/${id}`)} alEscanear={() => ir('/escanear')} />)} />
        <Route path="/citas/:idCita" element={permitida('/citas', <Detalle repo={repo} />)} />
        <Route path="/escanear" element={pagina('/escanear', <Escaner repo={repo} renderResultado={(p) => <TarjetaResultado {...p} />} />)} />
        <Route path="/sala" element={pagina('/sala', <Sala repo={repo} activo={pathname === '/sala'} />)} />
        <Route path="/consultorio" element={pagina('/consultorio', <Consultorio repo={repo} activo={pathname === '/consultorio'} />)} />
        <Route path="/registros" element={pagina('/registros', <Registros repo={repo} />)} />
        <Route path="/maqueta" element={pagina('/maqueta', <EstadoMaqueta repo={repo} activo={pathname === '/maqueta'} />)} />
        <Route path="*" element={<Navigate to="/inicio" replace />} />
      </IonRouterOutlet>
    </>
  )
}

/** Página con la barra superior: botón de menú (o atrás), logo y título. */
function Pagina({ titulo, atras, children }) {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            {atras ? (
              <button type="button" className="boton-icono barra-boton" aria-label="Volver" onClick={atras}>
                <IonIcon icon={arrowBackOutline} aria-hidden="true" />
              </button>
            ) : (
              <IonMenuButton aria-label="Abrir menú" />
            )}
          </IonButtons>
          <IonTitle>
            <span className="barra-titulo">
              <img src="/logos/logo-melissa-diente.png" alt="" />
              {titulo}
            </span>
          </IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>{children}</IonContent>
    </IonPage>
  )
}

function Detalle({ repo }) {
  const { idCita } = useParams()
  const router = useIonRouter()
  return (
    <Pagina titulo="Citas de hoy" atras={() => (router.canGoBack() ? router.goBack() : router.push('/citas', 'root', 'replace'))}>
      <DetalleCita repo={repo} idCita={Number(idCita)} />
    </Pagina>
  )
}
