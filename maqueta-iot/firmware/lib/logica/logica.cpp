// Lógica de la maqueta en C++ puro (spec 019). Ver logica.h.
#include "logica.h"

namespace logica {

Antirrebote::Antirrebote(uint32_t ms) : ms_(ms) {}

bool Antirrebote::actualizar(bool lectura, uint32_t ahora) {
  if (lectura != ultimaLectura_) {  // la lectura cambió: empieza a contar de nuevo
    ultimaLectura_ = lectura;
    desde_ = ahora;
    return false;
  }
  if (lectura != estable_ && ahora - desde_ >= ms_) {  // estable el tiempo suficiente
    estable_ = lectura;
    return true;
  }
  return false;
}

bool ConfigSala::valida() const {
  if (numAsientos == 0 || numAsientos > MAX_ASIENTOS || numVentiladores > MAX_VENTILADORES) return false;
  for (uint8_t i = 0; i < numAsientos; i++) {
    const int8_t v = ventiladorDeAsiento[i];
    if (v != SIN_VENTILADOR && (v < 0 || v >= numVentiladores)) return false;
  }
  return true;
}

ConfigSala elegirConfig(const ConfigSala* guardada, const ConfigSala& porDefecto) {
  return (guardada != nullptr && guardada->valida()) ? *guardada : porDefecto;
}

Salidas salidasAutomaticas(const ConfigSala& config, const bool ocupado[MAX_ASIENTOS]) {
  Salidas s;
  for (uint8_t i = 0; i < config.numAsientos && i < MAX_ASIENTOS; i++) {
    const bool encender = config.habilitado[i] && ocupado[i];
    s.luz[i] = encender;
    const int8_t v = config.ventiladorDeAsiento[i];
    if (v >= 0 && v < MAX_VENTILADORES) s.ventilador[v] = s.ventilador[v] || encender;
  }
  return s;
}

// ---- Cola de eventos ----

void ColaEventos::iniciar(uint32_t guardada, uint32_t deLaApi) {
  inicio_ = 0;
  cantidad_ = 0;
  secuencia_ = guardada > deLaApi ? guardada : deLaApi;
  urgente_ = false;
  sinGuardar_ = 0;
  confirmadoSinGuardar_ = false;
}

void ColaEventos::agregar(TipoEvento tipo, const char* codigo, bool activo, uint32_t ahora) {
  if (cantidad_ == CAPACIDAD) {  // llena: se pierde el más viejo, el orden se conserva
    inicio_ = static_cast<uint8_t>((inicio_ + 1) % CAPACIDAD);
    cantidad_--;
  }
  Evento& e = eventos_[(inicio_ + cantidad_) % CAPACIDAD];
  e.secuencia = ++secuencia_;
  e.tipo = tipo;
  e.codigo[0] = codigo ? codigo[0] : '\0';
  e.codigo[1] = (codigo && codigo[0]) ? codigo[1] : '\0';
  e.codigo[2] = '\0';
  e.activo = activo;
  e.ocurridoEn = ahora;
  cantidad_++;
  urgente_ = true;
  if (sinGuardar_ < 255) sinGuardar_++;
}

uint8_t ColaEventos::lote(Evento* destino, uint8_t max) const {
  const uint8_t n = cantidad_ < max ? cantidad_ : max;
  for (uint8_t i = 0; i < n; i++) destino[i] = eventos_[(inicio_ + i) % CAPACIDAD];
  return n;
}

void ColaEventos::confirmar(uint32_t ultimaSecuencia) {
  while (cantidad_ > 0 && eventos_[inicio_].secuencia <= ultimaSecuencia) {
    inicio_ = static_cast<uint8_t>((inicio_ + 1) % CAPACIDAD);
    cantidad_--;
  }
  urgente_ = cantidad_ > 0;
  confirmadoSinGuardar_ = true;
}

// ---- Órdenes ----

static bool iguales(const char* a, const char* b) {
  while (*a && *a == *b) {
    a++;
    b++;
  }
  return *a == *b;
}

TipoComando tipoDeComando(const char* texto) {
  if (texto == nullptr) return TipoComando::Desconocido;
  if (iguales(texto, "ABRIR_PUERTA_1")) return TipoComando::AbrirPuerta1;
  if (iguales(texto, "ABRIR_PUERTA_2")) return TipoComando::AbrirPuerta2;
  if (iguales(texto, "MODO")) return TipoComando::Modo;
  if (iguales(texto, "DISPOSITIVO")) return TipoComando::Dispositivo;
  return TipoComando::Desconocido;
}

bool OrdenesEjecutadas::esNueva(uint32_t id) {
  for (uint8_t i = 0; i < MEMORIA; i++) {
    if (ids_[i] == id && id != 0) return false;
  }
  ids_[siguiente_] = id;
  siguiente_ = static_cast<uint8_t>((siguiente_ + 1) % MEMORIA);
  return true;
}

// ---- Puerta ----

void Puerta::abrir(uint32_t ahora) {
  abierta_ = true;
  desde_ = ahora;
}

bool Puerta::debeCerrar(uint32_t ahora, uint32_t abiertaMs) {
  if (!abierta_ || ahora - desde_ < abiertaMs) return false;  // resta sin signo: sobrevive al desborde
  abierta_ = false;
  return true;
}

// ---- Modo de la sala (spec 020) ----

void ControlSala::cambiarModo(ModoSala modo, const ConfigSala& config, const bool ocupado[MAX_ASIENTOS]) {
  if (modo == modo_) return;
  // Al pasar a manual se congela lo que se veía (en automático, lo que dictan los asientos)
  if (modo == ModoSala::Manual) manual_ = salidasAutomaticas(config, ocupado);
  modo_ = modo;
}

bool ControlSala::ponerLuz(uint8_t asiento, bool encendida, const ConfigSala& config) {
  if (modo_ != ModoSala::Manual || asiento >= config.numAsientos || !config.habilitado[asiento]) return false;
  manual_.luz[asiento] = encendida;
  return true;
}

bool ControlSala::ponerVentilador(uint8_t ventilador, bool encendido, const ConfigSala& config) {
  if (modo_ != ModoSala::Manual || ventilador >= config.numVentiladores) return false;
  manual_.ventilador[ventilador] = encendido;
  return true;
}

Salidas ControlSala::salidas(const ConfigSala& config, const bool ocupado[MAX_ASIENTOS]) const {
  return modo_ == ModoSala::Manual ? manual_ : salidasAutomaticas(config, ocupado);
}

// ---- Agenda de red ----

void AgendaRed::tiempos(uint32_t consultaComandosMs, uint32_t latidoMs) {
  consulta_ = consultaComandosMs;
  latido_ = latidoMs;
}

TareaRed AgendaRed::siguiente(uint32_t ahora, bool tieneConfig, bool eventosUrgentes, bool hayEventos) {
  if (enPausa_ && ahora - pausaDesde_ < espera_) return TareaRed::Ninguna;  // la API no respondía
  enPausa_ = false;
  if (!hayEventos) reintentarEventos_ = false;
  if (!tieneConfig) return TareaRed::Config;

  const bool puedeEnviar = !huboEnvio_ || ahora - ultimoEnvio_ >= ENVIO_MINIMO_MS;
  if (eventosUrgentes && hayEventos && puedeEnviar) return enviar(ahora);
  if (primeraOrdenes_ || ahora - ultimaOrdenes_ >= consulta_) {
    primeraOrdenes_ = false;
    ultimaOrdenes_ = ahora;
    reintentarEventos_ = hayEventos;  // los pendientes se reintentan junto con cada consulta
    return TareaRed::Ordenes;
  }
  if (primerLatido_ || ahora - ultimoLatido_ >= latido_) {
    primerLatido_ = false;
    ultimoLatido_ = ahora;
    return TareaRed::Latido;
  }
  if (reintentarEventos_ && hayEventos && puedeEnviar) return enviar(ahora);
  return TareaRed::Ninguna;
}

TareaRed AgendaRed::enviar(uint32_t ahora) {
  huboEnvio_ = true;
  ultimoEnvio_ = ahora;
  reintentarEventos_ = false;
  return TareaRed::Eventos;
}

void AgendaRed::resultado(bool exito, uint32_t ahora) {
  if (exito) {
    fallosSeguidos_ = 0;
    espera_ = ESPERA_INICIAL_MS;
    enPausa_ = false;
    return;
  }
  espera_ = fallosSeguidos_ == 0 ? ESPERA_INICIAL_MS : (espera_ * 2 > ESPERA_MAXIMA_MS ? ESPERA_MAXIMA_MS : espera_ * 2);
  if (fallosSeguidos_ < 255) fallosSeguidos_++;
  enPausa_ = true;
  pausaDesde_ = ahora;
}

// ---- Asiento por pulsación (spec 021) ----

PulsacionAsiento::PulsacionAsiento(uint32_t pulsacionMs, uint32_t sueltaMs) : pulsacionMs_(pulsacionMs), sueltaMs_(sueltaMs) {}

void PulsacionAsiento::fijar(bool ocupado) { ocupado_ = ocupado; }

bool PulsacionAsiento::actualizar(bool presionado, uint32_t ahora) {
  if (presionado) {
    soltando_ = false;
    if (!enPulsacion_) {  // empieza una pulsación
      enPulsacion_ = true;
      disparado_ = false;
      desde_ = ahora;
    }
    if (!disparado_ && ahora - desde_ >= pulsacionMs_) {  // cumplió el tiempo: alterna una sola vez
      ocupado_ = !ocupado_;
      disparado_ = true;
      return true;
    }
    return false;
  }
  if (!enPulsacion_) return false;
  if (!soltando_) {  // empieza a soltarse: aún puede ser rebote
    soltando_ = true;
    soltadoDesde_ = ahora;
  } else if (ahora - soltadoDesde_ >= sueltaMs_) {  // suelto de verdad: termina la pulsación
    enPulsacion_ = false;
    soltando_ = false;
  }
  return false;
}

}  // namespace logica
