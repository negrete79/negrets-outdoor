'use client'
import { useEffect, useState, useRef } from 'react'
import { supabase } from '../../lib/supabase'

function toEmbed(url){
  if(!url) return {type:'mp4', src:''}
  let m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  if(m) return {type:'yt', src:`https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&mute=1&loop=1&playlist=${m[1]}&controls=0&rel=0&playsinline=1&modestbranding=1`}
  let d = url.match(/\/d\/([a-zA-Z0-9_-]+)/)
  if(url.includes('drive.google.com') && d) return {type:'mp4', src:`https://drive.google.com/uc?export=download&id=${d[1]}`}
  return {type:'mp4', src:url}
}

export default function Outdoor(){
  const [videos, setVideos] = useState([])
  const [index, setIndex] = useState(0)
  const [orient, setOrient] = useState(0) // força redesenhar ao virar
  const videoRef = useRef(null)

  const carregar = async () => {
    const { data } = await supabase.from('videos').select('*').eq('ativo', true).order('ordem', {ascending:true})
    if(data && data.length) setVideos(data)
  }
  useEffect(()=>{ carregar(); const t=setInterval(carregar,10000); return ()=>clearInterval(t) },[])

  // CORRIGE VIRAR A TELA
  useEffect(()=>{
    const fix = () => {
      // Recalcula altura real da tela ao virar
      const h = window.innerHeight
      document.documentElement.style.setProperty('--vh', (h * 0.01) + 'px')
      setOrient(window.innerWidth + window.innerHeight)
    }
    fix()
    window.addEventListener('resize', fix)
    window.addEventListener('orientationchange', ()=> setTimeout(fix, 300))
    return ()=>{ window.removeEventListener('resize', fix); window.removeEventListener('orientationchange', fix) }
  },[])

  useEffect(()=>{
    const canal = supabase.channel('comando-outdoor3').on('postgres_changes',{event:'UPDATE',schema:'public',table:'comando'},(p)=>{
      if(p.new.acao==='next') setIndex(i=> (i+1)%videos.length)
      if(p.new.acao==='play') videoRef.current?.play()
      if(p.new.acao==='pause') videoRef.current?.pause()
    }).subscribe()
    return ()=> supabase.removeChannel(canal)
  },[videos.length])

  const css = `
    *{margin:0;padding:0;box-sizing:border-box}
    html,body,#__next{width:100%;height:100%;background:#000;overflow:hidden}
    .tv{position:fixed;top:0;left:0;right:0;bottom:0;width:100vw;width:100%;height:100vh;height:calc(var(--vh, 1vh) * 100);height:100dvh;background:#000;overflow:hidden;font-family:Inter,system-ui,sans-serif}
    .bg{position:absolute;inset:0;width:100%;height:100%;background:#000;overflow:hidden}
    .bg video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
    .yt-wrap{position:absolute;inset:0;overflow:hidden;background:#000;display:flex;align-items:center;justify-content:center}
    .yt-wrap iframe{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:100vw;height:56.25vw;min-height:100vh;min-height:calc(var(--vh, 1vh) * 100);min-width:177.77vh;min-width:177.77dvh;border:0;pointer-events:none}
    .sombra{position:absolute;inset:0;background:linear-gradient(to bottom, rgba(0,0,0,.55) 0%, transparent 25%, transparent 45%, rgba(0,0,0,.95) 100%);pointer-events:none;z-index:2}
    .topo{position:absolute;top:0;left:0;right:0;background:#FFD700;color:#000;font-weight:900;text-align:center;padding:10px 8px;font-size:clamp(16px,4vw,24px);line-height:1.1;z-index:10;white-space:nowrap;overflow:hidden}
    .badge{position:absolute;top:64px;right:12px;background:#FF0000;color:#fff;font-weight:900;padding:8px 14px;border-radius:999px;font-size:clamp(12px,3vw,18px);z-index:10}
    .whats{position:absolute;top:64px;left:12px;background:#fff;color:#000;border-radius:999px;padding:8px 12px;font-weight:900;z-index:10;font-size:clamp(11px,3vw,15px)}
    .bottom{position:absolute;left:0;right:0;bottom:0;z-index:10;color:#fff;padding:0 16px 0}
    .titulo{font-size:clamp(30px,9vw,72px);font-weight:900;line-height:.9;text-shadow:0 4px 20px #000;text-transform:uppercase;word-break:break-word}
    .precos{display:flex;align-items:center;gap:10px;margin:10px 0;flex-wrap:wrap}
    .antigo{font-size:clamp(18px,5vw,30px);color:#ddd;text-decoration:line-through;text-shadow:0 2px 8px #000}
    .novo{font-size:clamp(36px,11vw,80px);font-weight:900;color:#FFD700;line-height:1;text-shadow:0 4px 20px #000}
    .pix{background:#22c55e;color:#fff;font-weight:900;padding:7px 14px;border-radius:999px;font-size:clamp(12px,3.5vw,18px)}
    .contador{font-size:13px;opacity:.9;margin-bottom:10px;text-shadow:0 2px 8px #000}
    .ticker{background:#000;border-top:3px solid #FFD700;padding:11px 0;white-space:nowrap;overflow:hidden;font-weight:800;font-size:clamp(14px,4vw,20px);color:#FFD700;margin:0 -16px}
    .ticker span{display:inline-block;animation:marquee 16s linear infinite;padding-left:100vw}
    @keyframes marquee{to{transform:translateX(-100%)}}
    @media (orientation: landscape){
      .titulo{font-size:clamp(28px,6vw,52px)}
      .novo{font-size:clamp(28px,7vw,52px)}
      .bottom{padding-bottom:0}
    }
  `

  if(!videos.length) return (<><style>{css}</style><div style={{width:'100vw',height:'100vh',background:'#000',color:'#FFD700',display:'flex',alignItems:'center',justifyContent:'center',fontSize:24,fontWeight:900,textAlign:'center',padding:20}}>NEGRET'S CELULARES<br/>AGUARDANDO VÍDEO...</div></>)

  const v = videos[index % videos.length]
  const emb = toEmbed(v.video_url)

  return (<><style>{css}</style>
    <div className="tv" key={orient}>
      <div className="bg">
        {emb.type==='yt'
          ? <div className="yt-wrap"><iframe key={v.id + '-' + orient} src={emb.src} allow="autoplay; encrypted-media" allowFullScreen /></div>
          : <video ref={videoRef} key={v.id + '-' + orient} src={emb.src} autoPlay muted loop playsInline onEnded={()=>setIndex((index+1)%videos.length)} />
        }
      </div>
      <div className="sombra" />
      <div className="topo">NEGRET'S CELULARES - BLACK FRIDAY</div>
      <div className="whats">WhatsApp (31) 98251-7147</div>
      <div className="badge">OFERTA</div>
      <div className="bottom">
        <div className="titulo">{v.titulo}</div>
        <div className="precos"><span className="antigo">{v.preco_antigo}</span><span className="novo">{v.preco_novo}</span><span className="pix">PAGUE NO PIX</span></div>
        <div className="contador">{index+1} / {videos.length} - {v.loja}</div>
        <div className="ticker"><span>BLACK FRIDAY - {v.titulo} por {v.preco_novo} - TROCA DE TELA R$ 99 - PAGUE NO PIX - Apple - Samsung - Motorola -&nbsp;</span></div>
      </div>
    </div>
  </>)
}
