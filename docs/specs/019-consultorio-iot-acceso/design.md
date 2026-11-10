---
spec: 019-consultorio-iot-acceso
status: approved         # draft | approved (solo el usuario aprueba)
exploration: none        # sin ciclo de candidatos por decisión del usuario (ver Decisiones)
threshold: 80
floor: 3
budget: 5
accepted: none
score: 0
system_version: 1.0.0
created: 2026-11-10
updated: 2026-11-10
---

# Diseño · 019 Maqueta del consultorio: acceso con QR, sala de espera y turno

Hecho con `/design-spec 019` sobre `docs/design/system.md` (v1.0.0, extraído). Sin ciclo de
candidatos: este acta fija la estructura, los componentes, los estados y los tokens de cada
pantalla, y los criterios K1 y K2 de la spec se comprueban al implementar.

## Candidatos

| Candidato | Puertas | KPIs | Rúbrica | Resultado | Informe |
|---|---|---|---|---|---|
| — | — | — | — | sin ciclo (decisión del usuario, 2026-11-10) | — |

## Resultado

**Sin diseño por candidatos.** Motivo: maqueta de uso local; la vista web del QR es un modal que
reutiliza `ModalFormulario` del portal; la app es Ionic (web en un WebView) y se revisa en el navegador a 390 px y en el emulador.
Comprobación de los criterios de la spec al implementar:

| Puerta o KPI | Objetivo | Cómo se comprueba | |
|---|---|---|---|
| K1 · QR visible sin desplazarse (CA1) | visible a 390 px | test de Vitest (el SVG se monta dentro del diálogo) + verificación manual a 390 px en el navegador | pendiente |
| K2 · Resultado del escaneo entendible (CA3, CA5) | estado con texto e icono | test unitario del mapeo motivo → texto e icono + verificación manual en emulador | pendiente |
| G-contraste (P16) | texto ≥ 4.5:1 | pares de tokens elegidos abajo, todos ≥ 4.5:1 | ✅ por cálculo |
| G-toque | ≥ 48 px en la app, ≥ 44 px en la web | `reglas.test.js` (regla en `tema.css`) + verificación manual en el navegador a 390 px | pendiente |

## Imágenes de muestra

Ninguna.

## Pantallas

### Web · Portal del paciente: "Mis citas" → modal "Código de acceso"
- En cada cita `pendiente` de hoy o futura, botón secundario **"Ver QR"** (`.mf-btn` secundaria);
  en citas `cancelada` o `completada` no aparece (CA2).
- Modal (`ModalFormulario`): título "Código de acceso", fecha y hora de la cita, el QR en un
  recuadro blanco con margen (≥ 220 px de lado, cabe a 390 px sin desplazar: K1), texto
  "Muestra este código en la recepción" y botón "Cerrar". Ningún dato personal en texto.
- Estados: cargando (texto en la región `role="status"`), error (`role="alert"` + "Reintentar"),
  listo.

### App de la maqueta (Ionic + React, vertical, ancho de celular)
Misma navegación que el panel web (`frontend/src/components/sidebar.jsx`), adaptada al celular:
barra superior con el botón de menú (☰), el logo `logo-melissa-diente.png` y el título de la
pantalla; el menú lateral (cajón) se abre desde la izquierda con el logo
`logo-melissa-blanco.png` arriba, las opciones con icono y texto, la opción activa resaltada y
"Cerrar sesión" al final. Solo las opciones del módulo, en este orden: **Inicio · Citas de hoy ·
Escanear QR · Sala · Consultorio · Registros** (solo Administrador) **· Estado de la maqueta**.
Contenido en columna con margen lateral de 16 px (`--gutter` mínimo del sistema); una acción principal por pantalla.
Piezas de Ionic: `IonMenu` (menú lateral), `IonHeader`/`IonToolbar` con `IonMenuButton`, `IonContent`,
`IonCard`, `IonChip` (filtros), `IonSegment` (pestañas de registros), `IonFab` (escanear) e `IonAlert`
(confirmar "Finalizar").

| Pantalla | Estructura | Acción principal | Estados | Criterios |
|---|---|---|---|---|
| Login | logo `logo-melissa-diente.png`, correo, contraseña con mostrar/ocultar, botón | Entrar | enviando, error de `message`, cuenta de Paciente rechazada | CA22 |
| Inicio | saludo con nombre y rol; resumen del día (citas de hoy, en sala, en consulta, atendidas); tarjetas grandes a Escanear QR, Citas de hoy y Sala | Escanear QR | cargando, sin conexión | CA22, CA25 |
| Citas de hoy | filtros por etapa en chips (Todas, Programada, En sala, En consulta, Atendida, Cancelada); lista ordenada por hora: hora, folio, nombre + inicial, etapa con icono y texto | Escanear QR (botón flotante) | cargando, vacío ("No hay citas para hoy"), error | CA25, CA18 |
| Detalle de cita | cabecera con hora, folio, nombre + inicial y etapa; línea de tiempo del recorrido: escaneos (aprobado/rechazado + motivo), entrada y salida del consultorio, con hora | — | "Sin movimientos todavía" | CA26, CA18 |
| Escanear | botón grande "Escanear QR" que abre la **vista de cámara propia**: la cámara a pantalla completa con el marco rosa (`--primary-700`), la ayuda "Apunta al código QR de la cita" y "Cancelar" | Escanear QR | sin permiso (explicación, "Abrir ajustes" y "Pegar código"), validando; en el navegador, "Pegar código" | CA3, CA5, CA21 |
| Resultado del escaneo | tarjeta grande: icono ✓ o ✕, título "Aprobado" / "Rechazado", motivo en una frase, nombre + inicial, hora, "Puerta 1 abriéndose" si aprueba | Escanear otro | aprobado, rechazado (7 motivos), error de red | CA3–CA6, CA18 |
| Sala | ocupación `n / capacidad`; cuadrícula 2×3 como el pizarrón (A4–A6 arriba, A1–A3 abajo): cada asiento con su nombre, "Ocupado"/"Libre", icono de luz y, si existe, de ventilador con "Encendido"/"Apagado"; deshabilitados en gris con "Sin sensor"; debajo, lista "En espera" (hora, nombre + inicial, folio) | — | cargando, sin conexión (aviso con hora de la última señal), sala vacía | CA6, CA10–CA12, CA18 |
| Consultorio | tarjeta "En consulta" (nombre + inicial, folio, hora de entrada) o "Consultorio libre"; "Siguiente: …" | Llamar siguiente / Finalizar (con confirmación) | deshabilitado con motivo, enviando, hecho (aviso de expediente pendiente) | CA13–CA15 |
| Registros (Administrador) | selector de día; pestañas Entradas · Asientos · Ventiladores · Consultorio; filas con hora, sujeto y resultado (entradas: aprobado/rechazado + motivo) | — | cargando, vacío, error | CA17 |
| Estado de la maqueta | "En línea"/"Maqueta sin conexión" con icono, hora del último latido, órdenes pendientes | — | — | CA12 |

## Componentes

- **Del sistema (web):** `ModalFormulario` (diálogo), `.mf-btn` (primaria/secundaria),
  región `role="status"` y `<p role="alert">` para estados.
- **Exclusivos de la app** (componentes React sobre Ionic, tema propio; no se reutilizan en la web):
  - *MenuLateral* (equivalente al `sidebar` del panel): fondo `--color-bg`, borde
    `--color-border`; opción activa con fondo `--primary-100` y texto e icono `--color-text`;
    inactivas en `--color-text`; cada opción ≥ 48 px; las opciones dependen del rol.
  - *ChipEtapa*: texto + icono por etapa (Programada, En sala, En consulta, Atendida, Cancelada);
    seleccionado con fondo `--primary-100`.
  - *TarjetaAccion* (inicio): superficie `--color-surface`, borde `--color-border`, icono + título
    en `--color-text`, altura ≥ 72 px.
  - *TarjetaResultado*: aprobado = borde y icono `--color-success`; rechazado = borde y icono
    `--color-danger`; título y motivo en `--color-text` (el color nunca es el único indicador).
  - *CeldaAsiento*: nombre del asiento, estado en texto e iconos de luz/ventilador; ocupado con
    fondo `--primary-100` y texto `--color-text`; libre con fondo `--color-bg` y borde
    `--color-text-muted`; deshabilitado con texto `--color-text-muted` y "Sin sensor". Nunca `--color-text-muted`
    sobre `--primary-100` (3.87:1, no cumple).
  - *AvisoConexion*: banda con icono y texto en `--color-text` sobre `--primary-50`.
- **Tokens en la app** (`src/estilos/tokens.css` con los valores de `system.md`; sin modo oscuro):
  conectados a Ionic en `src/estilos/tema.css` (spec-mode §9): `--ion-color-primary` =
  `--primary-700` `#b63d62` con `--ion-color-primary-contrast` = `--color-on-primary` (5.48:1; evita
  DS4), `--ion-background-color` = `--color-bg`, `--ion-text-color` = `--color-text`,
  `--ion-toolbar-background` = `--primary-700`, `--ion-item-background` = `--color-bg`,
  `--ion-color-danger` = `--color-danger`, `--ion-color-success` = `--color-success`; bordes de
  controles en `--color-text-muted` (≥ 3:1; evita DS6). Tema claro fijo.
- **Tipografía en la app:** `--font-sans` (Plus Jakarta Sans, licencia OFL) autoalojada en la app
  (`--ion-font-family`); cuerpo 16 px, mínimo 14 px.

## Cambios a incorporar al sistema

| Token, componente o regla | Modo | Valor (menor) | Valor (mayor) | Motivo |
|---|---|---|---|---|
| Regla "App móvil de la maqueta": botón principal en `--primary-700`, contorno de control en `--color-text-muted`, objetivo táctil 48 px | fijo | — | — | Cumplir P16 en la app sin crear tokens nuevos; se añade a "Reglas de uso" de `system.md` |
| Inventario: vistas de la app de la maqueta (Ionic) y el modal "Código de acceso" del portal | — | — | — | Mantener el inventario completo |

## Movimiento

Ninguno, salvo las transiciones por defecto de navegación de Ionic (respetan `prefers-reduced-motion`).

## Accesibilidad

- **Contraste:** todos los pares de texto usados ≥ 4.5:1 según `system.md`; botón principal
  blanco sobre `--primary-700`.
- **Toque:** 48 px en la app; 44 px en la web.
- **Estados:** siempre texto + icono; iconos con `aria-label` si informan o `aria-hidden`
  si son decorativos (web).
- **Web:** el modal anuncia su título; foco al botón "Cerrar" al abrir; Escape cierra.
- **App:** textos en español en los componentes; funciona con TalkBack en el emulador (orden: título, estado, acción); avisos en una región `role="status"` siempre montada.

## Decisiones

| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-11-10 | diseño | ¿Ciclo de candidatos para la vista web del QR? | No: acta sin ciclo; K1 y K2 se comprueban al implementar | usuario |
| 2026-11-10 | diseño | Botón principal blanco sobre `--color-primary` no llega a 4.5:1 (DS4) | En la app se usa `--primary-700` | `docs/design/system.md` |
| 2026-11-10 | diseño | ¿Cómo se navega la app? | Menú lateral como el del panel web, solo con las opciones del módulo, más "Citas de hoy" y su detalle | usuario |
| 2026-11-10 | supuesto | Modo oscuro en la app | No aplica, igual que el sistema | `docs/design/system.md` |
| 2026-11-10 | refinado | La app pasa de Kotlin a Ionic + React | Mismas pantallas, componentes y reglas; piezas de Ionic, tokens en CSS y medidas en px | usuario |
| 2026-11-10 | refinado | ¿Vista de cámara propia o lector de ML Kit? | Lector de ML Kit a pantalla completa (`scan()`); "pegar código" si falta permiso o módulo, y en el navegador | usuario (/analyze A41) |
| 2026-11-10 | refinado | El lector de Google (pantalla y módulo de Play) no gusta: "debería ser uno propio" | Vista de cámara propia con `startScan()` del mismo plugin; ML Kit empaquetado en la app; permiso CAMERA declarado | usuario |
