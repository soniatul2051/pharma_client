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

// FR-19.6: PWA app-shell caching + offline tolerance (see public/sw.js).
// Registered post-load so it never competes with the initial page render.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Offline queueing (shared/lib/offlineQueue.ts) still works without the
      // service worker — this only affects whether the app shell itself loads offline.
    });
  });
}
