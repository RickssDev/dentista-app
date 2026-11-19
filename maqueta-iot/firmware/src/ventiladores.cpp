// Ventiladores: el GPIO maneja un transistor (TIP110 con resistencia a la base) o la entrada de un módulo de
// relevador; el motor siempre se alimenta de su pila. Nunca se alimenta un motor directo desde un pin
// (spec 019, CA8). VENTILADOR_ACTIVO_EN_ALTO (config.h) dice qué nivel lo enciende.
#include <Arduino.h>
#include "config.h"
#include "hardware.h"

namespace hw {

static uint8_t nivel(uint8_t v, bool encendido) { return encendido == VENTILADOR_ACTIVO_EN_ALTO[v] ? HIGH : LOW; }

void iniciarVentiladores() {
  for (uint8_t i = 0; i < NUM_VENTILADORES; i++) {
    pinMode(PIN_VENTILADOR[i], OUTPUT);
    digitalWrite(PIN_VENTILADOR[i], nivel(i, false));  // arranca apagado (valor seguro)
  }
}

void ponerVentilador(uint8_t ventilador, bool encendido) {
  if (ventilador < NUM_VENTILADORES) digitalWrite(PIN_VENTILADOR[ventilador], nivel(ventilador, encendido));
}

}  // namespace hw
