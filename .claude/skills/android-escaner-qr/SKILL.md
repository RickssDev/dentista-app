---
name: android-escaner-qr
description: QR de la cita de punta a punta - mostrarlo al paciente en la web React de Dentissa y leerlo con la cámara en la app Android (CameraX + ML Kit) para validar la entrada a la sala. Úsala al trabajar con la cámara, el permiso de cámara, la lectura o el formato del QR "consultorio:v1:<token>", la pantalla de resultado de la validación, o la vista del QR en el portal del paciente, aunque solo se pida "que lea el código".
---

# QR: mostrarlo en la web y escanearlo en Android

Reglas de aceptación y motivos: `flujo-negocio-consultorio`. Endpoints: `API_IOT.md`.

## Payload
- Texto exacto `consultorio:v1:<token>`; `<token>` en base64url, sin datos personales.
- Android valida el prefijo antes de llamar a la API; lo demás lo decide **solo** la API.
- Parser puro y testeable: `QrPayload.parse(texto): String?` (devuelve el token o null).

## Web (paciente, `frontend/`)
- En `frontend/src/pages/paciente/CitasPaciente.jsx`, botón "Ver QR" solo en citas
  `pendiente` de hoy o futuras; abre un modal con el patrón de `ModalFormulario.jsx`.
- Obtener el token con `api('/iot/mis-citas/:id/qr')` desde un servicio nuevo en
  `frontend/src/services/` (no llamar `fetch` directo).
- Dibujar el QR con una librería React (candidata `qrcode.react`, `QRCodeSVG`), tamaño
  ≥ 220 px, margen blanco, alto contraste. Dependencia nueva → ADR (P3) y en la spec.
- Texto de ayuda: "Muestra este código en la recepción". No mostrar el token en texto.
- Test con Vitest + Testing Library: el modal pide el token y renderiza el SVG.

## Android: lectura
- Dependencias: CameraX (`camera-camera2`, `camera-lifecycle`, `camera-view`) y ML Kit
  **bundled** `com.google.mlkit:barcode-scanning` (funciona sin Google Play). Versiones: las
  estables actuales del catálogo; anotarlas en el ADR.
- Permiso: `<uses-permission android:name="android.permission.CAMERA"/>` y
  `<uses-feature android:name="android.hardware.camera.any" android:required="false"/>`;
  pedirlo con `rememberLauncherForActivityResult(RequestPermission())`; si se niega, explicar
  y ofrecer abrir Ajustes.
- Vista: `AndroidView { PreviewView }` + `ImageAnalysis` con
  `STRATEGY_KEEP_ONLY_LATEST`; `BarcodeScannerOptions` solo `FORMAT_QR_CODE`.
- Cerrar siempre `imageProxy.close()` en `addOnCompleteListener`.
- Antirrebote de lectura: al detectar un QR, pausar el análisis (bandera en el ViewModel)
  hasta que el usuario cierre el resultado; nunca enviar dos validaciones del mismo QR.
- Liberar la cámara al salir (`bindToLifecycle` con el lifecycle de la pantalla).

## Android: resultado
- `POST iot/qr/validar` con el token. Respuesta 200:
  - `aprobado=true` → tarjeta verde con nombre + inicial, hora de la cita y "Puerta 1 abriéndose".
  - `aprobado=false` → tarjeta roja con el texto del motivo (tabla de motivos → mensaje en
    español en un solo `when` exhaustivo).
- Errores de red o 5xx → "No se pudo validar, intenta de nuevo"; no reintentar solo.
- Botón "Escanear otro" reactiva el análisis.

## Probar sin cámara física
- Emulador: Extended controls → Camera → escena virtual con la imagen del QR, o usar el
  celular por USB.
- Solo en debug: campo "pegar payload" para pruebas; no debe existir en release.

## Pruebas
- Unitarias: `QrPayload.parse` (válido, prefijo erróneo, versión distinta, vacío, espacios);
  mapeo motivo → mensaje; ViewModel no envía dos veces el mismo token.
- Manual: QR válido, usado, cancelado, otra fecha, fuera de ventana, sala llena.

## Lista de verificación antes de decir "listo"
- [ ] El parser rechaza todo lo que no sea `consultorio:v1:<token>` y tiene tests.
- [ ] Un QR produce una sola petición; la cámara se libera al salir.
- [ ] Cada motivo de rechazo tiene un mensaje claro en español.
- [ ] El token nunca aparece en logs, ni en pantalla como texto.
- [ ] La web muestra el QR solo al dueño de la cita; test de Vitest en verde.
