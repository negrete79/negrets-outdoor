'use client'
import { useEffect } from 'react'
import { prepararPWA } from '../lib/pwa'

/**
 * Transforma o site em um PWA instalável: registra o service worker e coloca no <head>
 * as tags que o celular precisa (manifest, cor do tema, ícone e nome no iOS).
 *
 * Inclua <PWAMeta /> uma vez no app/layout.jsx (já vem assim no pacote).
 * Se o seu projeto já tem um layout próprio, basta acrescentar <PWAMeta /> dentro do <body>.
 * A preparação é única: chamar em vários lugares não duplica nada.
 */
export default function PWAMeta() {
  useEffect(() => {
    prepararPWA()
  }, [])

  return null
}
