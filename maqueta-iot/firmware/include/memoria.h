// Memoria no volátil del ESP32 (Preferences del core): última config de la API y última secuencia
// de eventos, para arrancar sin red con la relación correcta y sin repetir secuencias (spec 019, A30).
#pragma once
#include <stdint.h>
#include "logica.h"

namespace memoria {

/** Config de config.h: todos los asientos habilitados y V1→A1, V3→A3. */
logica::ConfigSala configPorDefecto();
/** Al arrancar: la guardada si es válida; si no, la de config.h (logica::elegirConfig). */
logica::ConfigSala configInicial();
void guardarConfig(const logica::ConfigSala& config);

/** Spec 021: ocupación de los asientos, para conservarla tras un reinicio (CA7). */
void leerOcupados(bool destino[logica::MAX_ASIENTOS]);
void guardarOcupados(const bool ocupados[logica::MAX_ASIENTOS]);

uint32_t secuenciaGuardada();
void guardarSecuencia(uint32_t secuencia);

}  // namespace memoria
