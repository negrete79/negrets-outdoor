'use client'
import { useEffect, useState, useRef } from 'react'
import { supabase } from '../../lib/supabase'

function toEmbed(url){
  if(!url) return {type:'mp4', src:''}
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  if(m) return {type:'yt', src:`https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&mute=1&loop=1&playlist=${m[1]}&controls=0&rel=0&playsinline=1`}
  const d = url.match(/\/d\/([a-zA-Z0-9_-]+)/)
  if(url.includes('drive.google.com') && d) return {type:'mp4', src:`https://drive.google.com/uc?export=download&id=${d[1]}`}
  return {type:'mp4', src:url}
}
function formataWhats(s){
  let n = (s||'').replace(/\D/g,'')
  if(n.startsWith('55') && n.length===13) n = n.slice(2)
  if(n.length===11) return `(${n.slice(0,2)}) ${n.slice(2,7)}-${n.slice(7)}`
  return s||''
}
function normalizaWhats(s, mensagem){
  let n = (s||'').replace(/\D/g,'')
  if(n.startsWith('55') && n.length===13) n = n.slice(2)
  if(!n) return ''
  const numero = (n.length===13 ? n : `55${n}`)
  const msg = (mensagem||'').trim()
  if(msg) return `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`
  return `https://wa.me/${numero}`
}
function normalizaInsta(s){
  let u = (s||'').trim()
  if(!u) return ''
  if(!u.startsWith('http')) u = 'https://' + u.replace(/^\/+/, '')
  return u
}
function qrUrl(link){
  if(!link) return ''
  return `https://api.qrserver.com/v1/create-qr-code/?size=800x800&margin=4&ecc=L&data=${encodeURIComponent(link)}`
}
function linkDoQR(cfg){
  if(cfg.qr_tipo==='instagram') return normalizaInsta(cfg.instagram_url)
  return normalizaWhats(cfg.whatsapp_loja, cfg.whatsapp_mensagem)
}
const WhatsIcon = ({size=14}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="#25D366"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.3-.7.8-.9 1-.2.2-.3.2-.6.1a6.7 6.7 0 0 1-3.4-3c-.3-.4 0-.5.1-.7l.4-.5c.1-.2.1-.3 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.9 2.9 4.6 4 .6.3 1.1.4 1.5.6.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.2-.2-.2-.5-.3z"/></svg>
)
const InstaIcon = ({size=14}) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><defs><linearGradient id="ig-tv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#feda75"/><stop offset=".5" stopColor="#d62976"/><stop offset="1" stopColor="#4f5bd5"/></linearGradient></defs><rect x="2" y="2" width="20" height="20" rx="5" fill="url(#ig-tv)"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="#fff" strokeWidth="2"/><circle cx="17.4" cy="6.6" r="1.3" fill="#fff"/></svg>
)
export default function Outdoor(){
  const [videos, setVideos] = useState([])
  const [index, setIndex] = useState(0)
  const videoRef = useRef(null)
  const [cfg, setCfg] = useState({ topo_texto:'NEGRET\'S CELULARES - OFERTAS', cor_topo:'#FFD700', cor_texto_topo:'#000000', cor_preco:'#FFD700', cor_progresso:'#FFD700', cor_rodape_inicio:'#FFD700', cor_rodape_fim:'#FF0000', qr_tipo:'whatsapp', ticker_texto:'TROCA DE TELA R$ 99 - Apple - Samsung - Motorola', mostrar_qr:true, mostrar_selo:true, mostrar_ticker:true, mostrar_titulo:true, whatsapp_loja:'31982517147', whatsapp_mensagem:'Olá! Vim pela TV', instagram_url:'https://instagram.com/negrets.celulares', instagram_nome:'@negrets.celulares', mostrar_instagram:true })
  const [travado, setTravado] = useState(true)
  const [emTelaCheia, setEmTelaCheia] = useState(false)
  const carregar = async () => {
    const { data } = await supabase.from('videos').select('*').eq('ativo', true).order('ordem', {ascending:true})
    if(!data) return
    setVideos(prev => JSON.stringify(prev) !== JSON.stringify(data) ? data : prev)
    if(data.length > 0) setIndex(i => i >= data.length ? 0 : i)
    if(data.length === 0) setVideos([])
  }
  const carregarCfg = async () => { const { data } = await supabase.from('config').select('*').eq('id',1).single(); if(data) setCfg(prev=>({...prev, ...data})) }
  useEffect(()=>{ carregar(); carregarCfg(); const t=setInterval(()=>{ carregar(); carregarCfg() },7000); return ()=>clearInterval(t) },[])
  useEffect(()=>{
    const checar = () => setEmTelaCheia(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', checar)
    return ()=> document.removeEventListener('fullscreenchange', checar)
  },[])
  const vAtual = videos.length ? videos[index % videos.length] : null
  const duracao = vAtual ? (parseInt(vAtual.duracao) || 60) : 60
  useEffect(()=>{
    if(!videos.length) return
    const t = setTimeout(()=> setIndex(i => (i+1) % videos.length), duracao * 1000)
    return ()=> clearTimeout(t)
  },[index, videos.length, duracao, vAtual?.id])
  useEffect(()=>{
    const canal = supabase.channel('outdoor-final-v12').on('postgres_changes',{event:'*',schema:'public',table:'comando'},(p)=>{
      const acao = p.new?.acao
      if(acao==='next') setIndex(i => (i+1) % videos.length)
      if(acao==='play') videoRef.current?.play()
      if(acao==='pause') videoRef.current?.pause()
      if(acao==='desbloquear_tela') setTravado(false)
      if(acao==='travar_tela') setTravado(true)
      if(acao==='tela_cheia') document.documentElement.requestFullscreen?.()
    }).subscribe()
    return ()=> supabase.removeChannel(canal)
  },[videos.length])
  useEffect(()=>{ const c2 = supabase.channel('videos-mudou').on('postgres_changes',{event:'*',schema:'public',table:'videos'},()=>{ carregar() }).subscribe(); return ()=> supabase.removeChannel(c2) },[])
  useEffect(()=>{ const c3 = supabase.channel('config-mudou').on('postgres_changes',{event:'*',schema:'public',table:'config'},()=>{ carregarCfg() }).subscribe(); return ()=> supabase.removeChannel(c3) },[])
  const expandir = (e) => { e.stopPropagation(); document.documentElement.requestFullscreen?.(); setEmTelaCheia(true) }
  const degrade = `linear-gradient(90deg, ${cfg.cor_rodape_inicio||'#FFD700'}, ${cfg.cor_rodape_fim||'#FF0000'})`
  const css = `
    *{margin:0;padding:0;box-sizing:border-box} html,body{background:#000;overflow:hidden}
    .tv{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;background:#000;overflow:hidden;font-family:Inter,system-ui,sans-serif}
    .bg{position:absolute;inset:0;background:#000} .bg video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .yt{position:absolute;inset:0;overflow:hidden;background:#000} .yt iframe{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:177.78vh;height:100vh;min-width:100vw;min-height:56.25vw;border:0}
    .sombra{position:absolute;inset:0;background:linear-gradient(to bottom, rgba(0,0,0,.6) 0%, transparent 30%, transparent 40%, rgba(0,0,0,.95) 100%);pointer-events:none;z-index:2}
    .topo{position:absolute;top:0;left:0;right:0;font-weight:900;text-align:center;padding:12px 8px;font-size:22px;z-index:10;background:${cfg.cor_topo};color:${cfg.cor_texto_topo}}
    .badge{position:absolute;top:62px;right:12px;background:#FF0000;color:#fff;font-weight:900;padding:8px 14px;border-radius:999px;z-index:10}
    .btn-expandir{position:absolute;top:100px;right:12px;background:rgba(0,0,0,.18);color:rgba(255,255,255,.45);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:8px 11px;font-size:11px;z-index:40;cursor:pointer}
    .bottom{position:absolute;left:0;right:0;bottom:0;z-index:10;color:#fff;padding:0 20px 68px;display:flex;gap:16px;align-items:flex-end}
    .left{flex:1;min-width:0} .titulo{font-size:56px;font-weight:900;line-height:.95;text-shadow:0 4px 20px #000;text-transform:uppercase}
    .precos{display:flex;align-items:center;gap:12px;margin:8px 0;flex-wrap:wrap} .antigo{font-size:26px;color:#ddd;text-decoration:line-through;text-shadow:0 2px 8px #000} .novo{font-size:64px;font-weight:900;color:${cfg.cor_preco};line-height:1;text-shadow:0 4px 20px #000} .pix{background:#22c55e;color:#fff;font-weight:900;padding:8px 16px;border-radius:999px;font-size:16px}
    .contatos{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap} .contatos span{background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.25);padding:6px 10px;border-radius:999px;font-size:13px;font-weight:700;display:flex;gap:5px;align-items:center}
    .barra{height:4px;background:rgba(255,255,255,.25);border-radius:99px;overflow:hidden;margin:8px 0} .barra div{height:100%;background:${cfg.cor_progresso};animation:prog linear forwards} @keyframes prog{from{width:0}to{width:100%}}
    .ticker{position:absolute;left:0;right:0;bottom:0;width:100%;background:${degrade};padding:14px 0 12px;white-space:nowrap;overflow:hidden;font-weight:800;font-size:18px;color:#fff;z-index:15} .ticker span{display:inline-block;animation:marquee 16s linear infinite;padding-left:100%} @keyframes marquee{to{transform:translateX(-100%)}}
    .qr-box{flex-shrink:0;text-align:center;z-index:20} .qr{background:#fff;border-radius:16px;padding:14px;box-shadow:0 4px 20px rgba(0,0,0,.6)} .qr img{width:180px;height:180px;display:block;image-rendering:pixelated} .qr-label{margin-top:8px;background:#fff;color:#000;font-weight:900;font-size:16px;border-radius:999px;padding:8px 12px;display:flex;gap:6px;align-items:center;justify-content:center}
    @media (orientation: portrait){ .topo{font-size:15px;padding:10px 4px} .badge{font-size:11px;padding:6px 10px;top:52px} .bottom{flex-direction:column;align-items:flex-start;gap:10px;padding:0 14px 68px} .titulo{font-size:32px} .novo{font-size:38px} .antigo{font-size:16px} .pix{font-size:12px;padding:6px 10px} .ticker{font-size:13px} .qr-box{position:absolute;right:14px;bottom:110px} .qr{padding:10px} .qr img{width:110px;height:110px} .qr-label{font-size:12px} }
  `
  if(!vAtual) return (<><style>{css}</style><div style={{width:'100vw',height:'100vh',background:'#000',color:'#FFD700',display:'flex',alignItems:'center',justifyContent:'center',fontSize:24,fontWeight:900,textAlign:'center'}}>NEGRET'S CELULARES<br/>AGUARDANDO VÍDEO...</div>{!emTelaCheia && <button className="btn-expandir" onClick={expandir}>⛶</button>}</>)
  const v = vAtual
  const emb = toEmbed(v.video_url)
  const qrData = linkDoQR(cfg)
  const qr = qrUrl(qrData)
  const whatsLoja = cfg.whatsapp_loja ? formataWhats(cfg.whatsapp_loja) : ''
  const selo = (v.selo || '').trim()
  const pagamento = (v.pagamento || '').trim()
  return (<><style>{css}</style><div className="tv">
    <div className="bg">{emb.type==='yt' ? <div className="yt"><iframe key={v.id+'-'+index} src={emb.src} allow="autoplay; encrypted-media" allowFullScreen /></div> : <video ref={videoRef} key={v.id+'-'+index} src={emb.src} autoPlay muted playsInline onEnded={()=> setIndex(i => (i+1) % videos.length)} />}</div>
    <div className="sombra" /><div className="topo">{cfg.topo_texto}</div>
    {cfg.mostrar_selo && selo && <div className="badge">{selo}</div>}
    {!emTelaCheia && <button className="btn-expandir" onClick={expandir}>⛶ TELA CHEIA</button>}
    <div className="bottom"><div className="left">{cfg.mostrar_titulo && <div className="titulo">{v.titulo}</div>}<div className="precos">{v.preco_antigo && <span className="antigo">{v.preco_antigo}</span>}{v.preco_novo && <span className="novo">{v.preco_novo}</span>}{pagamento && <span className="pix">{pagamento}</span>}</div>{(cfg.mostrar_instagram && cfg.instagram_nome) && <div className="contatos"><span><InstaIcon size={14} /> {cfg.instagram_nome}</span>{whatsLoja && <span><WhatsIcon size={14} /> {whatsLoja}</span>}</div>}<div className="barra"><div key={v.id+'-'+index} style={{animationDuration: duracao+'s'}} /></div></div>
    {cfg.mostrar_qr && qr && <div className="qr-box"><div className="qr"><img src={qr} alt="QR Code - escaneie" /></div><div className="qr-label">{cfg.qr_tipo==='instagram' ? <><InstaIcon size={18} /> Instagram</> : <><WhatsIcon size={18} /> WhatsApp</>}</div></div>}</div>
    {cfg.mostrar_ticker && <div className="ticker"><span>{cfg.mostrar_titulo ? v.titulo+' por '+v.preco_novo+' - ' : ''}{cfg.ticker_texto} {pagamento ? ' - '+pagamento : ''} {cfg.mostrar_instagram && cfg.instagram_nome ? ' - '+cfg.instagram_nome : ''} -&nbsp;</span></div>}
  </div></>)
}
