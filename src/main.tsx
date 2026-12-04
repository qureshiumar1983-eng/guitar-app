import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './design/global.css'
import './design/components.css'
import { App } from './app/App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
