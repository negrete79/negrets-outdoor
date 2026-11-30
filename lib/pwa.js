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
