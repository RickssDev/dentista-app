// Lógica de la maqueta en C++ puro (sin Arduino.h), probada en el entorno native (spec 019).
// Antirrebote de asientos, regla local asiento → luz y ventilador, y elección de configuración.
#pragma once
#include <stdint.h>

namespace logica {

constexpr uint8_t MAX_ASIENTOS = 6;
constexpr uint8_t MAX_VENTILADORES = 6;
constexpr int8_t SIN_VENTILADOR = -1;

/** Un cambio de lectura solo cuenta si se mantiene estable `ms` milisegundos (CA8, CA9). */
class Antirrebote {
 public:
  explicit Antirrebote(uint32_t ms = 500);
  /** Devuelve true en la llamada en que cambia el estado estable. */
  bool actualizar(bool lectura, uint32_t ahora);
  bool estado() const { return estable_; }

 private:
  uint32_t ms_;
  bool estable_ = false;
  bool ultimaLectura_ = false;
  uint32_t desde_ = 0;
};

/** Relación de la sala: qué asientos tienen sensor y qué ventilador tiene cada uno. */
struct ConfigSala {
  uint8_t numAsientos = 0;
  bool habilitado[MAX_ASIENTOS] = {};
  int8_t ventiladorDeAsiento[MAX_ASIENTOS] = {SIN_VENTILADOR, SIN_VENTILADOR, SIN_VENTILADOR,
                                              SIN_VENTILADOR, SIN_VENTILADOR, SIN_VENTILADOR};
  uint8_t numVentiladores = 0;
  bool valida() const;
};

/** Sin red: la config guardada si es válida; si no, la por defecto de config.h (A30). */
ConfigSala elegirConfig(const ConfigSala* guardada, const ConfigSala& porDefecto);

struct Salidas {
  bool luz[MAX_ASIENTOS] = {};
  bool ventilador[MAX_VENTILADORES] = {};
};

/** Regla local (automático): ocupado → luz y, si tiene, su ventilador; libre → apagados (CA8–CA10). */
Salidas salidasAutomaticas(const ConfigSala& config, const bool ocupado[MAX_ASIENTOS]);

// ---- Cola de eventos hacia la API (CA4, CA11; A30, A34) ----

enum class TipoEvento : uint8_t { Asiento, Ventilador, Luz };

struct Evento {
  uint32_t secuencia = 0;
  TipoEvento tipo = TipoEvento::Asiento;
  char codigo[3] = {};    // "A1", "V3"
  bool activo = false;    // ocupado / encendido
  uint32_t ocurridoEn = 0;  // millis() del dispositivo
};

/**
 * Eventos en orden con secuencia creciente. Se envían al instante y, si falla, se reintentan sin
 * perder el orden hasta que la API confirma `ultimaSecuencia`. Si se llena, descarta el más viejo.
 */
class ColaEventos {
 public:
  static constexpr uint8_t CAPACIDAD = 64;
  static constexpr uint8_t GUARDAR_CADA = 10;  // escritura en flash como mucho cada 10 eventos (A30)

  /** La secuencia sigue desde la mayor entre la guardada en flash y la que da la API. */
  void iniciar(uint32_t guardada, uint32_t deLaApi);
  void agregar(TipoEvento tipo, const char* codigo, bool activo, uint32_t ahora);
  /** Copia hasta `max` eventos pendientes, del más viejo al más nuevo. */
  uint8_t lote(Evento* destino, uint8_t max) const;
  /** La API guardó hasta `ultimaSecuencia`: esos salen de la cola. */
  void confirmar(uint32_t ultimaSecuencia);
  uint8_t pendientes() const { return cantidad_; }
  uint32_t secuencia() const { return secuencia_; }
  /** Hay eventos nuevos que conviene enviar ya (no esperar a la siguiente consulta). */
  bool envioUrgente() const { return urgente_; }
  /** Toca guardar la secuencia en flash (cada GUARDAR_CADA eventos o al confirmar un lote). */
  bool hayQueGuardar() const { return sinGuardar_ >= GUARDAR_CADA || confirmadoSinGuardar_; }
  void marcarGuardada() {
    sinGuardar_ = 0;
    confirmadoSinGuardar_ = false;
  }

 private:
  Evento eventos_[CAPACIDAD];
  uint8_t inicio_ = 0;
  uint8_t cantidad_ = 0;
  uint32_t secuencia_ = 0;
  bool urgente_ = false;
  uint8_t sinGuardar_ = 0;
  bool confirmadoSinGuardar_ = false;
};

// ---- Órdenes de la API (CA4, CA7) ----

enum class TipoComando : uint8_t { AbrirPuerta1, AbrirPuerta2, Modo, Dispositivo, Desconocido };
TipoComando tipoDeComando(const char* texto);

/**
 * Recuerda las últimas órdenes ejecutadas: una orden repetida (la API la vuelve a dar mientras no
 * llegue su confirmación) no se ejecuta otra vez, solo se vuelve a confirmar.
 */
class OrdenesEjecutadas {
 public:
  static constexpr uint8_t MEMORIA = 16;
  /** true si es la primera vez que se ve esta orden (y queda anotada). */
  bool esNueva(uint32_t id);
  /** La confirmación terminó: 200, o la API ya no la quiere (404 no es suya, 409 vencida o ya confirmada). */
  static bool confirmacionTerminada(int status) { return status == 200 || status == 404 || status == 409; }

 private:
  uint32_t ids_[MEMORIA] = {};
  uint8_t siguiente_ = 0;
};

// ---- Puerta (servo) con cierre automático (CA4) ----

class Puerta {
 public:
  /** Abre (o, si ya estaba abierta, vuelve a contar el tiempo desde ahora). */
  void abrir(uint32_t ahora);
  /** true una sola vez, cuando pasaron `abiertaMs` desde que se abrió: hay que cerrarla. */
  bool debeCerrar(uint32_t ahora, uint32_t abiertaMs);
  bool abierta() const { return abierta_; }

 private:
  bool abierta_ = false;
  uint32_t desde_ = 0;
};

// ---- Modo de la sala (spec 020: CA3, CA4, CA7, CA8) ----

enum class ModoSala : uint8_t { Automatico, Manual };

/**
 * En automático, luces y ventiladores siguen a los asientos. En manual, conservan el estado que
 * tenían al cambiar de modo y solo cambian por orden del personal; los asientos se siguen leyendo.
 * Al volver a automático, todo se recalcula desde los asientos. Arranca en automático (lo seguro).
 */
class ControlSala {
 public:
  ModoSala modo() const { return modo_; }
  void cambiarModo(ModoSala modo, const ConfigSala& config, const bool ocupado[MAX_ASIENTOS]);
  /** Solo en manual; false en automático o si el índice no existe en la sala. */
  bool ponerLuz(uint8_t asiento, bool encendida, const ConfigSala& config);
  bool ponerVentilador(uint8_t ventilador, bool encendido, const ConfigSala& config);
  Salidas salidas(const ConfigSala& config, const bool ocupado[MAX_ASIENTOS]) const;

 private:
  ModoSala modo_ = ModoSala::Automatico;
  Salidas manual_;
};

// ---- Agenda de red (fix 2026-11-11: el loop no debe bloquearse si la API no responde) ----

enum class TareaRed : uint8_t { Ninguna, Config, Eventos, Ordenes, Latido };

/**
 * Decide qué petición de red toca en esta vuelta del loop: como mucho una, para que entre petición
 * y petición se lean los asientos (CA8). Si una petición falla, la red descansa ESPERA_INICIAL_MS
 * y la espera se duplica en cada fallo seguido hasta ESPERA_MAXIMA_MS; un éxito la reinicia.
 */
class AgendaRed {
 public:
  static constexpr uint32_t ESPERA_INICIAL_MS = 2000;
  static constexpr uint32_t ESPERA_MAXIMA_MS = 30000;
  static constexpr uint32_t ENVIO_MINIMO_MS = 500;

  void tiempos(uint32_t consultaComandosMs, uint32_t latidoMs);
  TareaRed siguiente(uint32_t ahora, bool tieneConfig, bool eventosUrgentes, bool hayEventos);
  void resultado(bool exito, uint32_t ahora);
  uint32_t esperaActual() const { return espera_; }

 private:
  TareaRed enviar(uint32_t ahora);
  uint32_t consulta_ = 2000;
  uint32_t latido_ = 30000;
  uint32_t ultimaOrdenes_ = 0;
  uint32_t ultimoLatido_ = 0;
  uint32_t ultimoEnvio_ = 0;
  uint32_t pausaDesde_ = 0;
  bool enPausa_ = false;
  bool primeraOrdenes_ = true;
  bool primerLatido_ = true;
  bool huboEnvio_ = false;
  bool reintentarEventos_ = false;
  uint8_t fallosSeguidos_ = 0;
  uint32_t espera_ = ESPERA_INICIAL_MS;
};

// ---- Asiento por pulsación (spec 021) ----

/**
 * Mantener el botón `pulsacionMs` alterna el asiento entre libre y ocupado, una sola vez por
 * pulsación; al soltarlo, el estado se queda (CA1–CA4). Una suelta de menos de `sueltaMs` es rebote
 * del contacto y no corta la pulsación.
 */
class PulsacionAsiento {
 public:
  explicit PulsacionAsiento(uint32_t pulsacionMs = 2000, uint32_t sueltaMs = 100);
  /** Estado de partida (p. ej. el guardado en flash antes de un reinicio, CA7). */
  void fijar(bool ocupado);
  /** Devuelve true en la lectura en que el asiento cambia de estado. */
  bool actualizar(bool presionado, uint32_t ahora);
  bool estado() const { return ocupado_; }

 private:
  uint32_t pulsacionMs_;
  uint32_t sueltaMs_;
  bool ocupado_ = false;
  bool enPulsacion_ = false;
  bool disparado_ = false;
  bool soltando_ = false;
  uint32_t desde_ = 0;
  uint32_t soltadoDesde_ = 0;
};

}  // namespace logica
