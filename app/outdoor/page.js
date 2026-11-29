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
  // CORREÇÃO 1 - volta o loop, pra não parar no fim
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
  const [cfg, setCfg] = useState({ topo_texto:"NEGRET'S ASSISTÊNCIA CELL - OFERTAS", cor_topo:'#FFD700', cor_texto_topo:'#000000', cor_preco:'#FFD700', cor_progresso:'#FFD700', cor_rodape_inicio:'#FFD700', cor_rodape_fim:'#FF0000', qr_tipo:'whatsapp', ticker_texto:'TROCA DE TELA R$ 99', mostrar_qr:true, mostrar_selo:true, mostrar_ticker:true, mostrar_titulo:true, whatsapp_loja:'31982517147', whatsapp_mensagem:'Olá! Vim pela TV', instagram_url:'https://instagram.com/negrets.celulares', instagram_nome:'@negrets.celulares', mostrar_instagram:true, fonte_titulo:"'Anton', sans-serif", fonte_texto:"'Inter', sans-serif", fonte_global:"'Anton', sans-serif", aplicar_fonte_tudo:true, cor_barra:'#FFD700', cor_letras_barra:'#000000', propaganda_titulo:'GRANDES OFERTAS', propaganda_subtitulo:"Só hoje na Negret's", propaganda_cor_fundo:'#111111', usar_propaganda:false, propaganda_imagem_url:'', propaganda_letreiro:'PROMOÇÃO IMPERDÍVEL - SÓ HOJE', propaganda_whatsapp:'31982517147', propaganda_qr_tamanho:70, fume_cima:true, fume_baixo:true, fume_lados:false, fume_intensidade:70, qr_tamanho:70, slider_imagens:[], slider_intervalo:4, mostrar_slider_quando_sem_video:true })
  const [indice, setIndice] = useState(0)
  const [idxSlider, setIdxSlider] = useState(0)
  const [falhou, setFalhou] = useState(false)
  const [mostraPlay, setMostraPlay] = useState(false)
  const videoRef = useRef(null)

  const carregar = async () => {
    const { data: v } = await supabase.from('videos').select('*').order('ordem',{ascending:true})
    if(v) setVideos(v)
    const { data: c } = await supabase.from('config').select('*').eq('id',1).single()
    if(c) setCfg(prev=>({...prev, ...c}))
  }
  useEffect(()=>{ carregar(); const t=setInterval(carregar, 7000); return ()=>clearInterval(t) },[])

  const videosAtivos = videos.filter(v=>v.ativo)
  const temVideo = videosAtivos.length > 0
  const usarPropaganda = cfg.usar_propaganda || !temVideo
  const videoAtual = (!usarPropaganda && temVideo) ? videosAtivos[indice % videosAtivos.length] : null
  const vInfo = videoAtual ? tipoVideo(videoAtual.video_url) : { tipo:'nenhum' }

  useEffect(()=>{ setFalhou(false); setMostraPlay(false) },[videoAtual?.id, indice])

  useEffect(()=>{
    if(vInfo.tipo!=='mp4') return
    const v = videoRef.current
    if(!v) return
    v.muted = true
    v.setAttribute('muted','')
    const p = v.play()
    if(p) p.then(()=>{ setMostraPlay(false) }).catch(()=>{ setMostraPlay(true) })
    const t = setTimeout(()=>{ if(v.paused) setMostraPlay(true) }, 2000)
    return ()=>clearTimeout(t)
  },[videoAtual?.id, indice, vInfo.tipo])

  useEffect(()=>{
    if(falhou){
      const t=setTimeout(()=>{ setIndice(i=>i+1); setFalhou(false) }, 3000)
      return ()=>clearTimeout(t)
    }
  },[falhou])

  useEffect(()=>{
    if(!videoAtual && cfg.mostrar_slider_quando_sem_video && cfg.slider_imagens?.length){
      const t = setInterval(()=> setIdxSlider(s=>(s+1)%cfg.slider_imagens.length), (cfg.slider_intervalo||4)*1000)
      return ()=>clearInterval(t)
    }
  },[videoAtual, cfg.slider_imagens, cfg.slider_intervalo, cfg.mostrar_slider_quando_sem_video])

  useEffect(()=>{
    if(!videoAtual) return
    const tempo = (videoAtual.duracao || 30) * 1000
    const t = setTimeout(()=>{ setIndice(i=>i+1) }, tempo)
    return ()=>clearTimeout(t)
  },[videoAtual?.id, indice])

  useEffect(()=>{
    const checar = async () => {
      const { data } = await supabase.from('comando').select('*').eq('id',1).single()
      if(!data) return
      if(data.acao==='next') setIndice(i=>i+1)
      if(data.acao==='play'){ videoRef.current?.play(); setMostraPlay(false) }
      if(data.acao==='pause') videoRef.current?.pause()
      if(data.acao==='tela_cheia') document.documentElement.requestFullscreen?.()
    }
    const t = setInterval(checar, 2000)
    return ()=>clearInterval(t)
  },[])

  const destravar = () => {
    setMostraPlay(false)
    const v = videoRef.current
    if(v){ v.muted = true; v.play().catch(()=>{}) }
    if(!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(()=>{})
  }

  const fonteTudo = cfg.aplicar_fonte_tudo ? cfg.fonte_global : cfg.fonte_titulo
  const fonteTexto = cfg.aplicar_fonte_tudo ? cfg.fonte_global : cfg.fonte_texto
  const fumeCSS = () => {
    const a = (cfg.fume_intensidade||70)/100
    let p=[]
    if(cfg.fume_cima) p.push(`linear-gradient(to bottom, rgba(0,0,0,${a}) 0%, transparent 32%)`)
    if(cfg.fume_baixo) p.push(`linear-gradient(to top, rgba(0,0,0,${a}) 0%, transparent 38%)`)
    if(cfg.fume_lados) p.push(`linear-gradient(to right, rgba(0,0,0,${a*0.8}) 0%, transparent 18%, transparent 82%, rgba(0,0,0,${a*0.8}) 100%)`)
    return p.join(', ')
  }
  const selosAtual = videoAtual ? (videoAtual.selo||'').split(',').map(s=>s.trim()).filter(Boolean) : []
  const linkQR = linkDoQR(cfg, videoAtual)

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Inter:wght@400;700;800;900&family=Montserrat:wght@700;800;900&family=Oswald:wght@500;600;700&family=Poppins:wght@700;800;900&display=swap');
    *{box-sizing:border-box} body{margin:0;background:#000;overflow:hidden}
    .tv{width:100vw;height:100vh;height:100dvh;background:#000;color:#fff;display:flex;flex-direction:column;position:relative;overflow:hidden}
    .topo{padding:1.2vh;text-align:center;font-weight:900;font-size:2.2vw;z-index:100;position:relative;flex-shrink:0}
    .meio{flex:1;position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;background:#000}
    /* CORREÇÃO 3 - vídeo preenche tudo, sem beirada preta */
    .video-wrap{position:absolute;inset:0;overflow:hidden;z-index:1;background:#000}
    .video-wrap video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border:0}
    .video-wrap iframe{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:177.78vh;height:100vh;min-width:100vw;min-height:56.25vw;border:0;pointer-events:none}
    .video-wrap .bgimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .fume{position:absolute;inset:0;pointer-events:none;z-index:5}
    .conteudo{position:relative;z-index:60;padding:3vw 3vw 2vw;display:flex;justify-content:space-between;align-items:flex-end;gap:2vw;pointer-events:none}
    .esq{flex:1}
    .titulo{font-size:6vw;font-weight:900;line-height:.9;text-transform:uppercase;text-shadow:0 4px 20px #000}
    .preco-row{display:flex;gap:1.5vw;align-items:center;margin-top:1vw}
    .antigo{font-size:2.5vw;text-decoration:line-through;color:#ddd;text-shadow:0 2px 10px #000}
    .preco{font-size:9vw;font-weight:900;line-height:.9;text-shadow:0 4px 20px #000}
    .pagamento{font-size:2vw;font-weight:800;margin-top:.5vw;text-shadow:0 2px 10px #000}
    .selos{position:absolute;top:2vw;right:2vw;z-index:60;display:flex;flex-direction:column;gap:.6vw;align-items:flex-end;pointer-events:none}
    .selo{background:#FF0000;color:#fff;font-weight:900;font-size:1.8vw;padding:.6vw 1.4vw;border-radius:999px;box-shadow:0 4px 15px rgba(0,0,0,.5)}
    .insta{font-size:1.6vw;margin-top:1vw;display:flex;gap:1vw;align-items:center;text-shadow:0 2px 10px #000}
    /* CORREÇÃO 2 - BARRA AMARELA COM QR DENTRO */
    .barra-amarela{position:relative;z-index:100;display:flex;align-items:center;gap:1.5vw;padding:0.6vw 1.5vw;flex-shrink:0;overflow:hidden}
    .qr-na-barra{background:#fff;padding:4px;border-radius:8px;display:flex;flex-direction:column;align-items:center;flex-shrink:0}
    .qr-na-barra img{display:block}
    .qr-na-barra small{color:#111;font-weight:900;font-size:0.8vw;line-height:1}
    .ticker{flex:1;overflow:hidden;white-space:nowrap}
    .ticker span{display:inline-block;animation:marq 16s linear infinite;font-size:1.8vw;font-weight:800}
    @keyframes marq{from{transform:translateX(100%)}to{transform:translateX(-100%)}}
    .slider-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:zoom 4s ease-out;z-index:1}
    @keyframes zoom{from{transform:scale(1.15)}to{transform:scale(1)}}
    .play-btn{position:absolute;inset:0;z-index:200;background:rgba(0,0,0,.55);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;cursor:pointer;border:0;width:100%;color:#fff}
    .play-btn b{font-size:5vw;background:#FFD700;color:#000;padding:1.5vw 3vw;border-radius:999px}
    .play-btn small{font-size:2vw}
  `

  return (<><style>{css}</style>
  <div className="tv" onClick={destravar}>
    <div className="topo" style={{background:cfg.cor_barra || '#FFD700', color:cfg.cor_letras_barra || '#000', fontFamily:fonteTexto}}>{cfg.topo_texto || "NEGRET'S ASSISTÊNCIA CELL - OFERTAS"}</div>
    <div className="meio">
      <div className="video-wrap">
        {videoAtual && !falhou && vInfo.tipo==='youtube' && (
          <iframe key={videoAtual.id+'-'+indice} src={vInfo.embed} allow="autoplay; encrypted-media" title="video" />
        )}
        {videoAtual && !falhou && vInfo.tipo==='mp4' && (
          <video ref={videoRef} key={videoAtual.id+'-'+indice} src={vInfo.src} autoPlay muted playsInline preload="auto" onEnded={()=>setIndice(i=>i+1)} onError={()=>setFalhou(true)} />
        )}
        {videoAtual && falhou && (
          <img className="bgimg" src={thumb(videoAtual.video_url)} alt="" />
        )}
        {!videoAtual && cfg.slider_imagens?.length && cfg.mostrar_slider_quando_sem_video ? (
          <img key={idxSlider} className="slider-img" src={cfg.slider_imagens[idxSlider]} alt="" />
        ) : !videoAtual && usarPropaganda && cfg.propaganda_imagem_url ? (
          <img className="bgimg" src={cfg.propaganda_imagem_url} alt="" />
        ) : null}
      </div>
      <div className="fume" style={{background:fumeCSS()}} />

      {selosAtual.length>0 && !usarPropaganda && (
        <div className="selos">{selosAtual.map((s,i)=><div key={i} className="selo" style={{fontFamily:fonteTudo}}>{s}</div>)}</div>
      )}

      <div className="conteudo">
        <div className="esq">
          {cfg.mostrar_titulo && <div className="titulo" style={{fontFamily:fonteTudo}}>{usarPropaganda ? cfg.propaganda_titulo : videoAtual?.titulo}</div>}
          {usarPropaganda ? (
            <div style={{fontFamily:fonteTexto, fontSize:'2.5vw', marginTop:'1vw'}}>{cfg.propaganda_subtitulo}</div>
          ) : videoAtual ? (
            <>
              <div className="preco-row">
                {videoAtual.preco_antigo && <span className="antigo" style={{fontFamily:fonteTexto}}>{videoAtual.preco_antigo}</span>}
                {videoAtual.preco_novo && <span className="preco" style={{color:cfg.cor_preco, fontFamily:fonteTudo}}>{videoAtual.preco_novo}</span>}
              </div>
              {videoAtual.pagamento && <div className="pagamento" style={{fontFamily:fonteTexto}}>{videoAtual.pagamento}</div>}
            </>
          ) : null}
          {cfg.mostrar_instagram && <div className="insta" style={{fontFamily:fonteTexto}}><span>{cfg.instagram_nome}</span>{cfg.whatsapp_loja && <span>📱 {formataWhats(cfg.whatsapp_loja)}</span>}</div>}
        </div>
      </div>

      {mostraPlay && videoAtual && (
        <button type="button" className="play-btn" onClick={destravar}>
          <b>▶ CLIQUE PARA DAR PLAY</b>
          <small>Só precisa clicar 1 vez, depois some</small>
        </button>
      )}
    </div>

    {/* BARRA AMARELA COM QR DENTRO */}
    <div className="barra-amarela" style={{background:`linear-gradient(90deg, ${cfg.cor_rodape_inicio}, ${cfg.cor_rodape_fim})`, fontFamily:fonteTexto}}>
      <div className="qr-na-barra">
        <img src={qrUrl(linkQR)} style={{width:56, height:56}} alt="QR" />
        <small>ESCANEIE</small>
      </div>
      <div style={{display:'flex',flexDirection:'column',lineHeight:1.1,minWidth:0}}>
        <span style={{fontSize:'1.6vw',fontWeight:900}}>📱 {formataWhats(cfg.whatsapp_loja || '31982517147')}</span>
        <span style={{fontSize:'1vw',fontWeight:700}}>{cfg.instagram_nome}</span>
      </div>
      {cfg.mostrar_ticker && <div className="ticker"><span>{usarPropaganda && cfg.propaganda_letreiro ? cfg.propaganda_letreiro+' - ' : ''}{cfg.ticker_texto}</span></div>}
    </div>
  </div></>)
}
