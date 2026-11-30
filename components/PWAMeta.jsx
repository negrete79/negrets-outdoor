'use client'
import { useEffect } from 'react'

const TEMA = '#0A1E3C'

/**
 * Transforma o site em um PWA instalável: registra o service worker e coloca no <head>
 * as tags que o celular precisa (manifest, cor do tema, ícone e nome no iOS).
 *
 * Basta incluir <PWAMeta /> uma vez — de preferência em app/layout.jsx.
 * Se a tag já existir no layout, ela não é duplicada.
 */
export default function PWAMeta() {
  useEffect(() => {
    const head = document.head

    const garantir = (tag, attrs) => {
      const existe = [...head.querySelectorAll(tag)].find((el) =>
        Object.entries(attrs).every(([k, v]) => el.getAttribute(k) === v)
      )
      if (existe) return
      const el = document.createElement(tag)
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v))
      head.appendChild(el)
    }

    garantir('link', { rel: 'manifest', href: '/manifest.webmanifest' })
    garantir('meta', { name: 'theme-color', content: TEMA })
    garantir('meta', { name: 'mobile-web-app-capable', content: 'yes' })
    garantir('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' })
    garantir('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' })
    garantir('meta', { name: 'apple-mobile-web-app-title', content: 'ConnectMedia' })
    garantir('link', { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' })

    // Service worker só em contexto seguro (https:// ou localhost)
    if ('serviceWorker' in navigator && window.isSecureContext) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Sem service worker o site segue funcionando; só perde o modo offline
      })
    }
  }, [])

  return null
}
