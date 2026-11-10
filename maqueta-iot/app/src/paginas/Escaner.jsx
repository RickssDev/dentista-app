// Escáner del QR de la cita (CA3, CA21). Un código leído produce UNA validación; todo lo leído se
// envía a la API, aunque no tenga el formato (el aviso previo solo informa). "Pegar código" aparece
// en el navegador y, en Android, si falta el permiso o el módulo de Google (decisión del usuario).
import { IonButton, IonIcon, IonSpinner } from '@ionic/react'
import { qrCodeOutline } from 'ionicons/icons'
import { useRef, useState } from 'react'
import { Aviso } from '../componentes/Estados'
import { escanerNativo, PROBLEMAS } from '../datos/escaner'
import { pareceDeCita } from '../util/qr'

const AVISO_PROBLEMA = {
  [PROBLEMAS.SIN_PERMISO]: 'Para leer el código QR de la cita, permite el uso de la cámara.',
  [PROBLEMAS.SIN_MODULO]: 'Se está instalando el lector de códigos de Google. Intenta en un momento o pega el código.',
}

export default function Escaner({ repo, escaner = escanerNativo, renderResultado }) {
  const [fase, setFase] = useState({ tipo: 'listo' }) // listo · validando · resultado · error
  const [problema, setProblema] = useState(null)
  const [pegado, setPegado] = useState('')
  const enCurso = useRef(false)
  const ultimoTexto = useRef(null)
  const nativo = escaner.hayLectorNativo()

  async function validar(texto) {
    if (enCurso.current) return // una lectura = una validación
    enCurso.current = true
    ultimoTexto.current = texto
    setFase({ tipo: 'validando', noPareceDeCita: !pareceDeCita(texto) })
    const r = await repo.validarQr(texto)
    setFase(r.ok ? { tipo: 'resultado', resultado: r.valor } : { tipo: 'error', mensaje: r.mensaje })
  }

  async function abrirLector() {
    if (enCurso.current) return
    setProblema(null)
    const r = await escaner.escanear()
    if (r.ok) validar(r.texto)
    else if (r.problema !== PROBLEMAS.CANCELADO) setProblema(r.problema)
  }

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

  const mostrarPegar = !nativo || problema === PROBLEMAS.SIN_PERMISO || problema === PROBLEMAS.SIN_MODULO || problema === PROBLEMAS.NO_SOPORTADO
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
              <IonButton expand="block" size="large" onClick={abrirLector}>
                <IonIcon icon={qrCodeOutline} slot="start" aria-hidden="true" />
                Escanear QR
              </IonButton>
              <p className="texto-secundario">Apunta al código del paciente</p>
            </>
          )}
          {AVISO_PROBLEMA[problema] && <Aviso texto={AVISO_PROBLEMA[problema]} />}
          {problema === PROBLEMAS.SIN_PERMISO && (
            <IonButton fill="outline" expand="block" onClick={escaner.abrirAjustes}>Abrir ajustes</IonButton>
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
