// Consultorio (CA13–CA15). La disponibilidad de "Llamar siguiente" sale de lo que da el repositorio
// (alguien en consulta / alguien en espera) con su motivo; quién sigue lo decide la API (P17).
// "Finalizar" pide confirmación, registra la salida y avisa que el expediente sigue pendiente.
import { IonButton, IonIcon } from '@ionic/react'
import { enterOutline, exitOutline, medkitOutline, megaphoneOutline } from 'ionicons/icons'
import { useRef, useState } from 'react'
import { Aviso, Cargando, ErrorConReintento } from '../componentes/Estados'
import { REFRESCO_APP_MS } from '../datos/constantes'
import { useSondeo } from '../datos/useSondeo'
import { hora, horaDeInstante } from '../util/formato'

export default function Consultorio({ repo, activo = true, intervalo = REFRESCO_APP_MS }) {
  const { cargando, datos: sala, error, refrescar } = useSondeo(() => repo.sala(), intervalo, activo)
  const [enviando, setEnviando] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const [aviso, setAviso] = useState(null)
  const enCurso = useRef(false) // sin doble envío aunque el estado aún no se haya actualizado

  async function accion(funcion, alTerminar) {
    if (enCurso.current) return
    enCurso.current = true
    setEnviando(true)
    setAviso(null)
    const r = await funcion()
    setAviso(r.ok ? alTerminar(r.valor) : r.mensaje)
    enCurso.current = false
    setEnviando(false)
    refrescar()
  }

  if (cargando && !sala) return <Cargando />
  if (!sala) return <ErrorConReintento mensaje={error} alReintentar={refrescar} />

  const enConsulta = sala.enConsulta
  const siguiente = sala.enEspera[0] ?? null // la API ya los da en orden de turno
  const motivo = enConsulta
    ? 'No se puede llamar: hay un paciente en consulta.'
    : !siguiente
      ? 'No se puede llamar: no hay nadie en la sala.'
      : null

  return (
    <div className="pagina">
      <h1>Consultorio {sala.consultorio}</h1>

      <div className={enConsulta ? 'tarjeta-consulta ocupado' : 'tarjeta-consulta'}>
        <IonIcon icon={medkitOutline} aria-hidden="true" />
        {enConsulta ? (
          <div>
            <span>En consulta</span>
            <strong>{enConsulta.paciente}</strong>
            <span>{enConsulta.folio} · Entró a las {horaDeInstante(enConsulta.entradaConsultorio)}</span>
          </div>
        ) : (
          <strong>Consultorio libre</strong>
        )}
      </div>

      <p>{siguiente ? `Siguiente: ${siguiente.paciente} · ${hora(siguiente.hora)}` : 'Nadie en espera'}</p>

      {aviso && <Aviso texto={aviso} icono={megaphoneOutline} />}

      <IonButton expand="block" disabled={enviando || Boolean(motivo)}
        onClick={() => accion(() => repo.llamarSiguiente(), (c) => `Pasa ${c.paciente} · Puerta 2 abriéndose`)}>
        <IonIcon icon={enterOutline} slot="start" aria-hidden="true" />
        Llamar siguiente
      </IonButton>
      {motivo && <p className="texto-secundario">{motivo}</p>}

      <IonButton expand="block" fill="outline" disabled={enviando || !enConsulta} onClick={() => setConfirmar(true)}>
        <IonIcon icon={exitOutline} slot="start" aria-hidden="true" />
        Finalizar consulta
      </IonButton>

      {confirmar && enConsulta && (
        <div className="confirmacion" role="alertdialog" aria-labelledby="titulo-confirmar">
          <strong id="titulo-confirmar">¿Finalizar la consulta?</strong>
          <p>Se registrará la salida de {enConsulta.paciente}.</p>
          <div className="confirmacion-botones">
            <IonButton fill="outline" onClick={() => setConfirmar(false)}>Cancelar</IonButton>
            <IonButton onClick={() => {
              setConfirmar(false)
              accion(() => repo.finalizar(), () => 'Salida registrada. La cita se completa cuando la doctora capture el expediente en la web.')
            }}>Confirmar</IonButton>
          </div>
        </div>
      )}
    </div>
  )
}
