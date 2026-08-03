import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from '@/app/App.tsx'

// Apply the persisted theme before first paint to avoid a light flash.
try {
  if (JSON.parse(localStorage.getItem('pharmacore_theme') || '"light"') === 'dark') {
    document.documentElement.classList.add('dark');
  }
} catch { /* corrupt value — stay light */ }

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
