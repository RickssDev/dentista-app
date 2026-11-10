---
name: ionic-escaner-qr
description: QR de la cita de punta a punta - mostrarlo al paciente en la web React de Dentissa y leerlo en la app Ionic de la maqueta con el plugin @capacitor-mlkit/barcode-scanning (o "pegar código" en el navegador) para validar la entrada a la sala. Úsala al trabajar con la cámara, el permiso de cámara, la lectura o el formato "consultorio:v1:<token>", la tarjeta de resultado de la validación, o la vista del QR en el portal del paciente, aunque solo se pida "que lea el código".
---

# QR: mostrarlo en la web y escanearlo en la app Ionic

Reglas de aceptación y motivos: `flujo-negocio-consultorio`. Endpoints: `API_IOT.md`.

## Payload
- Texto exacto `consultorio:v1:<token>`; `<token>` en base64url, sin datos personales.
- `app/src/util/qr.js` → `parse(texto)` da el token o `null`. Solo sirve para un **aviso inmediato**
  ("no parece de una cita"): la app **siempre** envía a validar lo leído para que el intento quede
  registrado (CA21, /analyze A1 y A28). Decide la API.

## Web (paciente, `frontend/`)
- En `frontend/src/pages/paciente/CitasPaciente.jsx`, botón "Ver QR" solo en citas `pendiente` de
  hoy o futuras; abre un modal con el patrón de `ModalFormulario.jsx`.
- Token con `api('/iot/mis-citas/:id/qr')` desde `frontend/src/services/iotService.js`.
- QR con `qrcode.react` (`QRCodeSVG`, ADR 0007), ≥ 220 px, margen blanco; color del token
  `--color-text` leído con `getComputedStyle` (un atributo SVG no acepta `var()`).
- "Muestra este código en la recepción"; el token nunca en texto. Foco inicial en "Cerrar"; Escape cierra.

## App: lectura (`app/src/datos/escaner.js`)
- `@capacitor-mlkit/barcode-scanning` (ADR 0008): `BarcodeScanner.isSupported()`; en Android,
  `scan({ formats: [BarcodeFormat.QrCode] })` abre la interfaz de ML Kit y devuelve el texto.
- Permiso: `checkPermissions` / `requestPermissions`; si se niega, explicar y ofrecer abrir ajustes
  (`openSettings`). Si falta el módulo de Google, `installGoogleBarcodeScannerModule()` o "pegar código".
- En el navegador (`Capacitor.isNativePlatform()` falso) y en debug: campo "Pegar código (solo pruebas)".
- **Una lectura = una validación**: mientras valida o muestra el resultado no se acepta otro código;
  "Escanear otro" reactiva.

## App: resultado
- `POST iot/qr/validar` con `{ qr }`. Respuesta 200:
  - `aprobado` → tarjeta con ✓, nombre + inicial, hora y "Puerta 1 abriéndose".
  - rechazado → ✕ y el texto de `app/src/util/textos.js` para el motivo (los 7 distintos).
- Error de red o 5xx → "No se pudo conectar" con "Reintentar" (nunca reintenta solo).

## Probar
- Navegador: `npm run dev` y "pegar código" (`consultorio:v1:demo-c002` con datos falsos).
- Emulador: `npx cap run android`; la cámara virtual del emulador o un celular por USB.

## Pruebas (Vitest, por texto)
- `qr.js`: válido, prefijo erróneo, versión distinta, vacío, espacios, demasiado largo.
- Escáner: un código produce una sola validación; un formato inválido también se envía; error sin
  reintento automático. Simula el plugin con `vi.mock`.
- Tarjeta: aprobado, cada motivo con su texto e icono, error.

## Lista de verificación antes de decir "listo"
- [ ] Todo lo leído se envía a la API; el aviso previo no decide nada.
- [ ] Un QR produce una sola petición; "Escanear otro" reactiva.
- [ ] Cada motivo tiene un mensaje claro en español.
- [ ] El token nunca aparece en consola ni en pantalla como texto.
- [ ] La web muestra el QR solo al dueño de la cita; su test de Vitest pasa.
