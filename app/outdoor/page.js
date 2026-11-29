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
function qrUrl(link){
  if(!link) return ''
  return `https://api.qrserver.com/v1/create-qr-code/?size=800x800&margin=1&ecc=M&data=${encodeURIComponent(link)}`
}
function tipoVideo(url){
  const u = (url||'')
  const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  if(yt) return { tipo:'youtube', id: yt[1], embed:`https://www.youtube.com/embed/${yt[1]}?autoplay=1&mute=1&loop=1&playlist=${yt[1]}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&fs=0&enablejsapi=1&vq=hd2160&hd=1&quality=hd2160&iv_load_policy=3&disablekb=1` }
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
  if(m) return `https://i.ytimg.com/vi/${m[1]}/maxresdefault.jpg`
  return url || ''
}
function IconeWhatsApp(){
  return (<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" rx="10" fill="#25D366" /><path fill="#FFF" d="M24 9.5c-8 0-14.5 6.4-14.5 14.3 0 2.5.7 5 1.9 7.2L9.3 38.5l7.8-2c2.1 1.1 4.5 1.7 6.9 1.7 8 0 14.5-6.4 14.5-14.3S32 9.5 24 9.5zm8.4 20.2c-.4 1-2.1 1.9-2.9 2-.8.1-1.7.2-2.8-.2-.7-.2-1.5-.5-2.6-1-4.5-1.9-7.4-6.5-7.6-6.8-.2-.3-1.8-2.4-1.8-4.6s1.1-3.2 1.5-3.7c.4-.4.9-.5 1.2-.5h.9c.3 0 .7-.1 1 .8.4.9 1.3 3.2 1.4 3.4.1.2.2.5 0 .8-.1.3-.2.5-.4.7-.2.2-.4.5-.6.7-.2.2-.4.4-.2.8.2.4 1 1.7 2.2 2.7 1.5 1.3 2.8 1.7 3.2 1.9.4.2.6.2.9-.1.2-.3 1-1.2 1.3-1.6.3-.4.5-.3.9-.2.4.1 2.4 1.1 2.8 1.3.4.2.7.3.8.5.1.2.1 1.1-.3 2.1z" /></svg>)
}
function IconeInstagram(){
  return (<svg viewBox="0 0 48 48" width="100%" height="100%"><defs><radialGradient id="igGrad" cx="30%" cy="107%" r="150%"><stop offset="0%" stopColor="#fdf497" /><stop offset="5%" stopColor="#fdf497" /><stop offset="45%" stopColor="#fd5949" /><stop offset="60%" stopColor="#d6249f" /><stop offset="90%" stopColor="#285AEB" /></radialGradient></defs><rect width="48" height="48" rx="10" fill="url(#igGrad)" /><rect x="11" y="11" width="26" height="26" rx="7" fill="none" stroke="#FFF" strokeWidth="2.8" /><circle cx="24" cy="24" r="6.2" fill="none" stroke="#FFF" strokeWidth="2.8" /><circle cx="32.2" cy="15.8" r="1.7" fill="#FFF" /></svg>)
}

export default function Outdoor(){
  const [videos, setVideos] = useState([])
  const [cfg, setCfg] = useState({
    topo_texto: "NEGRET'S ASSISTÊNCIA CELL",
    ticker_texto: 'TROCA DE TELA R$ 99 - Apple - Samsung - Motorola',
    propaganda_titulo: 'GRANDES OFERTAS',
    propaganda_subtitulo: "Só hoje na Negret's",
    whatsapp_loja: '31982517147',
    whatsapp_mensagem: 'Olá! Vim pela TV',
    instagram_url: 'https://instagram.com/negrets.celulares',
    instagram_nome: '@negrets.celulares',
    qr_tipo: 'whatsapp',
    fonte_topo: 'Anton', fonte_titulo: 'Anton', fonte_letreiro: 'Inter', fonte_preco: 'Anton',
    tamanho_topo: 28, tamanho_titulo: 68, tamanho_letreiro: 20, tamanho_preco: 84,
    cor_topo_fundo: '#FFD700', cor_topo_texto: '#000000', cor_titulo: '#FFFFFF', cor_preco: '#FFD700', cor_preco_antigo: '#E5E5E5',
    cor_letreiro_fundo: '#000000', cor_letreiro_texto: '#FFFFFF', cor_barra_progresso: '#FFD700',
    velocidade_letreiro: 18,
    usar_propaganda: false, propaganda_imagem_url: '', propaganda_letreiro: 'OFERTA IMPERDIVEL: ATE 50% DE DESCONTO EM TODA A LOJA',
    slider_imagens: [], slider_intervalo: 4,
    mostrar_titulo: true,
    cor_painel_esquerdo: '#0A1E3C',
    cor_faixa_oferta_fundo: '#FFD700',
    cor_faixa_oferta_texto: '#000000',
    cor_rodape_fundo: '#0A1E3C',
    cor_rodape_texto: '#FFFFFF',
  })
  const [indice, setIndice] = useState(0)
  const [idxSlider, setIdxSlider] = useState(0)
  const [falhou, setFalhou] = useState(false)
  const [mostraPlay, setMostraPlay] = useState(false)
  const [progresso, setProgresso] = useState(0)
  const videoRef = useRef(null)
  const ytPlayerRef = useRef(null)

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
  const usarPropaganda = cfg.usar_propaganda || !videoAtual
  const vInfo = useMemo(()=> (videoAtual ? tipoVideo(videoAtual.video_url) : { tipo:'nenhum' }), [videoAtual])
  const imagensSlider = useMemo(()=>{
    const lista = Array.isArray(cfg.slider_imagens) ? cfg.slider_imagens.filter(Boolean) : []
    if(lista.length>0) return lista
    if(cfg.propaganda_imagem_url) return [cfg.propaganda_imagem_url]
    return []
  },[cfg.slider_imagens, cfg.propaganda_imagem_url])

  useEffect(()=>{
    if(vInfo.tipo !== 'youtube' || usarPropaganda) return
    const criarPlayer = () => {
      try{
        if(!window.YT || !window.YT.Player) return
        if(ytPlayerRef.current) { try{ ytPlayerRef.current.destroy() }catch(e){} }
        ytPlayerRef.current = new window.YT.Player('yt-player', {
          events: {
            onReady: (e) => {
              e.target.mute()
              e.target.playVideo()
              try{ e.target.setPlaybackQualityRange('hd2160', 'hd2160') }catch(err){}
              try{ e.target.setPlaybackQuality('hd2160') }catch(err){}
            },
            onStateChange: (e) => {}
          }
        })
        setTimeout(()=>{ try{ ytPlayerRef.current?.setPlaybackQualityRange('hd2160','hd2160'); ytPlayerRef.current?.setPlaybackQuality('hd2160') }catch(e){} }, 2000)
        setTimeout(()=>{ try{ ytPlayerRef.current?.setPlaybackQualityRange('hd2160','hd2160'); ytPlayerRef.current?.setPlaybackQuality('hd2160') }catch(e){} }, 5000)
      }catch(e){}
    }
    if(!window.YT){
      const s = document.createElement('script')
      s.src = 'https://www.youtube.com/iframe_api'
      s.async = true
      document.body.appendChild(s)
      window.onYouTubeIframeAPIReady = criarPlayer
    } else {
      criarPlayer()
    }
    return ()=>{ try{ ytPlayerRef.current?.destroy(); ytPlayerRef.current = null }catch(e){} }
  },[videoAtual?.id, indice, vInfo.tipo, usarPropaganda])

  useEffect(()=>{
    if(!usarPropaganda || imagensSlider.length<=1) return
    const intervalo = Math.max(2, Number(cfg.slider_intervalo)||4)*1000
    const t = setInterval(()=> setIdxSlider(prev=>(prev+1)%imagensSlider.length), intervalo)
    return ()=>clearInterval(t)
  },[usarPropaganda, imagensSlider.length, cfg.slider_intervalo])
  useEffect(()=>{ setFalhou(false); setMostraPlay(false); setProgresso(0) },[videoAtual?.id, indice])
  useEffect(()=>{
    if(vInfo.tipo!=='mp4' || usarPropaganda) return
    const v = videoRef.current
    if(!v) return
    v.muted = true; v.setAttribute('muted','')
    const p = v.play()
    if(p) p.then(()=>setMostraPlay(false)).catch(()=>setMostraPlay(true))
  },[videoAtual?.id, indice, vInfo.tipo, usarPropaganda])
  useEffect(()=>{ if(!falhou) return; const t=setTimeout(()=>{ setIndice(i=>i+1); setFalhou(false) },2500); return ()=>clearTimeout(t) },[falhou])

  useEffect(()=>{
    if(!videoAtual || usarPropaganda) return
    if(vInfo.tipo === 'youtube'){
      const t = setInterval(()=>{
        try{
          const p = ytPlayerRef.current
          if(p && p.getDuration && p.getCurrentTime){
            const dur = p.getDuration() || 0
            const cur = p.getCurrentTime() || 0
            if(dur > 0){
              setProgresso(Math.min(100, (cur/dur)*100))
              if(dur - cur < 0.5 && dur > 1) setIndice(i=>i+1)
            }
          }
        }catch(e){}
      }, 100)
      const fallback = setTimeout(()=> setIndice(i=>i+1), 7200*1000)
      return ()=>{ clearInterval(t); clearTimeout(fallback) }
    }
    if(vInfo.tipo === 'mp4'){
      const v = videoRef.current
      const t = setInterval(()=>{ if(v && v.duration) setProgresso(Math.min(100, (v.currentTime / v.duration)*100)) }, 100)
      return ()=>clearInterval(t)
    }
    return
  },[videoAtual?.id, indice, usarPropaganda, vInfo.tipo])

  const destravar = () => {
    setMostraPlay(false)
    const v = videoRef.current
    if(v){ v.muted=true; v.play().catch(()=>{}) }
    if(!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(()=>{})
  }

  // Obedece o painel
  const fonteTopo = cfg.fonte_topo || 'Anton'
  const fonteTitulo = cfg.fonte_titulo || 'Anton'
  const fonteLetreiro = cfg.fonte_letreiro || 'Inter'
  const fontePreco = cfg.fonte_preco || 'Anton'
  const tamTopo = (Number(cfg.tamanho_topo) || 28) * 1.35
  const tamTitulo = (Number(cfg.tamanho_titulo) || 68) * 1.05
  const tamLetreiro = (Number(cfg.tamanho_letreiro) || 20) * 1.35
  const tamPreco = (Number(cfg.tamanho_preco) || 84) * 1.05
  const velocidadeLetreiro = Number(cfg.velocidade_letreiro) || 18

  const selosAtual = videoAtual ? (videoAtual.selo||'').split(',').map(s=>s.trim()).filter(Boolean) : []
  const whatsLink = normalizaWhats(videoAtual?.whatsapp || cfg.whatsapp_loja || '31982517147', cfg.whatsapp_mensagem)
  const linkQR = cfg.qr_tipo==='instagram' && cfg.instagram_url ? cfg.instagram_url : whatsLink
  const isInsta = cfg.qr_tipo==='instagram'
  const textoLetreiro = usarPropaganda ? (cfg.propaganda_letreiro || cfg.ticker_texto) : cfg.ticker_texto
  const tituloExibir = usarPropaganda ? cfg.propaganda_titulo : videoAtual?.titulo
  const corPainel = cfg.cor_painel_esquerdo || '#0A1E3C'
  const corFaixaFundo = cfg.cor_faixa_oferta_fundo || cfg.cor_topo_fundo || '#FFD700'
  const corFaixaTexto = cfg.cor_faixa_oferta_texto || cfg.cor_topo_texto || '#000000'
  const corRodapeFundo = cfg.cor_rodape_fundo || corPainel
  const corRodapeTexto = cfg.cor_rodape_texto || '#FFFFFF'

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Anton&family=Archivo+Black&family=Archivo:wght@700;800;900&family=Alfa+Slab+One&family=Bangers&family=Barlow+Condensed:wght@700;800&family=Bebas+Neue&family=Fredoka:wght@600;700&family=Inter:wght@400;700;800;900&family=Lilita+One&family=Luckiest+Guy&family=Montserrat:wght@700;800;900&family=Oswald:wght@600;700&family=Poppins:wght@700;800;900&family=Righteous&family=Roboto+Condensed:wght@700&family=Russo+One&family=Titan+One&display=swap');
    *{box-sizing:border-box;user-select:none} body{margin:0;background:#000;overflow:hidden}
    @keyframes marq{from{transform:translateX(100%)}to{transform:translateX(-100%)}}
    .tv{width:100vw;height:100vh;height:100dvh;background:#000;color:#fff;display:flex;flex-direction:column;overflow:hidden;cursor:none;position:relative}
    /* FAIXA DE CIMA - igual ao print */
    .topo{flex-shrink:0;display:flex;align-items:center;justify-content:center;padding:14px 16px;text-align:center;line-height:1;font-weight:900;letter-spacing:.5px;z-index:100}
    /* MEIO - ESQUERDA TEXTO + DIREITA VIDEO - igual ao print */
    .meio{flex:1;display:flex;overflow:hidden;position:relative;background:#000}
    .esquerda{width:38%;flex-shrink:0;display:flex;flex-direction:column;justify-content:center;padding:2.2vw 2.2vw 1.6vw;position:relative;z-index:10}
    .titulo{font-weight:900;line-height:.92;text-transform:uppercase;text-shadow:0 4px 24px rgba(0,0,0,.3)}
    .preco-row{display:flex;gap:1vw;align-items:baseline;margin-top:1vw}
    .antigo{font-size:1.6vw;text-decoration:line-through;opacity:.8}
    .preco{font-weight:900;line-height:.9}
    .pagamento{font-size:1.3vw;font-weight:800;margin-top:.6vw;background:rgba(255,255,255,.12);display:inline-block;padding:.4vw .9vw;border-radius:999px}
    .qr-area{margin-top:1.4vw;display:flex;align-items:center;gap:1vw}
    .qr-box{background:#fff;padding:8px;border-radius:10px;flex-shrink:0}
    .qr-box img{width:7.5vw;height:7.5vw;display:block;min-width:90px;min-height:90px}
    .qr-lado{display:flex;flex-direction:column;gap:.6vw}
    .icones{display:flex;gap:.5vw}
    .icone{width:2.2vw;height:2.2vw;min-width:28px;min-height:28px;border-radius:8px;overflow:hidden}
    .qr-texto{font-size:1vw;font-weight:700;line-height:1.2;opacity:.9}
    .direita{flex:1;position:relative;overflow:hidden;background:#000}
    .video-wrap{position:absolute;inset:0;z-index:1;background:#000;overflow:hidden}
    .video-wrap video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .video-wrap iframe{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) scale(1.18);width:177.78vh;height:100vh;min-width:100vw;min-height:56.25vw;border:0;pointer-events:none}
    .video-wrap .bgimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .slider-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .selos{position:absolute;top:1vw;right:1vw;z-index:60;display:flex;gap:.5vw}
    .selo{background:#FF0000;color:#fff;font-weight:900;font-size:1vw;padding:.4vw .9vw;border-radius:999px}
    /* FAIXA DE OFERTA - igual ao print */
    .faixa-oferta{flex-shrink:0;overflow:hidden;white-space:nowrap;display:flex;align-items:center;height:52px;padding:0 16px;z-index:100}
    .faixa-oferta span{display:inline-block;font-weight:900;white-space:nowrap}
    /* RODAPE - igual ao print */
    .rodape{flex-shrink:0;display:flex;align-items:center;justify-content:center;gap:10px;height:42px;font-weight:700;font-size:1.1vw;z-index:100;padding:0 16px;text-align:center}
    .progress{height:5px;background:rgba(255,255,255,.15);flex-shrink:0}
    .progress i{display:block;height:100%;transition:width .1s linear}
    .play-btn{position:absolute;inset:0;z-index:200;background:rgba(0,0,0,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;cursor:pointer;border:0;width:100%;color:#fff}
    .play-btn b{font-size:3.5vw;background:#FFD700;color:#000;padding:1vw 2.2vw;border-radius:999px}
  `

  return (<><style>{css}</style>
  <div className="tv" onClick={destravar}>
    {/* TOPO */}
    <div className="topo" style={{ background: cfg.cor_topo_fundo || '#FFD700', color: cfg.cor_topo_texto || '#000', fontFamily: fonteTopo, fontSize: tamTopo }}>
      <span>{cfg.topo_texto}</span>
    </div>

    {/* MEIO */}
    <div className="meio">
      <div className="esquerda" style={{ background: corPainel }}>
        {cfg.mostrar_titulo && <div className="titulo" style={{ fontFamily: fonteTitulo, fontSize: tamTitulo, color: cfg.cor_titulo || '#FFFFFF' }}>{tituloExibir}</div>}
        {usarPropaganda ? (
          <div style={{ fontFamily: fonteLetreiro, fontSize: '1.6vw', marginTop: '0.8vw', lineHeight: 1.3, opacity: .95 }}>{cfg.propaganda_subtitulo}</div>
        ) : videoAtual ? (<>
          <div className="preco-row">
            {videoAtual.preco_antigo && <span className="antigo" style={{ fontFamily: fonteLetreiro, color: cfg.cor_preco_antigo || '#E5E5E5' }}>{videoAtual.preco_antigo}</span>}
            {videoAtual.preco_novo && <span className="preco" style={{ color: cfg.cor_preco || '#FFD700', fontFamily: fontePreco, fontSize: tamPreco }}>{videoAtual.preco_novo}</span>}
          </div>
          {videoAtual.pagamento && <div className="pagamento" style={{ fontFamily: fonteLetreiro }}>{videoAtual.pagamento}</div>}
        </>) : null}

        <div className="qr-area">
          <div className="qr-box"><img src={qrUrl(linkQR)} alt="QR" /></div>
          <div className="qr-lado">
            <div className="icones">
              <div className="icone"><IconeWhatsApp /></div>
              <div className="icone"><IconeInstagram /></div>
            </div>
            <div className="qr-texto" style={{ fontFamily: fonteLetreiro }}>
              Escaneie e chame<br />no WhatsApp
            </div>
          </div>
        </div>
      </div>

      <div className="direita">
        <div className="video-wrap">
          {videoAtual && !falhou && vInfo.tipo==='youtube' && (<iframe id="yt-player" key={videoAtual.id+'-'+indice} src={vInfo.embed} allow="autoplay; encrypted-media" title="video" />)}
          {videoAtual && !falhou && vInfo.tipo==='mp4' && (<video ref={videoRef} key={videoAtual.id+'-'+indice} src={vInfo.src} autoPlay muted playsInline preload="auto" onEnded={()=>setIndice(i=>i+1)} onError={()=>setFalhou(true)} />)}
          {videoAtual && falhou && (<img className="bgimg" src={thumb(videoAtual.video_url)} alt="" />)}
          {!videoAtual && imagensSlider.length>0 && (<img key={idxSlider} className="slider-img" src={imagensSlider[idxSlider]} alt="" />)}
        </div>
        {selosAtual.length>0 && !usarPropaganda && (<div className="selos">{selosAtual.map((s,i)=><div key={i} className="selo" style={{fontFamily:fonteTitulo}}>{s}</div>)}</div>)}
        {mostraPlay && videoAtual && (<button type="button" className="play-btn" onClick={destravar}><b>CLIQUE PARA DAR PLAY</b><small>So 1 vez</small></button>)}
      </div>
    </div>

    {/* FAIXA DE OFERTA - igual ao print */}
    <div className="faixa-oferta" style={{ background: corFaixaFundo }}>
      <span style={{ fontFamily: fonteLetreiro, fontSize: tamLetreiro, color: corFaixaTexto, animation: `marq ${velocidadeLetreiro}s linear infinite` }}>{textoLetreiro}</span>
    </div>

    {/* PROGRESSO */}
    <div className="progress"><i style={{ width: `${progresso}%`, background: cfg.cor_barra_progresso || '#FFD700' }} /></div>

    {/* RODAPE - igual ao print */}
    <div className="rodape" style={{ background: corRodapeFundo, color: corRodapeTexto, fontFamily: fonteLetreiro }}>
      <span>Siga-nos: {cfg.instagram_nome} | Acesse nosso site!</span>
    </div>
  </div></>)
}
