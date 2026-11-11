// Firmware de la maqueta (spec 019) · prueba de puertas en mesa (T060).
// Por el monitor serie (115200): "1" abre la puerta 1, "2" abre la puerta 2, "c" cierra ambas.
// Cada puerta se cierra sola tras PUERTA_ABIERTA_MS. Sin delay() en el loop.
// T064 a T066 reemplazan esta prueba por el firmware completo (asientos, red y comandos).
#include <Arduino.h>
#include <ESP32Servo.h>
#include "config.h"

static Servo servo[NUM_PUERTAS];
static bool abierta[NUM_PUERTAS] = {false, false};
static uint32_t abiertaDesde[NUM_PUERTAS] = {0, 0};

static void mover(uint8_t i, bool abrir) {
  servo[i].write(abrir ? ANGULO_ABIERTA[i] : ANGULO_CERRADA[i]);
  abierta[i] = abrir;
  abiertaDesde[i] = millis();
  Serial.printf("[puerta] %s %s\n", CODIGO_PUERTA[i], abrir ? "abriendo" : "cerrada");
}

void setup() {
  Serial.begin(VELOCIDAD_SERIE);
  delay(300);  // solo en setup: deja que el monitor serie se conecte
  ESP32PWM::allocateTimer(0);
  for (uint8_t i = 0; i < NUM_PUERTAS; i++) {
    servo[i].setPeriodHertz(50);
    servo[i].attach(PIN_SERVO[i], SERVO_PULSO_MIN_US, SERVO_PULSO_MAX_US);
    mover(i, false);
  }
  Serial.println("[puerta] Prueba de puertas: 1 = abrir P1, 2 = abrir P2, c = cerrar ambas");
}

void loop() {
  if (Serial.available()) {
    const char c = static_cast<char>(Serial.read());
    if (c == '1') mover(0, true);
    else if (c == '2') mover(1, true);
    else if (c == 'c') for (uint8_t i = 0; i < NUM_PUERTAS; i++) mover(i, false);
  }
  for (uint8_t i = 0; i < NUM_PUERTAS; i++) {
    if (abierta[i] && millis() - abiertaDesde[i] >= PUERTA_ABIERTA_MS) mover(i, false);
  }
}
