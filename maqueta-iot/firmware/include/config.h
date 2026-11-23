// Pines y valores de hardware de la maqueta (spec 019). Único lugar del código con pines:
// tabla de la skill hardware-cableado-maqueta. Nunca usar GPIO 6–11 (flash) ni 1 y 3 (USB serie);
// evitar 0, 2, 5, 12 y 15 (arranque). 34–39 son solo entrada y sin pull-up interno.
#pragma once
#include <stdint.h>

// ---- Asientos A1–A6: botón a GND, presionado = LOW = ocupado ----
constexpr uint8_t NUM_ASIENTOS = 6;
constexpr const char* CODIGO_ASIENTO[NUM_ASIENTOS] = {"A1", "A2", "A3", "A4", "A5", "A6"};
// A6 en el GPIO 5 (pull-up interno, sin resistencia externa): no presionar A6 al encender, porque el
// GPIO 5 interviene en el arranque (ficha 2026-11-18-chore-asiento-a6-gpio5)
constexpr uint8_t PIN_ASIENTO[NUM_ASIENTOS] = {32, 33, 25, 26, 27, 5};
constexpr bool PULLUP_INTERNO[NUM_ASIENTOS] = {true, true, true, true, true, true};

// ---- LED de cada asiento (GPIO → 220 Ω → ánodo; cátodo a GND) ----
constexpr uint8_t PIN_LED[NUM_ASIENTOS] = {16, 17, 18, 19, 21, 22};

// ---- Ventiladores instalados (GPIO → 1 kΩ → base del transistor) ----
constexpr uint8_t NUM_VENTILADORES = 2;
constexpr const char* CODIGO_VENTILADOR[NUM_VENTILADORES] = {"V1", "V3"};
// En la maqueta, el motor de A1 quedó en el relevador del GPIO 14 y el de A3 en el del GPIO 4
constexpr uint8_t PIN_VENTILADOR[NUM_VENTILADORES] = {14, 4};  // GPIO14 da un pulso al arrancar: normal
// Nivel que enciende cada ventilador: true con transistor (TIP110) o relevador que activa en alto; false con
// los módulos de relevador que activan en bajo ("low level trigger"). V1 (GPIO 14): HW-482 (alto); V3 (GPIO 4):
// HONG WEI (activa en bajo, pero con 3.3 V no se apaga) detrás de un NPN PN2222A que invierte la señal → alto
constexpr bool VENTILADOR_ACTIVO_EN_ALTO[NUM_VENTILADORES] = {true, true};
// Asiento al que pertenece cada ventilador por defecto (sin config de la API): V1→A1, V3→A3
constexpr int8_t ASIENTO_DE_VENTILADOR[NUM_VENTILADORES] = {0, 2};

// ---- Puertas: servos SG90 (café = GND, rojo = 5 V, naranja = señal) ----
constexpr uint8_t NUM_PUERTAS = 2;
constexpr const char* CODIGO_PUERTA[NUM_PUERTAS] = {"P1", "P2"};  // P1 entrada a sala, P2 consultorio
constexpr uint8_t PIN_SERVO[NUM_PUERTAS] = {23, 13};
// Ángulos en grados; se calibran en mesa según cómo quede montada cada puerta
constexpr uint8_t ANGULO_CERRADA[NUM_PUERTAS] = {0, 0};
constexpr uint8_t ANGULO_ABIERTA[NUM_PUERTAS] = {90, 90};
constexpr uint16_t SERVO_PULSO_MIN_US = 500;
constexpr uint16_t SERVO_PULSO_MAX_US = 2400;

// ---- Valores por defecto (API_IOT.md §1); la API los manda en GET /dispositivo/config ----
constexpr uint32_t PUERTA_ABIERTA_MS = 5000;
constexpr uint32_t CONSULTA_COMANDOS_MS = 2000;
constexpr uint32_t LATIDO_MS = 30000;
constexpr uint32_t ANTIRREBOTE_MS = 500;
// Spec 021: el botón de un asiento alterna ocupado/libre tras mantenerlo presionado este tiempo
constexpr uint32_t PULSACION_ASIENTO_MS = 2000;
// Una suelta más corta que esto es rebote del contacto: no corta la pulsación
constexpr uint32_t SUELTA_MINIMA_MS = 100;
constexpr uint32_t TIMEOUT_HTTP_MS = 3000;      // respuesta: ninguna llamada espera más que esto
constexpr uint32_t TIMEOUT_CONEXION_MS = 1000;  // conectar con la PC en la red local (si no está, no tarda más)

constexpr uint32_t VELOCIDAD_SERIE = 115200;
