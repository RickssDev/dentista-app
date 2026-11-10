---
name: ionic-vistas-monitoreo
description: Pantallas de la app Ionic de la maqueta IoT - menú lateral como el sidebar del panel web, inicio por rol, citas de hoy y su recorrido, sala con asientos A1–A6, LEDs y ventiladores, consultorio C1 con "Llamar siguiente" y "Finalizar", registros históricos y estado del ESP32, con datos falsos (fase 2) o reales (fase 4). Úsala al diseñar, crear o cambiar cualquier página, componente, refresco periódico o repositorio falso de la app, aunque solo se pida "haz la vista de...".
---

# App Ionic: vistas de monitoreo y operación

Base técnica: `ionic-base-y-login`. Reglas: `flujo-negocio-consultorio`. Datos: `API_IOT.md`.
Diseño: `docs/specs/019-consultorio-iot-acceso/design.md`.

## Navegación (como el `sidebar` del panel web)
`IonMenu` con cabecera rosa (`--primary-700`) y el logo blanco, opciones con icono y texto (activa en
`--primary-100`) y "Cerrar sesión" al final. Orden: Inicio · Citas de hoy · Escanear QR · Sala ·
Consultorio · Registros (solo Administrador) · Estado de la maqueta. Barra superior con
`IonMenuButton`, logo y título; en el detalle de una cita, botón atrás.

## Páginas
| Ruta | Contenido |
|---|---|
| `/login` | correo, contraseña, entrar, errores de `message`, ayuda con cuentas de prueba si hay datos falsos |
| `/inicio` | saludo y rol, resumen del día (citas sin canceladas, en sala, en consulta, atendidas), tarjetas a Escanear, Citas y Sala |
| `/citas` | `IonChip` por etapa, lista por hora (hora, nombre + inicial, folio, etapa con texto e icono), `IonFab` escanear |
| `/citas/:idCita` | cabecera de la cita y recorrido: escaneos (con motivo), entrada y salida del consultorio |
| `/escanear` | ver `ionic-escaner-qr` |
| `/sala` | ocupación `n de m`; cuadrícula A4–A6 arriba y A1–A3 abajo; "Sin sensor" si deshabilitado; ventilador solo donde existe; "En espera"; aviso "Maqueta sin conexión · última señal" |
| `/consultorio` | en consulta o "Consultorio libre", siguiente, **Llamar siguiente** (deshabilitado con su motivo), **Finalizar** con `IonAlert` y aviso de expediente pendiente |
| `/registros` | `IonSegment` Entradas · Asientos · Ventiladores · Consultorio, día anterior/siguiente (no más allá de hoy), "Cargar más" |
| `/maqueta` | en línea / sin conexión, último latido, órdenes pendientes |

## Estado y refresco
- Cada página guarda su estado con `useState`/`useReducer`; acciones con bandera `enviando` (sin doble
  envío: se comprueba la bandera, no un estado derivado).
- Refresco (sala, consultorio, maqueta) con `useSondeo(funcion, REFRESCO_APP_MS)`: corre solo mientras la
  página está visible (`useIonViewWillEnter`/`useIonViewDidLeave` y `document.visibilityState`);
  ante un fallo conserva los últimos datos y avisa.
- Repositorio inyectado (falso o API) desde `contenedor.js`; las páginas nunca llaman a `fetch`.

## Fase 2: datos falsos (`repositorioFalso.js`)
Citas del pizarrón C001–C005 (Juan P., Luis S., Carlos O., Andrea L. cancelada, Sandra M.), A1 y A3
ocupados con V1 y V3, C1 libre; QR de prueba `consultorio:v1:demo-c001` … `demo-c005`.

## Diseño y accesibilidad
- Solo tokens (`tokens.css`/`tema.css`); botón principal en `--primary-700`; texto secundario nunca
  sobre `--primary-100`. Estados con **texto e icono**; toque ≥ 48 px; textos en español.
- Avisos en una región `role="status"` siempre montada; errores con qué pasó y "Reintentar".

## Privacidad
Solo nombre + inicial, folio y hora. Nada de motivo, servicio ni teléfono.

## Pruebas (Vitest + Testing Library, por texto)
Por página: carga, vacío, error con reintento, acciones sin doble envío, rol sin Registros; sondeo con
temporizadores falsos (`vi.useFakeTimers`), corrido dos veces.

## Lista de verificación antes de decir "listo"
- [ ] Funciona con el repositorio falso y luego con el real sin tocar la página.
- [ ] El refresco se detiene fuera de pantalla y usa `REFRESCO_APP_MS` de `constantes.js`.
- [ ] Asistente sin Registros; "Finalizar" pide confirmación y no completa la cita.
- [ ] Estados distinguibles sin color; revisado en el navegador a 390 px y en el emulador.
- [ ] `npm test` pasa.
