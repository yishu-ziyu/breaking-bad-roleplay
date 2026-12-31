import { createRoot } from 'react-dom/client'
import Game from './Game.tsx'
import './game.css'

createRoot(document.getElementById('crossroads')!).render(<Game />)
