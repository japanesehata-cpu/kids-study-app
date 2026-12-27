import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './lib/theme.css'
import './app/app.css'
import { App } from './app/App'
import { watchForUpdates } from './app/appUpdate'
import { initSound } from './lib/bgm'
import { lockPage } from './lib/lockPage'

lockPage()
initSound()
watchForUpdates()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
