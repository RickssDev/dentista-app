// Capa de hardware de la maqueta (spec 019): lo único que toca pines. La lógica (lib/logica)
// decide qué encender; aquí solo se lee y se escribe, con los pines de config.h.
#pragma once
#include <stdint.h>

namespace hw {

// Asientos (botones) y su luz (LED)
void iniciarAsientos();
/** Lectura cruda del botón: true = presionado = ocupado (el antirrebote va en lib/logica). */
bool asientoPresionado(uint8_t asiento);
void ponerLuz(uint8_t asiento, bool encendida);

// Ventiladores (motor DC por transistor)
void iniciarVentiladores();
void ponerVentilador(uint8_t ventilador, bool encendido);

// Puertas (servos SG90)
void iniciarPuertas();
void moverPuerta(uint8_t puerta, bool abrir);

}  // namespace hw
