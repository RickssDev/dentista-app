// Detalle de una cita con su recorrido: escaneos (con motivo), entrada y salida del consultorio
// (CA26). Los eventos se muestran en el orden que da el repositorio (P17).
import { IonIcon } from '@ionic/react'
import { checkmarkCircleOutline, closeCircleOutline, enterOutline, exitOutline, timeOutline } from 'ionicons/icons'
import { useCallback, useEffect, useState } from 'react'
import { Cargando, ErrorConReintento, Vacio } from '../componentes/Estados'
import { hora, horaDeInstante } from '../util/formato'
import { mensajeMotivo, textoEtapa } from '../util/textos'

function describir(evento) {
  if (evento.tipo === 'consultorio_entrada') return { icono: enterOutline, texto: 'Entró al consultorio', clase: '' }
  if (evento.tipo === 'consultorio_salida') return { icono: exitOutline, texto: 'Salió del consultorio', clase: '' }
  return evento.aprobado
    ? { icono: checkmarkCircleOutline, texto: 'QR aprobado · entró a la sala', clase: 'exito' }
    : { icono: closeCircleOutline, texto: `QR rechazado · ${mensajeMotivo(evento.motivo).texto}`, clase: 'peligro' }
}

export default function DetalleCita({ repo, idCita }) {
  const [estado, setEstado] = useState({ cargando: true, recorrido: null, error: null })

  const cargar = useCallback(async () => {
    setEstado({ cargando: true, recorrido: null, error: null })
    const r = await repo.recorrido(idCita)
    setEstado(r.ok ? { cargando: false, recorrido: r.valor, error: null } : { cargando: false, recorrido: null, error: r.mensaje })
  }, [repo, idCita])

  useEffect(() => { cargar() }, [cargar])

  const { cargando, recorrido, error } = estado
  if (cargando) return <Cargando />
  if (error) return <ErrorConReintento mensaje={error} alReintentar={cargar} />

  const { cita, eventos } = recorrido
  const etapa = textoEtapa(cita.etapa)
  return (
    <div className="pagina">
      <div className="tarjeta-cita">
        <h1>{cita.paciente}</h1>
        <p className="texto-secundario">Folio {cita.folio} · {hora(cita.hora)}</p>
        <p className="etiqueta-etapa">
          <IonIcon icon={etapa.icono} aria-hidden="true" />
          {etapa.texto}
        </p>
      </div>

      <h2>Recorrido</h2>
      {eventos.length === 0 ? (
        <Vacio texto="Sin movimientos todavía" icono={timeOutline} />
      ) : (
        <ol className="recorrido">
          {eventos.map((e, i) => {
            const d = describir(e)
            return (
              <li key={i}>
                <span className="recorrido-hora">{horaDeInstante(e.en)}</span>
                <IonIcon icon={d.icono} className={d.clase} aria-hidden="true" />
                <span>{d.texto}</span>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
