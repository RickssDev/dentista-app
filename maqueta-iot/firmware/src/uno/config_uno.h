// Pines del banco de pruebas en Arduino UNO (sin WiFi). Solo para probar el cableado en mesa; la
// maqueta real usa el ESP32 (include/config.h). En el UNO todos los pines de entrada tienen pull-up
// interno: A6 no necesita la resistencia de 10 kΩ. Nunca usar D0 y D1 (USB serie).
#pragma once
#include <stdint.h>

constexpr uint8_t NUM_ASIENTOS = 6;
constexpr const char* CODIGO_ASIENTO[NUM_ASIENTOS] = {"A1", "A2", "A3", "A4", "A5", "A6"};
constexpr uint8_t PIN_ASIENTO[NUM_ASIENTOS] = {2, 3, 4, 7, 8, 12};       // botón a GND
constexpr uint8_t PIN_LED[NUM_ASIENTOS] = {14, 15, 16, 17, 18, 19};      // A0–A5 como salidas (220 Ω)

constexpr uint8_t NUM_VENTILADORES = 2;
constexpr const char* CODIGO_VENTILADOR[NUM_VENTILADORES] = {"V1", "V3"};
constexpr uint8_t PIN_VENTILADOR[NUM_VENTILADORES] = {5, 6};             // a la entrada IN/S del relevador
// true: transistor o relevador que activa en alto · false: módulo de relevador que activa en bajo
constexpr bool VENTILADOR_ACTIVO_EN_ALTO[NUM_VENTILADORES] = {false, true};  // V1: HONG WEI (bajo), V3: HW-482 (alto)
constexpr int8_t ASIENTO_DE_VENTILADOR[NUM_VENTILADORES] = {0, 2};       // V1→A1, V3→A3

constexpr uint8_t NUM_PUERTAS = 2;
constexpr const char* CODIGO_PUERTA[NUM_PUERTAS] = {"P1", "P2"};
constexpr uint8_t PIN_SERVO[NUM_PUERTAS] = {9, 10};
constexpr uint8_t ANGULO_CERRADA[NUM_PUERTAS] = {0, 0};
constexpr uint8_t ANGULO_ABIERTA[NUM_PUERTAS] = {90, 90};

constexpr uint32_t PUERTA_ABIERTA_MS = 5000;
constexpr uint32_t PULSACION_ASIENTO_MS = 2000;  // spec 021
constexpr uint32_t SUELTA_MINIMA_MS = 100;
constexpr uint32_t VELOCIDAD_SERIE = 115200;
