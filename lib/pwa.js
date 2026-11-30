'use client'
import { useEffect, useState } from 'react'

// "instalado" quando o app foi aberto pelo ícone (sem barra de endereço)
const emStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true)

// iPhone/iPad não têm evento de instalação: só funciona por "Adicionar à Tela de Início"
const ehIOS = () => {
  if (typeof window === 'undefined') return false
  const ua = window.navigator.userAgent
  const iPadNovo = /Mac/i.test(ua) && navigator.maxTouchPoints > 1
  return /iphone|ipad|ipod/i.test(ua) || iPadNovo
}

const TEMA = '#0A1E3C'

let preparado = false

/**
 * Transforma o site em um PWA instalável: coloca no <head> o manifest, as cores
 * e os ícones, e registra o service worker. Roda uma vez só, mesmo que o
 * PWAMeta e o InstallButton chamem juntos (o guard "preparado" evita repetir).
 */
export function prepararPWA() {
  if (typeof window === 'undefined' || preparado) return
  preparado = true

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
}

/**
 * Testa, no navegador de quem está tentando instalar, tudo o que o Chrome exige
 * para oferecer a instalação. Devolve uma lista de verificações para mostrar
 * no painel ("Por que não instala?").
 */
export async function diagnosticarInstalacao() {
  if (typeof window === 'undefined') return []
  const itens = []

  const seguro = window.isSecureContext !== false
  itens.push({
    ok: seguro,
    rotulo: 'Endereço seguro (HTTPS)',
    detalhe: seguro
      ? 'O site está em HTTPS (ou localhost): pode instalar.'
      : 'Sem HTTPS o navegador não oferece instalação. Publique o site (Vercel, Netlify…) e abra pelo endereço https://.',
  })

  const jaInstalado = emStandalone()
  itens.push({
    ok: !jaInstalado,
    rotulo: 'Modo atual',
    detalhe: jaInstalado
      ? 'O app já está aberto como aplicativo instalado — nada mais a fazer.'
      : 'Aberto no navegador: ainda dá para instalar.',
  })

  let manifest = null
  try {
    const resposta = await fetch('/manifest.webmanifest', { cache: 'no-store' })
    if (resposta.ok) {
      manifest = await resposta.json()
      const completo = !!(manifest && manifest.name && manifest.start_url && Array.isArray(manifest.icons) && manifest.icons.length)
      itens.push({
        ok: completo,
        rotulo: 'Manifest',
        detalhe: completo
          ? `Manifest responde e está completo (${manifest.icons.length} ícone(s)).`
          : 'Manifest responde, mas está incompleto (faltam nome, start_url ou ícones).',
      })
    } else {
      itens.push({
        ok: false,
        rotulo: 'Manifest',
        detalhe: `/manifest.webmanifest respondeu HTTP ${resposta.status}. Provavelmente a pasta public/ não foi publicada junto com o projeto.`,
      })
    }
  } catch (erro) {
    itens.push({
      ok: false,
      rotulo: 'Manifest',
      detalhe: 'Não foi possível carregar /manifest.webmanifest. Confira se o arquivo public/manifest.webmanifest foi publicado no deploy.',
    })
  }

  // O primeiro ícone precisa carregar de verdade, senão o Chrome usa a "letra" cinza
  const srcIcone = manifest && Array.isArray(manifest.icons) && manifest.icons[0] && manifest.icons[0].src
  if (srcIcone) {
    try {
      const resposta = await fetch(srcIcone, { cache: 'no-store' })
      itens.push({
        ok: resposta.ok,
        rotulo: 'Ícones',
        detalhe: resposta.ok
          ? `Ícone ${srcIcone} carrega.`
          : `Ícone ${srcIcone} respondeu HTTP ${resposta.status}. Publique a pasta public/icons/ no deploy.`,
      })
    } catch (erro) {
      itens.push({ ok: false, rotulo: 'Ícones', detalhe: `Ícone ${srcIcone} não carregou.` })
    }
  }

  if ('serviceWorker' in navigator) {
    let registro = null
    try {
      registro = await navigator.serviceWorker.getRegistration()
    } catch (erro) { /* segue como não registrado */ }
    itens.push({
      ok: !!registro,
      rotulo: 'Service worker',
      detalhe: registro
        ? `Registrado${registro.active ? ' e ativo' : ' (ainda instalando)'} — escopo ${registro.scope}.`
        : 'Nenhum service worker registrado. Confira se public/sw.js foi publicado; recarregue a página e teste de novo em 5 segundos.',
    })
  } else {
    itens.push({ ok: false, rotulo: 'Service worker', detalhe: 'Este navegador não tem suporte a service worker (instalação impossível aqui).' })
  }

  return itens
}

/**
 * Controla a instalação do PWA.
 *
 * Retorna:
 *   podeInstalar – o navegador mostrou o pedido de instalação (ou é iPhone/iPad)
 *   instalado    – o app já está aberto como aplicativo
 *   ios          – iPhone/iPad (precisa de passo a passo manual)
 *   instalar     – abre o pedido de instalação; devolve 'accepted', 'dismissed' ou 'indisponivel'
 *   recusar      – fecha o pedido sem instalar
 */
export function useInstallPrompt() {
  const [deferido, setDeferido] = useState(null)
  const [instalado, setInstalado] = useState(false)
  const [ios, setIos] = useState(false)
  const [seguro, setSeguro] = useState(true)

  useEffect(() => {
    setInstalado(emStandalone())
    setIos(ehIOS())
    // Sem HTTPS (ou localhost) o navegador não registra o service worker nem oferece instalação
    setSeguro(window.isSecureContext !== false)

    const aoPoderInstalar = (e) => {
      // Sem o preventDefault o Chrome mostra a própria barra e não dá para abrir o pedido depois
      e.preventDefault()
      setDeferido(e)
    }
    const aoMudarDisplay = () => setInstalado(emStandalone())
    const aoInstalar = () => {
      setDeferido(null)
      setInstalado(emStandalone())
    }

    window.addEventListener('beforeinstallprompt', aoPoderInstalar)
    window.addEventListener('appinstalled', aoInstalar)
    try {
      // Safari antigo não tem addEventListener em MediaQueryList
      window.matchMedia('(display-mode: standalone)').addEventListener('change', aoMudarDisplay)
    } catch (erro) {
      /* opcional: só atualiza o estado "instalado" em navegadores recentes */
    }
    return () => {
      window.removeEventListener('beforeinstallprompt', aoPoderInstalar)
      window.removeEventListener('appinstalled', aoInstalar)
      try {
        window.matchMedia('(display-mode: standalone)').removeEventListener('change', aoMudarDisplay)
      } catch (erro) {
        /* idem */
      }
    }
  }, [])

  const instalar = async () => {
    if (!deferido) return 'indisponivel'
    deferido.prompt()
    const { outcome } = await deferido.userChoice
    setDeferido(null)
    if (outcome === 'accepted') setInstalado(emStandalone())
    return outcome // 'accepted' | 'dismissed'
  }

  return {
    podeInstalar: !!deferido || ios,
    instalado,
    ios,
    seguro,
    instalar,
    recusar: () => setDeferido(null),
  }
}
