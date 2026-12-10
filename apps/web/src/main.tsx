import { createRoot } from 'react-dom/client'
import { App } from './app'
import '@fontsource-variable/inter'
import './estilos.css'

const contenedor = document.getElementById('root')
if (!contenedor) throw new Error('Falta el contenedor de la aplicación')
if (
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  (import.meta.env.VITE_USE_MOCKS === 'true' ||
    new URLSearchParams(window.location.search).has('mocks'))
) {
  try {
    const { worker } = await import('./mocks/browser')
    await worker.start({ onUnhandledRequest: 'bypass' })
  } catch (error) {
    // Hay navegadores (visores embebidos) que no permiten service workers: la app igual abre.
    console.error('No se pudieron activar los mocks de las APIs', error)
  }
}
createRoot(contenedor).render(<App />)
