'use client'
import { useEffect, useState, useRef, useCallback, useMemo } from 'react'
import { supabase } from '../../lib/supabase'

function soNumero(s) {
  return (s || '').replace(/\D/g, '')
}

function normalizaWhats(s, mensagem) {
  let n = soNumero(s)
  if (n.startsWith('55') && n.length === 13) n = n.slice(2)
  if (!n) n = '31982517147'
  const numero = n.length === 13 ? n : `55${n}`
  return mensagem
    ? `https://wa.me{numero}?text=${encodeURIComponent(mensagem)}`
    : `https://wa.me{numero}`
}

function formataWhats(s) {
  let n = soNumero(s)
  if (n.startsWith('55') && n.length === 13) n = n.slice(2)
  if (n.length === 11) return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`
  return s || ''
}

function normalizaInsta(s) {
  let u = (s || '').trim()
  if (!u) return ''
  if (!u.startsWith('http')) u = 'https://' + u.replace(/^\/+/, '')
  return u
}

function qrUrl(link) {
  if (!link) return ''
  return `https://qrserver.com{encodeURIComponent(link)}`
}

function linkDoQR(cfg, videoAtual) {
  if (cfg.qr_tipo === 'instagram' && cfg.instagram_url) {
    return normalizaInsta(cfg.instagram_url)
  }
  const whats = videoAtual?.whatsapp || cfg.whatsapp_loja || '31982517147'
  return normalizaWhats(whats, cfg.whatsapp_mensagem)
}

function tipoVideo(url) {
  const u = url || ''
  const yt = u.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  )
  if (yt) {
    return {
      tipo: 'youtube',
      id: yt,
      embed: `https://youtube.com{yt}?autoplay=1&mute=1&loop=1&playlist=${yt}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&fs=0`,
    }
  }
  const drive = u.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)
  if (drive) {
    return {
      tipo: 'mp4',
      src: `https://google.com{drive}`,
    }
  }
  if (u.includes('://google.com') && u.includes('id=')) {
    try {
      const id = new URLSearchParams(u.split('?')[1]).get('id')
      if (id) {
        return {
          tipo: 'mp4',
          src: `https://google.com{id}`,
        }
      }
    } catch (e) {}
  }
  if (u.match(/\.(mp4|webm|mov)(\?|$)/i)) return { tipo: 'mp4', src: u }
  if (u.startsWith('http')) return { tipo: 'mp4', src: u }
  return { tipo: 'nenhum' }
}

function thumb(url) {
  const m = (url || '').match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  )
  if (m) return `https://ytimg.com{m}/hqdefault.jpg`
  return url || ''
}

function IconeWhatsApp() {
  return (
    <svg viewBox="0 0 48 48" width="100%" height="100%">
      <rect width="48" height="48" rx="10" fill="#25D366" />
      <path
        fill="#FFF"
        d="M24 9.5c-8 0-14.5 6.4-14.5 14.3 0 2.5.7 5 1.9 7.2L9.3 38.5l7.8-2c2.1 1.1 4.5 1.7 6.9 1.7 8 0 14.5-6.4 14.5-14.3S32 9.5 24 9.5zm8.4 20.2c-.4 1-2.1 1.9-2.9 2-.8.1-1.7.2-2.8-.2-.7-.2-1.5-.5-2.6-1-4.5-1.9-7.4-6.5-7.6-6.8-.2-.3-1.8-2.4-1.8-4.6s1.1-3.2 1.5-3.7c.4-.4.9-.5 1.2-.5h.9c.3 0 .7-.1 1 .8.4.9 1.3 3.2 1.4 3.4.1.2.2.5 0 .8-.1.3-.2.5-.4.7-.2.2-.4.5-.6.7-.2.2-.4.4-.2.8.2.4 1 1.7 2.2 2.7 1.5 1.3 2.8 1.7 3.2 1.9.4.2.6.2.9-.1.2-.3 1-1.2 1.3-1.6.3-.4.5-.3.9-.2.4.1 2.4 1.1 2.8 1.3.4.2.7.3.8.5.1.2.1 1.1-.3 2.1z"
      />
    </svg>
  )
}

function IconeInstagram() {
  return (
    <svg viewBox="0 0 48 48" width="100%" height="100%">
      <defs>
        <radialGradient id="igGrad" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect width="48" height="48" rx="10" fill="url(#igGrad)" />
      <rect
        x="11"
        y="11"
        width="26"
        height="26"
        rx="7"
        fill="none"
        stroke="#FFF"
        strokeWidth="2.8"
      />
      <circle
        cx="24"
        cy="24"
        r="6.2"
        fill="none"
        stroke="#FFF"
        strokeWidth="2.8"
      />
      <circle cx="32.2" cy="15.8" r="1.7" fill="#FFF" />
    </svg>
  )
}

export default function Outdoor() {
  const [videos, setVideos] = useState([])
  const [cfg, setCfg] = useState({
    topo_texto: "NEGRET'S CELULARES • BLACK FRIDAY",
    cor_preco: '#FFD700',
    qr_tipo: 'whatsapp',
    ticker_texto: 'TROCA DE TELA R$ 99 • APPLE • SAMSUNG • MOTOROLA',
    mostrar_titulo: true,
    whatsapp_loja: '31982517147',
    whatsapp_mensagem: 'Olá! Vim pela TV',
    instagram_url: 'https://instagram.com',
    instagram_nome: '@negrets.celulares',
    fonte_titulo: "'Anton', sans-serif",
    fonte_texto: "'Inter', sans-serif",
    fonte_global: "'Anton', sans-serif",
    aplicar_fonte_tudo: true,
    cor_barra: '#FFD700',
    cor_letras_barra: '#000',
    propaganda_titulo: 'GRANDES OFERTAS',
    propaganda_subtitulo: "Só hoje na Negret's",
    usar_propaganda: false,
    propaganda_imagem_url: '',
    propaganda_letreiro: 'PROMOÇÃO IMPERDÍVEL',
    propaganda_whatsapp: '31982517147',
    slider_imagens: [],
    slider_intervalo: 4,
    mostrar_slider_quando_sem_video: true,
  })

  const [indice, setIndice] = useState(0)
  const [idxSlider, setIdxSlider] = useState(0)
  const [falhou, setFalhou] = useState(false)
  const [mostraPlay, setMostraPlay] = useState(false)
  const [progresso, setProgresso] = useState(0)
  const videoRef = useRef(null)

  const carregar = useCallback(async () => {
    try {
      const [{ data: v }, { data: c }] = await Promise.all([
        supabase.from('videos').select('*').order('ordem', { ascending: true }),
        supabase.from('config').select('*').eq('id', 1).single(),
      ])
      if (v) setVideos(v)
      if (c) setCfg((prev) => ({ ...prev, ...c }))
    } catch (err) {
      console.error('Erro ao sincronizar outdoor:', err)
    }
  }, [])

  useEffect(() => {
    carregar()
    const t = setInterval(carregar, 7000)
    return () => clearInterval(t)
  }, [carregar])

  const videosAtivos = useMemo(() => videos.filter((v) => v.ativo), [videos])
  const videoAtual = videosAtivos.length
    ? videosAtivos[indice % videosAtivos.length]
    : null
  const proximoVideo =
    videosAtivos.length > 1
      ? videosAtivos[(indice + 1) % videosAtivos.length]
      : null

  const usarPropaganda = cfg.usar_propaganda || !videoAtual
  const vInfo = useMemo(
    () => (videoAtual ? tipoVideo(videoAtual.video_url) : { tipo: 'nenhum' }),
    [videoAtual]
  )
  const proxInfo = useMemo(
    () => (proximoVideo ? tipoVideo(proximoVideo.video_url) : { tipo: 'nenhum' }),
    [proximoVideo]
  )

  const imagensSlider = useMemo(() => {
    const lista = Array.isArray(cfg.slider_imagens)
      ? cfg.slider_imagens.filter(Boolean)
      : []
    if (lista.length > 0) return lista
    if (cfg.propaganda_imagem_url) return [cfg.propaganda_imagem_url]
    return []
  }, [cfg.slider_imagens, cfg.propaganda_imagem_url])

  useEffect(() => {
    if (!usarPropaganda || imagensSlider.length <= 1) return
    const intervalo = Math.max(2, Number(cfg.slider_intervalo) || 4) * 1000
    const t = setInterval(() => {
      setIdxSlider((prev) => (prev + 1) % imagensSlider.length)
    }, intervalo)
    return () => clearInterval(t)
  }, [usarPropaganda, imagensSlider.length, cfg.slider_intervalo])

  useEffect(() => {
    setFalhou(false)
    setMostraPlay(false)
    setProgresso(0)
  }, [videoAtual?.id, indice])

  useEffect(() => {
    if (vInfo.tipo !== 'mp4' || usarPropaganda) return
    const v = videoRef.current
    if (!v) return
    v.muted = true
    v.setAttribute('muted', '')
    const p = v.play()
    if (p) {
      p.then(() => setMostraPlay(false)).catch(() => setMostraPlay(true))
    }
  }, [videoAtual?.id, indice, vInfo.tipo, usarPropaganda])

  useEffect(() => {
    if (!falhou) return
    const t = setTimeout(() => {
      setIndice((i) => i + 1)
      setFalhou(false)
    }, 2500)
    return () => clearTimeout(t)
  }, [falhou])

  useEffect(() => {
    if (!videoAtual || usarPropaganda) return
    const dur = (Number(videoAtual.duracao) || 30) * 1000
    const inicio = Date.now()
    const t = setInterval(() => {
      setProgresso(Math.min(100, ((Date.now() - inicio) / dur) * 100))
    }, 80)
    const fim = setTimeout(() => setIndice((i) => i + 1), dur)
    return () => {
      clearInterval(t)
      clearTimeout(fim)
    }
  }, [videoAtual?.id, indice, usarPropaganda])

  const destravar = () => {
    setMostraPlay(false)
    const v = videoRef.current
    if (v) {
      v.muted = true
      v.play().catch(() => {})
    }
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {})
    }
  }

  const fonteTudo = cfg.aplicar_fonte_tudo ? cfg.fonte_global : cfg.fonte_titulo
  const fonteTexto = cfg.aplicar_fonte_tudo ? cfg.fonte_global : cfg.fonte_texto
  const selosAtual = videoAtual
    ? (videoAtual.selo || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : []

  const linkQR = linkDoQR(cfg, videoAtual)
  const isInsta = cfg.qr_tipo === 'instagram'
  const whatsExibicao = formataWhats(
    usarPropaganda
      ? cfg.propaganda_whatsapp || cfg.whatsapp_loja
      : videoAtual?.whatsapp || cfg.whatsapp_loja
  )
  const textoLetreiro = usarPropaganda
    ? cfg.propaganda_letreiro || cfg.ticker_texto
    : cfg.ticker_texto

  const css = `
    @import url('https://googleapis.com');
    * { box-sizing: border-box; user-select: none; }
    body { margin: 0; background: #0b1324; overflow: hidden; }

    @keyframes fadeSlideUp {
      0% { opacity: 0; transform: translateY(22px); }
      100% { opacity: 1; transform: translateY(0); }
    }

