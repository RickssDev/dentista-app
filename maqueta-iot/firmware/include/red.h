// Red del ESP32 (spec 019 y 020): WiFi 2.4 GHz y la API de la maqueta con X-Device-Key.
// Contrato: maqueta-iot/docs/API_IOT.md. Ninguna llamada espera más de TIMEOUT_HTTP_MS.
// Nunca imprime DEVICE_KEY ni WIFI_PASS.
#pragma once
#include <stdint.h>
#include "logica.h"

namespace red {

/** Lo que manda GET /dispositivo/config, ya traducido a índices de config.h. */
struct ConfigRemota {
  logica::ConfigSala sala;
  uint32_t ultimaSecuencia = 0;
  logica::ModoSala modo = logica::ModoSala::Automatico;  // 020: modo de la sala al reconectar
  uint32_t puertaAbiertaMs = 0;
  uint32_t consultaComandosMs = 0;
  uint32_t latidoMs = 0;
  uint32_t antirreboteMs = 0;
};

/** Una orden de GET /dispositivo/comandos. */
struct Orden {
  uint32_t id = 0;
  logica::TipoComando tipo = logica::TipoComando::Desconocido;
  logica::ModoSala modo = logica::ModoSala::Automatico;  // MODO
  bool esVentilador = false;                             // DISPOSITIVO: luz de asiento o ventilador
  int8_t indice = -1;                                    // DISPOSITIVO: índice en config.h (-1 = no existe)
  bool encendido = false;                                // DISPOSITIVO
};

constexpr uint8_t MAX_ORDENES = 8;
constexpr int SIN_RED = -1;

void iniciar();
/** Mantiene el WiFi: reconecta con espera creciente, sin bloquear ni reiniciar el ESP32. */
void mantener(uint32_t ahora);
bool conectado();

bool pedirConfig(ConfigRemota& destino);
/** Devuelve cuántas órdenes leyó, o SIN_RED si falló. */
int pedirOrdenes(Orden* destino, uint8_t max);
/** Código HTTP de la confirmación, o SIN_RED. */
int confirmar(uint32_t idOrden);
/** Envía un lote; si la API responde, deja en `ultimaSecuencia` lo que guardó. */
bool enviarEventos(const logica::Evento* eventos, uint8_t cantidad, uint32_t& ultimaSecuencia);
bool latido();

}  // namespace red
