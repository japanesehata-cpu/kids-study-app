import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './shared/theme.css'
import './shell/shell.css'
import { initSound } from './shared/bgm'
import { lockPage } from './shared/lockPage'
import { App } from './shell/App'
import { watchForUpdates } from './shell/appUpdate'

lockPage()
initSound()
watchForUpdates()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
