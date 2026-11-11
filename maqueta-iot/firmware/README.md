# Firmware del ESP32

Programa del ESP32-WROOM de la maqueta, con **VS Code + extensión PlatformIO** (framework Arduino).
No se usa el Arduino IDE; Docker solo para las pruebas nativas (ver abajo). El código se crea en la fase 5; guía completa en la skill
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

## Pruebas sin placa en Windows (sin compilador C++)
Las pruebas de `lib/logica` corren en un contenedor con gcc y PlatformIO 6.2.0 (decisión del
usuario, 2026-11-11). Desde esta carpeta, en PowerShell:
```
docker build -f Dockerfile.pruebas -t maqueta-firmware-pruebas .
docker run --rm -v "${PWD}:/firmware" -v maqueta-pio:/root/.platformio maqueta-firmware-pruebas
```
Compilar y subir al ESP32 sigue siendo con la extensión PlatformIO de VS Code (puerto COM3).
