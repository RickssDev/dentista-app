// Simulador del ESP32 de la maqueta (spec 019): habla con la API igual que el firmware
// (maqueta-iot/docs/API_IOT.md). Node 22+, sin dependencias.
//
//   API_URL=http://localhost:3000/api/v1/iot DEVICE_KEY=… node simulador.mjs
//   (o con el archivo .env de esta carpeta: node --env-file=.env simulador.mjs)
//
// Órdenes por teclado: sentar A1 · levantar A1 · estado · ayuda · salir
// Nunca escribe la clave en pantalla.
import { createInterface } from 'node:readline';

const API = (process.env.API_URL ?? 'http://localhost:3000/api/v1/iot').replace(/\/$/, '');
const CLAVE = process.env.DEVICE_KEY ?? '';
if (!CLAVE) {
  console.error('Falta DEVICE_KEY (copia .env.example a .env y pon la clave de scripts/crear-dispositivo.js)');
  process.exit(1);
}

const hora = () => new Date().toLocaleTimeString('es-MX', { timeZone: 'America/Mexico_City', hour12: false });
const decir = (texto) => console.log(`[${hora()}] ${texto}`);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(metodo, ruta, cuerpo) {
  const r = await fetch(`${API}${ruta}`, {
    method: metodo,
    headers: { 'X-Device-Key': CLAVE, ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    signal: AbortSignal.timeout(5000),
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${metodo} ${ruta} → ${r.status} ${json.message ?? ''}`.trim());
  return json.payload;
}

// ---- Estado local (como el ESP32) ----
const estado = {
  asientos: new Map(), // codigo → { habilitado, ocupado, ventilador }
  ventiladores: new Map(), // codigo → encendido
  puertas: { 1: 'cerrada', 2: 'cerrada' },
  secuencia: 0,
  pendientes: [], // eventos aún no confirmados por la API
  constantes: { PUERTA_ABIERTA_MS: 5000, CONSULTA_COMANDOS_MS: 2000, LATIDO_MS: 30000 },
  enLinea: false,
};

async function cargarConfig() {
  const config = await api('GET', '/dispositivo/config');
  estado.constantes = { ...estado.constantes, ...config.constantes };
  estado.secuencia = Math.max(estado.secuencia, config.ultimaSecuencia);
  for (const a of config.asientos) {
    const previo = estado.asientos.get(a.codigo);
    estado.asientos.set(a.codigo, { habilitado: a.habilitado, ocupado: previo?.ocupado ?? false, ventilador: a.ventilador });
    if (a.ventilador && !estado.ventiladores.has(a.ventilador)) estado.ventiladores.set(a.ventilador, false);
  }
  decir(`Config: ${config.consultorio}, ${config.asientos.length} asientos, secuencia ${estado.secuencia}`);
}

// ---- Eventos: se envían al instante y los que fallan se reintentan en cada consulta (A34) ----
function encolar(tipo, codigo, valor) {
  estado.secuencia += 1;
  estado.pendientes.push({ secuencia: estado.secuencia, tipo, codigo, estado: valor, ocurridoEn: Math.round(performance.now()) });
}

async function enviarPendientes() {
  if (estado.pendientes.length === 0) return;
  const lote = estado.pendientes.slice(0, 50);
  try {
    const { ultimaSecuencia } = await api('POST', '/dispositivo/eventos', { eventos: lote });
    estado.pendientes = estado.pendientes.filter((e) => e.secuencia > ultimaSecuencia);
  } catch (error) {
    decir(`Eventos en espera (${estado.pendientes.length}): ${error.message}`);
  }
}

/** Regla local del ESP32: la luz y el ventilador siguen al asiento. */
async function cambiarAsiento(codigo, ocupado) {
  const asiento = estado.asientos.get(codigo);
  if (!asiento) return decir(`No existe el asiento ${codigo}`);
  if (!asiento.habilitado) return decir(`${codigo} no tiene sensor (deshabilitado)`);
  if (asiento.ocupado === ocupado) return decir(`${codigo} ya estaba ${ocupado ? 'ocupado' : 'libre'}`);
  asiento.ocupado = ocupado;
  encolar('asiento', codigo, ocupado ? 'ocupado' : 'libre');
  decir(`${codigo} ${ocupado ? 'ocupado · luz encendida' : 'libre · luz apagada'}`);
  if (asiento.ventilador) {
    estado.ventiladores.set(asiento.ventilador, ocupado);
    encolar('ventilador', asiento.ventilador, ocupado ? 'encendido' : 'apagado');
    decir(`${asiento.ventilador} ${ocupado ? 'encendido' : 'apagado'}`);
  }
  await enviarPendientes();
}

// ---- Órdenes de la API ----
const PUERTA = { ABRIR_PUERTA_1: 1, ABRIR_PUERTA_2: 2 };

async function atenderComandos() {
  const comandos = await api('GET', '/dispositivo/comandos');
  for (const c of comandos) {
    const puerta = PUERTA[c.tipo];
    if (!puerta) {
      decir(`Orden desconocida ${c.tipo}: se ignora`);
      continue;
    }
    estado.puertas[puerta] = 'abierta';
    decir(`Puerta ${puerta} abriéndose (orden ${c.id})`);
    await api('POST', `/dispositivo/comandos/${c.id}/ack`, {});
    setTimeout(() => {
      estado.puertas[puerta] = 'cerrada';
      decir(`Puerta ${puerta} cerrada`);
    }, estado.constantes.PUERTA_ABIERTA_MS);
  }
}

async function cicloComandos() {
  for (;;) {
    try {
      if (!estado.enLinea) {
        await cargarConfig();
        estado.enLinea = true;
      }
      await enviarPendientes();
      await atenderComandos();
    } catch (error) {
      if (estado.enLinea) decir(`Sin conexión con la API: ${error.message}`);
      estado.enLinea = false;
    }
    await esperar(estado.constantes.CONSULTA_COMANDOS_MS);
  }
}

async function cicloLatido() {
  for (;;) {
    try {
      await api('POST', '/dispositivo/latido', {});
    } catch {
      // el ciclo de comandos ya avisa de la desconexión
    }
    await esperar(estado.constantes.LATIDO_MS);
  }
}

function mostrarEstado() {
  const asientos = [...estado.asientos].map(([c, a]) => `${c}:${!a.habilitado ? '—' : a.ocupado ? 'ocupado' : 'libre'}`).join(' ');
  const ventiladores = [...estado.ventiladores].map(([c, e]) => `${c}:${e ? 'on' : 'off'}`).join(' ');
  decir(`Asientos ${asientos} | Ventiladores ${ventiladores} | Puertas P1:${estado.puertas[1]} P2:${estado.puertas[2]} | Pendientes ${estado.pendientes.length} | ${estado.enLinea ? 'en línea' : 'sin conexión'}`);
}

const AYUDA = 'Órdenes: sentar A1 · levantar A1 · estado · ayuda · salir';

function leerTeclado() {
  const rl = createInterface({ input: process.stdin });
  rl.on('line', async (linea) => {
    const [orden, codigo] = linea.trim().split(/\s+/);
    const c = (codigo ?? '').toUpperCase();
    if (orden === 'sentar') await cambiarAsiento(c, true);
    else if (orden === 'levantar') await cambiarAsiento(c, false);
    else if (orden === 'estado') mostrarEstado();
    else if (orden === 'salir') process.exit(0);
    else if (orden) decir(AYUDA);
  });
}

decir(`Simulador del ESP32 contra ${API}`);
decir(AYUDA);
leerTeclado();
cicloComandos();
cicloLatido();
