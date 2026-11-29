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
    ? `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`
    : `https://wa.me/${numero}`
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
  return `https://api.qrserver.com/v1/create-qr-code/?size=800x800&margin=1&ecc=M&data=${encodeURIComponent(link)}`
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
      id: yt[1],
      embed: `https://www.youtube.com/embed/${yt[1]}?autoplay=1&mute=1&loop=1&playlist=${yt[1]}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&fs=0`,
    }
  }
  const drive = u.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)
  if (drive) {
    return {
      tipo: 'mp4',
      src: `https://drive.google.com/uc?export=download&id=${drive[1]}`,
    }
  }
  if (u.includes('drive.google.com') && u.includes('id=')) {
    try {
      const id = new URLSearchParams(u.split('?')[1]).get('id')
      if (id) {
        return {
          tipo: 'mp4',
          src: `https://drive.google.com/uc?export=download&id=${id}`,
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
  if (m) return `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`
  return url || ''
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
    instagram_url: 'https://instagram.com/negrets.celulares',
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
  const [horaAtual, setHoraAtual] = useState('')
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

  // Relógio discreto no topo para dar sensação de transmissão ao vivo
  useEffect(() => {
    const atualizarHora = () => {
      const agora = new Date()
      setHoraAtual(
        agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      )
    }
    atualizarHora()
    const t = setInterval(atualizarHora, 15000)
    return () => clearInterval(t)
  }, [])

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

  // Controle do Slider quando em modo propaganda ou sem vídeo
  const imagensSlider = useMemo(() => {
    const lista = Array.isArray(cfg.slider_imagens) ? cfg.slider_imagens.filter(Boolean) : []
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

  // Reset de estados na troca de vídeo
  useEffect(() => {
    setFalhou(false)
    setMostraPlay(false)
    setProgresso(0)
  }, [videoAtual?.id, indice])

  // Autoplay forçado para MP4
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

  // Pula automaticamente se der erro no carregamento
  useEffect(() => {
    if (!falhou) return
    const t = setTimeout(() => {
      setIndice((i) => i + 1)
      setFalhou(false)
    }, 2500)
    return () => clearTimeout(t)
  }, [falhou])

  // Barra de progresso e temporizador do vídeo atual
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
  const qrX = videoAtual?.qr_x ?? 83
  const qrY = videoAtual?.qr_y ?? 62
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
    @import url('https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;700;800;900&display=swap');
    * { box-sizing: border-box; user-select: none; }
    body { margin: 0; background: #000; overflow: hidden; }

    @keyframes fadeSlideUp {
      0% { opacity: 0; transform: translateY(28px) scale(0.98); filter: blur(4px); }
      100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
    }

    @keyframes fadeScaleIn {
      0% { opacity: 0; transform: scale(1.06); }
      100% { opacity: 1; transform: scale(1); }
    }

    @keyframes kenBurns {
      0% { transform: scale(1) translate(0, 0); }
      50% { transform: scale(1.08) translate(-1%, -1%); }
      100% { transform: scale(1) translate(0, 0); }
    }

    @keyframes pulseBadge {
      0%, 100% { transform: scale(1); box-shadow: 0 6px 20px rgba(255, 0, 0, 0.45); }
      50% { transform: scale(1.05); box-shadow: 0 8px 28px rgba(255, 0, 0, 0.75); }
    }

    @keyframes priceGlow {
      0%, 100% { filter: drop-shadow(0 4px 18px rgba(0, 0, 0, 0.85)); }
      50% { filter: drop-shadow(0 4px 26px rgba(255, 215, 0, 0.45)); }
    }

    @keyframes marquee {
      0% { transform: translateX(0%); }
      100% { transform: translateX(-50%); }
    }

    .tv {
      width: 100vw;
      height: 100vh;
