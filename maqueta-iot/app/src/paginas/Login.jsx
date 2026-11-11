// Login del personal (CA22): usa el login existente (o el falso en desarrollo). Solo Administrador y
// Asistente; los mensajes de error son el `message` de la API.
import { IonButton, IonContent, IonIcon, IonPage, IonSpinner } from '@ionic/react'
import { eyeOffOutline, eyeOutline } from 'ionicons/icons'
import { useRef, useState } from 'react'
import { guardarSesion } from '../datos/sesion'

export default function Login({ auth, alEntrar = () => {}, mostrarAyudaDemo = false }) {
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [verContrasena, setVerContrasena] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)
  const enCurso = useRef(false) // sin doble envío aunque el estado aún no se haya actualizado

  async function entrar(evento) {
    evento?.preventDefault()
    if (enCurso.current) return
    if (!correo.trim() || !contrasena) {
      setError('Escribe tu correo y tu contraseña.')
      return
    }
    enCurso.current = true
    setEnviando(true)
    setError(null)
    const r = await auth.iniciarSesion(correo.trim(), contrasena)
    if (r.ok) {
      await guardarSesion(r.valor)
      setContrasena('')
      alEntrar(r.valor)
    } else {
      setError(r.mensaje)
    }
    enCurso.current = false
    setEnviando(false)
  }

  return (
    <IonPage>
      <IonContent>
        <div className="login-cabecera">
          <img src="/logos/logo-melissa-blanco.png" alt="Melissa López N. Odontología Integral" />
        </div>
        <form className="login-formulario" onSubmit={entrar} noValidate>
          <h1>Acceso del personal</h1>
          <p className="texto-secundario">Maqueta del consultorio</p>
          <label className="campo">
            <span>Correo</span>
            <input type="email" autoComplete="username" value={correo} disabled={enviando}
              onChange={(e) => { setCorreo(e.target.value); setError(null) }} />
          </label>
          <label className="campo">
            <span>Contraseña</span>
            <span className="campo-con-boton">
              <input type={verContrasena ? 'text' : 'password'} autoComplete="current-password" value={contrasena}
                disabled={enviando} onChange={(e) => { setContrasena(e.target.value); setError(null) }} />
              <button type="button" className="boton-icono" onClick={() => setVerContrasena(!verContrasena)}
                aria-label={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                <IonIcon icon={verContrasena ? eyeOffOutline : eyeOutline} aria-hidden="true" />
              </button>
            </span>
          </label>
          <p className="mensaje-error" role="alert">{error}</p>
          <IonButton type="submit" expand="block" disabled={enviando} onClick={entrar}>
            {enviando ? <><IonSpinner name="crescent" aria-hidden="true" />&nbsp;Entrando…</> : 'Entrar'}
          </IonButton>
          {import.meta.env.DEV && mostrarAyudaDemo && (
            <p className="texto-secundario">Datos de prueba: admin@demo o asistente@demo · contraseña demo1234</p>
          )}
        </form>
      </IonContent>
    </IonPage>
  )
}
