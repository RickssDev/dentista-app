// Arranque de la app. Fase 2: datos y login falsos (T055 pondrá aquí el contenedor que elige la API
// en producción).
import { setupIonicReact } from '@ionic/react'
import { createRoot } from 'react-dom/client'
import '@ionic/react/css/core.css'
import '@ionic/react/css/normalize.css'
import '@ionic/react/css/structure.css'
import '@ionic/react/css/typography.css'
import './estilos/tokens.css'
import './estilos/tema.css'
import App from './App'
import { crearAuthFalso } from './datos/authFalso'
import { crearRepositorioFalso } from './datos/repositorioFalso'

setupIonicReact({ mode: 'md' })

createRoot(document.getElementById('root')).render(
  <App repo={crearRepositorioFalso()} auth={crearAuthFalso()} mostrarAyudaDemo />,
)
