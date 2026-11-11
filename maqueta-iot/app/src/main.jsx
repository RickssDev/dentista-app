// Arranque de la app: el contenedor elige datos de demostración (solo en desarrollo) o la API (T055).
import { setupIonicReact } from '@ionic/react'
import { createRoot } from 'react-dom/client'
import '@ionic/react/css/core.css'
import '@ionic/react/css/normalize.css'
import '@ionic/react/css/structure.css'
import '@ionic/react/css/typography.css'
import './estilos/tokens.css'
import './estilos/tema.css'
import App from './App'
import { crearContenedor } from './contenedor'

setupIonicReact({ mode: 'md' })

crearContenedor().then(({ repo, auth, mostrarAyudaDemo }) => {
  createRoot(document.getElementById('root')).render(<App repo={repo} auth={auth} mostrarAyudaDemo={mostrarAyudaDemo} />)
})
