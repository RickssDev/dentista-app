// Control manual de la sala (spec 020, design.md): selector "Automático / Manual" y panel para
// encender y apagar cada luz de asiento habilitado y cada ventilador instalado. Las puertas no.
// Los estados van siempre en texto + icono; quién puede cambiar qué lo decide el repositorio (P17).
import { IonIcon } from '@ionic/react'
import { bulbOutline, closeOutline, cloudOfflineOutline, handLeftOutline, swapVerticalOutline, syncOutline } from 'ionicons/icons'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MODOS } from '../datos/constantes'
import { Aviso } from './Estados'

const OPCIONES_MODO = [
  { modo: MODOS.AUTOMATICO, texto: 'Automático', icono: syncOutline },
  { modo: MODOS.MANUAL, texto: 'Manual', icono: handLeftOutline },
]

export function SelectorModo({ modo, alCambiar, enviando = false }) {
  return (
    <div className="selector-modo" role="radiogroup" aria-label="Modo de la sala">
      {OPCIONES_MODO.map((o) => {
        const activo = o.modo === modo
        return (
          <button
            key={o.modo}
            type="button"
            role="radio"
            aria-checked={activo}
            className={activo ? 'opcion-modo activa' : 'opcion-modo'}
            onClick={() => { if (!activo && !enviando) alCambiar(o.modo) }}
          >
            <IonIcon icon={o.icono} aria-hidden="true" />
            {o.texto}
          </button>
        )
      })}
    </div>
  )
}

/** Luces de los asientos habilitados y ventiladores instalados, en el orden de la sala. */
export function dispositivosDe(sala) {
  const luces = sala.asientos.filter((a) => a.habilitado)
    .map((a) => ({ codigo: a.codigo, nombre: `Luz ${a.codigo}`, encendido: a.luz, icono: bulbOutline }))
  const ventiladores = sala.asientos.filter((a) => a.ventilador)
    .map((a) => ({ codigo: a.ventilador.codigo, nombre: `Ventilador ${a.ventilador.codigo}`, encendido: a.ventilador.encendido, icono: swapVerticalOutline }))
  return { luces, ventiladores }
}

export function PanelDispositivos({ sala, alCambiar, alCerrar }) {
  const [enviando, setEnviando] = useState(null) // código en envío
  const [error, setError] = useState(null)
  const enCurso = useRef(false)
  const { luces, ventiladores } = dispositivosDe(sala)

  // El botón "atrás" de Android cierra el panel
  useEffect(() => {
    const alAtras = (e) => e.detail?.register?.(100, () => alCerrar())
    document.addEventListener('ionBackButton', alAtras)
    return () => document.removeEventListener('ionBackButton', alAtras)
  }, [alCerrar])

  async function cambiar(d) {
    if (enCurso.current) return // un toque = un envío
    enCurso.current = true
    setEnviando(d.codigo)
    setError(null)
    const r = await alCambiar(d.codigo, !d.encendido)
    enCurso.current = false
    setEnviando(null)
    if (!r?.ok) setError(r?.mensaje ?? 'No se pudo cambiar el dispositivo')
  }

  const grupo = (titulo, lista) => (
    <section className="grupo-dispositivos" aria-label={titulo}>
      <h3>{titulo}</h3>
      <ul>
        {lista.map((d) => (
          <li key={d.codigo} className="fila-dispositivo" data-dispositivo={d.codigo}>
            <IonIcon icon={d.icono} className={d.encendido ? 'encendido' : ''} aria-hidden="true" />
            <span className="fila-dispositivo-texto">
              <strong>{d.nombre}</strong>
              <span className="texto-secundario">{enviando === d.codigo ? 'Enviando…' : d.encendido ? 'Encendido' : 'Apagado'}</span>
            </span>
            <button
              type="button"
              className={d.encendido ? 'boton-dispositivo' : 'boton-dispositivo principal'}
              disabled={enviando !== null}
              onClick={() => cambiar(d)}
            >
              {d.encendido ? 'Apagar' : 'Encender'}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )

  // Se dibuja en <body>, encima de la estructura de Ionic, como la vista del escáner
  return createPortal(
    <div className="panel-dispositivos" role="dialog" aria-modal="true" aria-labelledby="titulo-panel-dispositivos">
      <div className="panel-dispositivos-cabecera">
        <h2 id="titulo-panel-dispositivos">Controlar dispositivos</h2>
        <button type="button" className="boton-cerrar-panel" onClick={alCerrar}>
          <IonIcon icon={closeOutline} aria-hidden="true" />
          Cerrar
        </button>
      </div>
      {!sala.dispositivo?.enLinea && <Aviso texto="Se aplicará cuando la maqueta vuelva" icono={cloudOfflineOutline} />}
      {error && <Aviso texto={error} />}
      {grupo('Luces', luces)}
      {ventiladores.length > 0 && grupo('Ventiladores', ventiladores)}
    </div>,
    document.body,
  )
}
