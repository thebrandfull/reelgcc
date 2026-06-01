import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { ensureSeeded } from './lib/repo'

// Restore a deep link that came through the GitHub Pages 404.html fallback.
// 404.html redirects to "<base>#redirect=/full/path"; rewrite history to it
// before the router mounts so the correct route renders on a hard refresh.
;(function restoreDeepLink() {
  const m = location.hash.match(/^#redirect=(.+)$/)
  if (m) {
    const target = decodeURIComponent(m[1])
    history.replaceState(null, '', target)
  }
})()

// Seed the local DB before first paint so the feed is alive immediately.
ensureSeeded().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <App />
      </BrowserRouter>
    </StrictMode>,
  )
})

// Register the service worker for installability + offline (production only).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* SW registration is a progressive enhancement; ignore failures */
    })
  })
}
