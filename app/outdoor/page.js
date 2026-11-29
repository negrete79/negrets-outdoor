'use client'
import { useEffect, useState, useRef, useCallback, useMemo } from 'react'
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
function qrUrl(link){
  if(!link) return ''
  return `https://api.qrserver.com/v1/create-qr-code/?size=800x800&margin=1&ecc=M&data=${encodeURIComponent(link)}`
}
function linkDoQR(cfg, videoAtual){
  if(cfg.qr_tipo==='instagram' && cfg.instagram_url) return normalizaInsta(cfg.instagram_url)
  const whats = videoAtual?.whatsapp || cfg.whatsapp_loja || '31982517147'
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
  const m = (url||'').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  if(m) return `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`
  return url || ''
}
function IconeWhatsApp(){
  return (<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" rx="10" fill="#25D366" /><path fill="#FFF" d="M24 9.5c-8 0-14.5 6.4-14.5 14.3 0 2.5.7 5 1.9 7.2L9.3 38.5l7.8-2c2.1 1.1 4.5 1.7 6.9 1.7 8 0 14.5-6.4 14.5-14.3S32 9.5 24 9.5zm8.4 20.2c-.4 1-2.1 1.9-2.9 2-.8.1-1.7.2-2.8-.2-.7-.2-1.5-.5-2.6-1-4.5-1.9-7.4-6.5-7.6-6.8-.2-.3-1.8-2.4-1.8-4.6s1.1-3.2 1.5-3.7c.4-.4.9-.5 1.2-.5h.9c.3 0 .7-.1 1 .8.4.9 1.3 3.2 1.4 3.4.1.2.2.5 0 .8-.1.3-.2.5-.4.7-.2.2-.4.5-.6.7-.2.2-.4.4-.2.8.2.4 1 1.7 2.2 2.7 1.5 1.3 2.8 1.7 3.2 1.9.4.2.6.2.9-.1.2-.3 1-1.2 1.3-1.6.3-.4.5-.3.9-.2.4.1 2.4 1.1 2.8 1.3.4.2.7.3.8.5.1.2.1 1.1-.3 2.1z" /></svg>)
}
function IconeInstagram(){
  return (<svg viewBox="0 0 48 48" width="100%" height="100%"><defs><radialGradient id="igGrad" cx="30%" cy="107%" r="150%"><stop offset="0%" stopColor="#fdf497" /><stop offset="5%" stopColor="#fdf497" /><stop offset="45%" stopColor="#fd5949" /><stop offset="60%" stopColor="#d6249f" /><stop offset="90%" stopColor="#285AEB" /></radialGradient></defs><rect width="48" height="48" rx="10" fill="url(#igGrad)" /><rect x="11" y="11" width="26" height="26" rx="7" fill="none" stroke="#FFF" strokeWidth="2.8" /><circle cx="24" cy="24" r="6.2" fill="none" stroke="#FFF" strokeWidth="2.8" /><circle cx="32.2" cy="15.8" r="1.7" fill="#FFF" /></svg>)
}

// TEMAS DE TEMPORADA - só cores, não muda layout
const TEMAS = {
  nenhum: {},
  quadrilha: { cor_barra:'#FF6B00', cor_letras_barra:'#FFFFFF', cor_barra_inferior:'#FFD700', cor_preco:'#FFD700', cor_marca:'#FFD700' },
  final_ano: { cor_barra:'#C8102E', cor_letras_barra:'#FFFFFF', cor_barra_inferior:'#2E9E5B', cor_preco:'#FFD700', cor_marca:'#FFFFFF' },
  black_friday: { cor_barra:'#000000', cor_letras_barra:'#FFD700', cor_barra_inferior:'#FFD700', cor_preco:'#FFD700', cor_marca:'#FFD700' },
  halloween: { cor_barra:'#FF6B00', cor_letras_barra:'#000000', cor_barra_inferior:'#7B2CBF', cor_preco:'#FF6B00', cor_marca:'#FF6B00' },
  dia_trabalhador: { cor_barra:'#0057B8', cor_letras_barra:'#FFFFFF', cor_barra_inferior:'#FFD700', cor_preco:'#FFD700', cor_marca:'#FFFFFF' },
}
function posicaoSelo(pos){
  // cima / baixo / cima-esquerda / baixo-esquerda / cima-direita / baixo-direita / centro
  if(pos==='baixo') return { bottom:'1.2vw', top:'auto', left:'50%', right:'auto', transform:'translateX(-50%)' }
  if(pos==='cima-esquerda') return { top:'1.2vw', left:'1.5vw', right:'auto' }
  if(pos==='baixo-esquerda') return { bottom:'1.2vw', top:'auto', left:'1.5vw', right:'auto' }
  if(pos==='baixo-direita') return { bottom:'1.2vw', top:'auto', right:'1.5vw' }
  if(pos==='centro') return { top:'50%', left:'50%', right:'auto', transform:'translate(-50%,-50%)' }
  if(pos==='cima') return { top:'1.2vw', left:'50%', right:'auto', transform:'translateX(-50%)' }
  return { top:'1.2vw', right:'1.5vw' } // padrão: cima-direita, igual antes
}

export default function Outdoor(){
  const [videos, setVideos] = useState([])
  const [cfg, setCfg] = useState({ topo_texto:"NEGRET'S ASSISTÊNCIA CELL", cor_preco:'#FFD700', qr_tipo:'whatsapp', ticker_texto:'TROCA DE TELA R$ 99 • APPLE • SAMSUNG • MOTOROLA', mostrar_titulo:true, whatsapp_loja:'31982517147', whatsapp_mensagem:'Olá! Vim pela TV', instagram_url:'https://instagram.com/negrets.celulares', instagram_nome:'@negrets.celulares', fonte_titulo:"'Anton', sans-serif", fonte_texto:"'Inter', sans-serif", fonte_global:"'Anton', sans-serif", aplicar_fonte_tudo:true, cor_barra:'#FFD700', cor_letras_barra:'#000', cor_barra_inferior:'#FFD700', propaganda_titulo:'GRANDES OFERTAS', propaganda_subtitulo:"Só hoje na Negret's", usar_propaganda:false, propaganda_imagem_url:'', propaganda_letreiro:'PROMOÇÃO IMPERDÍVEL', propaganda_whatsapp:'31982517147', slider_imagens:[], slider_intervalo:4,
  // NOVOS CAMPOS - todos opcionais, se vazio usa o padrão antigo
  tema:'nenhum', cor_titulo:'', cor_marca:'', cor_topo:'', cor_ticker:'', tamanho_titulo:'', tamanho_preco:'', tamanho_topo:'', tamanho_ticker:'', propaganda_modo:'video', selos_png:[] })
  const [indice, setIndice] = useState(0)
  const [idxSlider, setIdxSlider] = useState(0)
  const [falhou, setFalhou] = useState(false)
  const [mostraPlay, setMostraPlay] = useState(false)
  const [progresso, setProgresso] = useState(0)
  const videoRef = useRef(null)

  const carregar = useCallback(async () => {
    try{
      const [{ data: v }, { data: c }] = await Promise.all([
        supabase.from('videos').select('*').order('ordem',{ascending:true}),
        supabase.from('config').select('*').eq('id',1).single(),
      ])
      if(v) setVideos(v)
      if(c) setCfg(prev=>({...prev, ...c}))
    }catch(err){ console.error(err) }
  },[])
  useEffect(()=>{ carregar(); const t=setInterval(carregar, 7000); return ()=>clearInterval(t) },[carregar])

  const videosAtivos = useMemo(()=> videos.filter(v=>v.ativo), [videos])
  const videoAtual = videosAtivos.length ? videosAtivos[indice % videosAtivos.length] : null

  // PROPAGANDA / SLIDER - funciona de verdade
  const propagandaModo = cfg.propaganda_modo || 'video' // video | slider | letreiro
  const usarPropaganda = cfg.usar_propaganda || !videoAtual
  // Se propaganda ligada e modo = slider ou letreiro, não mostra vídeo
  const mostrarVideo = usarPropaganda ? (propagandaModo==='video') : true
  const mostrarSlider = usarPropaganda && propagandaModo==='slider'
  const mostrarLetreiroGrande = usarPropaganda && propagandaModo==='letreiro'

  const vInfo = useMemo(()=> (videoAtual ? tipoVideo(videoAtual.video_url) : { tipo:'nenhum' }), [videoAtual])
  const imagensSlider = useMemo(()=>{
    const lista = Array.isArray(cfg.slider_imagens) ? cfg.slider_imagens.filter(Boolean) : []
    if(lista.length>0) return lista
    if(cfg.propaganda_imagem_url) return [cfg.propaganda_imagem_url]
    return []
  },[cfg.slider_imagens, cfg.propaganda_imagem_url])

  // SELOS PNG - criar ou subir, colocar onde quiser
  const selosPng = useMemo(()=>{
    if(!Array.isArray(cfg.selos_png)) return []
    return cfg.selos_png.filter(s=> s && (s.url || typeof s==='string')).map(s=> typeof s==='string' ? { url:s, posicao:'cima' } : { url:s.url, posicao:s.posicao||'cima', largura:s.largura||'9vw' })
  },[cfg.selos_png])

  useEffect(()=>{
    if(!mostrarSlider || imagensSlider.length<=1) return
    const intervalo = Math.max(2, Number(cfg.slider_intervalo)||4)*1000
    const t = setInterval(()=> setIdxSlider(prev=>(prev+1)%imagensSlider.length), intervalo)
    return ()=>clearInterval(t)
  },[mostrarSlider, imagensSlider.length, cfg.slider_intervalo])
  useEffect(()=>{ setFalhou(false); setMostraPlay(false); setProgresso(0) },[videoAtual?.id, indice])
  useEffect(()=>{
    if(vInfo.tipo!=='mp4' || !mostrarVideo) return
    const v = videoRef.current
    if(!v) return
    v.muted = true; v.setAttribute('muted','')
    const p = v.play()
    if(p) p.then(()=>setMostraPlay(false)).catch(()=>setMostraPlay(true))
  },[videoAtual?.id, indice, vInfo.tipo, mostrarVideo])
  useEffect(()=>{ if(!falhou) return; const t=setTimeout(()=>{ setIndice(i=>i+1); setFalhou(false) },2500); return ()=>clearTimeout(t) },[falhou])
  useEffect(()=>{
    if(!videoAtual || !mostrarVideo) return
    const dur = (Number(videoAtual.duracao)||30)*1000
    const inicio = Date.now()
    const t = setInterval(()=> setProgresso(Math.min(100, ((Date.now()-inicio)/dur)*100)), 80)
    const fim = setTimeout(()=> setIndice(i=>i+1), dur)
    return ()=>{ clearInterval(t); clearTimeout(fim) }
  },[videoAtual?.id, indice, mostrarVideo])

  const destravar = () => {
    setMostraPlay(false)
    const v = videoRef.current
    if(v){ v.muted=true; v.play().catch(()=>{}) }
    if(!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(()=>{})
  }

  // TEMA + CORES PERSONALIZADAS - tema só entra se não tiver cor manual
  const temaAtivo = TEMAS[cfg.tema] || TEMAS.nenhum
  const corBarraFinal = cfg.cor_barra || temaAtivo.cor_barra || '#FFD700'
  const corLetrasBarraFinal = cfg.cor_letras_barra || temaAtivo.cor_letras_barra || '#000'
  const corBarraInferiorFinal = cfg.cor_barra_inferior || temaAtivo.cor_barra_inferior || '#FFD700'
  const corPrecoFinal = cfg.cor_preco || temaAtivo.cor_preco || '#FFD700'

  const fonteTudo = cfg.aplicar_fonte_tudo ? cfg.fonte_global : cfg.fonte_titulo
  const fonteTexto = cfg.aplicar_fonte_tudo ? cfg.fonte_global : cfg.fonte_texto
  const selosAtual = videoAtual ? (videoAtual.selo||'').split(',').map(s=>s.trim()).filter(Boolean) : []
  const linkQR = linkDoQR(cfg, videoAtual)
  const isInsta = cfg.qr_tipo==='instagram'
  const textoLetreiro = usarPropaganda ? cfg.propaganda_letreiro || cfg.ticker_texto : cfg.ticker_texto
  const corBarrasInferiores = corBarraInferiorFinal

  // Tamanhos e cores das letras - se vazio, usa o padrão antigo do layout
  const corTituloFinal = cfg.cor_titulo || '#FFFFFF'
  const corMarcaFinal = cfg.cor_marca || temaAtivo.cor_marca || '#FFD700'
  const tamanhoTituloFinal = cfg.tamanho_titulo || '4.2vw'
  const tamanhoPrecoFinal = cfg.tamanho_preco || '5.2vw'
  const tamanhoTopoFinal = cfg.tamanho_topo || '1.45vw'
  const tamanhoTickerFinal = cfg.tamanho_ticker || '1.15vw'

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;700;800;900&display=swap');
    *{box-sizing:border-box;user-select:none} body{margin:0;background:#000;overflow:hidden}
    @keyframes fadeSlideUp{0%{opacity:0;transform:translateY(22px)}100%{opacity:1;transform:translateY(0)}}
    @keyframes marq{from{transform:translateX(100%)}to{transform:translateX(-100%)}}
    @keyframes pulseDot{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.35;transform:scale(.75)}}
    .tv{width:100vw;height:100vh;height:100dvh;background:#000;color:#fff;display:flex;flex-direction:column;overflow:hidden;cursor:none;position:relative}
    .topo{height:52px;flex-shrink:0;display:flex;align-items:center;justify-content:center;gap:16px;font-weight:900;font-size:1.45vw;letter-spacing:1px;z-index:100}
    .meio{flex:1;position:relative;overflow:hidden;background:#000}
    .video-wrap{position:absolute;inset:0;z-index:1;background:#000}
    .video-wrap video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .video-wrap iframe{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:177.78vh;height:100vh;min-width:100vw;min-height:56.25vw;border:0;pointer-events:none}
    .video-wrap .bgimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .fume{position:absolute;inset:0;z-index:5;pointer-events:none;background:linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.3) 32%, transparent 55%, rgba(0,0,0,0.2) 100%)}
    .info{position:absolute;left:0;right:0;bottom:0;z-index:60;padding:1.8vw 2.2vw 1.4vw;pointer-events:none;padding-right:170px}
    .marca{font-size:1.1vw;font-weight:800;letter-spacing:2px;color:#FFD700;text-transform:uppercase}
    .titulo{font-size:4.2vw;font-weight:900;line-height:.92;text-transform:uppercase;text-shadow:0 4px 24px rgba(0,0,0,.7);margin-top:.3vw}
    .preco-row{display:flex;gap:1.2vw;align-items:baseline;margin-top:.6vw}
    .antigo{font-size:1.7vw;text-decoration:line-through;color:#e5e5e5}
    .preco{font-size:5.2vw;font-weight:900;line-height:.9;text-shadow:0 4px 24px rgba(0,0,0,.7)}
    .pagamento{font-size:1.4vw;font-weight:800;margin-top:.3vw;background:rgba(0,0,0,.45);display:inline-block;padding:.3vw .8vw;border-radius:999px}
    .selos{position:absolute;top:1.2vw;right:1.5vw;z-index:60;display:flex;gap:.5vw}
    .selo{background:#FF0000;color:#fff;font-weight:900;font-size:1.1vw;padding:.45vw 1vw;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.4)}
    .selo-png{position:absolute;z-index:70;pointer-events:none;filter:drop-shadow(0 4px 14px rgba(0,0,0,.45))}
    .selo-png img{width:100%;height:auto;display:block}
    .qr-card{position:absolute;z-index:150;right:14px;bottom:10px;width:132px;background:#fff;border-radius:14px;padding:10px 10px 8px;display:flex;flex-direction:column;align-items:center;gap:6px;box-shadow:0 6px 20px rgba(0,0,0,.35);transform:none;rotate:0deg}
    .qr-wrap{position:relative;width:88px;height:88px;transform:none}
    .qr-wrap img{width:88px;height:88px;display:block;border-radius:6px}
    .qr-logo{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:30px;height:30px;border-radius:8px;overflow:hidden;background:#fff;padding:2px;box-shadow:0 2px 10px rgba(0,0,0,.35)}
    .qr-card .cta{font-weight:900;font-size:.75vw;padding:5px 10px;border-radius:999px;white-space:nowrap;color:#fff;display:flex;align-items:center;gap:6px}
    .rodape{position:relative;z-index:100;flex-shrink:0;background:#000}
    .progress{height:5px;background:#222;margin-right:160px;overflow:hidden}
    .progress i{display:block;height:100%;transition:width .1s linear}
    .barra-amarela-fixa{height:8px;margin-right:160px}
    .ticker-row{height:42px;display:flex;align-items:center;gap:10px;padding:0 16px;padding-right:162px}
    .live{background:transparent;color:#9CA3AF;font-weight:400;font-size:.75vw;padding:0;flex-shrink:0;display:flex;align-items:center;gap:6px;letter-spacing:.5px;text-transform:lowercase}
    .live i{width:8px;height:8px;background:#22C55E;border-radius:50%;display:inline-block;animation:pulseDot 1.4s infinite;box-shadow:0 0 8px rgba(34,197,94,.8)}
    .ticker{flex:1;overflow:hidden;white-space:nowrap}
    .ticker span{display:inline-block;animation:marq 18s linear infinite;font-size:1.15vw;font-weight:800}
    .play-btn{position:absolute;inset:0;z-index:200;background:rgba(0,0,0,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;cursor:pointer;border:0;width:100%;color:#fff}
    .play-btn b{font-size:4vw;background:#FFD700;color:#000;padding:1.2vw 2.5vw;border-radius:999px}
    .slider-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .letreiro-grande{position:absolute;inset:0;z-index:55;display:flex;align-items:center;justify-content:center;text-align:center;padding:4vw;background:rgba(0,0,0,.35)}
    .letreiro-grande b{font-size:6vw;line-height:.95;text-transform:uppercase;text-shadow:0 6px 30px rgba(0,0,0,.8)}
  `

  return (<><style>{css}</style>
  <div className="tv" onClick={destravar}>
    <div className="topo" style={{ background: corBarraFinal, color: cfg.cor_topo || corLetrasBarraFinal, fontFamily: fonteTexto, fontSize: tamanhoTopoFinal }}>
      <span>{cfg.topo_texto}</span>
    </div>
    <div className="meio">
      <div className="video-wrap">
        {mostrarVideo && videoAtual && !falhou && vInfo.tipo==='youtube' && (<iframe key={videoAtual.id+'-'+indice} src={vInfo.embed} allow="autoplay; encrypted-media" title="video" />)}
        {mostrarVideo && videoAtual && !falhou && vInfo.tipo==='mp4' && (<video ref={videoRef} key={videoAtual.id+'-'+indice} src={vInfo.src} autoPlay muted playsInline preload="auto" onEnded={()=>setIndice(i=>i+1)} onError={()=>setFalhou(true)} />)}
        {mostrarVideo && videoAtual && falhou && (<img className="bgimg" src={thumb(videoAtual.video_url)} alt="" />)}
        {(mostrarSlider || (!videoAtual && !mostrarLetreiroGrande)) && imagensSlider.length>0 && (<img key={idxSlider} className="slider-img" src={imagensSlider[idxSlider]} alt="" />)}
        {mostrarLetreiroGrande && (<div className="letreiro-grande"><b style={{fontFamily:fonteTudo, color:corTituloFinal}}>{cfg.propaganda_letreiro || cfg.ticker_texto}</b></div>)}
      </div>
      <div className="fume" />
      {selosAtual.length>0 && !usarPropaganda && (<div className="selos">{selosAtual.map((s,i)=><div key={i} className="selo" style={{fontFamily:fonteTudo}}>{s}</div>)}</div>)}
      {selosPng.map((s,i)=>(
        <div key={'png-'+i} className="selo-png" style={{ ...posicaoSelo(s.posicao), width:s.largura }}>
          <img src={s.url} alt="" />
        </div>
      ))}
      <div className="info">
        <div className="marca" style={{fontFamily:fonteTexto, color:corMarcaFinal}}>NEGRET'S • {cfg.instagram_nome}</div>
        {cfg.mostrar_titulo && <div className="titulo" style={{fontFamily:fonteTudo, color:corTituloFinal, fontSize:tamanhoTituloFinal}}>{usarPropaganda ? cfg.propaganda_titulo : videoAtual?.titulo}</div>}
        {usarPropaganda ? (<div style={{fontFamily:fonteTexto, fontSize:'1.8vw', marginTop:'.5vw'}}>{cfg.propaganda_subtitulo}</div>) : videoAtual ? (<><div className="preco-row">{videoAtual.preco_antigo && <span className="antigo" style={{fontFamily:fonteTexto}}>{videoAtual.preco_antigo}</span>}{videoAtual.preco_novo && <span className="preco" style={{color:corPrecoFinal, fontFamily:fonteTudo, fontSize:tamanhoPrecoFinal}}>{videoAtual.preco_novo}</span>}</div>{videoAtual.pagamento && <div className="pagamento" style={{fontFamily:fonteTexto}}>{videoAtual.pagamento}</div>}</>) : null}
      </div>
      {mostraPlay && videoAtual && mostrarVideo && (<button type="button" className="play-btn" onClick={destravar}><b>▶ CLIQUE PARA DAR PLAY</b><small>Só 1 vez</small></button>)}
    </div>
    <div className="rodape" style={{fontFamily:fonteTexto}}>
      <div className="progress"><i style={{width:`${progresso}%`, background: corBarrasInferiores}} /></div>
      <div className="barra-amarela-fixa" style={{ background: corBarrasInferiores }} />
      <div className="ticker-row"><span className="live"><i /> online</span><div className="ticker"><span style={{color: cfg.cor_ticker || '#FFFFFF', fontSize: tamanhoTickerFinal}}>{textoLetreiro}</span></div></div>
    </div>
    <div className="qr-card">
      <div className="qr-wrap">
        <img src={qrUrl(linkQR)} alt="QR" />
        <div className="qr-logo">{isInsta ? <IconeInstagram /> : <IconeWhatsApp />}</div>
      </div>
      <span className="cta" style={{ background: isInsta ? '#E1306C' : '#25D366' }}>{isInsta ? 'SIGA NO INSTAGRAM' : 'CHAMA NO WHATSAPP'}</span>
    </div>
  </div></>)
}
