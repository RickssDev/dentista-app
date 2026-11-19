// Banco de pruebas de la maqueta en Arduino UNO (sin red). Misma lógica que el ESP32 (lib/logica):
// pulsación de 2 s por asiento (spec 021), luz y ventilador que siguen al asiento o modo manual
// (spec 020), y puertas que se cierran solas. Sin delay() en el loop.
// Monitor serie (115200): 1 / 2 abren P1 / P2 · c cierra · e estado ·
//   v / w encienden o apagan el ventilador V1 / V3 (pasa a modo manual) · a vuelve a automático
#include <Arduino.h>
#include <Servo.h>
#include "config_uno.h"
#include "logica.h"

static Servo servo[NUM_PUERTAS];
static logica::Puerta puerta[NUM_PUERTAS];
static logica::PulsacionAsiento pulsacion[NUM_ASIENTOS];
static logica::ControlSala control;
static logica::ConfigSala config;
static bool ocupado[logica::MAX_ASIENTOS] = {};
static logica::Salidas aplicadas;

static void imprimir(const __FlashStringHelper* etiqueta, const char* codigo, const __FlashStringHelper* estado) {
  Serial.print(etiqueta);
  Serial.print(codigo);
  Serial.print(' ');
  Serial.println(estado);
}

static void abrirPuerta(uint8_t i, uint32_t ahora) {
  puerta[i].abrir(ahora);
  servo[i].write(ANGULO_ABIERTA[i]);
  imprimir(F("[puerta] "), CODIGO_PUERTA[i], F("abriendo"));
}

static void aplicarSalidas() {
  const logica::Salidas deseadas = control.salidas(config, ocupado);
  for (uint8_t i = 0; i < NUM_ASIENTOS; i++) {
    if (deseadas.luz[i] == aplicadas.luz[i]) continue;
    aplicadas.luz[i] = deseadas.luz[i];
    digitalWrite(PIN_LED[i], deseadas.luz[i] ? HIGH : LOW);
  }
  for (uint8_t v = 0; v < NUM_VENTILADORES; v++) {
    if (deseadas.ventilador[v] == aplicadas.ventilador[v]) continue;
    aplicadas.ventilador[v] = deseadas.ventilador[v];
    digitalWrite(PIN_VENTILADOR[v], deseadas.ventilador[v] == VENTILADOR_ACTIVO_EN_ALTO[v] ? HIGH : LOW);
    imprimir(F("[ventilador] "), CODIGO_VENTILADOR[v], deseadas.ventilador[v] ? F("encendido") : F("apagado"));
  }
}

static void alternarVentilador(uint8_t v) {
  control.cambiarModo(logica::ModoSala::Manual, config, ocupado);
  control.ponerVentilador(v, !aplicadas.ventilador[v], config);
  Serial.println(F("[sala] Modo manual (a = volver a automatico)"));
}

static void mostrarEstado() {
  Serial.print(F("[estado] modo "));
  Serial.println(control.modo() == logica::ModoSala::Manual ? F("manual") : F("automatico"));
  for (uint8_t i = 0; i < NUM_ASIENTOS; i++) {
    Serial.print(F("  "));
    Serial.print(CODIGO_ASIENTO[i]);
    Serial.print(ocupado[i] ? F(" ocupado") : F(" libre"));
    Serial.println(aplicadas.luz[i] ? F(" luz encendida") : F(" luz apagada"));
  }
}

void setup() {
  Serial.begin(VELOCIDAD_SERIE);
  config.numAsientos = NUM_ASIENTOS;
  config.numVentiladores = NUM_VENTILADORES;
  for (uint8_t i = 0; i < NUM_ASIENTOS; i++) {
    config.habilitado[i] = true;
    pinMode(PIN_ASIENTO[i], INPUT_PULLUP);
    pinMode(PIN_LED[i], OUTPUT);
    digitalWrite(PIN_LED[i], LOW);
    pulsacion[i] = logica::PulsacionAsiento(PULSACION_ASIENTO_MS, SUELTA_MINIMA_MS);
  }
  for (uint8_t v = 0; v < NUM_VENTILADORES; v++) {
    config.ventiladorDeAsiento[ASIENTO_DE_VENTILADOR[v]] = static_cast<int8_t>(v);
    pinMode(PIN_VENTILADOR[v], OUTPUT);
    digitalWrite(PIN_VENTILADOR[v], VENTILADOR_ACTIVO_EN_ALTO[v] ? LOW : HIGH);  // apagados al arrancar (valor seguro)
  }
  for (uint8_t i = 0; i < NUM_PUERTAS; i++) {
    servo[i].attach(PIN_SERVO[i]);
    servo[i].write(ANGULO_CERRADA[i]);
  }
  Serial.println(F("[maqueta UNO] Lista. 1/2 puertas, c cierra, e estado, v/w ventiladores, a automatico"));
}

void loop() {
  const uint32_t ahora = millis();
  if (Serial.available()) {
    const char c = static_cast<char>(Serial.read());
    if (c == '1') abrirPuerta(0, ahora);
    else if (c == '2') abrirPuerta(1, ahora);
    else if (c == 'c') {
      for (uint8_t i = 0; i < NUM_PUERTAS; i++) {
        puerta[i].debeCerrar(ahora, 0);
        servo[i].write(ANGULO_CERRADA[i]);
      }
      Serial.println(F("[puerta] P1 y P2 cerradas"));
    } else if (c == 'e') mostrarEstado();
    else if (c == 'v') alternarVentilador(0);
    else if (c == 'w') alternarVentilador(1);
    else if (c == 'a') {
      control.cambiarModo(logica::ModoSala::Automatico, config, ocupado);
      Serial.println(F("[sala] Modo automatico"));
    }
  }
  for (uint8_t i = 0; i < NUM_ASIENTOS; i++) {
    if (pulsacion[i].actualizar(digitalRead(PIN_ASIENTO[i]) == LOW, ahora)) {
      ocupado[i] = pulsacion[i].estado();
      imprimir(F("[asiento] "), CODIGO_ASIENTO[i], ocupado[i] ? F("ocupado") : F("libre"));
    }
  }
  aplicarSalidas();
  for (uint8_t i = 0; i < NUM_PUERTAS; i++) {
    if (puerta[i].debeCerrar(ahora, PUERTA_ABIERTA_MS)) {
      servo[i].write(ANGULO_CERRADA[i]);
      imprimir(F("[puerta] "), CODIGO_PUERTA[i], F("cerrada"));
    }
  }
}
