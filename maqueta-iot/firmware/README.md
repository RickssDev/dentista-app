# Firmware del ESP32

Programa del ESP32-WROOM de la maqueta, con **VS Code + extensión PlatformIO** (framework Arduino).
No se usa el Arduino IDE ni Docker. El código se crea en la fase 5; guía completa en la skill
`firmware-platformio-esp32` y cableado en `hardware-cableado-maqueta`.

## Preparar el equipo (una vez)
1. Instalar VS Code y la extensión **PlatformIO IDE**.
2. Instalar el driver USB de la placa (CP210x o CH340, según el chip junto al conector).
3. Usar un cable USB **de datos**.

## Secretos
`include/secrets.h` se crea copiando `include/secrets.example.h` y no se sube a git
(WiFi, IP de la PC y clave del dispositivo).

## Comandos
`pio run` (compilar) · `pio run -t upload` (subir) · `pio device monitor` (serie) ·
`pio test -e native` (pruebas sin placa).
