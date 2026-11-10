// Inicio: saludo por rol, resumen del día y accesos (design.md). Muestra los conteos por etapa tal
// como vienen del repositorio (P17): no recalcula reglas de negocio.
import { calendarOutline, peopleOutline, qrCodeOutline } from 'ionicons/icons'
import { useCallback, useEffect, useState } from 'react'
import { Cargando, ErrorConReintento } from '../componentes/Estados'
import TarjetaAccion from '../componentes/TarjetaAccion'

function resumir(citas) {
  const contar = (etapa) => citas.filter((c) => c.etapa === etapa).length
  return {
    citas: citas.length - contar('cancelada'),
    enSala: contar('en_sala'),
    enConsulta: contar('en_consulta'),
    atendidas: contar('atendida'),
  }
}

export default function Inicio({ repo, usuario, alNavegar }) {
  const [estado, setEstado] = useState({ cargando: true, resumen: null, error: null })

  const cargar = useCallback(async () => {
    setEstado({ cargando: true, resumen: null, error: null })
    const r = await repo.citasHoy()
    setEstado(r.ok ? { cargando: false, resumen: resumir(r.valor), error: null } : { cargando: false, resumen: null, error: r.mensaje })
  }, [repo])

  useEffect(() => { cargar() }, [cargar])

  const { cargando, resumen, error } = estado
  return (
    <div className="pagina">
      <h1>Hola, {usuario.nombre}</h1>
      <p className="texto-secundario">{usuario.rol}</p>

      <h2>Resumen de hoy</h2>
      {cargando && <Cargando />}
      {error && <ErrorConReintento mensaje={error} alReintentar={cargar} />}
      {resumen && (
        <div className="cifras">
          <Cifra etiqueta="Citas de hoy" valor={resumen.citas} />
          <Cifra etiqueta="En sala" valor={resumen.enSala} />
          <Cifra etiqueta="En consulta" valor={resumen.enConsulta} />
          <Cifra etiqueta="Atendidas" valor={resumen.atendidas} />
        </div>
      )}

      <div className="lista-tarjetas">
        <TarjetaAccion titulo="Escanear QR" descripcion="Registrar la llegada de un paciente" icono={qrCodeOutline} alPulsar={() => alNavegar('/escanear')} />
        <TarjetaAccion titulo="Citas de hoy" descripcion="Ver quién falta, quién espera y quién ya pasó" icono={calendarOutline} alPulsar={() => alNavegar('/citas')} />
        <TarjetaAccion titulo="Sala" descripcion="Asientos, ventiladores y lista de espera" icono={peopleOutline} alPulsar={() => alNavegar('/sala')} />
      </div>
    </div>
  )
}

function Cifra({ etiqueta, valor }) {
  return (
    <div className="cifra" aria-label={`${etiqueta}: ${valor}`}>
      <strong>{valor}</strong>
      <span>{etiqueta}</span>
    </div>
  )
}
