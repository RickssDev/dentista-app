---
name: android-vistas-monitoreo
description: Pantallas de la app Android de la maqueta IoT en Jetpack Compose - inicio por rol, sala de espera con asientos A1–A6, LEDs y ventiladores, cola de pacientes, consultorio C1 con "Llamar siguiente" y "Finalizar", registros históricos y estado del ESP32, con datos falsos (fase 2) o reales (fase 4). Úsala al diseñar, crear o cambiar cualquier pantalla, ViewModel, refresco periódico o repositorio falso de la app, aunque solo se pida "haz la vista de...".
---

# Android: vistas de monitoreo y operación

Base técnica: `android-base-y-login`. Reglas: `flujo-negocio-consultorio`. Datos: `API_IOT.md`.

## Pantallas
| Ruta | Contenido | Roles |
|---|---|---|
| `login` | correo, contraseña, entrar, errores de `message` | — |
| `inicio` | saludo, tarjetas a cada sección según rol, cerrar sesión | ambos |
| `escanear` | ver `android-escaner-qr` | ambos |
| `sala` | cuadrícula 2×3 como el pizarrón (A4–A6 arriba, A1–A3 abajo): asiento Ocupado/Libre, LED, ventilador si existe; lista "En sala" ordenada por hora de cita; ocupación `n / capacidad` | ambos |
| `consultorio` | paciente en consulta (o "Libre"), botón **Llamar siguiente** (deshabilitado si hay alguien o la sala está vacía), botón **Finalizar** con confirmación | ambos |
| `registros` | pestañas Entrada · Asiento · Ventilador · Consultorio, filtro por fecha, lista paginada | Administrador |
| `dispositivo` | en línea/sin conexión según el último latido, hora del último latido, comandos pendientes | ambos |

"Finalizar" muestra: "Salida registrada. La cita se completa cuando la doctora capture el
expediente en la web." (no completa la cita).

## Arquitectura de cada pantalla
- `XxxViewModel` expone `StateFlow<XxxUiState>`; la UI usa `collectAsStateWithLifecycle()`.
- `UiState` como `sealed interface`: `Cargando`, `Listo(datos)`, `Error(mensaje)`; las
  acciones (llamar, finalizar) tienen su propio estado `enviando` para evitar doble toque.
- Los ViewModels dependen de la **interfaz** `IotRepository`, nunca de Retrofit.

## Refresco periódico (sala, consultorio, dispositivo)
- `flow { while (true) { emit(repo.sala()); delay(REFRESCO_APP_MS) } }` convertido con
  `stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), Cargando)`; el valor de
  `REFRESCO_APP_MS` vive en un solo lugar de la app y coincide con `API_IOT.md`.
- Así solo consulta mientras la pantalla está visible (`collectAsStateWithLifecycle` deja de
  recolectar en segundo plano y el flujo se detiene).
- Un fallo no rompe la pantalla: conserva los últimos datos y muestra "Sin conexión".

## Fase 2: datos falsos
- `IotRepositoryFalso` con los datos del pizarrón: citas C001–C005 del mismo día
  (Juan P., Luis S., Carlos O., Andrea L., Sandra M.), asientos A1 y A3 ocupados, V1 y V3
  encendidos, C1 libre; simula aprobar/rechazar QR y llamar/finalizar en memoria.
- Elegir repositorio con `buildConfigField("Boolean", "USAR_DATOS_FALSOS", ...)` en debug.
- Los DTOs y modelos deben ser los mismos que usará la fase 4 (según `API_IOT.md`).

## Diseño
- Material 3; colores y tipografía alineados a `docs/design/system.md` (mapear tokens a
  `ui/theme/Color.kt`); no inventar una paleta.
- Accesible: textos ≥ 14 sp, estados con **texto e icono**, no solo color; botones ≥ 48 dp;
  `contentDescription` en iconos; funciona en vertical en celular.
- Textos en español en `res/values/strings.xml`.

## Privacidad
- Solo nombre + inicial del apellido, folio y hora. Nada de motivo, servicio ni teléfono.
- Registros históricos: no se muestran al Asistente ni por navegación directa.

## Pruebas
- Unitarias de cada ViewModel con `IotRepositoryFalso` y `kotlinx-coroutines-test`:
  carga, error, botón deshabilitado, sin doble envío, rol sin acceso a registros.
- Previews de Compose (`@Preview`) por pantalla con datos falsos.

## Lista de verificación antes de decir "listo"
- [ ] Cada pantalla funciona con el repositorio falso y luego con el real sin cambiar la UI.
- [ ] El refresco se detiene fuera de pantalla y usa la constante de su único lugar.
- [ ] Asistente no ve Registros; "Finalizar" pide confirmación y no completa la cita.
- [ ] Estados distinguibles sin color; textos en `strings.xml`.
- [ ] `.\gradlew.bat test` pasa y hay `@Preview` de cada pantalla.
