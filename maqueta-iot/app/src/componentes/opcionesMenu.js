// Opciones del menú lateral en el orden de design.md (como el `sidebar` del panel web, solo con lo
// del módulo). Registros es solo del Administrador (CA22); la API también lo exige (P8).
import {
  calendarOutline, documentTextOutline, hardwareChipOutline, homeOutline, medkitOutline, peopleOutline, qrCodeOutline,
} from 'ionicons/icons'
import { ROLES } from '../datos/constantes'

const PERSONAL = [ROLES.ADMINISTRADOR, ROLES.ASISTENTE]

export const OPCIONES_MENU = Object.freeze([
  { ruta: '/inicio', titulo: 'Inicio', icono: homeOutline, roles: PERSONAL },
  { ruta: '/citas', titulo: 'Citas de hoy', icono: calendarOutline, roles: PERSONAL },
  { ruta: '/escanear', titulo: 'Escanear QR', icono: qrCodeOutline, roles: PERSONAL },
  { ruta: '/sala', titulo: 'Sala', icono: peopleOutline, roles: PERSONAL },
  { ruta: '/consultorio', titulo: 'Consultorio', icono: medkitOutline, roles: PERSONAL },
  { ruta: '/registros', titulo: 'Registros', icono: documentTextOutline, roles: [ROLES.ADMINISTRADOR] },
  { ruta: '/maqueta', titulo: 'Estado de la maqueta', icono: hardwareChipOutline, roles: PERSONAL },
])

export const opcionesPara = (rol) => OPCIONES_MENU.filter((o) => o.roles.includes(rol))

export const puedeVer = (rol, ruta) => opcionesPara(rol).some((o) => ruta === o.ruta || ruta.startsWith(o.ruta + '/'))
