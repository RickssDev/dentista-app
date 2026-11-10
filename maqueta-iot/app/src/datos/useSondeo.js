// Refresco periódico para Sala, Consultorio y Estado de la maqueta (CA11). Consulta al montar y cada
// `intervalo` ms, solo mientras la página está activa y la app visible; ante un fallo conserva los
// últimos datos y marca `desactualizada`.
import { useCallback, useEffect, useRef, useState } from 'react'

export function useSondeo(funcion, intervalo, activo = true) {
  const [estado, setEstado] = useState({ cargando: true, datos: null, error: null, desactualizada: false })
  const funcionActual = useRef(funcion)
  funcionActual.current = funcion

  const consultar = useCallback(async () => {
    const r = await funcionActual.current()
    setEstado((e) => (r.ok
      ? { cargando: false, datos: r.valor, error: null, desactualizada: false }
      : e.datos
        ? { ...e, cargando: false, desactualizada: true }
        : { cargando: false, datos: null, error: r.mensaje, desactualizada: false }))
  }, [])

  useEffect(() => {
    if (!activo) return undefined
    let temporizador = null
    let vivo = true
    const visible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden'
    const ciclo = async () => {
      if (!vivo) return
      if (visible()) await consultar()
      if (vivo) temporizador = setTimeout(ciclo, intervalo)
    }
    ciclo()
    return () => {
      vivo = false
      clearTimeout(temporizador)
    }
  }, [activo, intervalo, consultar])

  return { ...estado, refrescar: consultar }
}
