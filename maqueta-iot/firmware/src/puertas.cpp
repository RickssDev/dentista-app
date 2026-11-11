// Puertas P1 (entrada a sala) y P2 (consultorio) con servos SG90 y ESP32Servo (LGPL-2.1, ADR 0007).
// Ángulos en config.h (se calibran en mesa). El cierre automático lo decide logica::Puerta (CA4).
#include <Arduino.h>
#include <ESP32Servo.h>
#include "config.h"
#include "hardware.h"

namespace hw {

static Servo servo[NUM_PUERTAS];

void iniciarPuertas() {
  ESP32PWM::allocateTimer(0);
  for (uint8_t i = 0; i < NUM_PUERTAS; i++) {
    servo[i].setPeriodHertz(50);
    servo[i].attach(PIN_SERVO[i], SERVO_PULSO_MIN_US, SERVO_PULSO_MAX_US);
    servo[i].write(ANGULO_CERRADA[i]);  // arranca cerrada (valor seguro)
  }
}

void moverPuerta(uint8_t puerta, bool abrir) {
  if (puerta < NUM_PUERTAS) servo[puerta].write(abrir ? ANGULO_ABIERTA[puerta] : ANGULO_CERRADA[puerta]);
}

}  // namespace hw
