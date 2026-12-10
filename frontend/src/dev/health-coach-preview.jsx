import { createRoot } from 'react-dom/client'
import CoachHealthView from '../components/CoachHealthView.jsx'
import '../index.css'
const root = document.getElementById('root')
if (import.meta.env.DEV) createRoot(root).render(<main className="health-coach-preview"><p>Intégration coach · Développement uniquement · Données réelles autorisées du compte connecté</p><p><a href="/">Retour à l’application pour se connecter</a></p><CoachHealthView /></main>)
else root.textContent = 'Page indisponible.'
