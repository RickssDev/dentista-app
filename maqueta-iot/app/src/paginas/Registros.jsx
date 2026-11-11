// Registros históricos del Administrador (CA17): entradas, asientos, ventiladores y consultorio de un
// día, 20 por página. La ruta solo existe para el Administrador; la API también lo exige (P8).
import { IonButton, IonIcon } from '@ionic/react'
import { checkmarkCircleOutline, chevronBackOutline, chevronForwardOutline, closeCircleOutline } from 'ionicons/icons'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Cargando, ErrorConReintento, Vacio } from '../componentes/Estados'
import { diaLegible, horaDeInstante } from '../util/formato'
import { mensajeMotivo } from '../util/textos'

const PESTANAS = [
  { tipo: 'entradas', titulo: 'Entradas' },
  { tipo: 'asientos', titulo: 'Asientos' },
  { tipo: 'ventiladores', titulo: 'Ventiladores' },
  { tipo: 'consultorio', titulo: 'Consultorio' },
]

/** Fecha de hoy (AAAA-MM-DD) en Ciudad de México. */
const hoyEnMexico = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date())

const sumarDias = (fecha, dias) => {
  const d = new Date(`${fecha}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

export default function Registros({ repo, hoy = hoyEnMexico() }) {
  const [tipo, setTipo] = useState('entradas')
  const [fecha, setFecha] = useState(hoy)
  const [estado, setEstado] = useState({ cargando: true, registros: [], pagina: 0, total: 0, error: null })
  const ultima = useRef(0)

  const cargar = useCallback(async (pagina, acumular) => {
    const id = ++ultima.current
    setEstado((e) => ({ ...(acumular ? e : { registros: [], pagina: 0, total: 0 }), cargando: true, error: null }))
    const r = await repo.registros(tipo, fecha, pagina)
    if (id !== ultima.current) return // solo cuenta la última petición
    setEstado((e) => (r.ok
      ? { cargando: false, error: null, pagina: r.valor.pagina, total: r.valor.total, registros: [...(acumular ? e.registros : []), ...r.valor.registros] }
      : { ...e, cargando: false, error: r.mensaje }))
  }, [repo, tipo, fecha])

  useEffect(() => { cargar(1, false) }, [cargar])

  const { cargando, registros, pagina, total, error } = estado
  const hayMas = registros.length < total
  return (
    <div className="pagina">
      <div className="pestanas" role="tablist" aria-label="Tipo de registro">
        {PESTANAS.map((p) => (
          <button key={p.tipo} type="button" role="tab" aria-selected={tipo === p.tipo}
            className={tipo === p.tipo ? 'pestana activa' : 'pestana'} onClick={() => setTipo(p.tipo)}>
            {p.titulo}
          </button>
        ))}
      </div>

      <div className="selector-dia">
        <button type="button" className="boton-icono" aria-label="Día anterior" onClick={() => setFecha(sumarDias(fecha, -1))}>
          <IonIcon icon={chevronBackOutline} aria-hidden="true" />
        </button>
        <strong>{diaLegible(fecha)}</strong>
        <button type="button" className="boton-icono" aria-label="Día siguiente" disabled={fecha >= hoy}
          onClick={() => setFecha(sumarDias(fecha, 1))}>
          <IonIcon icon={chevronForwardOutline} aria-hidden="true" />
        </button>
      </div>

      {cargando && registros.length === 0 && <Cargando />}
      {error && registros.length === 0 && <ErrorConReintento mensaje={error} alReintentar={() => cargar(1, false)} />}
      {!cargando && !error && registros.length === 0 && <Vacio texto="Sin registros este día" />}

      <ul className="lista-registros">
        {registros.map((r, i) => (
          <li key={`${r.en}-${i}`}>
            <strong>{horaDeInstante(r.en)}</strong>
            <span>{describir(tipo, r)}</span>
            {r.usuario && <span className="texto-secundario">por {r.usuario}</span>}
          </li>
        ))}
      </ul>

      {hayMas && (
        <IonButton fill="outline" expand="block" disabled={cargando} onClick={() => cargar(pagina + 1, true)}>Cargar más</IonButton>
      )}
    </div>
  )
}

function describir(tipo, r) {
  const quien = [r.folio, r.paciente].filter(Boolean).join(' · ')
  if (tipo === 'entradas') {
    return (
      <span className="etiqueta-etapa">
        <IonIcon icon={r.aprobado ? checkmarkCircleOutline : closeCircleOutline} className={r.aprobado ? 'exito' : 'peligro'} aria-hidden="true" />
        {quien || '—'} · {r.aprobado ? 'Aprobado' : `Rechazado · ${mensajeMotivo(r.motivo).texto}`}
      </span>
    )
  }
  if (tipo === 'asientos') return describirAsiento(r)
  if (tipo === 'ventiladores') return `${r.ventilador} ${r.estado === 'encendido' ? 'encendido' : 'apagado'}`
  return `${quien} · ${r.tipo === 'entrada' ? 'Entrada' : 'Salida'}`
}

// Pestaña Asientos: ocupación del sensor y, desde la spec 020, luz y modo cambiados por el personal
const TEXTO_ASIENTO = {
  ocupado: 'Ocupado', libre: 'Libre', luz_encendida: 'Luz encendida', luz_apagada: 'Luz apagada',
}
const TEXTO_MODO = { modo_manual: 'Sala en modo manual', modo_automatico: 'Sala en modo automático' }

function describirAsiento(r) {
  if (TEXTO_MODO[r.estado]) return TEXTO_MODO[r.estado]
  return `${r.asiento} · ${TEXTO_ASIENTO[r.estado] ?? r.estado}`
}
