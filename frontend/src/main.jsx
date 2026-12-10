import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './auth.jsx'

const BadgesPreview = import.meta.env.DEV ? lazy(() => import('./components/BadgesPreview.dev.jsx')) : null
const badgePreview = import.meta.env.DEV && /^#demo-badges(?:\?|$)/.test(window.location.hash)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {badgePreview ? <Suspense fallback={<p>Chargement...</p>}><BadgesPreview /></Suspense>
        : <AuthProvider><App /></AuthProvider>}
  </StrictMode>,
)
