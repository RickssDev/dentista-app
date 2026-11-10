// Citas de hoy con filtro por etapa (CA25). La lista se muestra en el orden que da el repositorio
// (P17); de cada paciente solo nombre + inicial, folio y hora (CA18).
import { IonChip, IonFab, IonFabButton, IonIcon } from '@ionic/react'
import { qrCodeOutline } from 'ionicons/icons'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Cargando, ErrorConReintento, Vacio } from '../componentes/Estados'
import { ETAPAS } from '../datos/constantes'
import { hora } from '../util/formato'
import { textoEtapa } from '../util/textos'

export default function CitasHoy({ repo, alAbrirCita, alEscanear }) {
  const [filtro, setFiltro] = useState(null)
  const [estado, setEstado] = useState({ cargando: true, citas: [], error: null })
  const ultima = useRef(0) // solo cuenta la última petición si se cambia de filtro rápido

  const cargar = useCallback(async () => {
    const id = ++ultima.current
    setEstado((e) => ({ ...e, cargando: true, error: null }))
    const r = await repo.citasHoy(filtro)
    if (id !== ultima.current) return
    setEstado(r.ok ? { cargando: false, citas: r.valor, error: null } : { cargando: false, citas: [], error: r.mensaje })
  }, [repo, filtro])

  useEffect(() => { cargar() }, [cargar])

  const { cargando, citas, error } = estado
  return (
    <div className="pagina">
      <div className="filtros" role="group" aria-label="Filtrar por etapa">
        {[null, ...ETAPAS].map((etapa) => (
          <IonChip key={etapa ?? 'todas'} className={filtro === etapa ? 'seleccionado' : ''} aria-pressed={filtro === etapa}
            onClick={() => setFiltro(etapa)}>
            {etapa && <IonIcon icon={textoEtapa(etapa).icono} aria-hidden="true" />}
            <span>{etapa ? textoEtapa(etapa).texto : 'Todas'}</span>
          </IonChip>
        ))}
      </div>

      {cargando && citas.length === 0 && <Cargando />}
      {error && <ErrorConReintento mensaje={error} alReintentar={cargar} />}
      {!cargando && !error && citas.length === 0 && (
        <Vacio texto={filtro ? 'No hay citas en esta etapa' : 'No hay citas para hoy'} />
      )}

      <ul className="lista-citas">
        {citas.map((c) => {
          const etapa = textoEtapa(c.etapa)
          return (
            <li key={c.idCita}>
              <button type="button" className="fila-cita" onClick={() => alAbrirCita(c.idCita)}>
                <span className="fila-cita-hora">{hora(c.hora)}</span>
                <span className="fila-cita-paciente">
                  <strong>{c.paciente}</strong>
                  <span className="texto-secundario">Folio {c.folio}</span>
                </span>
                <span className="fila-cita-etapa">
                  <IonIcon icon={etapa.icono} aria-hidden="true" />
                  {etapa.texto}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <IonFab slot="fixed" vertical="bottom" horizontal="end">
        <IonFabButton onClick={alEscanear} aria-label="Escanear QR">
          <IonIcon icon={qrCodeOutline} aria-hidden="true" />
        </IonFabButton>
      </IonFab>
    </div>
  )
}
