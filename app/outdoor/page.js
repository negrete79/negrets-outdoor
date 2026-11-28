'use client'
import { useEffect, useState, useRef } from 'react'
import { supabase } from '../../lib/supabase'

function toEmbed(url){
  if(!url) return {type:'mp4', src:''}
  // YouTube watch / shorts / youtu.be -> embed com autoplay
  let m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  if(m) return {type:'yt', src:`https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&mute=1&loop=1&playlist=${m[1]}&controls=0&rel=0&playsinline=1`}
  // Google Drive
  let d = url.match(/\/d\/([a-zA-Z0-9_-]+)/)
  if(url.includes('drive.google.com') && d) return {type:'mp4', src:`https://drive.google.com/uc?export=download&id=${d[1]}`}
  return {type:'mp4', src:url}
}

export default function Outdoor(){
  const [videos, setVideos] = useState([])
  const [index, setIndex] = useState(0)
  const [tocar, setTocar] = useState(false)
  const videoRef = useRef(null)

  const carregar = async () => {
    const { data } = await supabase.from('videos').select('*').eq('ativo', true).order('ordem', {ascending:true})
    if(data && data.length) setVideos(data)
  }
  useEffect(()=>{ carregar(); const t=setInterval(carregar,10000); return ()=>clearInterval(t) },[])

  useEffect(()=>{
    const canal = supabase.channel('comando2').on('postgres_changes',{event:'UPDATE',schema:'public',table:'comando'},(p)=>{
      if(p.new.acao==='next') setIndex(i=> (i+1)%videos.length)
      if(p.new.acao==='play'){ videoRef.current?.play(); setTocar(true) }
      if(p.new.acao==='pause') videoRef.current?.pause()
    }).subscribe()
    return ()=> supabase.removeChannel(canal)
  },[videos.length])

  // Toca sozinho quando trocar de vídeo
  useEffect(()=>{ if(tocar && videoRef.current) videoRef.current.play().catch(()=>{}) },[index, tocar])

  const css = `
    *{margin:0;padding:0;box-sizing:border-box}
    html,body{width:100%;height:100%;background:#000;overflow:hidden}
    .tv{position:fixed;inset:0;width:100dvw;height:100dvh;background:#000;overflow:hidden;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column}
    .topo{background:#FFD700;color:#000;font-weight:900;text-align:center;padding:clamp(6px,1.5vh,12px) 8px;font-size:clamp(16px,4vw,24px);line-height:1.1;z-index:10}
    .meio{flex:1;position:relative;background:#000;min-height:0}
    .meio video,.meio iframe{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border:0}
    .badge{position:absolute;top:10px;right:10px;background:#FF0000;color:#fff;font-weight:900;padding:8px 14px;border-radius:999px;font-size:clamp(12px,3vw,18px);z-index:10}
    .play-btn{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:20;background:rgba(0,0,0,.6);border:0;cursor:pointer}
    .play-btn span{font-size:clamp(60px,18vw,110px)}
    .bottom{background:linear-gradient(transparent,#000 25%);margin-top:-80px;padding:70px 16px 0;color:#fff;z-index:10;position:relative}
    .titulo{font-size:clamp(32px,9vw,64px);font-weight:900;line-height:.9;text-shadow:0 4px 20px #000;text-transform:uppercase;word-break:break-word}
    .precos{display:flex;align-items:center;gap:10px;margin:10px 0;flex-wrap:wrap}
    .antigo{font-size:clamp(18px,5vw,28px);color:#ccc;text-decoration:line-through}
    .novo{font-size:clamp(34px,10vw,62px);font-weight:900;color:#FFD700;line-height:1}
    .pix{background:#22c55e;color:#fff;font-weight:900;padding:6px 12px;border-radius:999px;font-size:clamp(12px,3.5vw,18px)}
    .ticker{background:#000;border-top:3px solid #FFD700;padding:10px 0;white-space:nowrap;overflow:hidden;font-weight:800;font-size:clamp(14px,4vw,20px);color:#FFD700}
    .ticker span{display:inline-block;animation:marquee 16s linear infinite}
    @keyframes marquee{from{transform:translateX(100vw)}to{transform:translateX(-100%)}}
    .whats{position:absolute;bottom:110px;right:10px;background:#fff;color:#000;border-radius:999px;padding:8px 12px;font-weight:900;z-index:11;font-size:clamp(11px,3vw,15px)}
  `

  if(!videos.length) return (<><style>{css}</style><div style={{width:'100dvw',height:'100dvh',background:'#000',color:'#FFD700',display:'flex',alignItems:'center',justifyContent:'center',fontSize:24,fontWeight:900,textAlign:'center',padding:20}}>NEGRET'S<br/>AGUARDANDO VÍDEO...</div></>)

  const v = videos[index % videos.length]
  const emb = toEmbed(v.video_url)

  return (<><style>{css}</style>
    <div className="tv">
      <div className="topo">★ NEGRET'S CELULARES ★ BLACK FRIDAY ★</div>
      <div className="meio">
        <div className="badge">🔥 OFERTA</div>
        {emb.type==='yt'
          ? <iframe key={v.id} src={emb.src} allow="autoplay; encrypted-media" allowFullScreen />
          : <video ref={videoRef} key={v.id} src={emb.src} autoPlay muted loop playsInline onEnded={()=>setIndex((index+1)%videos.length)} />
        }
        {!tocar && emb.type==='mp4' && (
          <button className="play-btn" onClick={()=>{ setTocar(true); videoRef.current?.play() }}><span>▶️</span></button>
        )}
        <div className="whats">WhatsApp (31) 98251-7147</div>
      </div>
      <div className="bottom">
        <div className="titulo">{v.titulo}</div>
        <div className="precos"><span className="antigo">{v.preco_antigo}</span><span className="novo">{v.preco_novo}</span><span className="pix">PAGUE NO PIX</span></div>
        <div style={{fontSize:13,opacity:.8,marginBottom:10}}>{index+1} / {videos.length} • {v.loja}</div>
        <div className="ticker"><span>➤ BLACK FRIDAY ➤ {v.titulo} por {v.preco_novo} ➤ TROCA DE TELA R$ 99 ➤ PAGUE NO PIX ➤ Apple • Samsung • Motorola ➤&nbsp;</span></div>
      </div>
    </div>
  </>)
}
