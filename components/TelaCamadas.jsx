'use client'
import { useEffect, useState, useRef, useMemo } from 'react'

/* =====================================================================
   TelaCamadas – o modo "mídia indoor" da ConnectMedia
   A TV deixa de ter um layout fixo e passa a mostrar CAMADAS: blocos
   posicionados na tela (x, y, largura e altura em % da tela), um sobre
   o outro pela ordem. Cada camada tem um tipo:
     anuncios | video | imagem | texto | letreiro | clima | relogio | qr | site
   A lista vem da tabela "camadas" do Supabase, e o clima usa a API
   aberta do Open-Meteo (não precisa de chave nem cadastro).
   ===================================================================== */

const REGEX_YT = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
const REGEX_HEXA = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

// Número vindo do banco: null, vazio ou texto inválido caem no padrão
function numero(v, padrao) {
  if (v == null || v === '') return padrao
  const n = Number(v)
  return Number.isFinite(n) ? n : padrao
}
const limita = (n, min, max) => Math.min(max, Math.max(min, n))
function cor(v, padrao) { return REGEX_HEXA.test(v || '') ? v : padrao }
const fonte = (nome, padrao) => `"${(nome || padrao).replace(/["\\]/g, '')}", Impact, sans-serif`

function ytId(url) {
  const m = (url || '').match(REGEX_YT)
  return m ? m[1] : ''
}

// Descobre o formato do vídeo: YouTube, Google Drive ou arquivo MP4 direto
function tipoVideo(url) {
  const u = url || ''
  const yt = u.match(REGEX_YT)
  if (yt) {
    return {
      tipo: 'youtube',
      id: yt[1],
      embed: `https://www.youtube.com/embed/${yt[1]}?autoplay=1&mute=1&loop=1&playlist=${yt[1]}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&fs=0&iv_load_policy=3&disablekb=1`,
    }
  }
  const drive = u.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)
  if (drive) return { tipo: 'mp4', src: `https://drive.google.com/uc?export=download&id=${drive[1]}` }
  if (u.match(/\.(mp4|webm|mov)(\?|$)/i) || u.startsWith('http')) return { tipo: 'mp4', src: u }
  return { tipo: 'nenhum' }
}

function normalizaWhats(s, mensagem) {
  let n = (s || '').replace(/\D/g, '')
  if (n.startsWith('55') && n.length === 13) n = n.slice(2)
  const num2 = n.length === 13 ? n : `55${n}`
  return mensagem ? `https://wa.me/${num2}?text=${encodeURIComponent(mensagem)}` : `https://wa.me/${num2}`
}

function qrUrl(link, escura, clara) {
  if (!link) return ''
  return `https://api.qrserver.com/v1/create-qr-code/?size=800x800&margin=1&ecc=H&color=${cor(escura, '#000000').slice(1)}&bgcolor=${cor(clara, '#FFFFFF').slice(1)}&data=${encodeURIComponent(link)}`
}

function IconeWhatsApp() {
  return (
    <svg viewBox="0 0 48 48" width="100%" height="100%">
      <rect width="48" height="48" rx="10" fill="#25D366" />
      <path fill="#FFF" d="M24 9.5c-8 0-14.5 6.4-14.5 14.3 0 2.5.7 5 1.9 7.2L9.3 38.5l7.8-2c2.1 1.1 4.5 1.7 6.9 1.7 8 0 14.5-6.4 14.5-14.3S32 9.5 24 9.5zm8.4 20.2c-.4 1-2.1 1.9-2.9 2-.8.1-1.7.2-2.8-.2-.7-.2-1.5-.5-2.6-1-4.5-1.9-7.4-6.5-7.6-6.8-.2-.3-1.8-2.4-1.8-4.6s1.1-3.2 1.5-3.7c.4-.4.9-.5 1.2-.5h.9c.3 0 .7-.1 1 .8.4.9 1.3 3.2 1.4 3.4.1.2.2.5 0 .8-.1.3-.2.5-.4.7-.2.2-.4.5-.6.7-.2.2-.4.4-.2.8.2.4 1 1.7 2.2 2.7 1.5 1.3 2.8 1.7 3.2 1.9.4.2.6.2.9-.1.2-.3 1-1.2 1.3-1.6.3-.4.5-.3.9-.2.4.1 2.4 1.1 2.8 1.3.4.2.7.3.8.5.1.2.1 1.1-.3 2.1z" />
    </svg>
  )
}
function IconeInstagram() {
  return (
    <svg viewBox="0 0 48 48" width="100%" height="100%">
      <defs>
        <radialGradient id="igGradCam" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect width="48" height="48" rx="10" fill="url(#igGradCam)" />
      <rect x="11" y="11" width="26" height="26" rx="7" fill="none" stroke="#FFF" strokeWidth="2.8" />
      <circle cx="24" cy="24" r="6.2" fill="none" stroke="#FFF" strokeWidth="2.8" />
      <circle cx="32.2" cy="15.8" r="1.7" fill="#FFF" />
    </svg>
  )
}
function IconeLink() {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%">
      <rect width="24" height="24" rx="5" fill="#DCE3EA" />
      <path fill="none" stroke="#2A3440" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path fill="none" stroke="#2A3440" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  )
}
function IconeDoQR(tipo) {
  if (tipo === 'instagram') return <IconeInstagram />
  if (tipo === 'link') return <IconeLink />
  return <IconeWhatsApp />
}

// Códigos do tempo (padrão WMO, usado pelo Open-Meteo) -> texto em português + ícone
const CLIMA_WMO = {
  0: ['Céu limpo', '☀️'], 1: ['Predomínio de sol', '🌤️'], 2: ['Parcialmente nublado', '⛅'], 3: ['Nublado', '☁️'],
  45: ['Neblina', '🌫️'], 48: ['Neblina com geada', '🌫️'],
  51: ['Garoa leve', '🌦️'], 53: ['Garoa', '🌦️'], 55: ['Garoa forte', '🌧️'],
  56: ['Garoa congelante', '🌧️'], 57: ['Garoa congelante', '🌧️'],
  61: ['Chuva leve', '🌦️'], 63: ['Chuva', '🌧️'], 65: ['Chuva forte', '🌧️'],
  66: ['Chuva congelante', '🌧️'], 67: ['Chuva congelante', '🌧️'],
  71: ['Neve leve', '🌨️'], 73: ['Neve', '❄️'], 75: ['Neve forte', '❄️'], 77: ['Granizo fino', '🌨️'],
  80: ['Pancadas leves', '🌦️'], 81: ['Pancadas de chuva', '🌧️'], 82: ['Pancadas fortes', '⛈️'],
  85: ['Pancadas de neve', '🌨️'], 86: ['Pancadas de neve', '❄️'],
  95: ['Tempestade', '⛈️'], 96: ['Tempestade com granizo', '⛈️'], 99: ['Tempestade com granizo', '⛈️'],
}
const climaInfo = (code) => CLIMA_WMO[code] || ['Tempo instável', '🌡️']
const DIAS_SEMANA = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB']
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

const CSS_CAMADAS = `
@keyframes cam-marq{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes cam-marq-rev{from{transform:translateX(-50%)}to{transform:translateX(0)}}
.cam-raiz{position:absolute;inset:0;overflow:hidden;background:#000}
.cam-aviso{display:flex;align-items:center;justify-content:center;width:100%;height:100%;color:#fff;background:rgba(20,24,34,.85);font:600 14px/1.4 Inter,sans-serif;text-align:center;padding:10px}
.cam-video video{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
.cam-video video::-webkit-media-controls{display:none!important}
.cam-video iframe{width:100%;height:100%;border:0;pointer-events:none}
.cam-img{width:100%;height:100%;display:block}
.cam-marq-janela{width:100%;height:100%;overflow:hidden;display:flex;align-items:center}
.cam-marq-track{display:flex;white-space:nowrap;will-change:transform;animation:var(--cam-anim) var(--cam-vel) linear infinite}
.cam-marq-track span{font-weight:800;white-space:nowrap;padding-right:24px}
.cam-clima{display:flex;flex-direction:column;justify-content:center;width:100%;height:100%;text-shadow:0 1px 8px rgba(0,0,0,.45)}
.cam-clima-atual{display:flex;align-items:center;gap:.35em}
.cam-clima-icone{line-height:1}
.cam-clima-dias{display:flex;justify-content:space-around;gap:.3em}
.cam-clima-dia{display:flex;flex-direction:column;align-items:center;gap:.15em;min-width:0}
.cam-qr{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:100%}
.cam-qr-caixa{position:relative;background:#fff;padding:4%;border-radius:8%;line-height:0;box-shadow:0 4px 24px rgba(0,0,0,.5);max-width:100%;max-height:100%}
.cam-qr-caixa img{display:block;width:100%;height:100%;object-fit:contain;border-radius:4%}
.cam-qr-icone{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:26%;aspect-ratio:1;background:#fff;border-radius:14%;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 6px rgba(0,0,0,.3)}
.cam-qr-icone svg{width:82%;height:82%}
`

/* ---------- camadas: cada tipo ---------- */

// Aviso pequeno dentro da camada quando falta configuração
function AvisoCamada({ children }) {
  return <div className="cam-aviso">{children}</div>
}

function CamadaTexto({ t }) {
  return (
    <div
      style={{
        width: '100%', height: '100%', color: cor(t.cor, '#FFFFFF'),
        fontFamily: fonte(t.fonte, 'Inter'), fontSize: `${numero(t.tamanho, 28)}px`,
        fontWeight: t.negrito === false ? 500 : 900,
        textAlign: ['esquerda', 'centro', 'direita'].includes(t.alinhamento) ? t.alinhamento : 'esquerda',
        whiteSpace: 'pre-wrap', wordBreak: 'break-word', overflow: 'hidden',
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        textShadow: '0 1px 8px rgba(0,0,0,.35)',
      }}
    >
      {t.texto || ''}
    </div>
  )
}

// Faixa com texto rolando, como o letreiro do layout clássico
function CamadaLetreiro({ t }) {
  const ref = useRef(null)
  const [copias, setCopias] = useState(10)
  const texto = (t.texto || '').trim()
  const tam = numero(t.tamanho, 26)

  useEffect(() => {
    const medir = () => {
      const w = ref.current?.clientWidth || 1280
      const larguraTexto = texto.length * tam * 0.62 + 80
      setCopias(limita(Math.ceil((w * 1.1) / larguraTexto), 2, 40))
    }
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [texto, tam])

  if (!texto) return null
  const trecho = `${texto}   •   `
  const vel = limita(numero(t.velocidade, 18), 5, 60)
  return (
    <div
      ref={ref}
      style={{
        width: '100%', height: '100%', background: cor(t.fundo, 'transparent') === 'transparent' ? 'transparent' : t.fundo,
        display: 'flex', alignItems: 'center', overflow: 'hidden',
      }}
    >
      <div className="cam-marq-janela">
        <div
          className="cam-marq-track"
          style={{
            '--cam-anim': t.direcao === 'direita' ? 'cam-marq-rev' : 'cam-marq',
            '--cam-vel': `${vel}s`,
            fontFamily: fonte(t.fonte, 'Inter'),
          }}
        >
          <span style={{ color: cor(t.cor, '#FFFFFF'), fontSize: `${tam}px` }}>{Array(copias).fill(trecho).join('')}</span>
          <span style={{ color: cor(t.cor, '#FFFFFF'), fontSize: `${tam}px` }}>{Array(copias).fill(trecho).join('')}</span>
        </div>
      </div>
    </div>
  )
}

// Imagem única ou várias passando (slider)
function CamadaImagem({ t }) {
  const lista = useMemo(() => (Array.isArray(t.imagens) ? t.imagens.filter(Boolean) : []), [t.imagens])
  const [idx, setIdx] = useState(0)
  const ajuste = t.ajuste === 'conter' ? 'contain' : 'cover'

  useEffect(() => {
    if (lista.length <= 1) return
    const intervalo = Math.max(2, numero(t.intervalo, 6)) * 1000
    const timer = setInterval(() => setIdx((i) => (i + 1) % lista.length), intervalo)
    return () => clearInterval(timer)
  }, [lista.length, t.intervalo])

  if (!lista.length) return <AvisoCamada>Adicione uma imagem na camada "{t.nome || 'Imagens'}" no painel</AvisoCamada>
  return <img className="cam-img" src={lista[idx % lista.length]} alt="" style={{ objectFit: ajuste }} />
}

// Um vídeo só, repetindo para sempre (MP4, Drive ou YouTube)
function CamadaVideo({ t }) {
  const info = useMemo(() => tipoVideo(t.video_url), [t.video_url])
  if (info.tipo === 'nenhum') return <AvisoCamada>Configure o vídeo desta camada no painel</AvisoCamada>
  if (info.tipo === 'youtube') {
    return (
      <div className="cam-video" style={{ width: '100%', height: '100%' }}>
        <iframe key={info.id} src={info.embed} allow="autoplay; encrypted-media" title="video" />
      </div>
    )
  }
  return (
    <div className="cam-video" style={{ width: '100%', height: '100%' }}>
      <video key={info.src} src={info.src} autoPlay muted loop playsInline preload="auto" disablePictureInPicture controlsList="nodownload nofullscreen noplaybackrate" />
    </div>
  )
}

// Passa a lista de anúncios da TV (tabela "videos"), com título e preços por cima,
// igual à barra lateral do layout clássico — mas agora dentro de um retângulo
function CamadaAnuncios({ t, videos, destaque }) {
  const lista = useMemo(() => (Array.isArray(videos) ? videos.filter((v) => v.ativo !== false && v.video_url) : []), [videos])
  const [idx, setIdx] = useState(0)
  const [falhou, setFalhou] = useState(false)
  const duracao = Math.max(5, numero(t.duracao, 20)) * 1000

  useEffect(() => {
    if (lista.length <= 1) return
    const timer = setInterval(() => { setFalhou(false); setIdx((i) => (i + 1) % lista.length) }, duracao)
    return () => clearInterval(timer)
  }, [lista.length, duracao])

  if (!lista.length) return <AvisoCamada>Adicione anúncios na seção 1 do painel</AvisoCamada>
  const v = lista[idx % lista.length]
  const info = tipoVideo(v.video_url)
  const selos = (v.selo || '').split(',').map((s) => s.trim()).filter(Boolean)
  const mostrarInfo = t.mostrar_info !== false

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: '#000' }}>
      {info.tipo === 'youtube' && (
        <div className="cam-video" style={{ position: 'absolute', inset: 0 }}>
          <iframe key={`${v.id}-${idx}`} src={info.embed} allow="autoplay; encrypted-media" title="anuncio" />
        </div>
      )}
      {info.tipo === 'mp4' && !falhou && (
        <div className="cam-video" style={{ position: 'absolute', inset: 0 }}>
          <video
            key={`${v.id}-${idx}`}
            src={info.src}
            autoPlay muted playsInline preload="auto"
            disablePictureInPicture controlsList="nodownload nofullscreen noplaybackrate"
            onEnded={() => { setFalhou(false); setIdx((i) => (i + 1) % lista.length) }}
            onError={() => setFalhou(true)}
          />
        </div>
      )}
      {(falhou || info.tipo === 'nenhum') && (
        <img className="cam-img" style={{ position: 'absolute', inset: 0, objectFit: 'cover' }} src={v.video_url ? `https://i.ytimg.com/vi/${ytId(v.video_url)}/mqdefault.jpg` : ''} alt="" />
      )}
      {selos.length > 0 && (
        <div style={{ position: 'absolute', top: '4%', right: '3%', display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {selos.map((s, i) => (
            <span key={i} style={{ background: '#FF0000', color: '#fff', fontWeight: 900, fontSize: 'clamp(10px,1.1vw,16px)', padding: '4px 10px', borderRadius: 999, letterSpacing: '.3px' }}>{s}</span>
          ))}
        </div>
      )}
      {mostrarInfo && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '2.5% 4%', background: 'linear-gradient(transparent, rgba(0,0,0,.72) 45%)' }}>
          {t.mostrar_titulo !== false && <div style={{ color: '#fff', fontWeight: 900, fontFamily: fonte(t.fonte, 'Anton'), fontSize: `${numero(t.tamanho_titulo, 34)}px`, lineHeight: 1, textTransform: 'uppercase' }}>{v.titulo}</div>}
          <div style={{ display: 'flex', gap: '3%', alignItems: 'baseline', marginTop: '2%' }}>
            {v.preco_antigo && <span style={{ color: '#fff', opacity: .85, textDecoration: 'line-through', fontSize: `${numero(t.tamanho_preco, 34) * 0.35}px` }}>{v.preco_antigo}</span>}
            {v.preco_novo && <span style={{ color: destaque, fontWeight: 900, fontFamily: fonte(t.fonte, 'Anton'), fontSize: `${numero(t.tamanho_preco, 34)}px`, lineHeight: .9 }}>{v.preco_novo}</span>}
          </div>
          {v.pagamento && <span style={{ display: 'inline-block', marginTop: '2%', background: destaque, color: '#0A1E3C', fontWeight: 800, fontSize: `${numero(t.tamanho_preco, 34) * 0.28}px`, padding: '3px 12px', borderRadius: 999 }}>{v.pagamento}</span>}
        </div>
      )}
    </div>
  )
}

// QR Code: WhatsApp, Instagram ou qualquer link
function CamadaQR({ t }) {
  const link = t.tipo === 'instagram' ? (t.instagram || '') : t.tipo === 'link' ? (t.link || '') : normalizaWhats(t.whatsapp, t.mensagem)
  if (!link) return <AvisoCamada>Configure o link do QR Code no painel</AvisoCamada>
  const label = String(t.label || '').trim()
  return (
    <div className="cam-qr">
      <div className="cam-qr-caixa" style={{ width: '100%', height: label ? '82%' : '100%' }}>
        <img src={qrUrl(link, t.cor, t.fundo_qr || '#FFFFFF')} alt="QR Code" />
        <span className="cam-qr-icone">{IconeDoQR(t.tipo)}</span>
      </div>
      {label && <div style={{ color: cor(t.cor_label, '#FFFFFF'), fontWeight: 800, fontSize: `${numero(t.tamanho_label, 16)}px`, textAlign: 'center', marginTop: 4, fontFamily: fonte(t.fonte, 'Inter') }}>{label}</div>}
    </div>
  )
}

// Clima ao vivo: Open-Meteo, sem chave de API, atualiza a cada 15 minutos
function CamadaClima({ t }) {
  const [dados, setDados] = useState(null)
  const lat = (t.lat || '').trim()
  const lon = (t.lon || '').trim()

  useEffect(() => {
    if (!lat || !lon) return undefined
    let vivo = true
    const buscar = async () => {
      try {
        const dias = limita(numero(t.dias, 5), 1, 7)
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,apparent_temperature,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=${dias}`
        const r = await fetch(url)
        const j = await r.json()
        if (vivo && j && j.current && j.daily) setDados(j)
      } catch (e) {
        /* sem internet agora: continua mostrando a última leitura */
      }
    }
    buscar()
    const timer = setInterval(buscar, 15 * 60 * 1000)
    return () => { vivo = false; clearInterval(timer) }
  }, [lat, lon, t.dias])

  const estiloTexto = { color: cor(t.cor, '#FFFFFF'), fontFamily: fonte(t.fonte, 'Inter') }
  if (!lat || !lon) return <AvisoCamada>Escolha a cidade da previsão no painel (camada de clima)</AvisoCamada>
  if (!dados) return null

  const atual = dados.current
  const [desc, icone] = climaInfo(atual.weather_code)
  const tamBase = numero(t.tamanho, 30)
  const sensacao = t.mostrar_sensacao !== false && numero(atual.apparent_temperature, null)
  const dias = limita(numero(t.dias, 5), 1, 7)
  const listaDias = []
  for (let i = 1; i < dias && i < dados.daily.time.length; i += 1) {
    const d = new Date(`${dados.daily.time[i]}T12:00:00`)
    listaDias.push({
      nome: DIAS_SEMANA[d.getDay()],
      icone: climaInfo(dados.daily.weather_code[i])[1],
      max: Math.round(dados.daily.temperature_2m_max[i]),
      min: Math.round(dados.daily.temperature_2m_min[i]),
    })
  }

  return (
    <div className="cam-clima" style={{ ...estiloTexto, fontSize: `${tamBase}px` }}>
      <div className="cam-clima-atual">
        <span className="cam-clima-icone" style={{ fontSize: '2.6em' }}>{icone}</span>
        <span style={{ fontSize: '2.8em', fontWeight: 900, lineHeight: 1 }}>{Math.round(atual.temperature_2m)}°</span>
        <span style={{ fontSize: '1em', lineHeight: 1.25 }}>
          {desc}
          {t.mostrar_cidade !== false && (t.cidade || '') && <div style={{ opacity: .8, fontSize: '.75em' }}>{t.cidade}</div>}
          {sensacao != null && <div style={{ opacity: .8, fontSize: '.75em' }}>Sensação {sensacao}°</div>}
        </span>
      </div>
      {listaDias.length > 0 && (
        <div className="cam-clima-dias" style={{ marginTop: '.3em' }}>
          {listaDias.map((d, i) => (
            <div key={`${d.nome}-${i}`} className="cam-clima-dia">
              <span style={{ fontSize: '.7em', fontWeight: 800, opacity: .85 }}>{d.nome}</span>
              <span style={{ fontSize: '1.4em', lineHeight: 1.1 }}>{d.icone}</span>
              <span style={{ fontSize: '.75em', fontWeight: 800 }}>{d.max}° <span style={{ opacity: .6 }}>{d.min}°</span></span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Relógio com a data por extenso
function CamadaRelogio({ t }) {
  const [agora, setAgora] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setAgora(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  const hora = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: t.formato24 === false })
  const mostrarData = t.mostrar_data !== false
  const data = mostrarData
    ? `${DIAS_SEMANA[agora.getDay()]}, ${agora.getDate()} de ${MESES[agora.getMonth()]}`
    : ''
  return (
    <div
      style={{
        width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: t.alinhamento === 'esquerda' ? 'flex-start' : t.alinhamento === 'direita' ? 'flex-end' : 'center', justifyContent: 'center',
        color: cor(t.cor, '#FFFFFF'), fontFamily: fonte(t.fonte, 'Inter'), textShadow: '0 1px 8px rgba(0,0,0,.4)', lineHeight: 1,
      }}
    >
      <span style={{ fontSize: `${numero(t.tamanho, 44)}px`, fontWeight: 900 }}>{hora}</span>
      {mostrarData && <span style={{ fontSize: `${Math.max(10, numero(t.tamanho, 44) * 0.28)}px`, fontWeight: 700, opacity: .85, marginTop: 4 }}>{data}</span>}
    </div>
  )
}

// Site dentro da camada (nem todo site deixa ser incorporado)
function CamadaSite({ t }) {
  if (!t.url) return <AvisoCamada>Configure o endereço do site no painel</AvisoCamada>
  return <iframe src={t.url} title="site" style={{ width: '100%', height: '100%', border: 0 }} />
}

const ROTULOS_TIPO = {
  anuncios: 'Anúncios', video: 'Vídeo', imagem: 'Imagens', texto: 'Texto',
  letreiro: 'Letreiro', clima: 'Clima', relogio: 'Relógio', qr: 'QR Code', site: 'Site',
}

function Camada({ c, videos, destaque }) {
  const t = { ...(c.conteudo || {}), nome: c.nome, tipo: c.tipo }
  const estilo = {
    position: 'absolute',
    left: `${limita(numero(c.x, 0), -50, 100)}%`,
    top: `${limita(numero(c.y, 0), -50, 100)}%`,
    width: `${limita(numero(c.largura, 100), 1, 200)}%`,
    height: `${limita(numero(c.altura, 100), 1, 200)}%`,
    zIndex: limita(numero(c.ordem, 0), 0, 9999) + 10,
    borderRadius: `${numero(c.raio, 0)}px`,
    padding: `${numero(c.espacamento, 0)}px`,
    overflow: 'hidden',
    opacity: limita(numero(c.opacidade, 100), 0, 100) / 100,
    background: c.fundo && c.fundo !== 'transparente' ? c.fundo : 'transparent',
  }
  let corpo = null
  switch (c.tipo) {
    case 'texto': corpo = <CamadaTexto t={t} />; break
    case 'letreiro': corpo = <CamadaLetreiro t={t} />; break
    case 'imagem': corpo = <CamadaImagem t={t} />; break
    case 'video': corpo = <CamadaVideo t={t} />; break
    case 'anuncios': corpo = <CamadaAnuncios t={t} videos={videos} destaque={destaque} />; break
    case 'qr': corpo = <CamadaQR t={t} />; break
    case 'clima': corpo = <CamadaClima t={t} />; break
    case 'relogio': corpo = <CamadaRelogio t={t} />; break
    case 'site': corpo = <CamadaSite t={t} />; break
    default: corpo = null
  }
  return <div style={estilo}>{corpo}</div>
}

// A tela inteira de camadas: fundo geral + todas as camadas ativas, na ordem
export default function TelaCamadas({ camadas, videos, cfg }) {
  const lista = useMemo(
    () => (Array.isArray(camadas) ? camadas.filter((c) => c && c.ativo !== false) : []),
    [camadas],
  )
  const destaque = cor(cfg?.cor_preco, '#FFC98A')
  const corFundo = cfg?.modo_camadas_fundo && REGEX_HEXA.test(cfg.modo_camadas_fundo) ? cfg.modo_camadas_fundo : '#000000'

  return (
    <>
      <style>{CSS_CAMADAS}</style>
      <div className="cam-raiz" style={{ background: corFundo }}>
        {lista.length === 0 && (
          <AvisoCamada>
            Modo camadas ligado, mas nenhuma camada está ativa.<br />Crie camadas na seção 10 do painel.
          </AvisoCamada>
        )}
        {lista.map((c) => <Camada key={c.id} c={c} videos={videos} destaque={destaque} />)}
      </div>
    </>
  )
}

// Usado pelo painel: nomes amigáveis dos tipos
export { ROTULOS_TIPO }
