// Pruebas nativas de lib/logica (Unity): pio test -e native (spec 019).
#include <unity.h>
#include "logica.h"

using namespace logica;

static const uint32_t REBOTE = 500;

// Sala como el pizarrón: A1–A6 habilitados, V1 (índice 0) en A1 y V3 (índice 1) en A3
static ConfigSala salaPorDefecto() {
  ConfigSala c;
  c.numAsientos = 6;
  c.numVentiladores = 2;
  for (uint8_t i = 0; i < 6; i++) c.habilitado[i] = true;
  c.ventiladorDeAsiento[0] = 0;
  c.ventiladorDeAsiento[2] = 1;
  return c;
}

void setUp() {}
void tearDown() {}

// ---- Antirrebote (CA8, CA9) ----
void test_un_toque_corto_no_cuenta() {
  Antirrebote a(REBOTE);
  TEST_ASSERT_FALSE(a.actualizar(true, 1000));
  TEST_ASSERT_FALSE(a.actualizar(true, 1499));
  TEST_ASSERT_FALSE(a.actualizar(false, 1500));
  TEST_ASSERT_FALSE(a.actualizar(false, 3000));
  TEST_ASSERT_FALSE(a.estado());
}

void test_una_lectura_estable_cambia_una_sola_vez() {
  Antirrebote a(REBOTE);
  TEST_ASSERT_FALSE(a.actualizar(true, 1000));
  TEST_ASSERT_TRUE(a.actualizar(true, 1500));
  TEST_ASSERT_TRUE(a.estado());
  TEST_ASSERT_FALSE(a.actualizar(true, 2000));
}

void test_el_rebote_reinicia_la_espera() {
  Antirrebote a(REBOTE);
  a.actualizar(true, 0);
  a.actualizar(false, 300);
  a.actualizar(true, 400);
  TEST_ASSERT_FALSE(a.actualizar(true, 800));  // solo 400 ms estable
  TEST_ASSERT_TRUE(a.actualizar(true, 900));
}

void test_levantarse_tambien_pasa_por_el_antirrebote() {
  Antirrebote a(REBOTE);
  a.actualizar(true, 0);
  a.actualizar(true, 500);
  TEST_ASSERT_FALSE(a.actualizar(false, 600));
  TEST_ASSERT_TRUE(a.actualizar(false, 1100));
  TEST_ASSERT_FALSE(a.estado());
}

// ---- Regla local asiento → luz y ventilador (CA8, CA10) ----
void test_ocupado_enciende_luz_y_su_ventilador() {
  bool ocupado[MAX_ASIENTOS] = {true, false, false, false, false, false};
  Salidas s = salidasAutomaticas(salaPorDefecto(), ocupado);
  TEST_ASSERT_TRUE(s.luz[0]);
  TEST_ASSERT_TRUE(s.ventilador[0]);
  TEST_ASSERT_FALSE(s.ventilador[1]);
}

void test_asiento_sin_ventilador_solo_luz() {
  bool ocupado[MAX_ASIENTOS] = {false, true, false, false, false, false};
  Salidas s = salidasAutomaticas(salaPorDefecto(), ocupado);
  TEST_ASSERT_TRUE(s.luz[1]);
  TEST_ASSERT_FALSE(s.ventilador[0]);
  TEST_ASSERT_FALSE(s.ventilador[1]);
}

void test_libre_apaga_todo() {
  bool ocupado[MAX_ASIENTOS] = {};
  Salidas s = salidasAutomaticas(salaPorDefecto(), ocupado);
  for (uint8_t i = 0; i < MAX_ASIENTOS; i++) TEST_ASSERT_FALSE(s.luz[i]);
  for (uint8_t i = 0; i < MAX_VENTILADORES; i++) TEST_ASSERT_FALSE(s.ventilador[i]);
}

void test_asiento_deshabilitado_no_enciende_nada() {
  ConfigSala c = salaPorDefecto();
  c.habilitado[0] = false;
  bool ocupado[MAX_ASIENTOS] = {true, false, false, false, false, false};
  Salidas s = salidasAutomaticas(c, ocupado);
  TEST_ASSERT_FALSE(s.luz[0]);
  TEST_ASSERT_FALSE(s.ventilador[0]);
}

// ---- Configuración sin red (A30) ----
void test_sin_config_guardada_usa_la_por_defecto() {
  ConfigSala d = salaPorDefecto();
  ConfigSala c = elegirConfig(nullptr, d);
  TEST_ASSERT_EQUAL_UINT8(6, c.numAsientos);
  TEST_ASSERT_EQUAL_INT8(0, c.ventiladorDeAsiento[0]);
}

void test_config_guardada_valida_gana() {
  ConfigSala g = salaPorDefecto();
  g.habilitado[5] = false;
  ConfigSala c = elegirConfig(&g, salaPorDefecto());
  TEST_ASSERT_FALSE(c.habilitado[5]);
}

void test_config_guardada_danada_se_descarta() {
  ConfigSala g;  // numAsientos = 0
  TEST_ASSERT_TRUE(elegirConfig(&g, salaPorDefecto()).habilitado[5]);
  g = salaPorDefecto();
  g.ventiladorDeAsiento[1] = 9;  // ventilador fuera de rango
  TEST_ASSERT_EQUAL_INT8(SIN_VENTILADOR, elegirConfig(&g, salaPorDefecto()).ventiladorDeAsiento[1]);
}

int main(int, char**) {
  UNITY_BEGIN();
  RUN_TEST(test_un_toque_corto_no_cuenta);
  RUN_TEST(test_una_lectura_estable_cambia_una_sola_vez);
  RUN_TEST(test_el_rebote_reinicia_la_espera);
  RUN_TEST(test_levantarse_tambien_pasa_por_el_antirrebote);
  RUN_TEST(test_ocupado_enciende_luz_y_su_ventilador);
  RUN_TEST(test_asiento_sin_ventilador_solo_luz);
  RUN_TEST(test_libre_apaga_todo);
  RUN_TEST(test_asiento_deshabilitado_no_enciende_nada);
  RUN_TEST(test_sin_config_guardada_usa_la_por_defecto);
  RUN_TEST(test_config_guardada_valida_gana);
  RUN_TEST(test_config_guardada_danada_se_descarta);
  return UNITY_END();
}
