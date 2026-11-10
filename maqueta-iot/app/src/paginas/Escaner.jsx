// Escáner del QR de la cita (CA3, CA21) con vista de cámara propia: la cámara queda detrás de la
// app y encima va nuestro marco con la ayuda y "Cancelar" (design.md). Un código leído produce UNA
// validación; todo lo leído se envía a la API (el aviso previo solo informa). "Pegar código" aparece
// en el navegador y, en el celular, si se niega el permiso de cámara.
import { IonButton, IonIcon, IonSpinner } from '@ionic/react'
import { qrCodeOutline } from 'ionicons/icons'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Aviso } from '../componentes/Estados'
import { escanerNativo, PROBLEMAS } from '../datos/escaner'
import { pareceDeCita } from '../util/qr'

export default function Escaner({ repo, escaner = escanerNativo, renderResultado }) {
  const [fase, setFase] = useState({ tipo: 'listo' }) // listo · camara · validando · resultado · error
  const [problema, setProblema] = useState(null)
  const [pegado, setPegado] = useState('')
  const enCurso = useRef(false)
  const ultimoTexto = useRef(null)
  const nativo = escaner.hayLectorNativo()

  // Al salir de la página, la cámara siempre se apaga
  useEffect(() => () => { escaner.detenerCamara() }, [escaner])

  async function validar(texto) {
    if (enCurso.current) return // una lectura = una validación
    enCurso.current = true
    ultimoTexto.current = texto
    setFase({ tipo: 'validando', noPareceDeCita: !pareceDeCita(texto) })
    const r = await repo.validarQr(texto)
    setFase(r.ok ? { tipo: 'resultado', resultado: r.valor } : { tipo: 'error', mensaje: r.mensaje })
  }

  async function abrirCamara() {
    if (enCurso.current || fase.tipo === 'camara') return
    setProblema(null)
    const r = await escaner.iniciarCamara(validar)
    if (r.ok) setFase((f) => (f.tipo === 'listo' ? { tipo: 'camara' } : f))
    else setProblema(r.problema)
  }

  function cancelarCamara() {
    setFase({ tipo: 'listo' }) // vuelve al instante; la cámara se apaga en segundo plano
    escaner.detenerCamara()
  }

  // El botón "atrás" de Android también cierra la cámara
  useEffect(() => {
    if (fase.tipo !== 'camara') return undefined
    const alAtras = (e) => e.detail?.register?.(100, () => cancelarCamara())
    document.addEventListener('ionBackButton', alAtras)
    return () => document.removeEventListener('ionBackButton', alAtras)
  })

  function escanearOtro() {
    enCurso.current = false
    ultimoTexto.current = null
    setPegado('')
    setFase({ tipo: 'listo' })
  }

  function reintentar() {
    enCurso.current = false
    if (ultimoTexto.current) validar(ultimoTexto.current) // solo a petición del personal
  }

  if (fase.tipo === 'resultado' || fase.tipo === 'error') {
    return renderResultado({ fase, alEscanearOtro: escanearOtro, alReintentar: reintentar })
  }

  if (fase.tipo === 'camara') {
    // Se dibuja directamente en <body>, fuera de la estructura de Ionic que se oculta durante el escaneo
    return createPortal(
      <div className="barcode-scanner-modal" role="dialog" aria-label="Escaneando el código QR">
        <div className="marco-escaner" aria-hidden="true" />
        <p className="ayuda-escaner">Apunta al código QR de la cita</p>
        <button type="button" className="boton-cancelar-escaner" onClick={cancelarCamara}>Cancelar</button>
      </div>,
      document.body,
    )
  }

  const mostrarPegar = !nativo || problema === PROBLEMAS.SIN_PERMISO || problema === PROBLEMAS.NO_SOPORTADO
  return (
    <div className="pagina">
      {fase.tipo === 'validando' ? (
        <div className="estado" role="status">
          <IonSpinner name="crescent" aria-hidden="true" />
          <p>Validando…</p>
          {fase.noPareceDeCita && <Aviso texto="Este código no parece de una cita; se registra como intento." />}
        </div>
      ) : (
        <>
          {nativo && (
            <>
              <IonButton expand="block" size="large" onClick={abrirCamara}>
                <IonIcon icon={qrCodeOutline} slot="start" aria-hidden="true" />
                Escanear QR
              </IonButton>
              <p className="texto-secundario">Se abre la cámara: apunta al código QR de la cita.</p>
            </>
          )}
          {problema === PROBLEMAS.SIN_PERMISO && (
            <>
              <Aviso texto="Para leer el código QR de la cita, permite el uso de la cámara." />
              <IonButton fill="outline" expand="block" onClick={escaner.abrirAjustes}>Abrir ajustes</IonButton>
            </>
          )}
          {mostrarPegar && (
            <form className="campo" onSubmit={(e) => { e.preventDefault(); if (pegado) validar(pegado) }}>
              <label className="campo">
                <span>Pegar código</span>
                <input value={pegado} onChange={(e) => setPegado(e.target.value)} autoComplete="off" />
              </label>
              <IonButton type="submit" fill="outline" expand="block" onClick={() => pegado && validar(pegado)}>
                Validar código
              </IonButton>
            </form>
          )}
        </>
      )}
    </div>
  )
}
