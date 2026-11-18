---
id: 0007
status: accepted
date: 2026-11-10
---

# ADR 0007 · Dependencias nuevas de la maqueta IoT (web, Android y firmware)

## Contexto
La spec 019 necesita dibujar el QR en la web, leerlo con la cámara en Android, hablar con la API
desde la app y mover servos y leer JSON en el ESP32. Ninguna de estas piezas existe en el
proyecto. Verificación según `agent-security.md` §2 el 2026-11-10 (antigüedad mínima 7 días:
versiones publicadas antes del 2026-11-03).

## Decisión

### Web (`frontend/`, producción)
| Paquete | Versión | Fecha de la versión | Licencia | Repositorio | Script de instalación |
|---|---|---|---|---|---|
| qrcode.react | 4.2.0 | 2024-12-11 | ISC | github.com/zpao/qrcode.react | no (sin dependencias; peer React 16.8–19) |

Se instala con `npm install qrcode.react@4.2.0 --save-exact --before=2026-11-03`.

### App Android (`maqueta-iot/android/`)
Kotlin del proyecto: 2.2.10. `kotlinx-serialization` se fija en 1.9.0 porque 1.10+ exige Kotlin ≥ 2.3.
Las ya incluidas por la plantilla de Android Studio (core-ktx, lifecycle-runtime, activity-compose,
Compose BOM, JUnit, Espresso) no se listan.

| Artefacto | Versión | Fecha | Licencia | Origen | Uso |
|---|---|---|---|---|---|
| androidx.camera:camera-camera2 / -lifecycle / -view | 1.6.2 | 2026-08-26 | Apache-2.0 | Google Maven | vista de cámara |
| com.google.mlkit:barcode-scanning | 17.3.0 | 2024-08-07 | Términos de ML Kit (Google APIs; gratuito, no código abierto) | Google Maven | leer QR sin Google Play |
| androidx.navigation:navigation-compose | 2.10.2 | 2026-09-23 | Apache-2.0 | Google Maven | navegación |
| androidx.lifecycle:lifecycle-viewmodel-compose / -runtime-compose | 2.11.0 | 2026-06-17 | Apache-2.0 | Google Maven | ViewModel y `collectAsStateWithLifecycle` |
| androidx.datastore:datastore-preferences | 1.3.0 | 2026-10-21 | Apache-2.0 | Google Maven | sesión |
| androidx.compose.material:material-icons-extended | 1.7.8 | 2025-02-12 | Apache-2.0 | Google Maven | iconos |
| com.squareup.retrofit2:retrofit / converter-kotlinx-serialization | 3.0.0 | 2025-05-15 | Apache-2.0 | Maven Central | cliente HTTP |
| com.squareup.okhttp3:okhttp / logging-interceptor | 5.5.1 | 2026-10-22 | Apache-2.0 | Maven Central | HTTP y log en debug |
| org.jetbrains.kotlinx:kotlinx-serialization-json + plugin `org.jetbrains.kotlin.plugin.serialization` | 1.9.0 / 2.2.10 | 2025-06-27 | Apache-2.0 | Maven Central | JSON |
| org.jetbrains.kotlinx:kotlinx-coroutines-test (solo tests) | 1.10.2 | 2025-04-08 | Apache-2.0 | Maven Central | tests de ViewModel |
| com.squareup.okhttp3:mockwebserver3 (solo tests; añadida tras /analyze A13) | 5.5.1 | 2026-10-22 | Apache-2.0 | Maven Central | servidor HTTP simulado en tests de repositorios |

Comprobado con una prueba de concepto el 2026-11-10: copia desechable del proyecto con todas
estas dependencias salvo `mockwebserver3` (añadida después y comprobada al compilar el proyecto real en
la tarea T003 de la spec 019, `testDebugUnitTest` en verde), `assembleDebug` y un test JVM de deserialización en verde (`BUILD SUCCESSFUL`).
Fuente tipográfica: Plus Jakarta Sans (OFL-1.1) como recurso de la app, no como dependencia.

### Firmware (`maqueta-iot/firmware/`, PlatformIO)
| Librería | Versión | Fecha | Licencia | Registro | Uso |
|---|---|---|---|---|---|
| bblanchon/ArduinoJson | 7.4.3 | 2026-03-02 | MIT | registry.platformio.org | JSON |
| arduino-libraries/Servo | 1.3.0 | 2025-11-06 | LGPL-2.1 | registry.platformio.org | servos en el banco de pruebas del Arduino UNO (`env:uno`, ficha 2026-11-17); no entra en el firmware del ESP32 |
| madhephaestus/ESP32Servo | 3.2.1 | 2026-05-31 | LGPL-2.1 o posterior (cabecera de `src/ESP32Servo.h`; confirmada al instalar, 2026-11-11) | registry.platformio.org | servos SG90 |

Si la licencia de ESP32Servo no resulta compatible, se controla el servo con el PWM del ESP32
(`ledcAttach`/`ledcWrite`) sin librería. Plataforma `espressif32` y framework Arduino de PlatformIO.
La LGPL-2.1 es compatible con la maqueta: el firmware no se distribuye y la librería se usa sin
modificar (si algún día se distribuye el binario, hay que permitir enlazarlo con otra versión de la
librería). Versiones resueltas en la primera compilación (2026-11-11): plataforma
`espressif32` 8.0.0 con `framework-arduinoespressif32` 3.3.12, fijada en `platformio.ini`.

## Alternativas consideradas
- Escáner de Google Play (`play-services-code-scanner`) — sin permiso de cámara, pero depende de
  Google Play y no permite la vista propia del diseño.
- Moshi o Gson en lugar de kotlinx.serialization — funcionan, pero kotlinx es el estándar de Kotlin
  y no usa reflexión.
- Generar el QR en el backend como imagen — evita la dependencia web, pero añade una al backend y
  una ruta de imagen.

## Consecuencias
- ML Kit no es código abierto: aceptable para la maqueta; registrar si el proyecto cambia de licencia.
- Las versiones de Android quedan atadas a Kotlin 2.2.10: subir Kotlin permite actualizar
  kotlinx-serialization.
- Android y firmware no tienen herramienta SCA en CI; se revisan a mano al actualizar.
