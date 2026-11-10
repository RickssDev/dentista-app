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
- Rutas de la app: `main/…` = `maqueta-iot/android/app/src/main/java/mx/dentissa/consultorio/…`;
  `test/…` = `maqueta-iot/android/app/src/test/java/mx/dentissa/consultorio/…`;
  `res/…` = `maqueta-iot/android/app/src/main/res/…`.
- Orden por fases del módulo (`CLAUDE.md`): app con datos falsos → backend → simulador → conexión
  y QR web → firmware. Cada tarea termina con sus suites en verde y un commit.

## Constitution Check
Se mantiene el del [plan](../plan.md). Revisión del desglose:

| Principio | Resultado | Cómo lo respeta el desglose |
|---|---|---|
| P2 Tests por feature | ✅ | La constitución no exige TDD: cada tarea de implementación incluye su test en la misma tarea y ninguna queda después de la integración |
| P3 Dependencias con ADR | ✅ | T003 (Android), T050 (web) y T060 (firmware) instalan solo lo del ADR 0007, con versión fija |
| P6/P7 Migraciones | ✅ | T030–T032 toman respaldo, solo expand, prueba sobre base vacía; van antes de cualquier código que las use |
| P8 Autorización | ✅ | T044 monta los middlewares; T045 prueba cada ruta por rol |
| P10 Secretos | ✅ | T002 comprueba `git check-ignore`; T047 imprime la clave una sola vez; T060 usa plantilla de `secrets.h` |
| P11 Vulnerabilidades | ✅ | T050 corre `npm audit --audit-level=high` tras instalar |
| P14 Correlación | ✅ | T035 antes de T044 |
| P15 Logs | ✅ | T046 |
| P16 Accesibilidad | ✅ | Tests de contraste en T006; Accessibility Scanner en la verificación de T028 y T055 |
| P20 Solo tokens | ✅ | T001 incorpora la regla al sistema antes de cualquier UI; T006 prueba `Color.kt` contra `system.md`; T051 sin literales |
| P5 Producción | ➖ | Alcance local: T096–T098 no aplican |

## Preparación
- [x] T001 Incorporar al sistema la regla de la app móvil y las vistas nuevas del inventario — `docs/design/system.md`, `docs/design/system.html` — hecho cuando: "Reglas de uso" incluye la regla de `design.md` (botón en `--primary-700`, contorno `--color-text-muted`, 48 dp) y el inventario lista las 10 vistas de la app y el modal "Código de acceso", con su fila en "Decisiones"
- [x] T002 Versionar la base del proyecto Android con `compileSdk 37` — `maqueta-iot/android/ (generado por Android Studio, plantilla Empty Activity)`, `maqueta-iot/android/app/build.gradle.kts` — hecho cuando: `gradlew assembleDebug` termina bien y `git check-ignore` confirma que `local.properties`, `.gradle/` y `build/` quedan fuera
  - nota: los archivos generados por Android Studio quedaron dentro del commit 2dc6edb (estaban preparados con `git add` por el IDE); aquí se versionan `compileSdk 37` y `gradle-daemon-jvm.properties`. `assembleDebug` OK el 2026-11-10; `git check-ignore` confirma `local.properties`, `.gradle/`, `build/`, `app/build/`, `.idea/`.
- [x] T003 Añadir las dependencias del ADR 0007, el plugin de serialización y los campos `BASE_URL` y `USAR_DATOS_FALSOS` — `maqueta-iot/android/gradle/libs.versions.toml`, `maqueta-iot/android/build.gradle.kts`, `maqueta-iot/android/app/build.gradle.kts` — hecho cuando: `gradlew assembleDebug` termina bien con las versiones exactas del ADR — depende: T002
  - nota: A31 — `mockwebserver3` 5.5.1 resuelve y compila (`assembleDebug` y `testDebugUnitTest` OK, 2026-11-10); frase de la prueba de concepto precisada en el ADR 0007. `BASE_URL` sale de `api.url` en `local.properties` (por defecto `10.0.2.2`) y `USAR_DATOS_FALSOS` de `datos.falsos` (por defecto `true` en debug, `false` en release).
- [x] T004 Declarar permisos y HTTP en claro solo en debug — `maqueta-iot/android/app/src/main/AndroidManifest.xml`, `maqueta-iot/android/app/src/debug/AndroidManifest.xml`, `maqueta-iot/android/app/src/debug/res/xml/network_security_config.xml` — hecho cuando: el build debug alcanza `http://10.0.2.2:3000/health` y el manifiesto principal no permite HTTP en claro — depende: T003
  - nota: manifiestos combinados comprobados (debug: `usesCleartextTraffic="true"` + `network_security_config`; release: `"false"`). Además `allowBackup="false"` para que la sesión no se respalde (TM13). La llamada real a `/health` desde el emulador se comprueba con la API en T055.
- [x] T005 Probar que el build release no permite HTTP en claro — `test/seguridad/NetworkSecurityTest.kt` — hecho cuando: el test lee el manifiesto principal y falla si aparece `usesCleartextTraffic="true"` o una configuración de red sin `cleartextTrafficPermitted="false"` — depende: T004
  - nota: 4 tests en verde; comprobado rompiendo el control (manifiesto principal con `usesCleartextTraffic="true"` → el test falla) y restaurado.

## Tests (antes de implementar)
La constitución (P2) pide test antes de integrar, no TDD: cada tarea de implementación escribe y
pasa su propio test. Las tareas solo de test son T005, T045, T046, T058 y T059.

## Implementación

### Fase 2 · App Android con datos falsos (menús y pantallas navegables)
- [x] T006 Crear los colores de la app desde los tokens con sus pruebas — `main/ui/theme/Color.kt`, `test/ui/theme/ColoresSistemaTest.kt`, `test/ui/theme/ColoresContrasteTest.kt` — hecho cuando: los valores coinciden con la tabla de `docs/design/system.md` y todos los pares de `design.md` dan ≥ 4.5:1 (y el par prohibido se detecta) — cubre: CA11 — depende: T001, T003
  - nota: 6 tests en verde; comprobado rompiendo `--color-bg` y añadiendo el par prohibido a los pares de texto (los tres casos fallan) y restaurado. Los colores de la plantilla siguen hasta T007 para que compile `Theme.kt`.
- [x] T007 Configurar tipografía Plus Jakarta Sans y el tema sin color dinámico — `main/ui/theme/Type.kt`, `main/ui/theme/Theme.kt`, `res/font/ (fuentes OFL de Plus Jakarta Sans)` — hecho cuando: compila y las previews usan la fuente — depende: T006
  - nota: fuente variable `PlusJakartaSans[wght].ttf` (OFL-1.1) de github.com/google/fonts como `res/font/plus_jakarta_sans.ttf`; también se quitaron de `Color.kt` los colores de la plantilla que dejó T006 (cambio trivial). `assembleDebug` y tests OK.
- [x] T029 Definir las medidas de la app (toque mínimo 48 dp) y probar que los componentes táctiles las usan — `main/ui/theme/Dimens.kt`, `test/ui/theme/TamanoTactilTest.kt` — hecho cuando: `Dimens.toqueMinimo` ≥ 48 dp y el test (lectura de las fuentes de `ui/`) falla si un botón, opción de menú, tarjeta o celda táctil no usa `heightIn(min = Dimens.toqueMinimo)`; comprobado rompiendo un componente — depende: T007
  - nota: aún no hay pantallas; la detección se comprueba con el caso de control (un `Button` sin el mínimo da 1 infracción, con él 0). El escaneo real de `ui/` se vuelve efectivo desde T017.
  - nota: añadida por /analyze A8 (2026-11-10)
- [x] T008 [P] Definir modelos de dominio (Etapa, Motivo, Cita, Asiento, Sala…) y constantes de `API_IOT.md` — `main/data/model/Modelos.kt`, `main/data/Constantes.kt` — hecho cuando: compila; `REFRESCO_APP_MS` existe solo aquí — depende: T003
  - nota: compila; `REFRESCO_APP_MS` y `PREFIJO_QR` solo en `data/Constantes.kt`.
- [x] T009 [P] Escribir `ApiResponse`, `ApiError` y los DTOs del contrato con su test — `main/data/remote/ApiResponse.kt`, `main/data/remote/dto/IotDtos.kt`, `test/data/remote/DtosTest.kt` — hecho cuando: el test deserializa los ejemplos JSON de `API_IOT.md` (y el `user` del login en snake_case) — depende: T003
  - nota: 11 tests en verde: leen los bloques JSON de `API_IOT.md` (cita, QR, validación, citas de hoy, recorrido, sala, registros, error) y el login en snake_case; un Paciente da usuario nulo.
- [x] T010 Declarar las interfaces `IotRepository` y `AuthRepository` — `main/data/repo/IotRepository.kt`, `main/data/repo/AuthRepository.kt` — hecho cuando: compila con una función por endpoint del contrato y login/logout — depende: T008
  - nota: compila; añade `Resultado` (Exito/Fallo con `sesionVencida`) y `Sesion` en los mismos archivos.
- [x] T011 Implementar `IotRepositoryFalso` con los datos del pizarrón y su test — `main/data/repo/IotRepositoryFalso.kt`, `test/data/repo/IotRepositoryFalsoTest.kt` — hecho cuando: el test comprueba 5 citas (C001–C005), A1 y A3 ocupados, V1 y V3 encendidos, aprobar/rechazar QR, llamar y finalizar en memoria — cubre: CA25 — depende: T010
  - nota: 7 tests en verde. QR de prueba: `consultorio:v1:demo-c001` … `demo-c005` (C004 cancelada, C001 y C005 ya en sala). Simula sentarse en el primer asiento libre al aprobar y levantarse al llamar.
- [x] T012 Implementar la sesión en DataStore y `AuthRepositoryFalso` — `main/data/session/SessionStore.kt`, `main/data/repo/AuthRepositoryFalso.kt` — hecho cuando: compila; el falso acepta `admin@demo`/`asistente@demo` y rechaza un Paciente — cubre: CA22 — depende: T010
  - nota: compila. Cuentas de prueba con contraseña `demo1234`: `admin@demo`, `asistente@demo` y `paciente@demo` (rechazada). `AlmacenSesion` permite usar la versión en memoria en las pruebas.
- [x] T013 Crear `AppContainer` y la clase `Application` que eligen repositorio falso o real por `USAR_DATOS_FALSOS` — `main/AppContainer.kt`, `main/ConsultorioApp.kt`, `maqueta-iot/android/app/src/main/AndroidManifest.xml` — hecho cuando: la app arranca con el repositorio falso en debug — depende: T011, T012
  - nota: instalada en el emulador (Pixel_6_API_31): arranca con `ConsultorioApp` y el repositorio falso, sin fallos en el log de errores. La rama remota se conecta en T055.
- [x] T014 [P] Escribir el parser `QrPayload` con su test — `main/util/QrPayload.kt`, `test/util/QrPayloadTest.kt` — hecho cuando: acepta solo `consultorio:v1:<token>` (rechaza prefijo, versión, vacío y espacios); se usa para mostrar un aviso inmediato, nunca para evitar el envío a la API — cubre: CA21 — depende: T003
  - nota: A28 — el parser solo da un aviso inmediato; la app siempre envía lo leído a la API (documentado en `QrPayload`). Token base64url de 1 a 64 caracteres. 5 tests en verde.
- [x] T015 [P] Escribir el formato del paciente (nombre + inicial) con su test — `main/util/Formato.kt`, `test/util/FormatoPacienteTest.kt` — hecho cuando: "Juan Pérez" → "Juan P." y nunca se muestra el apellido completo — cubre: CA18 — depende: T003
  - nota: 4 tests en verde; también da formato a horas e instantes ISO.
- [x] T016 Escribir todos los textos de la app y el mapeo motivo → texto e icono con su test — `res/values/strings.xml`, `main/ui/escaner/MotivoMensaje.kt`, `test/ui/escaner/MotivoMensajeTest.kt` — hecho cuando: los 7 motivos tienen texto e icono distintos (`when` exhaustivo) — cubre: CA5 — depende: T008
  - nota: 4 tests en verde; `strings.xml` reúne los textos de todas las pantallas de la fase 2 (sin valores de constantes).
- [x] T068 Crear los componentes comunes de las pantallas (cargando, error con reintento, vacío, aviso y tarjeta de acción) — `main/ui/comun/Estados.kt`, `main/ui/comun/TarjetaAccion.kt` — hecho cuando: compila y `TamanoTactilTest` pasa sobre ellos (botones y tarjetas con `Dimens.toqueMinimo`); el error usa la región de aviso para lectores de pantalla — depende: T016, T029
  - nota: añadida durante /implement: evitar repetir los estados en 10 pantallas; aprobada por el usuario el 2026-11-10
  - nota: `TamanoTactilTest` en verde sobre `ui/comun`; errores y avisos con región viva para TalkBack.
- [x] T017 Construir la pantalla de login con su ViewModel y test — `main/ui/login/LoginScreen.kt`, `main/ui/login/LoginViewModel.kt`, `test/ui/login/LoginViewModelTest.kt` — hecho cuando: el test cubre enviando, error de `message`, Paciente rechazado sin guardar sesión — cubre: CA22 — depende: T013, T016
  - nota: 5 tests en verde (y `TamanoTactilTest` ya revisa el login). Archivo extra justificado: logos de `frontend/src/assets` copiados a `res/drawable` (blancos, sobre el rosa primario como en el panel web).
- [x] T018 Construir el menú lateral por rol con su test — `main/ui/menu/MenuLateral.kt`, `main/ui/menu/OpcionesMenu.kt`, `test/ui/menu/MenuPorRolTest.kt` — hecho cuando: Administrador ve 7 opciones y Asistente 6 (sin Registros); opciones ≥ 48 dp — cubre: CA22 — depende: T029, T016
  - nota: 4 tests en verde; `TamanoTactilTest` revisa las opciones (≥ 48 dp). Cabecera rosa con el logo blanco como el `sidebar` del panel.
- [x] T019 Construir Inicio con resumen del día y su test — `main/ui/inicio/InicioScreen.kt`, `main/ui/inicio/InicioViewModel.kt`, `test/ui/inicio/InicioViewModelTest.kt` — hecho cuando: el test comprueba saludo por rol y conteos del día con el repositorio falso — cubre: CA25 — depende: T013, T016
  - nota: 3 tests en verde; el resumen no cuenta las canceladas.
- [x] T020 Construir "Citas de hoy" con filtros por etapa y su test — `main/ui/citas/CitasHoyScreen.kt`, `main/ui/citas/CitasHoyViewModel.kt`, `test/ui/citas/CitasHoyViewModelTest.kt` — hecho cuando: el test cubre orden por hora, filtro por etapa y "No hay citas para hoy" — cubre: CA25, CA18 — depende: T013, T015, T016
  - nota: 4 tests en verde; `etapaUi` (texto + icono por etapa) vive aquí y lo reutiliza el detalle.
- [x] T021 Construir el detalle de la cita con su recorrido y su test — `main/ui/citas/DetalleCitaScreen.kt`, `main/ui/citas/DetalleCitaViewModel.kt`, `test/ui/citas/DetalleCitaViewModelTest.kt` — hecho cuando: el test cubre escaneos con motivo, entrada y salida y "Sin movimientos todavía" — cubre: CA26 — depende: T020
  - nota: 4 tests en verde; los rechazos muestran el texto del motivo con `MotivoMensaje`.
- [x] T022 Construir el escáner (CameraX + ML Kit) con su ViewModel y test — `main/ui/escaner/EscanerScreen.kt`, `main/ui/escaner/EscanerViewModel.kt`, `test/ui/escaner/EscanerViewModelTest.kt` — hecho cuando: el test comprueba que un QR produce una sola validación y que un código con formato inválido **también se envía a validar** (la API lo registra como `formato_invalido`); en debug existe "pegar payload" — cubre: CA3, CA21 — depende: T014, T016
  - nota: corregida por /analyze A1 (2026-11-10)
  - nota: A1 y A28 — 5 tests en verde: un QR = una validación; formato inválido también se envía (aviso previo solo informativo); error sin reintento automático. La cámara se libera al validar o salir; "pegar código" solo con `BuildConfig.DEBUG`. Cámara real: se prueba en T028/T055.
- [x] T023 Construir la tarjeta de resultado del escaneo y su test — `main/ui/escaner/ResultadoScreen.kt`, `main/ui/escaner/TarjetaResultado.kt`, `test/ui/escaner/ResultadoEstadoTest.kt` — hecho cuando: aprobado muestra ✓, nombre + inicial, hora y "Puerta 1 abriéndose"; rechazado muestra ✕ y el motivo; error de red con reintento — cubre: CA3, CA5, CA6, CA18 — depende: T022
  - nota: 5 tests en verde sobre `presentacion()` (sin Compose): aprobado con puerta 1, los 7 motivos con su texto e icono, error con reintento. K2 se revisa a mano en T028.
- [x] T024 Construir la sala (cuadrícula 2×3, lista de espera, aviso sin conexión) y su test — `main/ui/sala/SalaScreen.kt`, `main/ui/sala/SalaViewModel.kt`, `test/ui/sala/SalaViewModelTest.kt` — hecho cuando: el test comprueba refresco cada `REFRESCO_APP_MS` con `WhileSubscribed`, "Sin sensor" en deshabilitados, ventilador solo donde existe y aviso con la hora del último latido — cubre: CA10, CA11, CA12 — depende: T013, T015, T016
  - nota: 6 tests en verde dos veces (asíncronos): refresco con `WhileSubscribed` que se detiene al dejar de observar, cuadrícula del pizarrón, "Sin sensor", aviso con la hora del último latido y datos conservados ante un fallo.
- [x] T025 Construir el consultorio (llamar siguiente, finalizar con confirmación) y su test — `main/ui/consultorio/ConsultorioScreen.kt`, `main/ui/consultorio/ConsultorioViewModel.kt`, `test/ui/consultorio/ConsultorioViewModelTest.kt` — hecho cuando: el test cubre botón deshabilitado con motivo, sin doble envío, confirmación y aviso de expediente pendiente — cubre: CA13, CA14, CA15 — depende: T013, T016
  - nota: 6 tests en verde dos veces. El test de doble envío detectó que la guarda leía el estado combinado (aún sin actualizar); ahora lee la bandera `enviando` directa.
- [x] T026 Construir los registros históricos (4 pestañas, día, paginado) y su test — `main/ui/registros/RegistrosScreen.kt`, `main/ui/registros/RegistrosViewModel.kt`, `test/ui/registros/RegistrosViewModelTest.kt` — hecho cuando: el test cubre cada pestaña, vacío y error — cubre: CA17 — depende: T013, T016
  - nota: 4 tests en verde: las 4 pestañas, día anterior sin pasar de hoy, vacío, paginado de 20 y error con reintento.
- [x] T027 Construir el estado de la maqueta y su test — `main/ui/dispositivo/EstadoMaquetaScreen.kt`, `main/ui/dispositivo/EstadoMaquetaViewModel.kt`, `test/ui/dispositivo/EstadoMaquetaViewModelTest.kt` — hecho cuando: el test cubre en línea / sin conexión con hora del último latido y órdenes pendientes — cubre: CA12 — depende: T013, T016
  - nota: 3 tests en verde dos veces (asíncronos).
- [ ] T028 Conectar navegación, barra superior con menú y `MainActivity` — `main/navigation/NavGraph.kt`, `main/ui/principal/PantallaPrincipal.kt`, `main/MainActivity.kt` — hecho cuando: `gradlew test` y `assembleDebug` pasan · verificación manual: en el emulador, login con datos falsos, el menú abre y cada opción navega a su pantalla (Asistente sin Registros), escanear con "pegar payload" muestra aprobado y rechazado, llamar y finalizar cambian la sala; Accessibility Scanner sin fallos de contraste ni de tamaño táctil; K2 en la pantalla de resultado — cubre: CA22 — depende: T017, T018, T019, T020, T021, T022, T023, T024, T025, T026, T027

### Fase 3 · Backend y base de datos local
- [ ] T030 Crear la migración de tablas IoT y su excepción en `.gitignore` — `backend/db/migrations/001_iot_tablas.sql`, `backend/.gitignore` — hecho cuando: con respaldo local previo, se aplica dos veces sin error (idempotente) en la BD de Docker y `git check-ignore` no ignora la migración
- [ ] T031 Crear la migración de columnas `qr_token` y `etapa_iot` en `citas` — `backend/db/migrations/002_iot_citas_columnas.sql` — hecho cuando: se aplica dos veces sin error y `npm test` del backend sigue en verde (el código de citas no cambia) — depende: T030
- [ ] T032 Crear la semilla de la maqueta y regenerar el esquema — `backend/db/migrations/003_iot_semilla.sql`, `backend/db/schema.sql` — hecho cuando: C1, A1–A6 habilitados por defecto (con el `UPDATE` comentado para deshabilitar los que no tengan botón), V1–V6 (V1→A1, V3→A3) existen; el diff de `schema.sql` solo añade lo nuevo — depende: T031
- [ ] T056 Escribir y correr la prueba de migraciones sobre base vacía — `backend/scripts/probar-migraciones.sh` — hecho cuando: crea una base temporal en el contenedor, aplica `schema.sql` y 001–003 dos veces, termina sin error, borra la base y su salida queda en una nota de la tarea (P7) — depende: T032
  - nota: añadida por /analyze A9 (2026-11-10)
- [ ] T033 Escribir constantes del módulo y hora de México con su test — `backend/src/modules/iot/iot.constants.js`, `backend/src/modules/iot/iot.hora.js`, `backend/tests/iot/iot.hora.test.js` — hecho cuando: el test con fecha fija devuelve fecha, hora e instante con desfase de México
- [ ] T034 Escribir las listas blancas de entrada con su test — `backend/src/modules/iot/iot.validacion.js`, `backend/tests/iot/iot.entrada.test.js` — hecho cuando: el test rechaza campos desconocidos, tipos, códigos y estados inválidos, lotes de más de 50, el formato de QR erróneo, y da un caso 400 por cada parámetro: `:idCita` no numérico, `fecha` mal formada, `pagina` no positiva, `etapa` y `tipo` desconocidos — cubre: CA21 — depende: T033
- [ ] T035 Escribir el middleware `X-Request-Id` con su test — `backend/src/middlewares/requestId.js`, `backend/tests/iot/iot.request-id.test.js` — hecho cuando: genera un id si no viene, reutiliza uno válido (8–64 de `[A-Za-z0-9-]`), reemplaza uno inválido o largo, lo devuelve en la respuesta y lo deja en `req.requestId` para los logs
- [ ] T036 Escribir `verificarDispositivo` y los limitadores del módulo con su test — `backend/src/middlewares/verificarDispositivo.js`, `backend/src/middlewares/rateLimiters.js`, `backend/tests/iot/iot.dispositivo-auth.test.js` — hecho cuando: clave ausente o inválida → 401 sin consultar nada más; dispositivo inactivo → 401; comparación con `timingSafeEqual` — cubre: CA23 — depende: T033
- [ ] T037 Escribir el repositorio base de citas, QR y entradas (con conexión de transacción) — `backend/src/modules/iot/iot.repository.js` — hecho cuando: exporta las consultas con `?` (sin interpolación) y las de la transacción reciben `conn` — depende: T032
- [ ] T038 Implementar el QR del paciente y la validación con sus tests — `backend/src/modules/iot/iot.service.js`, `backend/tests/iot/iot.qr.test.js` — hecho cuando: el test cubre QR propio (y 404 idéntico para ajena e inexistente), 409 en cancelada/completada/pasada, aprobado dentro de la ventana con `ABRIR_PUERTA_1`, cada uno de los 7 motivos en su orden y que todo intento se registra — cubre: CA1, CA2, CA3, CA5, CA6, CA19, CA21 — depende: T034, T037
- [ ] T039 Probar la concurrencia de dos validaciones del mismo QR y el bloqueo real — `backend/tests/iot/iot.concurrencia.test.js`, `backend/src/modules/iot/iot.service.js` — hecho cuando: con el repositorio simulado que serializa por cita, solo una se aprueba y la otra es `ya_usado`; y un test con una conexión falsa que captura el SQL falla si la búsqueda de la cita no lleva `FOR UPDATE` o no se hace sobre la `conn` de la transacción (comprobado rompiéndolo) · verificación en T095: dos validaciones simultáneas contra el MySQL de Docker — cubre: CA20 — depende: T038
  - nota: ampliada por /analyze A6 (2026-11-10)
- [ ] T040 Implementar citas de hoy y recorrido con su test — `backend/src/modules/iot/iot.repository.js`, `backend/src/modules/iot/iot.service.js`, `backend/tests/iot/iot.citas.test.js` — hecho cuando: el test cubre orden, filtro, etapa calculada y que el DTO solo trae las llaves del contrato (nombre + inicial, folio, hora) — cubre: CA18, CA25, CA26 — depende: T039
- [ ] T041 Implementar sala, llamar siguiente y finalizar con su test — `backend/src/modules/iot/iot.repository.js`, `backend/src/modules/iot/iot.service.js`, `backend/tests/iot/iot.consultorio.test.js` — hecho cuando: el test cubre capacidad = habilitados, `enLinea` tras `SIN_SENAL_S`, elección por hora y empate, una cita cancelada en sala que no cuenta ni se llama, 409 ×3, `ABRIR_PUERTA_2`, salida registrada y `citas.estado` sin cambios — cubre: CA11, CA12, CA13, CA14, CA15, CA16, CA24, CA27 — depende: T040
- [ ] T042 Implementar config, comandos, ack, eventos y latido del dispositivo con su test — `backend/src/modules/iot/iot.repository.js`, `backend/src/modules/iot/iot.service.js`, `backend/tests/iot/iot.dispositivo.test.js` — hecho cuando: el test cubre config con relación de la BD y `ultimaSecuencia`, solo comandos vigentes, ack vencido → 409, lote atómico, secuencias repetidas ignoradas y registros de asiento/ventilador — cubre: CA4, CA7, CA10, CA11 — depende: T041
- [ ] T043 Implementar los registros históricos con su test — `backend/src/modules/iot/iot.repository.js`, `backend/src/modules/iot/iot.service.js`, `backend/tests/iot/iot.registros.test.js` — hecho cuando: el test cubre los 4 tipos, filtro por día, 20 por página y tipo inválido → 400 — cubre: CA17 — depende: T042
- [ ] T044 Exponer controller y rutas `/iot` y registrarlas — `backend/src/modules/iot/iot.controller.js`, `backend/src/modules/iot/iot.routes.js`, `backend/src/routes/index.js` — hecho cuando: cada ruta del contrato responde con `HandleResponse` y el middleware que le toca; no existe ninguna ruta de edición o borrado de registros — cubre: CA22, CA24 — depende: T035, T036, T043
- [ ] T045 Probar permisos por ruta y rol, y la auditoría — `backend/tests/iot/iot.permisos.test.js`, `backend/tests/iot/iot.auditoria.test.js` — hecho cuando: cada ruta da 401 sin sesión, 403 al Paciente (y al Asistente en registros), 401 al dispositivo con clave inválida sin cambios; escaneos, llamadas y finalizaciones registran usuario, cita, resultado y hora; no hay rutas PUT/PATCH/DELETE de registros — cubre: CA19, CA21, CA22, CA23, CA24 — depende: T044
- [ ] T046 Probar logs sin secretos y límites de peticiones — `backend/tests/iot/iot.logs.test.js`, `backend/tests/iot/iot.limites.test.js` — hecho cuando: ningún `console.*` contiene token, clave ni JWT en flujos de error y cada log de `/iot` lleva el `requestId` de su petición; ráfagas a `/qr/validar` y `/dispositivo/*` → 429 — depende: T044
- [ ] T057 Quitar `qr_token` y `etapa_iot` de la respuesta de citas por periodo — `backend/src/modules/citas/citas.repository.js`, `backend/tests/citas/citas-periodo.test.js` — hecho cuando: `getCitasPorPeriodo` lista columnas explícitas y el test comprueba que la respuesta de `/citas/filtro/:tipo` tiene exactamente las llaves de hoy, sin `qr_token` — depende: T031
  - nota: añadida por /analyze A11 (2026-11-10)
- [ ] T059 Probar que el expediente completa una cita atendida en la maqueta — `backend/tests/historial/finalizar-cita.test.js` — hecho cuando: con el repositorio de historial simulado, `finalizar-cita` sobre una cita `pendiente` con `etapa_iot='atendida'` deja `estado='completada'` — cubre: CA16 — depende: T031
  - nota: añadida por /analyze A16 (2026-11-10)
- [ ] T047 Escribir el script que registra un dispositivo — `backend/scripts/crear-dispositivo.js` — hecho cuando: en local imprime la clave una sola vez y guarda solo su SHA-256; ejecutado dentro del contenedor del backend — depende: T032

### Fase 3 · Simulador del ESP32
- [ ] T048 Escribir el simulador sin dependencias — `maqueta-iot/simulador/simulador.mjs`, `maqueta-iot/simulador/.env.example` — hecho cuando: contra la API local lee la config, ejecuta y confirma `ABRIR_PUERTA_1/2` con `PUERTA_ABIERTA_MS`, `sentar A1`/`levantar A1` producen eventos de asiento y ventilador y envía latidos — cubre: CA4, CA10 — depende: T044, T047
- [ ] T049 Añadir el override de Docker para el simulador — `backend/docker-compose.iot.yml` — hecho cuando: `docker compose -f docker-compose.yml -f docker-compose.iot.yml up -d` levanta el simulador y `GET /iot/sala` muestra `enLinea: true` — depende: T048

### Fase 4 · Conexión app ↔ API y QR en la web
- [ ] T050 Instalar `qrcode.react` 4.2.0 y registrarla — `frontend/package.json`, `frontend/package-lock.json`, `backend/tests/seguridad/dependencias-produccion.json` — hecho cuando: instalada con versión exacta y `--before=2026-11-03`; `cadena-suministro.test.js` en verde; `npm audit --audit-level=high` sin altas ni críticas
  - nota: ampliada por /analyze A5 (2026-11-10)
- [ ] T051 Crear el servicio y el modal "Código de acceso" con su test — `frontend/src/services/iotService.js`, `frontend/src/components/ModalQrCita.jsx`, `frontend/src/components/ModalQrCita.test.jsx` — hecho cuando: el test muestra el QR y la instrucción, error con reintento, foco inicial en "Cerrar", cierre con Escape y ningún literal de color en el componente · verificación manual: K1 a 390 px en el navegador — cubre: CA1 — depende: T044, T050
- [ ] T052 Añadir "Ver QR" a las citas del portal con su test — `frontend/src/pages/paciente/CitasPaciente.jsx`, `frontend/src/pages/paciente/CitasPaciente.test.jsx` — hecho cuando: el botón aparece solo en citas `pendiente` de hoy o futuras y abre el modal — cubre: CA1, CA2 — depende: T051
- [ ] T053 Crear el cliente HTTP de la app — `main/data/remote/ApiService.kt`, `main/data/remote/AuthInterceptor.kt`, `main/data/remote/Red.kt` — hecho cuando: compila con todas las rutas del contrato, `Bearer` en cada petición y log solo en debug con nivel `HEADERS` y `Authorization` oculto — depende: T009, T044
- [ ] T058 Probar que la app no registra el QR ni el JWT — `test/data/remote/RedLogTest.kt` — hecho cuando: el test falla si el interceptor de log usa nivel `BODY`, si existe en release o si no oculta `Authorization`; comprobado rompiéndolo — depende: T053
  - nota: añadida por /analyze A10 (2026-11-10)
- [ ] T054 Implementar los repositorios remotos con su test — `main/data/repo/AuthRepositoryRemoto.kt`, `main/data/repo/IotRepositoryRemoto.kt`, `test/data/repo/RepositorioRemotoTest.kt` — hecho cuando: el test (servidor simulado con OkHttp) cubre éxito, `message` de error y que un 401 borra la sesión — cubre: CA22 — depende: T058
- [ ] T055 Cambiar la app al repositorio real en debug — `main/AppContainer.kt`, `maqueta-iot/android/app/build.gradle.kts` — hecho cuando: con `USAR_DATOS_FALSOS=false` la app usa la API local · verificación manual: cada pantalla contra la API local con el simulador; un cambio de asiento del simulador aparece en Sala en ≤ 5 s (cronómetro); los 7 motivos vistos en pantalla; K2 — cubre: CA3, CA11 — depende: T028, T049, T054

### Fase 5 · Firmware del ESP32 (código y pruebas sin placa)
- [ ] T060 Crear el proyecto PlatformIO con pines y plantilla de secretos — `maqueta-iot/firmware/platformio.ini`, `maqueta-iot/firmware/include/config.h`, `maqueta-iot/firmware/include/secrets.example.h` — hecho cuando: `pio run` compila un `main` mínimo con las versiones del ADR 0007, `config.h` tiene la tabla de pines de la skill de cableado y se confirma la licencia de ESP32Servo
- [ ] T061 Escribir la lógica de asientos (antirrebote, LED y ventilador) con pruebas nativas — `maqueta-iot/firmware/lib/logica/logica.h`, `maqueta-iot/firmware/lib/logica/logica.cpp`, `maqueta-iot/firmware/test/test_logica/test_main.cpp` — hecho cuando: `pio test -e native` cubre toque < `ANTIRREBOTE_MS`, ocupado → LED + ventilador asignado, asiento sin ventilador solo LED y, sin config de red, uso de la config guardada o la por defecto (ocupado → LED) — cubre: CA8, CA9, CA10 — depende: T060
- [ ] T062 Añadir a la lógica la cola de eventos, comandos y temporizador de puerta con pruebas — `maqueta-iot/firmware/lib/logica/logica.h`, `maqueta-iot/firmware/lib/logica/logica.cpp`, `maqueta-iot/firmware/test/test_logica/test_main.cpp` — hecho cuando: las pruebas cubren envío inmediato al cambiar, secuencia creciente que continúa desde la guardada, reintento sin perder orden, comandos vencidos o repetidos descartados y cierre tras `PUERTA_ABIERTA_MS` — cubre: CA4, CA7 — depende: T061
- [ ] T063 Escribir la capa de hardware de asientos y ventiladores — `maqueta-iot/firmware/src/asientos.cpp`, `maqueta-iot/firmware/src/ventiladores.cpp`, `maqueta-iot/firmware/include/hardware.h` — hecho cuando: `pio run` compila; usa solo los pines de `config.h` — cubre: CA8 — depende: T062
- [ ] T064 Escribir el control de puertas con servos — `maqueta-iot/firmware/src/puertas.cpp` — hecho cuando: `pio run` compila con `ESP32Servo` (o PWM nativo si la licencia no conviene) — cubre: CA4 — depende: T063
- [ ] T065 Escribir la red (WiFi, config, comandos, eventos, latido) — `maqueta-iot/firmware/src/red.cpp` — hecho cuando: `pio run` compila; timeouts ≤ 3 s; nunca imprime `DEVICE_KEY` ni `WIFI_PASS` — cubre: CA4, CA7 — depende: T064
- [ ] T067 Guardar la última config y la secuencia en memoria no volátil — `maqueta-iot/firmware/src/memoria.cpp`, `maqueta-iot/firmware/include/memoria.h` — hecho cuando: `pio run` compila con `Preferences` del core; al arrancar sin red se carga la config guardada o la de `config.h` — cubre: CA8 — depende: T065
  - nota: añadida por /analyze A4 (2026-11-10)
- [ ] T066 Orquestar el `loop` sin `delay()` — `maqueta-iot/firmware/src/main.cpp` — hecho cuando: `pio run` y `pio test -e native` pasan; no hay `delay()` fuera de `setup` — cubre: CA8 — depende: T067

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
| CA3 | T038, T022, T023 | T038, T022, T023, T055 |
| CA4 | T042, T048, T062 | T042, T048, T062, T064, T065 |
| CA5 | T038, T016, T023 | T038, T016, T023 |
| CA6 | T038, T023 | T038, T023 |
| CA7 | T042, T062 | T042, T062, T065 |
| CA8 | T061 | T061, T063, T066, T067 |
| CA9 | T061 | T061 |
| CA10 | T042, T061, T024 | T042, T061, T024, T048 |
| CA11 | T041, T042, T024, T006 | T041, T042, T024, T055 |
| CA12 | T041, T024, T027 | T041, T024, T027 |
| CA13 | T041, T025 | T041, T025 |
| CA14 | T041, T025 | T041, T025 |
| CA15 | T041, T025 | T041, T025 |
| CA16 | T041, T059 | T041 |
| CA17 | T043, T026 | T043, T026 |
| CA18 | T040, T015, T020, T023 | T040, T015, T020, T023 |
| CA19 | T038, T045 | T038 |
| CA20 | T039 | T039 |
| CA21 | T038, T034, T014, T022, T045 | T038, T034, T014, T022 |
| CA22 | T045, T017, T018, T054 | T044, T017, T018, T028, T054 |
| CA23 | T036, T045 | T036 |
| CA24 | T041, T045 | T041, T044 |
| CA25 | T040, T011, T019, T020 | T040, T011, T019, T020 |
| CA26 | T040, T021 | T040, T021 |
| CA27 | T041 | T041 |

| Amenaza (TM#) | Tarea(s) de control | Tarea(s) de test |
|---|---|---|
| TM1 | T036 | T036, T045 |
| TM2 | T044, T017 | T045, T017 |
| TM3 | T044, T018 | T045, T018 |
| TM4 | T038 | T038 |
| TM5 | T039 | T039, T095 |
| TM6 | T034, T022 | T034, T038, T022 |
| TM7 | T040 | T040 |
| TM8 | T036 | T046 |
| TM9 | T044 | T045 |
| TM10 | T038, T053, T065 | T046, T058, T095 |
| TM11 | T034, T042 | T034, T042 |
| TM12 | T042, T062 | T042, T062 |
| TM13 | T004 | T005 |
| TM14 | T036 | T036 |
| TM15 | T035 | T035 |
| TM16 | T057 | T057 |

| Cambio del plan (módulo) | Tarea(s) |
|---|---|
| `backend/db/migrations/` | T030, T031, T032 |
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
| `maqueta-iot/android/` | T002–T029, T053–T055, T058, T068 |
| `maqueta-iot/simulador/` | T048 |
| `maqueta-iot/firmware/` | T060–T067 |
| `docs/design/system.md` | T001 |

| Requisito no funcional | Tarea(s) de test o verificación manual (T095) |
|---|---|
| Contraste ≥ 4.5:1 y 48 dp | T006, T029; verificación manual en T028 |
| Solo tokens del sistema | T006, T051 |
| Logs sin QR, claves ni sesiones | T046, T058, T095 |
| Funciona en la red local | T055, T095 |
