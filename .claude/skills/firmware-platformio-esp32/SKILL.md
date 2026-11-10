---
name: firmware-platformio-esp32
description: Firmware del ESP32-WROOM de la maqueta IoT con PlatformIO en VS Code (framework Arduino) en maqueta-iot/firmware - WiFi, consulta de comandos a la API con X-Device-Key, servos de puertas, sensores de asiento con antirrebote, LEDs y ventiladores decididos localmente, latido, eventos y pruebas nativas. Úsala para cualquier código, platformio.ini, librería, subida por USB, monitor serie o fallo del ESP32, aunque se diga "Arduino" o "Visual Studio".
---

# Firmware ESP32 (PlatformIO + VS Code)

Se usa **VS Code + extensión PlatformIO** (no Arduino IDE, no Visual Studio). Pines y cableado:
`hardware-cableado-maqueta`. Endpoints y constantes: `API_IOT.md`. No se dockeriza.

## Estructura
```
maqueta-iot/firmware/
  platformio.ini
  include/config.h          # pines, IDs A1–A6/V1–V6/P1/P2 (hardware, no negocio)
  include/secrets.example.h # plantilla; secrets.h real ignorado por git
  lib/logica/               # C++ puro sin Arduino.h: antirrebote, asiento→LED/ventilador, cola de eventos
  src/main.cpp              # setup/loop, solo orquesta
  src/red.cpp, puertas.cpp, asientos.cpp, ventiladores.cpp
  test/test_logica/         # Unity, entorno native
```
`.gitignore` del firmware: `.pio/`, `include/secrets.h`.

## platformio.ini (base)
```ini
[env:esp32dev]
platform = espressif32
board = esp32dev
framework = arduino
monitor_speed = 115200
lib_deps = madhephaestus/ESP32Servo, bblanchon/ArduinoJson@^7
[env:native]
platform = native
test_build_src = no
```
Fija las versiones resueltas tras la primera compilación (ver `pio pkg list`) y anótalas en el ADR.

## secrets.h (nunca en git)
`WIFI_SSID`, `WIFI_PASS`, `API_BASE` (`http://<IP-de-la-PC>:3000/api/v1`), `DEVICE_KEY`.
La clave se genera en el backend (ver `backend-iot-express-mysql`) y solo se copia aquí.

## Reglas del loop (no bloqueante)
- **Prohibido `delay()`** salvo en `setup`. Todo con `millis()` y temporizadores por tarea.
- Cada vuelta: leer asientos → aplicar lógica local → mover puertas → tareas de red vencidas.
- Asiento: `INPUT_PULLUP`, presionado = `LOW` = ocupado; cambio válido tras `ANTIRREBOTE_MS` estable.
- Lógica local: ocupado → LED encendido y, si el asiento tiene ventilador configurado,
  ventilador encendido; libre → ambos apagados. Funciona **aunque no haya WiFi**.
- Puerta: comando `ABRIR_PUERTA_1/2` → servo a ángulo abierto, cerrar tras `PUERTA_ABIERTA_MS`,
  luego `ack`. Ángulos abierto/cerrado en `config.h` (se calibran en mesa).
- Servos con `ESP32Servo` (`setPeriodHertz(50)`, `attach(pin, 500, 2400)`).

## Red
- Al arrancar: WiFi (2.4 GHz) → `GET /dispositivo/config` (relación asiento→ventilador y
  constantes). Sin config: usar valores seguros de `config.h` (todo apagado, puertas cerradas)
  y reintentar.
- `HTTPClient` con cabecera `X-Device-Key`, timeout corto (≤ 3 s) para no congelar el loop.
- Cada `CONSULTA_COMANDOS_MS`: `GET /dispositivo/comandos`; ignorar comandos vencidos y los
  ya ejecutados (recordar los últimos ids).
- Eventos de asiento y ventilador a una cola en RAM con `secuencia`; se envían por lotes con
  `POST /dispositivo/eventos`; si falla, se reintenta sin perder el orden.
- Cada `LATIDO_MS`: `POST /dispositivo/latido`.
- WiFi caído: reconectar con espera creciente; nunca reiniciar en bucle.
- HTTP en claro solo en la red local (alcance del proyecto). Para HTTPS habría que validar el
  certificado: fuera de alcance, preguntar antes.
- JSON con ArduinoJson v7 (`JsonDocument`).

## Comandos útiles (terminal de PlatformIO en VS Code)
`pio run` · `pio run -t upload` · `pio device monitor` · `pio test -e native`.
Si no sube: cable USB **de datos**, driver CP210x o CH340 según el chip de la placa, mantener
BOOT al empezar a subir, cerrar el monitor serie.

## Logs por serie
Prefijo por módulo (`[red]`, `[asiento]`, `[puerta]`); nunca imprimir `DEVICE_KEY` ni `WIFI_PASS`.

## Pruebas
- `lib/logica` se prueba en `native`: antirrebote, mapa asiento→ventilador, sin ventilador en
  asientos sin configurar, cola de eventos y descarte de comandos vencidos o repetidos.
- En mesa (fase 5): sin WiFi, cada botón enciende su LED y su ventilador; comando simulado por serie abre cada puerta.

## Lista de verificación antes de decir "listo"
- [ ] `pio run` compila y `pio test -e native` pasa.
- [ ] Sin `delay()` en el loop; ninguna llamada de red bloquea más del timeout.
- [ ] LED y ventilador responden sin red; puertas vuelven a cerrar solas.
- [ ] `secrets.h` ignorado; nada sensible en el monitor serie.
- [ ] Constantes desde `config` de la API o `API_IOT.md`, sin números sueltos.
