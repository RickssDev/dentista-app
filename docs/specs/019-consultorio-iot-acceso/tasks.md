---
spec: 019-consultorio-iot-acceso
plan: plan.md
status: approved
impl_base: 845637d
---

# Tareas · 019 Maqueta del consultorio: acceso con QR, sala de espera y turno

Formato:
`- [ ] T### [P] <verbo + qué> — <archivos> — hecho cuando: <criterio> — cubre: CA# — depende: T###`
- T001–T089: trabajo. T090–T099: reservadas.
- `[P]` = paralelizable con las demás `[P]` de su grupo una vez cumplidas sus dependencias.
- Lo generado por un comando cuenta como un archivo.
- Rutas de la app Ionic: `app/…` = `maqueta-iot/app/…`. Las rutas `main/…`, `test/…` y `res/…` de las
  tareas obsoletas eran de la app Kotlin retirada (`maqueta-iot/android/`).
- Orden por fases del módulo (`CLAUDE.md`): app Ionic con datos falsos → backend → simulador → conexión
  y QR web → firmware. Cada tarea termina con sus suites en verde y un commit.

## Constitution Check
Se mantiene el del [plan](plan.md). Revisión del desglose:

| Principio | Resultado | Cómo lo respeta el desglose |
|---|---|---|
| P2 Tests por feature | ✅ | La constitución no exige TDD: cada tarea de implementación incluye su test en la misma tarea y ninguna queda después de la integración |
| P3 Dependencias con ADR | ✅ | T069 (app, ADR 0008), T050 (web) y T060 (firmware, ADR 0007) instalan solo lo verificado, con versión fija; `cadena-suministro.test.js` (T050) lo comprueba para la web y la app |
| P6/P7 Migraciones | ✅ | T030–T032 toman respaldo, solo expand, prueba sobre base vacía; van antes de cualquier código que las use |
| P8 Autorización | ✅ | T044 monta los middlewares; T045 prueba cada ruta por rol |
| P10 Secretos | ✅ | T070 comprueba `git check-ignore`; T047 imprime la clave una sola vez; T060 usa plantilla de `secrets.h` |
| P11 Vulnerabilidades | ✅ | T050 y T069 corren `npm audit --audit-level=high` en la web y en la app tras instalar |
| P14 Correlación | ✅ | T035 antes de T044 |
| P15 Logs | ✅ | T046 |
| P16 Accesibilidad | ✅ | Contraste en T072; toque mínimo en T077; revisión manual en el navegador y el emulador en T028 y T055 |
| P20 Solo tokens | ✅ | T001/T089 incorporan la regla al sistema antes de la UI; T072 prueba `tokens.css` contra `system.md`; T077 prohíbe literales; T051 sin literales |
| P5 Producción | ➖ | Alcance local: T096–T098 no aplican |

## Preparación
- [x] T001 Incorporar al sistema la regla de la app móvil y las vistas nuevas del inventario — `docs/design/system.md`, `docs/design/system.html` — hecho cuando: "Reglas de uso" incluye la regla de `design.md` (botón en `--primary-700`, contorno `--color-text-muted`, 48 dp) y el inventario lista las 10 vistas de la app y el modal "Código de acceso", con su fila en "Decisiones"
- [-] T002 Versionar la base del proyecto Android con `compileSdk 37` — `maqueta-iot/android/ (generado por Android Studio, plantilla Empty Activity)`, `maqueta-iot/android/app/build.gradle.kts` — hecho cuando: `gradlew assembleDebug` termina bien y `git check-ignore` confirma que `local.properties`, `.gradle/` y `build/` quedan fuera — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: los archivos generados por Android Studio quedaron dentro del commit 2dc6edb (estaban preparados con `git add` por el IDE); aquí se versionan `compileSdk 37` y `gradle-daemon-jvm.properties`. `assembleDebug` OK el 2026-11-10; `git check-ignore` confirma `local.properties`, `.gradle/`, `build/`, `app/build/`, `.idea/`.
- [-] T003 Añadir las dependencias del ADR 0007, el plugin de serialización y los campos `BASE_URL` y `USAR_DATOS_FALSOS` — `maqueta-iot/android/gradle/libs.versions.toml`, `maqueta-iot/android/build.gradle.kts`, `maqueta-iot/android/app/build.gradle.kts` — hecho cuando: `gradlew assembleDebug` termina bien con las versiones exactas del ADR — depende: T002 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: A31 — `mockwebserver3` 5.5.1 resuelve y compila (`assembleDebug` y `testDebugUnitTest` OK, 2026-11-10); frase de la prueba de concepto precisada en el ADR 0007. `BASE_URL` sale de `api.url` en `local.properties` (por defecto `10.0.2.2`) y `USAR_DATOS_FALSOS` de `datos.falsos` (por defecto `true` en debug, `false` en release).
- [-] T004 Declarar permisos y HTTP en claro solo en debug — `maqueta-iot/android/app/src/main/AndroidManifest.xml`, `maqueta-iot/android/app/src/debug/AndroidManifest.xml`, `maqueta-iot/android/app/src/debug/res/xml/network_security_config.xml` — hecho cuando: el build debug alcanza `http://10.0.2.2:3000/health` y el manifiesto principal no permite HTTP en claro — depende: T003 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: manifiestos combinados comprobados (debug: `usesCleartextTraffic="true"` + `network_security_config`; release: `"false"`). Además `allowBackup="false"` para que la sesión no se respalde (TM13). La llamada real a `/health` desde el emulador se comprueba con la API en T055.
- [-] T005 Probar que el build release no permite HTTP en claro — `test/seguridad/NetworkSecurityTest.kt` — hecho cuando: el test lee el manifiesto principal y falla si aparece `usesCleartextTraffic="true"` o una configuración de red sin `cleartextTrafficPermitted="false"` — depende: T004 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 4 tests en verde; comprobado rompiendo el control (manifiesto principal con `usesCleartextTraffic="true"` → el test falla) y restaurado.

## Tests (antes de implementar)
La constitución (P2) pide test antes de integrar, no TDD: cada tarea de implementación escribe y
pasa su propio test. Las tareas solo de test son T045, T046, T058 y T059.

## Implementación

### Fase 2 (retirada) · App Kotlin
Tareas hechas y obsoletas por el cambio a Ionic; el código queda en el historial de git.
- [-] T006 Crear los colores de la app desde los tokens con sus pruebas — `main/ui/theme/Color.kt`, `test/ui/theme/ColoresSistemaTest.kt`, `test/ui/theme/ColoresContrasteTest.kt` — hecho cuando: los valores coinciden con la tabla de `docs/design/system.md` y todos los pares de `design.md` dan ≥ 4.5:1 (y el par prohibido se detecta) — cubre: CA11 — depende: T001, T003 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 6 tests en verde; comprobado rompiendo `--color-bg` y añadiendo el par prohibido a los pares de texto (los tres casos fallan) y restaurado. Los colores de la plantilla siguen hasta T007 para que compile `Theme.kt`.
- [-] T007 Configurar tipografía Plus Jakarta Sans y el tema sin color dinámico — `main/ui/theme/Type.kt`, `main/ui/theme/Theme.kt`, `res/font/ (fuentes OFL de Plus Jakarta Sans)` — hecho cuando: compila y las previews usan la fuente — depende: T006 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: fuente variable `PlusJakartaSans[wght].ttf` (OFL-1.1) de github.com/google/fonts como `res/font/plus_jakarta_sans.ttf`; también se quitaron de `Color.kt` los colores de la plantilla que dejó T006 (cambio trivial). `assembleDebug` y tests OK.
- [-] T029 Definir las medidas de la app (toque mínimo 48 dp) y probar que los componentes táctiles las usan — `main/ui/theme/Dimens.kt`, `test/ui/theme/TamanoTactilTest.kt` — hecho cuando: `Dimens.toqueMinimo` ≥ 48 dp y el test (lectura de las fuentes de `ui/`) falla si un botón, opción de menú, tarjeta o celda táctil no usa `heightIn(min = Dimens.toqueMinimo)`; comprobado rompiendo un componente — depende: T007 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: aún no hay pantallas; la detección se comprueba con el caso de control (un `Button` sin el mínimo da 1 infracción, con él 0). El escaneo real de `ui/` se vuelve efectivo desde T017.
  - nota: añadida por /analyze A8 (2026-11-10)
- [-] T008 [P] Definir modelos de dominio (Etapa, Motivo, Cita, Asiento, Sala…) y constantes de `API_IOT.md` — `main/data/model/Modelos.kt`, `main/data/Constantes.kt` — hecho cuando: compila; `REFRESCO_APP_MS` existe solo aquí — depende: T003 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: compila; `REFRESCO_APP_MS` y `PREFIJO_QR` solo en `data/Constantes.kt`.
- [-] T009 [P] Escribir `ApiResponse`, `ApiError` y los DTOs del contrato con su test — `main/data/remote/ApiResponse.kt`, `main/data/remote/dto/IotDtos.kt`, `test/data/remote/DtosTest.kt` — hecho cuando: el test deserializa los ejemplos JSON de `API_IOT.md` (y el `user` del login en snake_case) — depende: T003 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 11 tests en verde: leen los bloques JSON de `API_IOT.md` (cita, QR, validación, citas de hoy, recorrido, sala, registros, error) y el login en snake_case; un Paciente da usuario nulo.
- [-] T010 Declarar las interfaces `IotRepository` y `AuthRepository` — `main/data/repo/IotRepository.kt`, `main/data/repo/AuthRepository.kt` — hecho cuando: compila con una función por endpoint del contrato y login/logout — depende: T008 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: compila; añade `Resultado` (Exito/Fallo con `sesionVencida`) y `Sesion` en los mismos archivos.
- [-] T011 Implementar `IotRepositoryFalso` con los datos del pizarrón y su test — `main/data/repo/IotRepositoryFalso.kt`, `test/data/repo/IotRepositoryFalsoTest.kt` — hecho cuando: el test comprueba 5 citas (C001–C005), A1 y A3 ocupados, V1 y V3 encendidos, aprobar/rechazar QR, llamar y finalizar en memoria — cubre: CA25 — depende: T010 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 7 tests en verde. QR de prueba: `consultorio:v1:demo-c001` … `demo-c005` (C004 cancelada, C001 y C005 ya en sala). Simula sentarse en el primer asiento libre al aprobar y levantarse al llamar.
- [-] T012 Implementar la sesión en DataStore y `AuthRepositoryFalso` — `main/data/session/SessionStore.kt`, `main/data/repo/AuthRepositoryFalso.kt` — hecho cuando: compila; el falso acepta `admin@demo`/`asistente@demo` y rechaza un Paciente — cubre: CA22 — depende: T010 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: compila. Cuentas de prueba con contraseña `demo1234`: `admin@demo`, `asistente@demo` y `paciente@demo` (rechazada). `AlmacenSesion` permite usar la versión en memoria en las pruebas.
- [-] T013 Crear `AppContainer` y la clase `Application` que eligen repositorio falso o real por `USAR_DATOS_FALSOS` — `main/AppContainer.kt`, `main/ConsultorioApp.kt`, `maqueta-iot/android/app/src/main/AndroidManifest.xml` — hecho cuando: la app arranca con el repositorio falso en debug — depende: T011, T012 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: instalada en el emulador (Pixel_6_API_31): arranca con `ConsultorioApp` y el repositorio falso, sin fallos en el log de errores. La rama remota se conecta en T055.
- [-] T014 [P] Escribir el parser `QrPayload` con su test — `main/util/QrPayload.kt`, `test/util/QrPayloadTest.kt` — hecho cuando: acepta solo `consultorio:v1:<token>` (rechaza prefijo, versión, vacío y espacios); se usa para mostrar un aviso inmediato, nunca para evitar el envío a la API — cubre: CA21 — depende: T003 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: A28 — el parser solo da un aviso inmediato; la app siempre envía lo leído a la API (documentado en `QrPayload`). Token base64url de 1 a 64 caracteres. 5 tests en verde.
- [-] T015 [P] Escribir el formato del paciente (nombre + inicial) con su test — `main/util/Formato.kt`, `test/util/FormatoPacienteTest.kt` — hecho cuando: "Juan Pérez" → "Juan P." y nunca se muestra el apellido completo — cubre: CA18 — depende: T003 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 4 tests en verde; también da formato a horas e instantes ISO.
- [-] T016 Escribir todos los textos de la app y el mapeo motivo → texto e icono con su test — `res/values/strings.xml`, `main/ui/escaner/MotivoMensaje.kt`, `test/ui/escaner/MotivoMensajeTest.kt` — hecho cuando: los 7 motivos tienen texto e icono distintos (`when` exhaustivo) — cubre: CA5 — depende: T008 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 4 tests en verde; `strings.xml` reúne los textos de todas las pantallas de la fase 2 (sin valores de constantes).
- [-] T068 Crear los componentes comunes de las pantallas (cargando, error con reintento, vacío, aviso y tarjeta de acción) — `main/ui/comun/Estados.kt`, `main/ui/comun/TarjetaAccion.kt` — hecho cuando: compila y `TamanoTactilTest` pasa sobre ellos (botones y tarjetas con `Dimens.toqueMinimo`); el error usa la región de aviso para lectores de pantalla — depende: T016, T029 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: añadida durante /implement: evitar repetir los estados en 10 pantallas; aprobada por el usuario el 2026-11-10
  - nota: `TamanoTactilTest` en verde sobre `ui/comun`; errores y avisos con región viva para TalkBack.
- [-] T017 Construir la pantalla de login con su ViewModel y test — `main/ui/login/LoginScreen.kt`, `main/ui/login/LoginViewModel.kt`, `test/ui/login/LoginViewModelTest.kt` — hecho cuando: el test cubre enviando, error de `message`, Paciente rechazado sin guardar sesión — cubre: CA22 — depende: T013, T016 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 5 tests en verde (y `TamanoTactilTest` ya revisa el login). Archivo extra justificado: logos de `frontend/src/assets` copiados a `res/drawable` (blancos, sobre el rosa primario como en el panel web).
- [-] T018 Construir el menú lateral por rol con su test — `main/ui/menu/MenuLateral.kt`, `main/ui/menu/OpcionesMenu.kt`, `test/ui/menu/MenuPorRolTest.kt` — hecho cuando: Administrador ve 7 opciones y Asistente 6 (sin Registros); opciones ≥ 48 dp — cubre: CA22 — depende: T029, T016 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 4 tests en verde; `TamanoTactilTest` revisa las opciones (≥ 48 dp). Cabecera rosa con el logo blanco como el `sidebar` del panel.
- [-] T019 Construir Inicio con resumen del día y su test — `main/ui/inicio/InicioScreen.kt`, `main/ui/inicio/InicioViewModel.kt`, `test/ui/inicio/InicioViewModelTest.kt` — hecho cuando: el test comprueba saludo por rol y conteos del día con el repositorio falso — cubre: CA25 — depende: T013, T016 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 3 tests en verde; el resumen no cuenta las canceladas.
- [-] T020 Construir "Citas de hoy" con filtros por etapa y su test — `main/ui/citas/CitasHoyScreen.kt`, `main/ui/citas/CitasHoyViewModel.kt`, `test/ui/citas/CitasHoyViewModelTest.kt` — hecho cuando: el test cubre orden por hora, filtro por etapa y "No hay citas para hoy" — cubre: CA25, CA18 — depende: T013, T015, T016 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 4 tests en verde; `etapaUi` (texto + icono por etapa) vive aquí y lo reutiliza el detalle.
- [-] T021 Construir el detalle de la cita con su recorrido y su test — `main/ui/citas/DetalleCitaScreen.kt`, `main/ui/citas/DetalleCitaViewModel.kt`, `test/ui/citas/DetalleCitaViewModelTest.kt` — hecho cuando: el test cubre escaneos con motivo, entrada y salida y "Sin movimientos todavía" — cubre: CA26 — depende: T020 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 4 tests en verde; los rechazos muestran el texto del motivo con `MotivoMensaje`.
- [-] T022 Construir el escáner (CameraX + ML Kit) con su ViewModel y test — `main/ui/escaner/EscanerScreen.kt`, `main/ui/escaner/EscanerViewModel.kt`, `test/ui/escaner/EscanerViewModelTest.kt` — hecho cuando: el test comprueba que un QR produce una sola validación y que un código con formato inválido **también se envía a validar** (la API lo registra como `formato_invalido`); en debug existe "pegar payload" — cubre: CA3, CA21 — depende: T014, T016 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: corregida por /analyze A1 (2026-11-10)
  - nota: A1 y A28 — 5 tests en verde: un QR = una validación; formato inválido también se envía (aviso previo solo informativo); error sin reintento automático. La cámara se libera al validar o salir; "pegar código" solo con `BuildConfig.DEBUG`. Cámara real: se prueba en T028/T055.
- [-] T023 Construir la tarjeta de resultado del escaneo y su test — `main/ui/escaner/ResultadoScreen.kt`, `main/ui/escaner/TarjetaResultado.kt`, `test/ui/escaner/ResultadoEstadoTest.kt` — hecho cuando: aprobado muestra ✓, nombre + inicial, hora y "Puerta 1 abriéndose"; rechazado muestra ✕ y el motivo; error de red con reintento — cubre: CA3, CA5, CA6, CA18 — depende: T022 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 5 tests en verde sobre `presentacion()` (sin Compose): aprobado con puerta 1, los 7 motivos con su texto e icono, error con reintento. K2 se revisa a mano en T028.
- [-] T024 Construir la sala (cuadrícula 2×3, lista de espera, aviso sin conexión) y su test — `main/ui/sala/SalaScreen.kt`, `main/ui/sala/SalaViewModel.kt`, `test/ui/sala/SalaViewModelTest.kt` — hecho cuando: el test comprueba refresco cada `REFRESCO_APP_MS` con `WhileSubscribed`, "Sin sensor" en deshabilitados, ventilador solo donde existe y aviso con la hora del último latido — cubre: CA10, CA11, CA12 — depende: T013, T015, T016 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 6 tests en verde dos veces (asíncronos): refresco con `WhileSubscribed` que se detiene al dejar de observar, cuadrícula del pizarrón, "Sin sensor", aviso con la hora del último latido y datos conservados ante un fallo.
- [-] T025 Construir el consultorio (llamar siguiente, finalizar con confirmación) y su test — `main/ui/consultorio/ConsultorioScreen.kt`, `main/ui/consultorio/ConsultorioViewModel.kt`, `test/ui/consultorio/ConsultorioViewModelTest.kt` — hecho cuando: el test cubre botón deshabilitado con motivo, sin doble envío, confirmación y aviso de expediente pendiente — cubre: CA13, CA14, CA15 — depende: T013, T016 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 6 tests en verde dos veces. El test de doble envío detectó que la guarda leía el estado combinado (aún sin actualizar); ahora lee la bandera `enviando` directa.
- [-] T026 Construir los registros históricos (4 pestañas, día, paginado) y su test — `main/ui/registros/RegistrosScreen.kt`, `main/ui/registros/RegistrosViewModel.kt`, `test/ui/registros/RegistrosViewModelTest.kt` — hecho cuando: el test cubre cada pestaña, vacío y error — cubre: CA17 — depende: T013, T016 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 4 tests en verde: las 4 pestañas, día anterior sin pasar de hoy, vacío, paginado de 20 y error con reintento.
- [-] T027 Construir el estado de la maqueta y su test — `main/ui/dispositivo/EstadoMaquetaScreen.kt`, `main/ui/dispositivo/EstadoMaquetaViewModel.kt`, `test/ui/dispositivo/EstadoMaquetaViewModelTest.kt` — hecho cuando: el test cubre en línea / sin conexión con hora del último latido y órdenes pendientes — cubre: CA12 — depende: T013, T016 — obsoleta: la app pasa de Kotlin a Ionic + React (decisión del usuario, 2026-11-10; ADR 0008)
  - nota: 3 tests en verde dos veces (asíncronos).

### Fase 2 · App Ionic con datos falsos (menús y pantallas navegables)
- [x] T069 Crear el paquete de la app (Vite + React 19 + Ionic 9 + Capacitor 8) — `app/package.json` (con `package-lock.json`, generado por npm install), `app/vite.config.js`, `app/index.html` — hecho cuando: `npm install --before=2026-11-03` instala las versiones exactas del ADR 0008; `npm audit --audit-level=high` sin altas ni críticas (resultado en una nota); `npm test` corre con Vitest + jsdom; `index.html` declara la política de contenido de TM17 (`script-src 'self'`, `style-src 'self' 'unsafe-inline'`, `connect-src` con el origen de `VITE_API_URL` escrito por Vite al construir) — cubre: TM17 — depende: T001
  - nota: instalado con `--before=2026-11-03`; `npm audit --audit-level=high`: 0 altas y 0 críticas (10 moderadas en @ionic/react, react-router 6 y transitivas: se revisan en /review). `npm test` corre (sin pruebas todavía). CSP en `index.html` completada por un plugin de `vite.config.js` (estricta al construir; en desarrollo permite el script en línea de React y `ws:`). React 19.2.4 y Vite 7.3.7, las de `frontend/` (ADR 0008 ajustado). `node_modules/` queda fuera de git hasta T070 (no se añade).
- [x] T089 Añadir los recursos de la app y actualizar el inventario del sistema — `app/public/` (fuente Plus Jakarta Sans OFL y logos, copiados con un comando desde frontend/src/assets y la fuente verificada), `docs/design/system.md`, `docs/design/system.html` — hecho cuando: la fuente y los logos existen en public/; el inventario y la regla de la app dicen Ionic y px en lugar de Kotlin y dp — depende: T069
  - nota: fuente `public/fuentes/plus-jakarta-sans.ttf` (OFL, la misma verificada antes, recuperada del historial de git) y logos de `frontend/src/assets` en `public/logos/`; inventario de `system.md` con los componentes Ionic y 48 px; `system.html` ajustado.
- [x] T070 Generar el proyecto Android con Capacitor y endurecer su manifiesto — `app/android/` y `app/capacitor.config.json` (generados por npx cap init y npx cap add android), `app/android/app/src/main/AndroidManifest.xml`, `maqueta-iot/.gitignore` — hecho cuando: `appId` `mx.dentissa.consultorio`, `CapacitorHttp` habilitado y `loggingBehavior: "debug"`; manifiesto principal con `allowBackup="false"` y `usesCleartextTraffic="false"`; `gradlew assembleDebug` termina bien; `git check-ignore` deja fuera `app/node_modules/`, `app/dist/`, `app/.env`, `app/android/local.properties`, `.gradle/` y `build/` — cubre: TM13, TM18 — depende: T069
  - nota: 2026-11-10 — proyecto Android generado, manifiesto endurecido y `.gitignore` comprobado con `git check-ignore`; falta correr `gradlew assembleDebug` para cerrarla (se cortó la sesión por límite de uso)
  - nota: `gradlew assembleDebug`: BUILD SUCCESSFUL (2026-11-10).
- [x] T071 Permitir HTTP en claro solo en debug y probarlo — `app/android/app/src/debug/AndroidManifest.xml`, `app/android/app/src/debug/res/xml/network_security_config.xml`, `app/src/seguridad/seguridadRed.test.js` — hecho cuando: el test falla si el manifiesto principal permite HTTP en claro o respaldo, si no existe la configuración debug o si `capacitor.config.json` no limita los logs a debug; comprobado rompiéndolo — cubre: TM13, TM18 — depende: T070
  - nota: 4 pruebas en verde; comprobado rompiendo el manifiesto principal (`usesCleartextTraffic="true"` → falla) y restaurado. El manifiesto debug combinado tiene la configuración de red y `allowBackup="false"`.
- [x] T072 Crear los tokens del sistema y el tema de Ionic con sus pruebas — `app/src/estilos/tokens.css`, `app/src/estilos/tema.css`, `app/src/estilos/tokens.test.js` — hecho cuando: los valores de `tokens.css` coinciden con la tabla de `docs/design/system.md`, los pares de design.md dan ≥ 4.5:1 (contornos ≥ 3:1) y el par prohibido se detecta; `tema.css` conecta `--ion-*` con los tokens y fija 48 px de toque mínimo — cubre: CA11 — depende: T089
  - nota: 7 pruebas en verde. Además de los colores de system.md, `tokens.css` define las medidas de design.md (48 px de toque, 16 px de margen, 8/12/24 px de espacio, 72 px de tarjeta) como tokens de la app.
- [x] T073 Escribir las constantes y los convertidores del contrato con su prueba — `app/src/datos/constantes.js`, `app/src/datos/contrato.js`, `app/src/datos/contrato.test.js` — hecho cuando: el test convierte los bloques JSON de `API_IOT.md` (cita, QR, validación, citas de hoy, recorrido, sala, registros, error) y el login en snake_case; un Paciente no es usuario de la app; `REFRESCO_APP_MS` solo existe en `constantes.js` y coincide con la tabla §1 de `API_IOT.md` (el test la lee) — cubre: CA22 — depende: T069
  - nota: 12 pruebas en verde; `REFRESCO_APP_MS` comparada con la tabla §1 del contrato.
- [x] T074 Implementar el repositorio y el login falsos con los datos del pizarrón — `app/src/datos/repositorioFalso.js`, `app/src/datos/authFalso.js`, `app/src/datos/repositorioFalso.test.js` — hecho cuando: el test comprueba 5 citas (C001–C005), A1 y A3 ocupados con V1 y V3, los 7 motivos, llamar y finalizar en memoria y que todo intento queda en registros; cuentas `admin@demo`/`asistente@demo` (Paciente rechazado) — cubre: CA25 — depende: T073
  - nota: 11 pruebas en verde. Las reglas del repositorio falso (motivos, turno) están declaradas como solo de demostración (P17); el login falso devuelve la sesión y la guarda quien llama (`sesion.js`, T078).
- [x] T075 Escribir el parser del QR y el formato del paciente con su prueba — `app/src/util/qr.js`, `app/src/util/formato.js`, `app/src/util/util.test.js` — hecho cuando: el parser acepta solo `consultorio:v1:<token>` (A28: solo es aviso, nunca evita el envío) y "Juan Pérez" → "Juan P." sin apellido completo — cubre: CA21, CA18 — depende: T073
  - nota: 9 pruebas en verde. A28 — `qr.js` documenta que el parser solo da un aviso y nunca evita el envío a la API.
- [x] T076 Escribir los textos e iconos de motivos y etapas con su prueba — `app/src/util/textos.js`, `app/src/util/textos.test.js` — hecho cuando: los 7 motivos y las 5 etapas tienen texto e icono distintos, con un mensaje genérico para un motivo desconocido — cubre: CA5 — depende: T073
  - nota: 4 pruebas en verde; iconos de `ionicons/icons`.
- [x] T077 Crear los componentes comunes y las reglas de estilo con su prueba — `app/src/componentes/Estados.jsx`, `app/src/componentes/TarjetaAccion.jsx`, `app/src/estilos/reglas.test.js` — hecho cuando: cargando, error con reintento, vacío y aviso usan una región `role="status"`; el test exige 48 px de toque en `tema.css`, que ningún `.jsx`/`.css` fuera de `tokens.css`/`tema.css` tenga colores o tamaños literales (con control positivo) y que ningún componente anule la altura mínima; además, `index.html` tiene política de contenido y ningún componente usa `dangerouslySetInnerHTML` — cubre: CA11, TM17 — depende: T072, T076
  - nota: 15 pruebas en verde (con las de T072); comprobado rompiendo un componente (`dangerouslySetInnerHTML`, estilo en línea y color literal → 3 casos fallan) y restaurado. Archivo extra justificado: las clases de los componentes comunes van en `tema.css`, que solo usa tokens.
- [x] T078 Construir el login y la sesión con su prueba — `app/src/paginas/Login.jsx`, `app/src/datos/sesion.js`, `app/src/paginas/Login.test.jsx` — hecho cuando: el test (por texto) cubre faltan datos, enviando, `message` de error, Paciente rechazado sin guardar sesión y sin doble envío; la sesión se guarda con `@capacitor/preferences` — cubre: CA22 — depende: T074, T077
  - nota: 6 pruebas en verde dos veces (asíncronas). Los campos son `<input>` nativos con etiqueta (se prueban en jsdom y funcionan con TalkBack); sin doble envío con una referencia, no con el estado. Archivo extra justificado: clases del login en `tema.css` (solo tokens).
- [x] T079 Construir el menú lateral por rol con su prueba — `app/src/componentes/MenuLateral.jsx`, `app/src/componentes/opcionesMenu.js`, `app/src/componentes/MenuLateral.test.jsx` — hecho cuando: Administrador ve 7 opciones y Asistente 6 (sin Registros) en el orden del diseño; cabecera rosa con el logo blanco y "Cerrar sesión" — cubre: CA22 — depende: T077, T078
  - nota: 5 pruebas en verde. En jsdom, `IonMenuToggle` oculta sus hijos y el texto de `IonLabel` no se puede consultar: las opciones usan `<span>` y el menú se cierra con una referencia al `IonMenu` (`menuController` no existe en @ionic/react 9). Archivo extra justificado: clases del menú en `tema.css`.
- [x] T080 Construir Inicio con el resumen del día y su prueba — `app/src/paginas/Inicio.jsx`, `app/src/paginas/Inicio.test.jsx` — hecho cuando: saludo por rol y conteos del día por etapa tal como los da el repositorio (P17: con datos "rotos" se muestran tal cual) — cubre: CA25 — depende: T074, T077
  - nota: 5 pruebas en verde dos veces, incluido el caso P17 con datos "rotos" que se muestran tal cual. Las páginas devuelven solo su contenido: la barra y `IonPage` los pone `App.jsx` (T028). Archivo extra justificado: clases de página en `tema.css`.
- [x] T081 Construir "Citas de hoy" con filtros por etapa y su prueba — `app/src/paginas/CitasHoy.jsx`, `app/src/paginas/CitasHoy.test.jsx` — hecho cuando: muestra la lista en el orden que da el repositorio, también con datos "rotos" que se muestran tal cual (P17), filtro por etapa, "No hay citas para hoy" y error con reintento — cubre: CA25, CA18 — depende: T074, T075, T076, T077
  - nota: 6 pruebas en verde dos veces, incluido el caso P17 (orden del repositorio aunque no sea por hora). Filas como `<button>` nativos (se prueban por texto y son accesibles). Archivo extra justificado: clases en `tema.css`.
- [x] T082 Construir el detalle de la cita con su recorrido y su prueba — `app/src/paginas/DetalleCita.jsx`, `app/src/paginas/DetalleCita.test.jsx` — hecho cuando: escaneos con motivo, entrada y salida en orden y "Sin movimientos todavía" — cubre: CA26 — depende: T081
  - nota: 4 pruebas en verde. Archivo extra justificado: clases en `tema.css`.
- [x] T083 Construir el escáner (lector de ML Kit y "pegar código") con su prueba — `app/src/paginas/Escaner.jsx`, `app/src/datos/escaner.js`, `app/src/paginas/Escaner.test.jsx` — hecho cuando: con el plugin simulado, el botón "Escanear QR" abre el lector y un código produce una sola validación; un formato inválido **también se envía** a validar (A1); permiso denegado y módulo de Google ausente muestran explicación, "Abrir ajustes" y "Pegar código"; el error no reintenta solo; "pegar código" aparece en el navegador y como respaldo en Android (permiso o módulo ausente) y su texto va a la misma validación — cubre: CA3, CA21 — depende: T075, T076
  - nota: 8 pruebas en verde dos veces con el lector simulado: una validación por código, formato inválido enviado (A1), sin permiso (ajustes + pegar), sin módulo de Google (pegar valida igual), navegador sin lector, error sin reintento automático. La tarjeta de resultado se inyecta (`renderResultado`) y la pone T084.
  - nota: 2026-11-10 — corregido en la verificación manual de T028: en Android se pedía el permiso CAMERA, que no está declarado, y el lector nunca abría. El lector de Google no lo necesita; ahora solo se pide en iOS y el módulo de Google solo se comprueba en Android (`escaner.test.js`, 4 pruebas).
  - nota: 2026-11-10 — refinado a pedido del usuario: vista de cámara propia con `startScan()` (marco rosa, ayuda y "Cancelar"; ML Kit empaquetado, sin la pantalla ni el módulo de Google Play) y permiso CAMERA declarado en el manifiesto. design.md, plan y ADR 0008 actualizados. 120 pruebas en verde.
- [x] T084 Construir la tarjeta de resultado del escaneo y su prueba — `app/src/componentes/TarjetaResultado.jsx`, `app/src/componentes/TarjetaResultado.test.jsx` — hecho cuando: aprobado con nombre + inicial, hora y "Puerta 1 abriéndose"; rechazado con el texto e icono de cada motivo; error de red con reintento — cubre: CA3, CA5, CA6, CA18 — depende: T083
  - nota: 3 pruebas en verde (los 7 motivos con su texto e icono). Comprobé que todos los iconos importados de ionicons existen (`doorOpenOutline` no existía: se usa `enterOutline`). Archivo extra justificado: clases en `tema.css`.
- [x] T085 Construir la sala con refresco periódico y su prueba — `app/src/paginas/Sala.jsx`, `app/src/datos/useSondeo.js`, `app/src/paginas/Sala.test.jsx` — hecho cuando: con temporizadores falsos refresca cada `REFRESCO_APP_MS` solo mientras la página está visible; cuadrícula A4–A6 / A1–A3, "Sin sensor", ventilador solo donde existe y aviso con la hora del último latido; pruebas asíncronas corridas dos veces — cubre: CA10, CA11, CA12 — depende: T074, T077
  - nota: 6 pruebas en verde dos veces con temporizadores falsos. `useSondeo` consulta solo con `activo` (lo fija `App.jsx` según la página visible, T028) y con la app visible (`document.visibilityState`). Archivo extra justificado: clases en `tema.css`.
- [x] T086 Construir el consultorio (llamar siguiente y finalizar con confirmación) y su prueba — `app/src/paginas/Consultorio.jsx`, `app/src/paginas/Consultorio.test.jsx` — hecho cuando: la disponibilidad de "Llamar siguiente" sale de lo que da el repositorio (en consulta / en espera) con su motivo, también con datos "rotos" que se muestran tal cual (P17), sin doble envío, confirmación antes de finalizar y aviso de expediente pendiente — cubre: CA13, CA14, CA15 — depende: T085
  - nota: 6 pruebas en verde dos veces, incluido el caso P17. La confirmación es un diálogo propio (`role="alertdialog"`) en lugar de `IonAlert`, que no se puede probar en jsdom; mismo comportamiento que pide design.md. Archivo extra justificado: clases en `tema.css`.
- [x] T087 Construir los registros históricos (4 pestañas, día, paginado) y su prueba — `app/src/paginas/Registros.jsx`, `app/src/paginas/Registros.test.jsx` — hecho cuando: cada pestaña, día anterior sin pasar de hoy, vacío, "Cargar más" y error con reintento — cubre: CA17 — depende: T074, T077
  - nota: 5 pruebas en verde dos veces. Pestañas propias (`role="tablist"`) en lugar de `IonSegment`, que no se puede probar en jsdom. Archivo extra justificado: clases en `tema.css`.
- [x] T088 Construir el estado de la maqueta y su prueba — `app/src/paginas/EstadoMaqueta.jsx`, `app/src/paginas/EstadoMaqueta.test.jsx` — hecho cuando: en línea / sin conexión con la hora del último latido y órdenes pendientes — cubre: CA12 — depende: T085
  - nota: 3 pruebas en verde dos veces (temporizadores falsos); reutiliza `useSondeo` y las clases de la tarjeta de resultado.
- [x] T028 Conectar rutas, menú lateral y barra superior de la app — `app/src/main.jsx`, `app/src/App.jsx`, `app/src/App.test.jsx` — hecho cuando: el test (por texto) comprueba que sin sesión se ve el login y que un Asistente que abre `/registros` no ve la página; `npm test` y `npm run build` pasan · verificación manual: en el navegador a 390 px (`npm run dev`) y en el emulador (`npx cap run android`), login con datos falsos, el menú abre y cada opción navega, "pegar código" muestra aprobado y rechazado, llamar y finalizar cambian la sala; contraste y toque revisados; sin violaciones de CSP en la consola con `npm run dev` y con el build; K2 en la tarjeta de resultado — cubre: CA22, TM17 — depende: T071, T078, T079, T080, T081, T082, T083, T084, T085, T086, T087, T088
  - nota: verificación manual OK 2026-11-10 (usuario): "se ve bien" en su Android con la APK y "funciona el cancelar" del escáner
  - nota: tarea adaptada en el `--redo` del 2026-11-10: antes conectaba la navegación de la app Kotlin
  - nota: 2026-11-10 — código listo: 4 pruebas de rutas y guardas, `npm test` 116/116, `npm run build` con CSP estricta y `cap sync` OK. Pendiente la verificación manual del usuario en el navegador y el emulador.

### Fase 3 · Backend y base de datos local
- [x] T030 Crear la migración de tablas IoT y su excepción en `.gitignore` — `backend/db/migrations/001_iot_tablas.sql`, `backend/.gitignore` — hecho cuando: con respaldo local previo, se aplica dos veces sin error (idempotente) en la BD de Docker y `git check-ignore` no ignora la migración
  - nota: respaldo previo `backend/backups/dentissa-antes-iot-20261110-1939.sql` (ignorado por git); aplicada dos veces sin error en la BD de Docker; `git status` muestra la migración (la excepción `!db/migrations/*.sql` funciona). Motivos con los nombres del contrato (`otra_fecha`, `fuera_de_ventana`)
- [x] T031 Crear la migración de columnas `qr_token` y `etapa_iot` en `citas` — `backend/db/migrations/002_iot_citas_columnas.sql` — hecho cuando: se aplica dos veces sin error y `npm test` del backend sigue en verde (el código de citas no cambia) — depende: T030
  - nota: aplicada dos veces sin error (cada ALTER comprueba INFORMATION_SCHEMA); `npm test` del backend: 14 suites, 100 pasan (5 todo previos)
- [x] T032 Crear la semilla de la maqueta y regenerar el esquema — `backend/db/migrations/003_iot_semilla.sql`, `backend/db/schema.sql` — hecho cuando: C1, A1–A6 habilitados por defecto (con el `UPDATE` comentado para deshabilitar los que no tengan botón), V1–V6 (V1→A1, V3→A3) existen; el diff de `schema.sql` solo añade lo nuevo — depende: T031
  - nota: aplicada dos veces sin duplicar filas: C1, A1–A6 habilitados, V1–V6 con V1→A1 y V3→A3. `schema.sql` regenerado con `mysqldump --no-data --skip-comments` (sin valores de AUTO_INCREMENT): el diff solo añade (146 líneas, 0 quitadas)
- [x] T056 Escribir y correr la prueba de migraciones sobre base vacía — `backend/scripts/probar-migraciones.sh` — hecho cuando: crea una base temporal en el contenedor, aplica `schema.sql` y 001–003 dos veces, termina sin error, borra la base y su salida queda en una nota de la tarea (P7) — depende: T032
  - nota: añadida por /analyze A9 (2026-11-10)
  - nota: salida 2026-11-10: `schema.sql aplicado` · pasadas 1 y 2 de 001, 002 y 003 OK · 21 tablas · `migraciones OK`; la base temporal se borra al terminar (también si falla). Sobre una base sin las tablas IoT ya se aplicaron en la BD local (T030–T032)
- [x] T033 Escribir constantes del módulo y hora de México con su test — `backend/src/modules/iot/iot.constants.js`, `backend/src/modules/iot/iot.hora.js`, `backend/tests/iot/iot.hora.test.js` — hecho cuando: el test con fecha fija devuelve fecha, hora e instante con desfase de México
  - nota: 5 pruebas en verde (también compara las constantes con la tabla §1 del contrato); las fechas se leen de MySQL como texto con `DATE_FORMAT` y `aInstante` les pone el desfase
- [x] T034 Escribir las listas blancas de entrada con su test — `backend/src/modules/iot/iot.validacion.js`, `backend/tests/iot/iot.entrada.test.js` — hecho cuando: el test rechaza campos desconocidos, tipos, códigos y estados inválidos, lotes de más de 50, un `qr` que no es texto (400; un texto con formato erróneo o de más de 200 caracteres **no** es 400: lo resuelve T038 como `formato_invalido`), y da un caso 400 por cada parámetro: `:idCita` no numérico, `fecha` mal formada, `pagina` no positiva, `etapa` y `tipo` desconocidos — cubre: CA21 — depende: T033
  - nota: 24 pruebas en verde; con la firma vacía fallaban todas. Un parámetro repetido (`?etapa=a&etapa=b`) llega como arreglo y también es 400
  - nota: A28 y A35 — `formato_invalido` responde 200 con motivo y se registra; `qr` > 200 caracteres → `formato_invalido`
- [x] T035 Escribir el middleware `X-Request-Id` con su test — `backend/src/middlewares/requestId.js`, `backend/tests/iot/iot.request-id.test.js` — hecho cuando: genera un id si no viene, reutiliza uno válido (8–64 de `[A-Za-z0-9-]`), reemplaza uno inválido o largo, lo devuelve en la respuesta y lo deja en `req.requestId` para los logs
  - nota: 5 pruebas en verde; comprobado rompiéndolo (middleware que solo llama `next()` → 5 fallan) y restaurado
- [x] T036 Escribir `verificarDispositivo` y los limitadores del módulo con su test — `backend/src/middlewares/verificarDispositivo.js`, `backend/src/middlewares/rateLimiters.js`, `backend/tests/iot/iot.dispositivo-auth.test.js` — hecho cuando: clave ausente o inválida → 401 sin consultar nada más; dispositivo inactivo → 401; comparación con `timingSafeEqual` — cubre: CA23 — depende: T033
  - nota: 7 pruebas en verde; comprobado rompiéndolo (sin revisar el formato ni `activo` → 3 fallan) y restaurado. Archivo extra justificado: `iot.repository.js` nace aquí con `buscarDispositivoPorHash` (el SQL solo vive en el repositorio). Límites: `limitadorQr` 30/min y `limitadorDispositivo` 120/min por IP (más en desarrollo); su 429 se prueba en T046. Lint: los 2 errores de `errorHandler.js` son de la línea base
- [x] T037 Escribir el repositorio base de citas, QR y entradas (con conexión de transacción) — `backend/src/modules/iot/iot.repository.js` — hecho cuando: exporta las consultas con `?` (sin interpolación) y las de la transacción reciben `conn` — depende: T032
  - nota: todo valor va con `?`; las únicas interpolaciones son las constantes `COLUMNAS_CITA` y `DESDE_CITA` (texto fijo). La búsqueda por token usa `FOR UPDATE` sobre la `conn` de la transacción, igual que el conteo, la etapa, el registro y la orden. SQL comprobado a mano en el MySQL de Docker
- [x] T038 Implementar el QR del paciente y la validación con sus tests — `backend/src/modules/iot/iot.service.js`, `backend/tests/iot/iot.qr.test.js` — hecho cuando: el test cubre QR propio (y 404 idéntico para ajena e inexistente), 409 en cancelada/completada/pasada, aprobado dentro de la ventana con `ABRIR_PUERTA_1`, cada uno de los 7 motivos en su orden y que todo intento se registra, incluido `formato_invalido` (200 con motivo, también con `qr` de más de 200 caracteres) — cubre: CA1, CA2, CA3, CA5, CA6, CA19, CA21 — depende: T034, T037
  - nota: A28 y A35 — ver T034
  - nota: 23 pruebas en verde. Comprobado rompiéndolo: con el orden de `otra_fecha` y `ya_usado` invertido y la ventana ampliada fallan 3 casos; restaurado. A28/A35: `formato_invalido` responde 200, sin cita, y se registra (incluido `qr` > 200). Sin dispositivo registrado se aprueba igual sin crear la orden. El token se guarda solo si la cita no tenía uno; si dos peticiones compiten, se devuelve el guardado
- [x] T039 Probar la concurrencia de dos validaciones del mismo QR y el bloqueo real — `backend/tests/iot/iot.concurrencia.test.js`, `backend/src/modules/iot/iot.service.js` — hecho cuando: con el repositorio simulado que serializa por cita, solo una se aprueba y la otra es `ya_usado`; y un test con una conexión falsa que captura el SQL falla si la búsqueda de la cita no lleva `FOR UPDATE` o no se hace sobre la `conn` de la transacción (comprobado rompiéndolo) · verificación en T095: dos validaciones simultáneas contra el MySQL de Docker — cubre: CA20 — depende: T038
  - nota: ampliada por /analyze A6 (2026-11-10)
  - nota: 2 pruebas en verde; comprobado rompiéndolo (sin `FOR UPDATE` y sin la regla `ya_usado` → fallan las 2) y restaurado. La prueba contra el MySQL de Docker queda para T095
- [x] T040 Implementar citas de hoy y recorrido con su test — `backend/src/modules/iot/iot.repository.js`, `backend/src/modules/iot/iot.service.js`, `backend/tests/iot/iot.citas.test.js` — hecho cuando: el test cubre orden, filtro, etapa calculada y que el DTO solo trae las llaves del contrato (nombre + inicial, folio, hora) — cubre: CA18, CA25, CA26 — depende: T039
  - nota: A34 — test del folio (`C001`, `C042`, `C1234`)
  - nota: 6 pruebas en verde; comprobado rompiéndolo (sin la regla de `cancelada` en la etapa → falla) y restaurado. A34: test del folio (`C001`, `C042`, `C1234`). El DTO no lleva apellido ni correo aunque el repositorio los traiga. Los momentos del recorrido salen de los registros (primer escaneo aprobado, entrada y salida del consultorio)
- [x] T041 Implementar sala, llamar siguiente y finalizar con su test — `backend/src/modules/iot/iot.repository.js`, `backend/src/modules/iot/iot.service.js`, `backend/tests/iot/iot.consultorio.test.js` — hecho cuando: el test cubre capacidad = habilitados, `enLinea` tras `SIN_SENAL_S`, elección por hora y empate, una cita cancelada en sala que no cuenta ni se llama, 409 ×3, `ABRIR_PUERTA_2`, salida registrada y `citas.estado` sin cambios — cubre: CA11, CA12, CA13, CA14, CA15, CA16, CA24, CA27 — depende: T040
  - nota: A27 — una cita cancelada con `etapa_iot` `en_consulta` sigue en consulta y se puede finalizar; `atendida` no vuelve a sala; test de ambos casos
  - nota: 10 pruebas en verde; comprobado rompiéndolo (sin excluir canceladas ni desempatar por llegada → 3 fallan) y restaurado. A27: una cita cancelada en consulta bloquea "Llamar siguiente" y se puede finalizar; `atendida` no vuelve a sala porque solo cuentan `en_sala`/`en_consulta`. Llamar y finalizar bloquean las citas en curso (`FOR UPDATE OF c`). La espera solo cuenta citas de hoy. SQL comprobado en el MySQL de Docker
- [x] T042 Implementar config, comandos, ack, eventos y latido del dispositivo con su test — `backend/src/modules/iot/iot.repository.js`, `backend/src/modules/iot/iot.service.js`, `backend/tests/iot/iot.dispositivo.test.js` — hecho cuando: el test cubre config con relación de la BD y `ultimaSecuencia`, solo comandos vigentes, ack vencido → 409, lote atómico, secuencias repetidas ignoradas y registros de asiento/ventilador — cubre: CA4, CA7, CA10, CA11 — depende: T041
  - nota: 11 pruebas en verde; comprobado rompiéndolo (sin ignorar secuencias repetidas y sin revisar el vencimiento → 2 fallan) y restaurado. Un código que pasa la lista blanca pero no existe en la base (p. ej. `A6` borrado) anula todo el lote. SQL comprobado en el MySQL de Docker dentro de una transacción deshecha
- [x] T043 Implementar los registros históricos con su test — `backend/src/modules/iot/iot.repository.js`, `backend/src/modules/iot/iot.service.js`, `backend/tests/iot/iot.registros.test.js` — hecho cuando: el test cubre los 4 tipos, filtro por día, 20 por página y tipo inválido → 400 — cubre: CA17 — depende: T042
  - nota: 5 pruebas en verde; comprobado rompiéndolo (desplazamiento de página mal calculado → falla) y restaurado. El día se filtra por rango `[00:00, día siguiente)` para usar el índice por `fecha_hora`. El personal aparece como nombre + inicial. SQL comprobado en el MySQL de Docker
- [x] T044 Exponer controller y rutas `/iot` y registrarlas — `backend/src/modules/iot/iot.controller.js`, `backend/src/modules/iot/iot.routes.js`, `backend/src/routes/index.js` — hecho cuando: cada ruta del contrato responde con `HandleResponse` y el middleware que le toca; no existe ninguna ruta de edición o borrado de registros — cubre: CA22, CA24 — depende: T035, T036, T043
  - nota: rutas montadas en `/api/v1/iot` con `requestId` al inicio; personal con `verifyToken` + `authorizeRoles`, registros solo Administrador, QR solo Paciente y `/dispositivo/*` con `limitadorDispositivo` + `verificarDispositivo`. Solo GET y POST, sin rutas de edición ni borrado. Archivos extra justificados: las simulaciones de `rateLimiters` en 3 pruebas de auth añaden los dos limitadores nuevos como paso libre (si no, esas suites no cargaban), y un correo de `iot.citas.test.js` pasa a `@example.test` (regla de fixtures). Suite completa: 24 suites, 198 pasan y 5 pendientes previos
- [x] T045 Probar permisos por ruta y rol, y la auditoría — `backend/tests/iot/iot.permisos.test.js`, `backend/tests/iot/iot.auditoria.test.js` — hecho cuando: cada ruta da 401 sin sesión, 403 al Paciente (y al Asistente en registros), 401 al dispositivo con clave inválida sin cambios; escaneos, llamadas y finalizaciones registran usuario, cita, resultado y hora; no hay rutas PUT/PATCH/DELETE de registros — cubre: CA19, CA21, CA22, CA23, CA24 — depende: T044
  - nota: A26 — test de que borrar un usuario con registros lo desactiva y no elimina filas de `registro_*`
  - nota: `iot.permisos.test.js`, 49 casos: 401 sin sesión, 403 al Paciente, registros solo Administrador, QR solo Paciente, dispositivo sin clave, con clave inválida o con JWT → 401, entrada inválida → 400 y sin PUT/PATCH/DELETE de registros. `iot.auditoria.test.js`, 3 casos (de la ruta al repositorio): escaneo, llamada y finalización con usuario, cita, resultado y hora. A26: borrar un usuario referenciado (1451) lo desactiva. Comprobado rompiéndolo (sala sin rol y dispositivo sin clave → 16 fallan) y restaurado
- [x] T046 Probar logs sin secretos y límites de peticiones — `backend/tests/iot/iot.logs.test.js`, `backend/tests/iot/iot.limites.test.js` — hecho cuando: ningún `console.*` contiene token, clave ni JWT en flujos de error y cada log de `/iot` lleva el `requestId` de su petición; ráfagas a `/qr/validar` y `/dispositivo/*` → 429 — depende: T044
  - nota: `iot.logs.test.js` (4) y `iot.limites.test.js` (2) en verde; comprobado rompiéndolo (log con el mensaje crudo y sin `limitadorQr` → fallan 2) y restaurado. Control añadido en `iot.routes.js`: un registrador de errores de `/iot` escribe una línea con el requestId; de un error que no es propio solo escribe su tipo y código, nunca el mensaje. Archivo extra justificado: en `errorHandler.js` el `console.error` (está dos veces: el archivo trae código duplicado de antes) se salta si el error ya se registró. Deuda previa del archivo sin tocar: lint con 2 errores de línea base. Suite completa: 256 pasan y 5 pendientes
- [x] T057 Quitar `qr_token` y `etapa_iot` de la respuesta de citas por periodo — `backend/src/modules/citas/citas.repository.js`, `backend/tests/citas/citas-periodo.test.js` — hecho cuando: `getCitasPorPeriodo` lista columnas explícitas y el test comprueba que la respuesta de `/citas/filtro/:tipo` tiene exactamente las llaves de hoy, sin `qr_token` — depende: T031
  - nota: añadida por /analyze A11 (2026-11-10)
  - nota: 3 pruebas (diaria, semanal, mensual) fallaban con `SELECT *` (salían `qr_token` y `etapa_iot`) y pasan con columnas explícitas; la base simulada devuelve solo las columnas pedidas, como MySQL. SQL comprobado en el MySQL de Docker
- [x] T059 Probar que el expediente completa una cita atendida en la maqueta — `backend/tests/historial/finalizar-cita.test.js` — hecho cuando: con el repositorio de historial simulado, `finalizar-cita` sobre una cita `pendiente` con `etapa_iot='atendida'` deja `estado='completada'` — cubre: CA16 — depende: T031
  - nota: añadida por /analyze A16 (2026-11-10)
  - nota: pasa desde el principio (describe el comportamiento actual); comprobado rompiendo `historial.service` para que rechace citas con `etapa_iot` → falla; restaurado sin cambios en el código
- [x] T047 Escribir el script que registra un dispositivo — `backend/scripts/crear-dispositivo.js` — hecho cuando: en local imprime la clave una sola vez y guarda solo su SHA-256; ejecutado dentro del contenedor del backend — depende: T032
  - nota: ejecutado en el contenedor del backend: dispositivo 1 "Simulador local" (hash de 64 caracteres). La clave no se mostró en pantalla: el comando la escribió directo en `maqueta-iot/simulador/.env` (ignorado por git). Prueba con la API local: `config`, `latido` y `eventos` → 200 con `X-Request-Id`; sin clave → 401; `/sala` sin sesión → 401

### Fase 3 · Simulador del ESP32
- [x] T048 Escribir el simulador sin dependencias — `maqueta-iot/simulador/simulador.mjs`, `maqueta-iot/simulador/.env.example` — hecho cuando: contra la API local lee la config, ejecuta y confirma `ABRIR_PUERTA_1/2` con `PUERTA_ABIERTA_MS`, `sentar A1`/`levantar A1` producen eventos de asiento y ventilador y envía latidos — cubre: CA4, CA10 — depende: T044, T047
  - nota: A34 — el simulador envía los eventos al instante y reintenta los pendientes
  - nota: A34 — cada evento se envía al momento; si falla queda en cola y se reintenta en cada consulta de órdenes. Probado contra la API local: lee la config, abre la puerta 1 con una orden, la confirma y la cierra a los `PUERTA_ABIERTA_MS`; `sentar A1`/`levantar A1` registran A1 y V1 (secuencia 5) y el latido llega. Nunca escribe la clave
- [x] T049 Añadir el override de Docker para el simulador — `backend/docker-compose.iot.yml` — hecho cuando: `docker compose -f docker-compose.yml -f docker-compose.iot.yml up -d` levanta el simulador y `GET /iot/sala` muestra `enLinea: true` — depende: T048
  - nota: el simulador (`node:22-alpine`, carpeta montada solo lectura, clave desde `simulador/.env`) se levanta con el override y `GET /iot/sala` (token temporal de administrador, no mostrado) da `enLinea: true`, capacidad 6. `docker attach backend-simulador-1` para `sentar`/`levantar`

### Fase 4 · Conexión app ↔ API y QR en la web
- [x] T050 Instalar qrcode.react 4.2.0 y registrar las dependencias de la web y de la app — `frontend/package.json` (con su lockfile, generado por npm install), `backend/tests/seguridad/dependencias-produccion.json`, `backend/tests/seguridad/cadena-suministro.test.js` — hecho cuando: `qrcode.react` instalada con versión exacta y `--before=2026-11-03`; el test exige que las dependencias de producción de `frontend/` y de `maqueta-iot/app` (clave nueva `app` en el JSON) sean exactamente las registradas (ADR 0007 y 0008), que vitest, jsdom y testing-library de la app sean solo de desarrollo, con lockfile versionado y las herramientas de prueba solo de desarrollo; `npm audit --audit-level=high` sin altas ni críticas — depende: T069
  - nota: ampliada por /analyze A5 (2026-11-10)
  - nota: `qrcode.react` 4.2.0 exacta (ISC, sin dependencias) con `--before=2026-11-03`; el lockfile solo la añade. La prueba de cadena de suministro cubre ahora la app (`maqueta-iot/app`): dependencias registradas, versiones exactas, herramientas de prueba solo de desarrollo y lockfile versionado; antes de instalar fallaba en 2 casos. `npm audit --audit-level=high`: frontend 0; app 0 altas o críticas (las 10 moderadas de T069)
- [x] T051 Crear el servicio y el modal "Código de acceso" con su test — `frontend/src/services/iotService.js`, `frontend/src/components/ModalQrCita.jsx`, `frontend/src/components/ModalQrCita.test.jsx` — hecho cuando: el test muestra el QR y la instrucción, error con reintento, foco inicial en "Cerrar", cierre con Escape y ningún literal de color en el componente · verificación manual: K1 a 390 px en el navegador — cubre: CA1 — depende: T044, T050
  - nota: verificación manual OK 2026-11-11 (usuario): "ya probé todo y funciona" (QR de la web escaneado y aprobado con la app)
  - nota: 2026-11-11 — código listo: 4 pruebas en verde dos veces (QR montado en el diálogo, foco en "Cerrar", Escape, error con "Reintentar", sin literales de color). Las pruebas van en `frontend/tests/modal-qr-cita.test.jsx`: `vitest.config.js` solo incluye `tests/`. El color del QR se lee de `--ink`; los estilos van en `MisCitas.css` con tokens. Pendiente la verificación manual K1 a 390 px
- [x] T052 Añadir "Ver QR" a las citas del portal con su test — `frontend/src/pages/paciente/CitasPaciente.jsx`, `frontend/src/pages/paciente/CitasPaciente.test.jsx` — hecho cuando: el botón aparece solo en citas `pendiente` de hoy o futuras y abre el modal — cubre: CA1, CA2 — depende: T051
  - nota: la prueba (`frontend/tests/citas-paciente-qr.test.jsx`, por la configuración de Vitest) fallaba sin el botón y ahora pasa: "Ver QR" sale en la cita pendiente de hoy y en la futura, pero no en la pendiente de ayer, la cancelada ni la completada, y abre el modal de esa cita. El modal se monta por cita para empezar limpio. Suite web: 15 pasan; las 2 advertencias del lint de la página son previas
- [x] T053 Crear el cliente HTTP de la app con su prueba — `app/src/datos/api.js`, `app/src/datos/api.test.js`, `app/.env.example` — hecho cuando: con `fetch` simulado, cada petición lleva `Bearer`, lee `{ success, message, payload }`, devuelve el `message` en los errores, marca un 401 como sesión vencida y corta a los 10 s (temporizadores falsos); en Android usa `CapacitorHttp`; no escribe nada en consola; `.env.example` con `VITE_API_URL` y `VITE_USAR_DATOS_FALSOS` sin valores reales — depende: T073, T044
  - nota: tarea adaptada en el `--redo` del 2026-11-10 (antes Retrofit/OkHttp)
  - nota: 7 pruebas en verde dos veces; con la firma vacía fallaban las 7. En Android, CapacitorHttp ya parchea `fetch` (habilitado en `capacitor.config.json`), así que el cliente usa `fetch` y en las pruebas se inyecta uno simulado. El login marca `sinSesion` para que su 401 no cuente como sesión vencida. `.env.example` con `VITE_API_URL` vacío y `VITE_USAR_DATOS_FALSOS=true`; `.env` y `.env.local` quedan ignorados
- [x] T058 Probar que la app no registra el QR ni el JWT — `app/src/datos/api.logs.test.js` — hecho cuando: con `console.*` espiado, peticiones con éxito, error y 401 no escriben token, cabecera `Authorization` ni el cuerpo del QR; comprobado rompiéndolo — depende: T053
  - nota: añadida por /analyze A10 (2026-11-10)
  - nota: 4 casos (éxito, error de la API, 401 y sin red) en verde; comprobado rompiéndolo (un `console.debug` con el cuerpo y el token → fallan los 4) y restaurado
- [x] T054 Implementar los repositorios remotos con su prueba — `app/src/datos/repositorioApi.js`, `app/src/datos/authApi.js`, `app/src/datos/repositorioApi.test.js` — hecho cuando: con `fetch` simulado, cada operación llama a la ruta del contrato, convierte la respuesta y un 401 borra la sesión — cubre: CA22 — depende: T058, T078
  - nota: 5 pruebas con `fetch` simulado por ruta; comprobado rompiéndolo (ruta de validar mal escrita y un 401 que no borra la sesión → fallan 2) y restaurado. Mismas operaciones y forma de resultado que el repositorio falso. Archivos extra justificados: `SOLO_PERSONAL` pasa a `constantes.js` (y `authFalso.js` la reexporta) para que `authApi` no importe nada del login falso (TM19). Suite de la app: 158 pasan
- [x] T055 Elegir datos falsos o la API real con un contenedor — `app/src/contenedor.js`, `app/src/contenedor.test.js`, `app/src/main.jsx` — hecho cuando: en desarrollo, `VITE_USAR_DATOS_FALSOS=false` usa la API local y el build de producción usa siempre la API y nunca el login falso (TM19, test) · verificación manual: cada pantalla contra la API local con el simulador (navegador con `http://localhost:8100` en `FRONTEND_URL` del `.env` local y emulador con `10.0.2.2`); un cambio de asiento del simulador aparece en Sala en ≤ 5 s; los 7 motivos vistos; K2 — cubre: CA3, CA11, TM19 — depende: T028, T049, T054
  - nota: verificación manual OK 2026-11-11 (usuario): "ya probé todo y funciona" en el celular contra la API local con el simulador (escaneo aprobado y rechazos, sala, llamar siguiente y finalizar, puertas 1 y 2)
  - nota: 2026-11-11 — código listo: `contenedor.test.js` (4) fallaba con la firma vacía y pasa; suite de la app 164. TM19: los módulos falsos solo se importan dentro de `if (import.meta.env.DEV && …)`, y el texto de ayuda de demostración del login también queda tras `import.meta.env.DEV`. Comprobado con `npm run build`: el bundle no contiene `demo1234`, `admin@demo` ni datos del pizarrón, y la CSP permite solo la API de `VITE_API_URL`. La IP de la PC va solo en `.env.local` (ignorado). Archivo extra justificado: `Login.jsx`. Pendiente la verificación manual en el celular contra la API local con el simulador

### Fase 5 · Firmware del ESP32 (código y pruebas sin placa)
- [x] T060 Crear el proyecto PlatformIO con pines y plantilla de secretos — `maqueta-iot/firmware/platformio.ini`, `maqueta-iot/firmware/include/config.h`, `docs/adr/0007-dependencias-maqueta-iot.md` — hecho cuando: `pio run` compila un `main` mínimo con las versiones del ADR 0007, `config.h` tiene la tabla de pines de la skill de cableado y la licencia de ESP32Servo queda registrada en el ADR 0007
  - nota: A31 y A37 — registrar la licencia de ESP32Servo en `docs/adr/0007-dependencias-maqueta-iot.md`
  - nota: A31 y A37 — licencia de ESP32Servo registrada en el ADR 0007: LGPL-2.1 o posterior, compatible (firmware no distribuido, librería sin modificar). `pio run` compila (plataforma `espressif32` 8.0.0 fijada; RAM 6.9 %, Flash 23.5 %). El `main` mínimo es la prueba de puertas en mesa (`1`/`2` abren P1/P2, `c` cierra; cierre solo a los `PUERTA_ABIERTA_MS`). Subido al ESP32 por COM3; por serie responde "P1 abriendo" y "P1 cerrada" a los 5 s. Lo construye con la extensión PlatformIO del usuario (no en Docker, según la skill)
- [x] T061 Escribir la lógica de asientos (antirrebote, LED y ventilador) con pruebas nativas — `maqueta-iot/firmware/lib/logica/logica.h`, `maqueta-iot/firmware/lib/logica/logica.cpp`, `maqueta-iot/firmware/test/test_logica/test_main.cpp` — hecho cuando: `pio test -e native` cubre toque < `ANTIRREBOTE_MS`, ocupado → LED + ventilador asignado, asiento sin ventilador solo LED y, sin config de red, uso de la config guardada o la por defecto (ocupado → LED) — cubre: CA8, CA9, CA10 — depende: T060
  - nota: A30 — secuencia inicial = máximo entre la guardada y `ultimaSecuencia` de config; escritura en flash como mucho cada 10 eventos o al confirmar un lote; la elección entre config guardada y por defecto vive en `lib/logica` con prueba nativa
  - nota: 11 pruebas Unity en `native`, todas en verde; con la firma vacía fallaban 7. Comprobado rompiendo la regla (luz encendida sin importar el asiento → fallan 4, incluidas las 3 que pasaban con la firma vacía) y restaurado. A30: `elegirConfig` vive en `lib/logica` con su prueba (config guardada válida, dañada o ausente → por defecto). Las pruebas corren en Docker (`Dockerfile.pruebas`, gcc + PlatformIO 6.2.0) porque Windows no tiene compilador C++ (decisión del usuario, 2026-11-11). Archivos extra justificados: `Dockerfile.pruebas` y `README.md`. La secuencia y el guardado en flash de A30 van en T062 y T067
- [x] T062 Añadir a la lógica la cola de eventos, comandos y temporizador de puerta con pruebas — `maqueta-iot/firmware/lib/logica/logica.h`, `maqueta-iot/firmware/lib/logica/logica.cpp`, `maqueta-iot/firmware/test/test_logica/test_main.cpp` — hecho cuando: las pruebas cubren envío inmediato al cambiar, secuencia creciente que continúa desde la guardada, reintento sin perder orden, comandos vencidos o repetidos descartados y cierre tras `PUERTA_ABIERTA_MS` — cubre: CA4, CA7 — depende: T061
  - nota: A30 — secuencia inicial = máximo entre la guardada y `ultimaSecuencia` de config; escritura en flash como mucho cada 10 eventos o al confirmar un lote; la elección entre config guardada y por defecto vive en `lib/logica` con prueba nativa
  - nota: 11 pruebas nuevas (22 en total) en verde; con la firma vacía fallaban 10. Comprobado rompiendo `confirmacionTerminada`, que ya pasaba porque vive en el encabezado (solo 200 → falla) y restaurado. A30: la secuencia sigue desde la mayor entre flash y API, y se guarda en flash cada 10 eventos o al confirmar un lote (`hayQueGuardar`). Una orden repetida solo se vuelve a confirmar, sin ejecutarse; 404 y 409 de la confirmación no se reintentan. La puerta se cierra tras `PUERTA_ABIERTA_MS`, también al desbordar `millis()`; reabrirla vuelve a contar. Con la cola llena se descarta el evento más viejo (64 eventos)
- [x] T063 Escribir la capa de hardware de asientos y ventiladores — `maqueta-iot/firmware/src/asientos.cpp`, `maqueta-iot/firmware/src/ventiladores.cpp`, `maqueta-iot/firmware/include/hardware.h` — hecho cuando: `pio run` compila; usa solo los pines de `config.h` — cubre: CA8 — depende: T062
  - nota: `pio run` compila. Solo usa los pines de `config.h` (sin números sueltos); arranca con LEDs y ventiladores apagados; A6 sin pull-up interno, según `PULLUP_INTERNO`. `hardware.h` declara también las puertas, que implementa T064
- [x] T064 Escribir el control de puertas con servos — `maqueta-iot/firmware/src/puertas.cpp` — hecho cuando: `pio run` compila con `ESP32Servo` (o PWM nativo si la licencia no conviene) — cubre: CA4 — depende: T063
  - nota: `pio run` compila con ESP32Servo 3.2.1 (LGPL-2.1, aceptada en el ADR 0007). Arranca con las puertas cerradas; el cierre automático lo decide `logica::Puerta`. Archivo extra justificado: la prueba de puertas en mesa de `main.cpp` ahora usa esta capa (la reemplaza T066). Los servos ya se probaron en la placa con la prueba de T060 (usuario, 2026-11-11: "abre izquierda y cierra a la derecha, todo bien")
- [x] T065 Escribir la red (WiFi, config, comandos, eventos, latido) — `maqueta-iot/firmware/src/red.cpp`, `maqueta-iot/firmware/include/secrets.example.h` — hecho cuando: `pio run` compila; `secrets.example.h` trae `WIFI_SSID`, `WIFI_PASS`, `API_BASE` y `DEVICE_KEY` sin valores reales; timeouts ≤ 3 s; nunca imprime `DEVICE_KEY` ni `WIFI_PASS` — cubre: CA4, CA7 — depende: T064
  - nota: `pio run` compila. Timeouts de conexión y respuesta de `TIMEOUT_HTTP_MS` = 3 s; WiFi con reconexión de espera creciente (1 a 30 s), sin bloquear ni reiniciar. Solo imprime el nombre de la red, nunca `DEVICE_KEY` ni `WIFI_PASS` (comprobado con grep). Sin `secrets.h` compila con la plantilla y un aviso, para poder probar en mesa. Archivo extra justificado: `include/red.h` (interfaz). La config traduce los códigos de la API a los índices de `config.h`; un ventilador que la API asigna pero la placa no tiene (V2) queda sin ventilador
- [x] T067 Guardar la última config y la secuencia en memoria no volátil — `maqueta-iot/firmware/src/memoria.cpp`, `maqueta-iot/firmware/include/memoria.h` — hecho cuando: `pio run` compila con `Preferences` del core; al arrancar sin red se carga la config guardada o la de `config.h` — cubre: CA8 — depende: T065
  - nota: añadida por /analyze A4 (2026-11-10)
  - nota: A30 — secuencia inicial = máximo entre la guardada y `ultimaSecuencia` de config; escritura en flash como mucho cada 10 eventos o al confirmar un lote; la elección entre config guardada y por defecto vive en `lib/logica` con prueba nativa
  - nota: A30 — `pio run` compila con `Preferences` del core. Al arrancar, `configInicial()` usa la config guardada si es válida y de la misma versión; si no, la de `config.h`, vía `logica::elegirConfig` (con prueba nativa en T061). La secuencia se guarda cuando `ColaEventos::hayQueGuardar()` lo pide (cada 10 eventos o al confirmar). Una versión en la flash evita leer una config con otro formato
- [x] T066 Orquestar el `loop` sin `delay()` — `maqueta-iot/firmware/src/main.cpp` — hecho cuando: `pio run` y `pio test -e native` pasan; no hay `delay()` fuera de `setup` — cubre: CA8 — depende: T067
  - nota: `pio run` compila (RAM 15.4 %, flash 91.2 %: si falta espacio, cambiar a la tabla de particiones `huge_app`) y `pio test -e native` pasa (28). El único `delay()` está en `setup`. Cada vuelta: monitor serie, asientos con antirrebote, regla de luces y ventiladores (automática o manual, 020), cierre de puertas y red con sus tiempos. Los cambios salen al instante y los pendientes se reintentan en cada consulta; una orden repetida solo se reconfirma; al reconectar se vuelve a pedir la config (modo y relación). Sin red, todo sigue funcionando con la config guardada o la de `config.h`
  - nota: prueba en mesa OK 2026-11-11 (usuario, sin WiFi). Las puertas P1 y P2 abren y se cierran solas, y `c` las cierra. Al tocar GND >0.5 s con un jumper, A1 y A2 cambian de estado; un toque corto no cuenta. El LED en D16 sigue a A1 y el pin D4 (V1) solo se enciende con A1. `e` muestra el estado. La secuencia sigue tras reiniciar (guardada en flash). Pendiente de hardware: A6 (GPIO34) marca ocupado solo sin su resistencia de 10 kΩ

## Integración y documentación
- [ ] T090 Actualizar `docs/architecture.md`: módulo `iot`, clientes app y dispositivo en el diagrama, autenticación por `X-Device-Key`
- [ ] T091 Actualizar `docs/deployment.md` (migraciones con ADR 0005 y la primera migración), `docs/observability.md` (logs del módulo, `X-Request-Id` en `/iot`) y `docs/security.md` (superficie `/iot`, datos de `registro_*`)
- [ ] T092 Marcar spec como `implemented` — depende: T095

## Despliegue (lo ejecuta `/release`)
- [ ] T095 Integración local con hardware (sin despliegue: alcance local; la ejecuta el usuario con `/implement` antes de T092; incluye las fases 6 WiFi y 7 integración)
  - Dos validaciones simultáneas del mismo QR contra el MySQL de Docker: una aprobada (CA20, TM5)
  - Firmware subido al ESP32 y en mesa sin WiFi: cada botón enciende su LED y su ventilador (CA8); toque corto sin efecto (CA9)
  - ESP32 con WiFi contra la API local: un escaneo aprobado abre la puerta 1 en ≤ 5 s y se cierra a los 5 s (CA4, cronómetro)
  - Guion completo con las 5 citas del pizarrón, celular y ESP32 en la misma red: entrada, sala llena, turnos, finalizar y expediente en la web → `completada` (RNF red local, CA16)
  - Monitor serie sin `DEVICE_KEY` ni `WIFI_PASS` (TM10)
- [-] T096 Aprobación humana para producción — obsoleta: alcance solo local, sin producción (spec 019) (2026-11-10)
- [-] T097 Desplegar a producción y vigilar métricas del plan — obsoleta: alcance solo local, sin producción (spec 019) (2026-11-10)
- [-] T098 Marcar spec como `released` — obsoleta: alcance solo local, sin producción (spec 019) (2026-11-10)

## Cobertura
| Criterio | Tarea(s) de test | Tarea(s) de implementación |
|---|---|---|
| CA1 | T038, T051, T052 | T038, T051, T052 |
| CA2 | T038, T052 | T038, T052 |
| CA3 | T038, T083, T084 | T038, T083, T084, T055 |
| CA4 | T042, T048, T062 | T042, T048, T062, T064, T065 |
| CA5 | T038, T076, T084 | T038, T076, T084 |
| CA6 | T038, T084 | T038, T084 |
| CA7 | T042, T062 | T042, T062, T065 |
| CA8 | T061 | T061, T063, T066, T067 |
| CA9 | T061 | T061 |
| CA10 | T042, T061, T085 | T042, T061, T085, T048 |
| CA11 | T041, T042, T085, T072 | T041, T042, T085, T077, T055 |
| CA12 | T041, T085, T088 | T041, T085, T088 |
| CA13 | T041, T086 | T041, T086 |
| CA14 | T041, T086 | T041, T086 |
| CA15 | T041, T086 | T041, T086 |
| CA16 | T041, T059 | T041 |
| CA17 | T043, T087 | T043, T087 |
| CA18 | T040, T075, T081, T084 | T040, T075, T081, T084 |
| CA19 | T038, T045 | T038 |
| CA20 | T039 | T039 |
| CA21 | T038, T034, T075, T083, T045 | T038, T034, T075, T083 |
| CA22 | T045, T073, T078, T079, T028, T054 | T044, T078, T079, T028, T054 |
| CA23 | T036, T045 | T036 |
| CA24 | T041, T045 | T041, T044 |
| CA25 | T040, T074, T080, T081 | T040, T074, T080, T081 |
| CA26 | T040, T082 | T040, T082 |
| CA27 | T041 | T041 |

| Amenaza (TM#) | Tarea(s) de control | Tarea(s) de test |
|---|---|---|
| TM1 | T036 | T036, T045 |
| TM2 | T044, T078 | T045, T078 |
| TM3 | T044, T079, T028 | T045, T079, T028 |
| TM4 | T038 | T038 |
| TM5 | T039 | T039, T095 |
| TM6 | T034, T083 | T034, T038, T083 |
| TM7 | T040 | T040 |
| TM8 | T036 | T046 |
| TM9 | T044 | T045 |
| TM10 | T038, T053, T065 | T046, T058, T095 |
| TM11 | T034, T042 | T034, T042 |
| TM12 | T042, T062 | T042, T062 |
| TM13 | T070, T071 | T071 |
| TM14 | T036 | T036 |
| TM15 | T035 | T035 |
| TM16 | T057 | T057 |
| TM17 | T069, T077 | T077 |
| TM18 | T070 | T071 |
| TM19 | T055 | T055 |

| Cambio del plan (módulo) | Tarea(s) |
|---|---|
| `backend/db/migrations/` | T030, T031, T032, T056 |
| `backend/src/modules/iot/` | T033, T034, T037, T038, T039, T040, T041, T042, T043, T044 |
| `backend/src/middlewares/` | T035, T036 |
| `backend/src/routes/index.js` | T044 |
| `backend/scripts/crear-dispositivo.js` | T047 |
| `backend/scripts/probar-migraciones.sh` | T056 |
| `backend/src/modules/citas/citas.repository.js` | T057 |
| `backend/tests/historial/` | T059 |
| `backend/tests/iot/` | T033–T046 |
| `backend/docker-compose.iot.yml` | T049 |
| `frontend/src/services/iotService.js` | T051 |
| `frontend/src/components/ModalQrCita.jsx` | T051 |
| `frontend/src/pages/paciente/CitasPaciente.jsx` | T052 |
| `frontend/package.json` | T050 |
| `maqueta-iot/app/` | T069–T089, T028, T053–T055, T058 |
| `maqueta-iot/simulador/` | T048 |
| `maqueta-iot/firmware/` | T060–T067 |
| `docs/design/system.md` | T001, T089 |

| Requisito no funcional | Tarea(s) de test o verificación manual (T095) |
|---|---|
| Contraste ≥ 4.5:1 y 48 px táctiles | T072, T077; verificación manual en T028 |
| Solo tokens del sistema | T072, T077, T051 |
| Logs sin QR, claves ni sesiones | T046, T058, T095 |
| Funciona en la red local | T055, T095 |
