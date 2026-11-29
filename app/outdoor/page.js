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
function qrUrl(link){ if(!link) return ''; return `https://api.qrserver.com/v1/create-qr-code/?size=800x800&margin=1&ecc=M&data=${encodeURIComponent(link)}` }
function linkDoQR(cfg, videoAtual){
  if(cfg.qr_tipo==='instagram' && cfg.instagram_url) return normalizaInsta(cfg.instagram_url)
  const whats = (videoAtual?.whatsapp) || cfg.whatsapp_loja || '31982517147'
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

export default function Outdoor(){
  const [videos, setVideos] = useState([])
  const [cfg, setCfg] = useState({ topo_texto:"NEGRET'S CELULARES • BLACK FRIDAY", cor_preco:'#FFD700', qr_tipo:'whatsapp', ticker_texto:'TROCA DE TELA R$ 99 • APPLE • SAMSUNG • MOTOROLA', mostrar_titulo:true, whatsapp_loja:'31982517147', whatsapp_mensagem:'Olá! Vim pela TV', instagram_url:'https://instagram.com/negrets.celulares', instagram_nome:'@negrets.celulares', fonte_titulo:"'Anton', sans-serif", fonte_texto:"'Inter', sans-serif", fonte_global:"'Anton', sans-serif", aplicar_fonte_tudo:true, cor_barra:'#FFD700', cor_letras_barra:'#000', propaganda_titulo:'GRANDES OFERTAS', propaganda_subtitulo:"Só hoje na Negret's", usar_propaganda:false, propaganda_imagem_url:'', propaganda_letreiro:'PROMOÇÃO IMPERDÍVEL', propaganda_whatsapp:'31982517147', slider_imagens:[], slider_intervalo:4, mostrar_slider_quando_sem_video:true })
  const [indice, setIndice] = useState(0)
  const [idxSlider, setIdxSlider] = useState(0)
  const [falhou, setFalhou] = useState(false)
  const [mostraPlay, setMostraPlay] = useState(false)
  const [progresso, setProgresso] = useState(0)
  const videoRef = useRef(null)

  const carregar = async () => {
    const { data: v } = await supabase.from('videos').select('*').order('ordem',{ascending:true})
    if(v) setVideos(v)
    const { data: c } = await supabase.from('config').select('*').eq('id',1).single()
    if(c) setCfg(prev=>({...prev, ...c}))
  }
  useEffect(()=>{ carregar(); const t=setInterval(carregar, 7000); return ()=>clearInterval(t) },[])
  const videosAtivos = videos.filter(v=>v.ativo)
  const videoAtual = videosAtivos.length ? videosAtivos[indice % videosAtivos.length] : null
  const usarPropaganda = cfg.usar_propaganda || !videoAtual
  const vInfo = videoAtual ? tipoVideo(videoAtual.video_url) : { tipo:'nenhum' }

  useEffect(()=>{ setFalhou(false); setMostraPlay(false); setProgresso(0) },[videoAtual?.id, indice])
  useEffect(()=>{
    if(vInfo.tipo!=='mp4') return
    const v = videoRef.current
    if(!v) return
    v.muted = true; v.setAttribute('muted','')
    const p = v.play()
    if(p) p.then(()=> setMostraPlay(false)).catch(()=> setMostraPlay(true))
  },[videoAtual?.id, indice, vInfo.tipo])
  useEffect(()=>{ if(falhou){ const t=setTimeout(()=>{ setIndice(i=>i+1); setFalhou(false) }, 3000); return ()=>clearTimeout(t) } },[falhou])
  useEffect(()=>{
    if(!videoAtual) return
    const dur = (videoAtual.duracao || 30) * 1000
    const inicio = Date.now()
    const t = setInterval(()=> setProgresso(Math.min(100, ((Date.now()-inicio)/dur)*100)), 100)
    const fim = setTimeout(()=> setIndice(i=>i+1), dur)
    return ()=>{ clearInterval(t); clearTimeout(fim) }
  },[videoAtual?.id, indice])

  const destravar = () => {
    setMostraPlay(false)
    const v = videoRef.current
    if(v){ v.muted = true; v.play().catch(()=>{}) }
    if(!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(()=>{})
  }

  const fonteTudo = cfg.aplicar_fonte_tudo ? cfg.fonte_global : cfg.fonte_titulo
  const fonteTexto = cfg.aplicar_fonte_tudo ? cfg.fonte_global : cfg.fonte_texto
  const selosAtual = videoAtual ? (videoAtual.selo||'').split(',').map(s=>s.trim()).filter(Boolean) : []
  const linkQR = linkDoQR(cfg, videoAtual)
  const qrX = videoAtual?.qr_x ?? 83
  const qrY = videoAtual?.qr_y ?? 62
  const isInsta = cfg.qr_tipo==='instagram'

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;700;800;900&display=swap');
    *{box-sizing:border-box} body{margin:0;background:#000;overflow:hidden}
    .tv{width:100vw;height:100vh;height:100dvh;background:#000;color:#fff;display:flex;flex-direction:column;overflow:hidden;cursor:none}
    .topo{height:52px;flex-shrink:0;display:flex;align-items:center;justify-content:center;gap:16px;font-weight:900;font-size:1.45vw;letter-spacing:1px;z-index:100}
    .topo .pill{background:#000;color:#FFD700;padding:4px 12px;border-radius:999px;font-size:0.95vw}
    .meio{flex:1;position:relative;overflow:hidden;background:#000}
    .video-wrap{position:absolute;inset:0;z-index:1}
    .video-wrap video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .video-wrap iframe{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:177.78vh;height:100vh;min-width:100vw;min-height:56.25vw;border:0;pointer-events:none}
    .video-wrap .bgimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .fume{position:absolute;inset:0;z-index:5;background:linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.3) 32%, transparent 55%)}
    .info{position:absolute;left:0;right:0;bottom:0;z-index:60;padding:1.8vw 2.2vw 1.4vw;pointer-events:none}
    .marca{font-size:1.1vw;font-weight:800;letter-spacing:2px;color:#FFD700;text-transform:uppercase}
    .titulo{font-size:4.2vw;font-weight:900;line-height:.92;text-transform:uppercase;text-shadow:0 4px 24px rgba(0,0,0,.7)}
    .preco-row{display:flex;gap:1.2vw;align-items:baseline;margin-top:0.6vw}
    .antigo{font-size:1.7vw;text-decoration:line-through;color:#e5e5e5}
    .preco{font-size:5.2vw;font-weight:900;line-height:.9;text-shadow:0 4px 24px rgba(0,0,0,.7)}
    .pagamento{font-size:1.4vw;font-weight:800;margin-top:0.3vw;background:rgba(0,0,0,.45);display:inline-block;padding:0.3vw 0.8vw;border-radius:999px}
    .selos{position:absolute;top:1.2vw;right:1.5vw;z-index:60;display:flex;gap:.5vw}
    .selo{background:#FF0000;color:#fff;font-weight:900;font-size:1.1vw;padding:.45vw 1vw;border-radius:999px}
    .qr-card{position:absolute;z-index:80;background:#fff;border-radius:14px;padding:10px 10px 8px;display:flex;flex-direction:column;align-items:center;gap:4px;box-shadow:0 10px 30px rgba(0,0,0,.45)}
    .qr-card .cta{font-weight:900;font-size:0.85vw;padding:5px 10px;border-radius:999px;white-space:nowrap;color:#fff}
    .qr-card small{color:#111;font-weight:800;font-size:0.75vw}
    .rodape{position:relative;z-index:100;flex-shrink:0;background:#000}
    .progress{height:4px;background:#222}
    .progress i{display:block;height:100%;background:#FFD700}
    .ticker-row{height:42px;display:flex;align-items:center;gap:14px;padding:0 16px}
    .ticker-row .live{background:#FFD700;color:#000;font-weight:900;font-size:0.9vw;padding:4px 10px;border-radius:999px;flex-shrink:0}
    .ticker{flex:1;overflow:hidden;white-space:nowrap}
    .ticker span{display:inline-block;animation:marq 18s linear infinite;font-size:1.15vw;font-weight:800}
    @keyframes marq{from{transform:translateX(100%)}to{transform:translateX(-100%)}}
    .play-btn{position:absolute;inset:0;z-index:200;background:rgba(0,0,0,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;cursor:pointer;border:0;width:100%;color:#fff}
    .play-btn b{font-size:4vw;background:#FFD700;color:#000;padding:1.2vw 2.5vw;border-radius:999px}
  `

  return (<><style>{css}</style>
  <div className="tv" onClick={destravar}>
    <div className="topo" style={{ background: cfg.cor_barra || '#FFD700', color: cfg.cor_letras_barra || '#000', fontFamily: fonteTexto }}>
      <span>{cfg.topo_texto}</span><span className="pill">📱 {formataWhats(cfg.whatsapp_loja)}</span>
    </div>
    <div className="meio">
      <div className="video-wrap">
        {videoAtual && !falhou && vInfo.tipo==='youtube' && (<iframe key={videoAtual.id+'-'+indice} src={vInfo.embed} allow="autoplay; encrypted-media" title="video" />)}
        {videoAtual && !falhou && vInfo.tipo==='mp4' && (<video ref={videoRef} key={videoAtual.id+'-'+indice} src={vInfo.src} autoPlay muted playsInline preload="auto" onEnded={()=>setIndice(i=>i+1)} onError={()=>setFalhou(true)} />)}
        {videoAtual && falhou && (<img className="bgimg" src={thumb(videoAtual.video_url)} alt="" />)}
      </div>
      <div className="fume" />
      {selosAtual.length>0 && (<div className="selos">{selosAtual.map((s,i)=><div key={i} className="selo" style={{fontFamily:fonteTudo}}>{s}</div>)}</div>)}
      <div className="info">
        <div className="marca" style={{fontFamily:fonteTexto}}>NEGRET'S • {cfg.instagram_nome}</div>
        <div className="titulo" style={{fontFamily:fonteTudo}}>{usarPropaganda ? cfg.propaganda_titulo : videoAtual?.titulo}</div>
        {videoAtual && <><div className="preco-row">{videoAtual.preco_antigo && <span className="antigo" style={{fontFamily:fonteTexto}}>{videoAtual.preco_antigo}</span>}{videoAtual.preco_novo && <span className="preco" style={{color:cfg.cor_preco, fontFamily:fonteTudo}}>{videoAtual.preco_novo}</span>}</div>{videoAtual.pagamento && <div className="pagamento" style={{fontFamily:fonteTexto}}>{videoAtual.pagamento}</div>}</>}
      </div>

      {/* QR DINÂMICO - logo muda sozinha */}
      <div className="qr-card" style={{ left: `${qrX}%`, top: `${qrY}%` }}>
        <div style={{ position:'relative', width:112, height:112 }}>
          <img src={qrUrl(linkQR)} style={{ width:112, height:112, display:'block', borderRadius:6 }} alt="QR" />
          <div style={{ position:'absolute', left:'50%', top:'50%', transform:'translate(-50%,-50%)', width:32, height:32, borderRadius:'50%', background:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, border: isInsta ? '2px solid #E1306C' : '2px solid #25D366' }}>
            {isInsta ? '📸' : '💬'}
          </div>
        </div>
        <span className="cta" style={{ background: isInsta ? '#E1306C' : '#25D366' }}>{isInsta ? '📸 SIGA NO INSTAGRAM' : '💬 CHAMA NO WHATSAPP'}</span>
        <small>{isInsta ? cfg.instagram_nome : formataWhats(cfg.whatsapp_loja)}</small>
      </div>

      {mostraPlay && videoAtual && (<button type="button" className="play-btn" onClick={destravar}><b>▶ CLIQUE PARA DAR PLAY</b></button>)}
    </div>
    <div className="rodape" style={{fontFamily:fonteTexto}}>
      <div className="progress"><i style={{width:`${progresso}%`}} /></div>
      <div className="ticker-row"><span className="live">● AO VIVO NA LOJA</span><div className="ticker"><span>{cfg.ticker_texto}</span></div></div>
    </div>
  </div></>)
}
