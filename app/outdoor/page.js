'use client'
import { useEffect, useState, useRef } from 'react'
import { supabase } from '../../lib/supabase'

function soNumero(s){ return (s||'').replace(/\D/g,'') }
function normalizaWhats(s, mensagem){
  let n = soNumero(s)
  if(n.startsWith('55') && n.length===13) n = n.slice(2)
  if(!n) n = '31982517147'
  const numero = (n.length===13 ? n : `55${n}`)
  return mensagem ? `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}` : `https://wa.me/${numero}`
}
function formataWhats(s){
  let n = soNumero(s)
  if(n.startsWith('55') && n.length===13) n = n.slice(2)
  if(n.length===11) return `(${n.slice(0,2)}) ${n.slice(2,7)}-${n.slice(7)}`
  return s || ''
}
function normalizaInsta(s){
  let u = (s||'').trim()
  if(!u) return ''
  if(!u.startsWith('http')) u = 'https://' + u.replace(/^\/+/, '')
  return u
}
function qrUrl(link){ if(!link) return ''; return `https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=2&ecc=L&data=${encodeURIComponent(link)}` }
function linkDoQR(cfg, videoAtual){
  if(cfg.qr_tipo==='instagram' && cfg.instagram_url) return normalizaInsta(cfg.instagram_url)
  const whats = (videoAtual?.whatsapp) || (cfg.usar_propaganda ? cfg.propaganda_whatsapp : '') || cfg.whatsapp_loja || '31982517147'
  return normalizaWhats(whats, cfg.whatsapp_mensagem)
}
function tipoVideo(url){
  const u = (url||'')
  const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  if(yt) return { tipo:'youtube', id: yt[1], embed:`https://www.youtube.com/embed/${yt[1]}?autoplay=1&mute=1&loop=1&playlist=${yt[1]}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&fs=0` }
  const drive = u.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)
  if(drive) return { tipo:'mp4', src:`https://drive.google.com/uc?export=download&id=${drive[1]}` }
  if(u.includes('drive.google.com') && u.includes('id=')){
    try{ const id = new URLSearchParams(u.split('?')[1]).get('id'); if(id) return { tipo:'mp4', src:`https://drive.google.com/uc?export=download&id=${id}` } }catch(e){}
  }
  if(u.match(/\.(mp4|webm|mov)(\?|$)/i)) return { tipo:'mp4', src:u }
  if(u.startsWith('http')) return { tipo:'mp4', src:u }
  return { tipo:'nenhum' }
}
function thumb(url){
  const m = (url||'').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  if(m) return `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`
  return url || ''
}
function posPadrao(pos){
  if(pos==='direita') return { x: 82, y: 58 }
  if(pos==='centro') return { x: 42, y: 58 }
  if(pos==='cima-esquerda') return { x: 3, y: 12 }
  if(pos==='cima-direita') return { x: 82, y: 12 }
  if(pos==='baixo-esquerda') return { x: 3, y: 72 }
  if(pos==='baixo-direita') return { x: 82, y: 72 }
  return { x: 3, y: 58 }
}

export default function Outdoor(){
  const [videos, setVideos] = useState([])
  const [cfg, setCfg] = useState({
    topo_texto: "NEGRET'S ASSISTÊNCIA CELL",
    cor_barra: '#FFD9A0', cor_letras_barra: '#0A2540',
    cor_rodape_inicio: '#FFD9A0', cor_rodape_fim: '#FFD9A0',
    cor_preco: '#FFD9A0', ticker_texto: 'OFERTA IMPERDÍVEL: ATÉ 50% DE DESCONTO EM TODA A LOJA!',
    mostrar_qr: true, mostrar_selo: true, mostrar_ticker: true, mostrar_titulo: true,
    whatsapp_loja: '31982517147', whatsapp_mensagem: 'Olá! Vim pela TV',
    instagram_url: 'https://instagram.com/negrets.celulares', instagram_nome: '@negrets.celulares', mostrar_instagram: true,
    fonte_titulo: "'Anton', sans-serif", fonte_texto: "'Inter', sans-serif", fonte_global: "'Anton', sans-serif", aplicar_fonte_tudo: true,
    propaganda_titulo: 'GRANDES OFERTAS DE VERÃO', propaganda_subtitulo: "Só hoje na Negret's", propaganda_cor_fundo: '#0A2540',
    usar_propaganda: false, propaganda_imagem_url: '', propaganda_letreiro: 'OFERTA IMPERDÍVEL',
    propaganda_whatsapp: '31982517147', qr_tamanho: 110,
    slider_imagens: [], slider_intervalo: 4, mostrar_slider_quando_sem_video: true
  })
  const [indice, setIndice] = useState(0)
  const [idxSlider, setIdxSlider] = useState(0)
  const [falhou, setFalhou] = useState(false)
  const [mostraPlay, setMostraPlay] = useState(false)
  const videoRef = useRef(null)

  const carregar = async () => {
    const { data: v } = await supabase.from('videos').select('*').order('ordem', { ascending: true })
    if(v) setVideos(v)
    const { data: c } = await supabase.from('config').select('*').eq('id', 1).single()
    if(c) setCfg(prev => ({ ...prev, ...c }))
  }
  useEffect(() => { carregar(); const t = setInterval(carregar, 7000); return () => clearInterval(t) }, [])

  const videosAtivos = videos.filter(v => v.ativo)
  const temVideo = videosAtivos.length > 0
  const usarPropaganda = cfg.usar_propaganda || !temVideo
  const videoAtual = (!usarPropaganda && temVideo) ? videosAtivos[indice % videosAtivos.length] : null
  const vInfo = videoAtual ? tipoVideo(videoAtual.video_url) : { tipo: 'nenhum' }

  useEffect(() => { setFalhou(false); setMostraPlay(false) }, [videoAtual?.id, indice])
  useEffect(() => {
    if(vInfo.tipo !== 'mp4') return
    const v = videoRef.current
    if(!v) return
    v.muted = true; v.setAttribute('muted', '')
    const p = v.play()
    if(p) p.then(() => setMostraPlay(false)).catch(() => setMostraPlay(true))
    const t = setTimeout(() => { if(v.paused) setMostraPlay(true) }, 2000)
    return () => clearTimeout(t)
  }, [videoAtual?.id, indice, vInfo.tipo])
  useEffect(() => { if(falhou){ const t = setTimeout(() => { setIndice(i => i+1); setFalhou(false) }, 3000); return () => clearTimeout(t) } }, [falhou])
  useEffect(() => {
    if(!videoAtual && cfg.mostrar_slider_quando_sem_video && cfg.slider_imagens?.length){
      const t = setInterval(() => setIdxSlider(s => (s+1) % cfg.slider_imagens.length), (cfg.slider_intervalo || 4) * 1000)
      return () => clearInterval(t)
    }
  }, [videoAtual, cfg.slider_imagens, cfg.slider_intervalo, cfg.mostrar_slider_quando_sem_video])
  useEffect(() => {
    if(!videoAtual) return
    const t = setTimeout(() => setIndice(i => i+1), (videoAtual.duracao || 30) * 1000)
    return () => clearTimeout(t)
  }, [videoAtual?.id, indice])
  useEffect(() => {
    const checar = async () => {
      const { data } = await supabase.from('comando').select('*').eq('id', 1).single()
      if(!data) return
      if(data.acao === 'next') setIndice(i => i+1)
      if(data.acao === 'play'){ videoRef.current?.play(); setMostraPlay(false) }
      if(data.acao === 'pause') videoRef.current?.pause()
      if(data.acao === 'tela_cheia') document.documentElement.requestFullscreen?.()
    }
    const t = setInterval(checar, 2000)
    return () => clearInterval(t)
  }, [])

  const destravar = () => {
    setMostraPlay(false)
    const v = videoRef.current
    if(v){ v.muted = true; v.play().catch(() => {}) }
    if(!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {})
  }

  const fonteTudo = cfg.aplicar_fonte_tudo ? cfg.fonte_global : cfg.fonte_titulo
  const fonteTexto = cfg.aplicar_fonte_tudo ? cfg.fonte_global : cfg.fonte_texto
  const selosAtual = videoAtual ? (videoAtual.selo || '').split(',').map(s => s.trim()).filter(Boolean) : []
  const linkQR = linkDoQR(cfg, videoAtual)
  const pad = posPadrao(videoAtual?.qr_posicao)
  const qrX = videoAtual?.qr_x ?? pad.x
  const qrY = videoAtual?.qr_y ?? pad.y
  const titulo = usarPropaganda ? cfg.propaganda_titulo : (videoAtual?.titulo || 'GRANDES OFERTAS DE VERÃO')

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;700;800;900&display=swap');
    *{box-sizing:border-box} body{margin:0;background:#000;overflow:hidden}
    .tv{width:100vw;height:100vh;height:100dvh;background:#0A2540;color:#fff;display:flex;flex-direction:column;overflow:hidden}
    .topo{height:72px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:2vw;z-index:100}
    .meio{flex:1;position:relative;overflow:hidden;display:flex}
    .lado{width:38%;flex-shrink:0;background:#0A2540;position:relative;z-index:10;display:flex;flex-direction:column;justify-content:center;padding:2.5vw;gap:1vw}
    .titulo{font-size:3.8vw;font-weight:900;line-height:0.95;text-transform:uppercase;color:#FFD9A0}
    .preco-row{display:flex;gap:1vw;align-items:center}
    .antigo{font-size:1.8vw;text-decoration:line-through;color:#ddd}
    .preco{font-size:5.5vw;font-weight:900;line-height:.9;color:#FFD9A0}
    .pagamento{font-size:1.5vw;font-weight:800}
    .icons{display:flex;gap:0.6vw;align-items:center}
    .icon{width:2.2vw;height:2.2vw;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.2vw}
    .insta{font-size:1.2vw;display:flex;gap:0.8vw;align-items:center}
    .video-area{flex:1;position:relative;overflow:hidden;background:#000}
    .video-area video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .video-area iframe{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:177.78vh;height:100%;min-width:100%;min-height:56.25vw;border:0;pointer-events:none}
    .video-area .bgimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .selos{position:absolute;top:1vw;right:1vw;z-index:60;display:flex;flex-direction:column;gap:.5vw;align-items:flex-end}
    .selo{background:#FF0000;color:#fff;font-weight:900;font-size:1.4vw;padding:.4vw 1vw;border-radius:999px}
    .qr-livre{position:absolute;z-index:80;background:#fff;padding:0.5vw;border-radius:0.6vw;display:flex;flex-direction:column;align-items:center;gap:2px;box-shadow:0 6px 20px rgba(0,0,0,0.4);pointer-events:none}
    .qr-livre img{display:block}
    .qr-livre small{color:#111;font-weight:900;font-size:0.8vw}
    .barra-bege{height:52px;flex-shrink:0;display:flex;align-items:center;justify-content:center;overflow:hidden;z-index:100}
    .barra-bege span{display:inline-block;animation:marq 16s linear infinite;font-size:1.5vw;font-weight:900;white-space:nowrap}
    @keyframes marq{from{transform:translateX(100%)}to{transform:translateX(-100%)}}
    .barra-azul{height:38px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:1.1vw;z-index:100}
    .slider-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .play-btn{position:absolute;inset:0;z-index:200;background:rgba(0,0,0,.55);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;cursor:pointer;border:0;width:100%;color:#fff}
    .play-btn b{font-size:4vw;background:#FFD700;color:#000;padding:1.2vw 2.5vw;border-radius:999px}
    .play-btn small{font-size:1.8vw}
  `

  return (<><style>{css}</style>
  <div className="tv" onClick={destravar}>

    {/* BARRA BEGE DE CIMA - igual da foto */}
    <div className="topo" style={{ background: cfg.cor_barra || '#FFD9A0', color: cfg.cor_letras_barra || '#0A2540', fontFamily: fonteTexto }}>
      {cfg.topo_texto || "NEGRET'S ASSISTÊNCIA CELL"}
    </div>

    <div className="meio">
      {/* LADO ESQUERDO AZUL - igual da foto */}
      <div className="lado">
        {cfg.mostrar_titulo && <div className="titulo" style={{ fontFamily: fonteTudo }}>{titulo}</div>}
        {usarPropaganda ? (
          <div style={{ fontFamily: fonteTexto, fontSize: '1.6vw' }}>{cfg.propaganda_subtitulo}</div>
        ) : videoAtual ? (
          <>
            <div className="preco-row">
              {videoAtual.preco_antigo && <span className="antigo" style={{ fontFamily: fonteTexto }}>{videoAtual.preco_antigo}</span>}
              {videoAtual.preco_novo && <span className="preco" style={{ fontFamily: fonteTudo }}>{videoAtual.preco_novo}</span>}
            </div>
            {videoAtual.pagamento && <div className="pagamento" style={{ fontFamily: fonteTexto }}>{videoAtual.pagamento}</div>}
          </>
        ) : null}
        <div className="icons">
          <span className="icon" style={{ background: '#25D366' }}>💬</span>
          <span className="icon" style={{ background: '#E1306C' }}>📸</span>
        </div>
        {cfg.mostrar_instagram && <div className="insta" style={{ fontFamily: fonteTexto }}><span>{cfg.instagram_nome}</span><span>📱 {formataWhats(cfg.whatsapp_loja)}</span></div>}
      </div>

      {/* VÍDEO DO LADO DIREITO - igual da foto */}
      <div className="video-area">
        {videoAtual && !falhou && vInfo.tipo === 'youtube' && (<iframe key={videoAtual.id + '-' + indice} src={vInfo.embed} allow="autoplay; encrypted-media" title="video" />)}
        {videoAtual && !falhou && vInfo.tipo === 'mp4' && (<video ref={videoRef} key={videoAtual.id + '-' + indice} src={vInfo.src} autoPlay muted playsInline preload="auto" onEnded={() => setIndice(i => i+1)} onError={() => setFalhou(true)} />)}
        {videoAtual && falhou && (<img className="bgimg" src={thumb(videoAtual.video_url)} alt="" />)}
        {!videoAtual && cfg.slider_imagens?.length && cfg.mostrar_slider_quando_sem_video ? (<img key={idxSlider} className="slider-img" src={cfg.slider_imagens[idxSlider]} alt="" />) : !videoAtual && usarPropaganda && cfg.propaganda_imagem_url ? (<img className="bgimg" src={cfg.propaganda_imagem_url} alt="" />) : null}
        {selosAtual.length > 0 && !usarPropaganda && (<div className="selos">{selosAtual.map((s, i) => <div key={i} className="selo" style={{ fontFamily: fonteTudo }}>{s}</div>)}</div>)}
      </div>

      {/* QR - VOCÊ COLOCA ONDE QUISER */}
      <div className="qr-livre" style={{ left: `${qrX}%`, top: `${qrY}%` }}>
        <img src={qrUrl(linkQR)} style={{ width: 105, height: 105 }} alt="QR" />
        <small>ESCANEIE</small>
      </div>

      {mostraPlay && videoAtual && (<button type="button" className="play-btn" onClick={destravar}><b>▶ CLIQUE PARA DAR PLAY</b><small>Só 1 vez, depois some</small></button>)}
    </div>

    {/* BARRA BEGE DE BAIXO - igual da foto */}
    <div className="barra-bege" style={{ background: cfg.cor_rodape_inicio || '#FFD9A0', color: '#0A2540', fontFamily: fonteTexto }}>
      {cfg.mostrar_ticker && <span>{usarPropaganda && cfg.propaganda_letreiro ? cfg.propaganda_letreiro + ' - ' : ''}{cfg.ticker_texto}</span>}
    </div>

    {/* BARRA AZUL FININHA - igual da foto */}
    <div className="barra-azul" style={{ background: '#0A2540', fontFamily: fonteTexto }}>
      Siga-nos: {cfg.instagram_nome} | Acesse nosso site!
    </div>

  </div></>)
}
