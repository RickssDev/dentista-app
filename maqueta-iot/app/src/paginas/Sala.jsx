// Sala de espera (CA10–CA12): cuadrícula como el pizarrón (A4–A6 arriba, A1–A3 abajo), luz y
// ventilador de cada asiento con texto e icono, lista de espera y aviso si la maqueta no responde.
// Spec 020: selector Automático / Manual y, en manual, el panel para encender y apagar dispositivos.
import { IonButton, IonIcon } from '@ionic/react'
import { bulbOutline, cloudOfflineOutline, handLeftOutline, optionsOutline, peopleOutline, removeCircleOutline, swapVerticalOutline } from 'ionicons/icons'
import { useState } from 'react'
import { PanelDispositivos, SelectorModo } from '../componentes/ControlSala'
import { Aviso, Cargando, ErrorConReintento, Vacio } from '../componentes/Estados'
import { MODOS, REFRESCO_APP_MS } from '../datos/constantes'
import { useSondeo } from '../datos/useSondeo'
import { hora, horaDeInstante } from '../util/formato'

export const FILAS_SALA = [['A4', 'A5', 'A6'], ['A1', 'A2', 'A3']]

/** Asientos en el orden de la cuadrícula; un código que no venga queda como hueco (null). */
export const cuadricula = (sala) => FILAS_SALA.map((fila) => fila.map((c) => sala.asientos.find((a) => a.codigo === c) ?? null))

export default function Sala({ repo, activo = true, intervalo = REFRESCO_APP_MS }) {
  const { cargando, datos: sala, error, desactualizada, refrescar } = useSondeo(() => repo.sala(), intervalo, activo)
  const [cambiandoModo, setCambiandoModo] = useState(false)
  const [errorModo, setErrorModo] = useState(null)
  const [panelAbierto, setPanelAbierto] = useState(false)

  async function cambiarModo(modo) {
    setCambiandoModo(true)
    setErrorModo(null)
    const r = await repo.cambiarModo(modo)
    if (r.ok) await refrescar()
    else setErrorModo(r.mensaje)
    setCambiandoModo(false)
  }

  async function cambiarDispositivo(codigo, encendido) {
    const r = await repo.cambiarDispositivo(codigo, encendido)
    if (r.ok) await refrescar()
    return r
  }

  if (cargando && !sala) return <Cargando />
  if (!sala) return <ErrorConReintento mensaje={error} alReintentar={refrescar} />

  return (
    <div className="pagina">
      {!sala.dispositivo.enLinea && (
        <Aviso texto={`Maqueta sin conexión · última señal ${horaDeInstante(sala.dispositivo.ultimoLatido)}`} icono={cloudOfflineOutline} />
      )}
      {desactualizada && <Aviso texto="Sin conexión con el servidor; se muestran los últimos datos." icono={cloudOfflineOutline} />}

      <h1>{sala.ocupacion} de {sala.capacidad} lugares ocupados</h1>
      <SelectorModo modo={sala.modo} alCambiar={cambiarModo} enviando={cambiandoModo} />
      {errorModo && <Aviso texto={errorModo} />}
      {sala.modo === MODOS.MANUAL && (
        <div className="control-manual">
          <Aviso texto="Modo manual: las luces y los ventiladores no siguen a los asientos" icono={handLeftOutline} />
          <IonButton expand="block" onClick={() => setPanelAbierto(true)}>
            <IonIcon icon={optionsOutline} slot="start" aria-hidden="true" />
            Controlar dispositivos
          </IonButton>
        </div>
      )}
      {panelAbierto && sala.modo === MODOS.MANUAL && (
        <PanelDispositivos sala={sala} alCambiar={cambiarDispositivo} alCerrar={() => setPanelAbierto(false)} />
      )}
      <div className="cuadricula-sala">
        {cuadricula(sala).flat().map((a, i) => (a ? <CeldaAsiento key={a.codigo} asiento={a} /> : <span key={`hueco-${i}`} />))}
      </div>

      <h2>En espera</h2>
      {sala.enEspera.length === 0 ? (
        <Vacio texto="Nadie en la sala de espera" icono={peopleOutline} />
      ) : (
        <ul className="lista-espera">
          {sala.enEspera.map((c) => (
            <li key={c.idCita}>
              <strong>{hora(c.hora)}</strong>
              <span>{c.paciente}</span>
              <span className="texto-secundario">{c.folio}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Celda de un asiento (design.md → CeldaAsiento): todo en texto + icono, nunca solo color. */
function CeldaAsiento({ asiento }) {
  const estado = !asiento.habilitado ? 'Sin sensor' : asiento.ocupado ? 'Ocupado' : 'Libre'
  const ventilador = asiento.ventilador ? `${asiento.ventilador.codigo} ${asiento.ventilador.encendido ? 'encendido' : 'apagado'}` : null
  const clase = ['celda-asiento', asiento.ocupado ? 'ocupado' : '', asiento.habilitado ? '' : 'sin-sensor'].join(' ').trim()
  return (
    <div className={clase} data-asiento={asiento.codigo}>
      <strong>{asiento.codigo}</strong>
      <span>{estado}</span>
      {asiento.habilitado ? (
        <span className="celda-asiento-detalle">
          <IonIcon icon={bulbOutline} aria-hidden="true" />
          {asiento.luz ? 'Luz encendida' : 'Luz apagada'}
        </span>
      ) : (
        <IonIcon icon={removeCircleOutline} aria-hidden="true" />
      )}
      {ventilador && (
        <span className="celda-asiento-detalle">
          <IonIcon icon={swapVerticalOutline} aria-hidden="true" />
          {ventilador}
        </span>
      )}
    </div>
  )
}
