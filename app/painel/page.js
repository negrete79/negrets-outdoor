'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

function soNumero(s){ return (s||'').replace(/\D/g,'') }
function normalizaWhats(s, mensagem){
  let n = soNumero(s)
  if(n.startsWith('55') && n.length===13) n = n.slice(2)
  if(!n) return ''
  const numero = (n.length===13 ? n : `55${n}`)
  const msg = (mensagem||'').trim()
  return msg ? `https://wa.me/${numero}?text=${encodeURIComponent(msg)}` : `https://wa.me/${numero}`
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
function thumb(url){
  const m = (url||'').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  if(m) return `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`
  return url || ''
}
function qrUrl(link){
  if(!link) return ''
  return `https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=2&ecc=L&data=${encodeURIComponent(link)}`
}
function linkDoQR(cfg, videoAtual){
  if(cfg.qr_tipo==='instagram') return normalizaInsta(cfg.instagram_url)
  const whats = (videoAtual?.whatsapp) || (cfg.usar_propaganda ? cfg.propaganda_whatsapp : '') || cfg.whatsapp_loja
  return normalizaWhats(whats, cfg.whatsapp_mensagem)
}
const WhatsIcon = ({size=16}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="#25D366"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.3-.7.8-.9 1-.2.2-.3.2-.6.1a6.7 6.7 0 0 1-3.4-3c-.3-.4 0-.5.1-.7l.4-.5c.1-.2.1-.3 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.9 2.9 4.6 4 .6.3 1.1.4 1.5.6.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.2-.2-.2-.5-.3z"/></svg>
)
const InstaIcon = ({size=16}) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><defs><linearGradient id="ig" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#feda75"/><stop offset=".5" stopColor="#d62976"/><stop offset="1" stopColor="#4f5bd5"/></linearGradient></defs><rect x="2" y="2" width="20" height="20" rx="5" fill="url(#ig)"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="#fff" strokeWidth="2"/><circle cx="17.4" cy="6.6" r="1.3" fill="#fff"/></svg>
)
function Card({ico, cor, titulo, desc, valor, onClick}){
  return (
    <div className="card" onClick={onClick}>
      <div className="ico" style={{background:cor}}>{ico}</div>
      <h3>{titulo}</h3><p>{desc}</p>
      {valor && <span className="valor">{valor}</span>}
    </div>
  )
}
function ModalShell({titulo, subtitulo, children, onSalvar, textoSalvar='💾 Salvar', onFechar}){
  return (
    <div className="overlay" onMouseDown={(e)=>{ if(e.target===e.currentTarget) onFechar() }}>
      <div className="modal" onMouseDown={(e)=>e.stopPropagation()}>
        <div className="modal-head"><div><h2>{titulo}</h2><p>{subtitulo}</p></div><button type="button" className="fechar" onClick={onFechar}>✕</button></div>
        {children}
        <div className="modal-foot"><button type="button" className="btn btn-dark" onClick={onFechar}>Cancelar</button><button type="button" className="btn btn-gold" onClick={onSalvar}>{textoSalvar}</button></div>
      </div>
    </div>
  )
}
function BlocoFume({cfg, setCfg}){
  return (<>
    <span className="label">🌫️ Fume - em cima, embaixo e dos lados</span>
    <div className="sw"><div><b>Fume em cima</b></div><button type="button" style={{background:cfg.fume_cima?'#22c55e':'#ddd',color:'#fff'}} onClick={()=>setCfg({...cfg, fume_cima:!cfg.fume_cima})}>{cfg.fume_cima?'LIGADO':'DESLIGADO'}</button></div>
    <div className="sw"><div><b>Fume embaixo</b></div><button type="button" style={{background:cfg.fume_baixo?'#22c55e':'#ddd',color:'#fff'}} onClick={()=>setCfg({...cfg, fume_baixo:!cfg.fume_baixo})}>{cfg.fume_baixo?'LIGADO':'DESLIGADO'}</button></div>
    <div className="sw"><div><b>Fume dos lados</b></div><button type="button" style={{background:cfg.fume_lados?'#22c55e':'#ddd',color:'#fff'}} onClick={()=>setCfg({...cfg, fume_lados:!cfg.fume_lados})}>{cfg.fume_lados?'LIGADO':'DESLIGADO'}</button></div>
    <span className="label">Intensidade do fume: {cfg.fume_intensidade}%</span>
    <input className="range" type="range" min="0" max="95" value={cfg.fume_intensidade} onChange={e=>setCfg({...cfg, fume_intensidade:parseInt(e.target.value)})} />
  </>)
}
const FONTES = [
  { nome:'Anton - Grossa, Outdoor', valor:"'Anton', sans-serif", demo:'GRANDES OFERTAS' },
  { nome:'Bebas Neue - Alta e fina', valor:"'Bebas Neue', sans-serif", demo:'GRANDES OFERTAS' },
  { nome:'Oswald - Forte', valor:"'Oswald', sans-serif", demo:'GRANDES OFERTAS' },
  { nome:'Poppins Black', valor:"'Poppins', sans-serif", demo:'Grandes Ofertas', peso:900 },
  { nome:'Montserrat Extra Bold', valor:"'Montserrat', sans-serif", demo:'Grandes Ofertas', peso:800 },
  { nome:'Inter - Moderna', valor:"'Inter', sans-serif", demo:'Grandes Ofertas', peso:800 },
]
const PRESETS = [
  { nome:'Clássico', topo:'#FFD700', textoTopo:'#000000', preco:'#FFD700', barra:'#FFD700' },
  { nome:'Vibrante', topo:'#FF0000', textoTopo:'#FFFFFF', preco:'#FFD700', barra:'#FF0000' },
  { nome:'Elegante', topo:'#111111', textoTopo:'#FFD700', preco:'#FFFFFF', barra:'#FFD700' },
  { nome:'Pastel', topo:'#FFD6A5', textoTopo:'#333333', preco:'#FF6B6B', barra:'#FFD6A5' },
  { nome:'Verde', topo:'#22C55E', textoTopo:'#FFFFFF', preco:'#FFD700', barra:'#22C55E' },
  { nome:'Azul', topo:'#2563EB', textoTopo:'#FFFFFF', preco:'#FFD700', barra:'#2563EB' },
]
const DEGRADES = [
  { nome:'Amarelo → Vermelho', inicio:'#FFD700', fim:'#FF0000' },
  { nome:'Verde → Azul', inicio:'#22C55E', fim:'#2563EB' },
  { nome:'Rosa → Roxo', inicio:'#F472B6', fim:'#7C3AED' },
  { nome:'Laranja → Rosa', inicio:'#FB923C', fim:'#EC4899' },
  { nome:'Azul → Ciano', inicio:'#2563EB', fim:'#06B6D4' },
  { nome:'Preto → Dourado', inicio:'#111111', fim:'#FFD700' },
]
const SELOS_OPCOES = ['OFERTA','PROMOÇÃO','SÓ HOJE','IMPERDÍVEL','NOVIDADE','LIQUIDAÇÃO','BLACK','TOP VENDAS','-50%','2ª UNIDADE GRÁTIS']
const MENSAGENS_PRONTAS = ['Olá! Vim pela TV','Olá! Quero saber o preço','Olá! Ainda disponível?','Olá! Quero fazer um pedido','Olá! Vocês fazem entrega?']

export default function Painel(){
  const [logado, setLogado] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [senha, setSenha] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [modal, setModal] = useState(null)
  const [abaRodape, setAbaRodape] = useState('prontos')
  const [abaCores, setAbaCores] = useState('prontos')
  const [videos, setVideos] = useState([])
  const [msg, setMsg] = useState('')
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState({ titulo:'', preco_antigo:'', preco_novo:'', video_url:'', whatsapp:'31982517147', selo:'', selos:[], selo_personalizado:'', pagamento:'', duracao:60, qr_tamanho_video:70, qr_posicao:'esquerda' })
  const [cfg, setCfg] = useState({ topo_texto:"NEGRET'S ASSISTÊNCIA CELL - OFERTAS", cor_topo:'#FFD700', cor_texto_topo:'#000000', cor_preco:'#FFD700', cor_progresso:'#FFD700', cor_rodape_inicio:'#FFD700', cor_rodape_fim:'#FF0000', qr_tipo:'whatsapp', ticker_texto:'TROCA DE TELA R$ 99 - Apple - Samsung - Motorola', mostrar_qr:true, mostrar_selo:true, mostrar_ticker:true, mostrar_titulo:true, whatsapp_loja:'31982517147', whatsapp_mensagem:'Olá! Vim pela TV', instagram_url:'https://instagram.com/negrets.celulares', instagram_nome:'@negrets.celulares', mostrar_instagram:true, fonte_titulo:"'Anton', sans-serif", fonte_texto:"'Inter', sans-serif", fonte_global:"'Anton', sans-serif", aplicar_fonte_tudo:true, cor_barra:'#FFD700', cor_letras_barra:'#000000', propaganda_titulo:'GRANDES OFERTAS', propaganda_subtitulo:"Só hoje na Negret's", propaganda_cor_fundo:'#111111', usar_propaganda:false, propaganda_imagem_url:'', propaganda_letreiro:'PROMOÇÃO IMPERDÍVEL - SÓ HOJE', propaganda_whatsapp:'31982517147', propaganda_qr_tamanho:70, fume_cima:true, fume_baixo:true, fume_lados:false, fume_intensidade:70, qr_tamanho:70, slider_imagens:[], slider_intervalo:4, mostrar_slider_quando_sem_video:true, nova_imagem_slider:'' })
  const [velocidade, setVelocidade] = useState(16)
  const [direcao, setDirecao] = useState('esq')
  const [instalavel, setInstalavel] = useState(null)

  useEffect(()=>{ if(localStorage.getItem('negrets_logado')==='true') setLogado(true); setCarregando(false) },[])
  useEffect(()=>{ const h=(e)=>{ e.preventDefault(); setInstalavel(e) }; window.addEventListener('beforeinstallprompt', h); return ()=>window.removeEventListener('beforeinstallprompt', h) },[])
  const carregar = async () => { const { data } = await supabase.from('videos').select('*').order('ordem',{ascending:true}); if(data) setVideos(data) }
  const carregarCfg = async () => { const { data } = await supabase.from('config').select('*').eq('id',1).single(); if(data) setCfg(prev=>({...prev, ...data})) }
  useEffect(()=>{ if(logado){ carregar(); carregarCfg() } },[logado])
  useEffect(()=>{ document.body.style.overflow = modal ? 'hidden' : ''; return ()=>{ document.body.style.overflow = '' } },[modal])
  const login = () => { if(senha==='negrets123'){ localStorage.setItem('negrets_logado','true'); setLogado(true) } else alert('Senha incorreta!') }
  const sair = () => { localStorage.removeItem('negrets_logado'); setLogado(false); setSenha('') }
  const limparForm = () => { setEditId(null); setForm({titulo:'', preco_antigo:'', preco_novo:'', video_url:'', whatsapp:'31982517147', selo:'', selos:[], selo_personalizado:'', pagamento:'', duracao:60, qr_tamanho_video:70, qr_posicao:'esquerda'}) }
  const editar = (v) => { const lista = (v.selo||'').split(',').map(s=>s.trim()).filter(Boolean); setEditId(v.id); setForm({ titulo:v.titulo ?? '', preco_antigo:v.preco_antigo ?? '', preco_novo:v.preco_novo ?? '', video_url:v.video_url ?? '', whatsapp:v.whatsapp ?? '', selo:v.selo ?? '', selos:lista, selo_personalizado:'', pagamento:v.pagamento ?? '', duracao:v.duracao ?? 60, qr_tamanho_video:v.qr_tamanho_video||70, qr_posicao:v.qr_posicao||'esquerda' }); setModal('videos'); setMsg('Editando: '+v.titulo) }
  const salvarVideo = async () => {
    if(!form.titulo || !form.video_url) return alert('Preencha título e link do vídeo')
    const dados = { titulo:form.titulo, preco_antigo:form.preco_antigo, preco_novo:form.preco_novo, video_url:form.video_url, whatsapp:soNumero(form.whatsapp), qr_link:normalizaWhats(form.whatsapp, cfg.whatsapp_mensagem), selo:form.selos.join(', '), pagamento:(form.pagamento||'').trim(), duracao: parseInt(form.duracao)||60, qr_tamanho_video:form.qr_tamanho_video, qr_posicao:form.qr_posicao }
    if(editId){ const { error } = await supabase.from('videos').update(dados).eq('id',editId); if(error) return alert(error.message); setMsg('Vídeo alterado!') }
    else { const { error } = await supabase.from('videos').insert([{...dados, ordem:videos.length+1, ativo:true}]); if(error) return alert(error.message); setMsg('Publicado!') }
    limparForm(); carregar(); setModal(null)
  }
  const salvarCfg = async () => {
    const { error } = await supabase.from('config').update({ topo_texto:cfg.topo_texto, cor_topo:cfg.cor_topo, cor_texto_topo:cfg.cor_texto_topo, cor_preco:cfg.cor_preco, cor_progresso:cfg.cor_progresso, cor_rodape_inicio:cfg.cor_rodape_inicio, cor_rodape_fim:cfg.cor_rodape_fim, qr_tipo:cfg.qr_tipo, ticker_texto:cfg.ticker_texto, mostrar_qr:cfg.mostrar_qr, mostrar_selo:cfg.mostrar_selo, mostrar_ticker:cfg.mostrar_ticker, mostrar_titulo:cfg.mostrar_titulo, whatsapp_loja:soNumero(cfg.whatsapp_loja), whatsapp_mensagem:(cfg.whatsapp_mensagem||'').trim(), instagram_url:normalizaInsta(cfg.instagram_url), instagram_nome:(cfg.instagram_nome||'').trim(), mostrar_instagram:cfg.mostrar_instagram, fonte_titulo:cfg.fonte_titulo, fonte_texto:cfg.fonte_texto, fonte_global:cfg.fonte_global, aplicar_fonte_tudo:cfg.aplicar_fonte_tudo, cor_barra:cfg.cor_barra, cor_letras_barra:cfg.cor_letras_barra, propaganda_titulo:cfg.propaganda_titulo, propaganda_subtitulo:cfg.propaganda_subtitulo, propaganda_cor_fundo:cfg.propaganda_cor_fundo, usar_propaganda:cfg.usar_propaganda, propaganda_imagem_url:cfg.propaganda_imagem_url, propaganda_letreiro:cfg.propaganda_letreiro, propaganda_whatsapp:soNumero(cfg.propaganda_whatsapp), propaganda_qr_tamanho:cfg.propaganda_qr_tamanho, fume_cima:cfg.fume_cima, fume_baixo:cfg.fume_baixo, fume_lados:cfg.fume_lados, fume_intensidade:cfg.fume_intensidade, qr_tamanho:cfg.qr_tamanho, slider_imagens:cfg.slider_imagens, slider_intervalo:cfg.slider_intervalo, mostrar_slider_quando_sem_video:cfg.mostrar_slider_quando_sem_video }).eq('id',1)
    if(error) return alert(error.message)
    setMsg('Salvo! A TV atualiza em 7 segundos.')
    setModal(null)
  }
  const toggle = async (v) => { await supabase.from('videos').update({ativo:!v.ativo}).eq('id',v.id); carregar() }
  const excluir = async (id) => { if(!confirm('Excluir?')) return; await supabase.from('videos').delete().eq('id',id); carregar() }
  const comando = async (acao) => { await supabase.from('comando').update({acao, updated_at:new Date().toISOString()}).eq('id',1); setMsg('Comando enviado: '+acao) }
  const instalar = async () => { if(!instalavel) return alert('No iPhone: Compartilhar > Adicionar à Tela de Início. No Android: menu ⋮ > Instalar app'); instalavel.prompt(); await instalavel.userChoice; setInstalavel(null) }
  const fumeCSS = () => {
    const a = (cfg.fume_intensidade||70)/100
    let partes = []
    if(cfg.fume_cima) partes.push(`linear-gradient(to bottom, rgba(0,0,0,${a}) 0%, transparent 32%)`)
    if(cfg.fume_baixo) partes.push(`linear-gradient(to top, rgba(0,0,0,${a}) 0%, transparent 38%)`)
    if(cfg.fume_lados) partes.push(`linear-gradient(to right, rgba(0,0,0,${a*0.8}) 0%, transparent 18%, transparent 82%, rgba(0,0,0,${a*0.8}) 100%)`)
    return partes.join(', ')
  }
  const fonteTudo = cfg.aplicar_fonte_tudo ? cfg.fonte_global : cfg.fonte_titulo
  const fonteTexto = cfg.aplicar_fonte_tudo ? cfg.fonte_global : cfg.fonte_texto

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Inter:wght@400;700;800;900&family=Montserrat:wght@700;800;900&family=Oswald:wght@500;600;700&family=Poppins:wght@700;800;900&display=swap');
    *{box-sizing:border-box} body{margin:0}
    .layout{min-height:100vh;min-height:100dvh;background:#f3f4f6;color:#111;font-family:'Inter',sans-serif;display:flex}
    .side{width:220px;background:#111;color:#fff;padding:18px 12px;display:flex;flex-direction:column;flex-shrink:0}
    .brand{display:flex;align-items:center;gap:8px;font-weight:900;font-size:17px;margin-bottom:22px} .brand i{width:28px;height:28px;background:#FFD700;color:#000;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:18px}
    .side button{display:flex;align-items:center;gap:10px;width:100%;background:transparent;border:0;color:#aaa;padding:11px 10px;border-radius:10px;cursor:pointer;font-size:13px;font-weight:600;text-align:left;margin-bottom:2px} .side button.on{background:#FFD700;color:#000;font-weight:800}
    .side .sep{flex:1}
    .main{flex:1;padding:20px;min-width:0;display:flex;gap:16px;align-items:flex-start}
    .col-left{flex:1;min-width:0}
    .topo-main h1{margin:0;font-size:22px} .topo-main p{margin:4px 0 14px;color:#666;font-size:13px}
    .cards{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
    .card{background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:14px;cursor:pointer} .card:hover{transform:translateY(-2px);box-shadow:0 10px 25px rgba(0,0,0,.08);border-color:#FFD700}
    .card .ico{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:22px;margin-bottom:8px}
    .card h3{margin:0;font-size:14px} .card p{margin:4px 0 0;color:#666;font-size:12px;line-height:1.4} .card .valor{margin-top:8px;font-size:11px;background:#f3f4f6;border-radius:999px;padding:5px 8px;display:inline-block;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
    .preview-card{background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:14px;width:380px;flex-shrink:0;position:sticky;top:20px} .preview-card h3{margin:0 0 10px;font-size:14px}
    .tv-mock{border-radius:10px;overflow:hidden;border:6px solid #000;background:#000;position:relative;aspect-ratio:16/10;display:flex;flex-direction:column}
    .tv-topo{padding:8px;text-align:center;font-weight:900;font-size:12px;position:relative;z-index:3}
    .tv-meio{flex:1;position:relative;background-size:cover;background-position:center;display:flex;flex-direction:column;justify-content:flex-end;padding:12px 12px 30px;color:#fff;overflow:hidden}
    .tv-fume{position:absolute;inset:0;pointer-events:none;z-index:1}
    .tv-conteudo{position:relative;z-index:2}
    .tv-titulo{font-size:24px;font-weight:900;line-height:.95;text-transform:uppercase;text-shadow:0 2px 10px #000}
    .tv-preco{font-size:26px;font-weight:900;text-shadow:0 2px 10px #000}
    .tv-ticker{position:absolute;left:0;right:0;bottom:0;padding:6px 10px;font-size:10px;font-weight:800;white-space:nowrap;overflow:hidden;color:#fff;z-index:3}
    .tv-ticker span{display:inline-block;animation:marq ${velocidade}s linear infinite} @keyframes marq{from{transform:translateX(${direcao==='esq'?'100%':'-100%'})}to{transform:translateX(${direcao==='esq' ? '-100%' : '100%'})}}
    .tv-qr{position:absolute;top:8px;left:8px;background:#fff;padding:3px;border-radius:6px;z-index:4} .tv-qr img{width:40px;height:40px;display:block}
    .tv-selo{position:absolute;top:8px;right:8px;z-index:4;display:flex;flex-direction:column;gap:4px;align-items:flex-end} .tv-selo span{background:#FF0000;color:#fff;font-weight:900;font-size:9px;padding:4px 8px;border-radius:999px}
    .input{width:100%;background:#fff;border:1px solid #ddd;color:#111;border-radius:10px;padding:11px 12px;font-size:13px;outline:none;margin-top:6px}
    .label{font-size:11px;color:#666;margin-top:12px;display:block;font-weight:700}
    .row2{display:flex;gap:8px} .row2>*{flex:1;min-width:0}
    .btn{border:0;border-radius:10px;padding:11px 14px;font-weight:800;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px}
    .btn-blue{background:#111;color:#FFD700} .btn-dark{background:#eee;color:#111} .btn-green{background:#22c55e;color:#fff} .btn-gold{background:#FFD700;color:#000}
    .msg{position:fixed;top:12px;left:12px;right:12px;margin:auto;max-width:420px;background:#123322;color:#7CFFB2;padding:10px 16px;border-radius:12px;font-size:13px;font-weight:700;z-index:300;text-align:center}
    .range{width:100%;margin-top:8px}
    .presets{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:8px} .preset{border:1px solid #ddd;border-radius:10px;overflow:hidden;cursor:pointer;background:#fff;padding:4px} .preset .faixa{height:22px;border-radius:6px} .preset small{display:block;text-align:center;font-size:10px;color:#666;padding:4px 0 2px} .preset.on{border-color:#111;outline:2px solid #111}
    .sw{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#f9fafb;border:1px solid #eee;border-radius:10px;padding:10px;margin-top:8px} .sw b{font-size:12px} .sw small{display:block;color:#666;font-size:10px} .sw button{border:0;border-radius:999px;padding:6px 10px;font-size:11px;font-weight:800;cursor:pointer;min-width:62px}
    .video-row{display:flex;gap:10px;align-items:center;background:#f9fafb;border:1px solid #eee;border-radius:10px;padding:8px;margin-top:8px} .video-row img{width:72px;height:44px;object-fit:cover;border-radius:8px;background:#000;flex-shrink:0} .video-row b{font-size:13px;display:block} .video-row small{color:#888;font-size:11px}
    .icon-btn{background:transparent;border:0;color:#2563eb;cursor:pointer;font-size:12px;font-weight:700} .icon-del{background:transparent;border:0;color:#ef4444;cursor:pointer;font-size:14px}
    .chip{border:1px solid #ddd;background:#fff;color:#333;border-radius:999px;padding:6px 10px;font-size:11px;cursor:pointer;margin:4px 4px 0 0} .chip.on{border-color:#111;background:#111;color:#FFD700}
    .qr-teste{display:flex;gap:10px;align-items:center;background:#f9fafb;border:1px solid #eee;border-radius:10px;padding:10px;margin-top:10px} .qr-teste img{width:72px;height:72px;background:#fff;border-radius:8px;padding:4px;flex-shrink:0}
    .msg-preview{background:#f0fdf4;border:1px solid #22c55e;border-radius:12px;padding:10px;margin-top:8px;font-size:12px} .msg-bubble{background:#dcf8c6;color:#000;border-radius:10px;padding:8px 10px;margin-top:6px;display:inline-block}
    .fonte-opt{border:1px solid #ddd;border-radius:10px;padding:10px;margin-top:8px;cursor:pointer;background:#fff} .fonte-opt.on{border-color:#111;outline:2px solid #111}
    .abas{display:flex;gap:6px;margin-top:10px;background:#f3f4f6;padding:4px;border-radius:999px} .abas button{flex:1;border:0;border-radius:999px;padding:9px;font-size:12px;font-weight:800;cursor:pointer;background:transparent} .abas button.on{background:#111;color:#FFD700}
    .cor-box{display:flex;gap:8px;align-items:center;margin-top:8px} .cor-box input[type=color]{width:52px;height:44px;border:1px solid #ddd;border-radius:10px;padding:2px;background:#fff;flex-shrink:0;cursor:pointer} .cor-box input[type=text]{flex:1}
    .preview-cor{height:36px;border-radius:10px;margin-top:10px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:12px;color:#fff;text-shadow:0 1px 4px #000;overflow:hidden}
    .overlay{position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:100;display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto;-webkit-overflow-scrolling:touch}
    .modal{background:#fff;color:#111;border-radius:20px;width:100%;max-width:620px;padding:20px;position:relative}
    .modal-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:6px;position:sticky;top:-20px;background:#fff;padding:10px 0;z-index:2} .modal-head h2{margin:0;font-size:18px} .modal-head p{margin:4px 0 0;color:#666;font-size:12px}
    .fechar{border:0;background:#f3f4f6;width:36px;height:36px;border-radius:50%;cursor:pointer;font-size:16px;flex-shrink:0}
    .modal-foot{display:flex;gap:8px;margin-top:16px;position:sticky;bottom:-20px;background:#fff;padding:12px 0 4px} .modal-foot>*{flex:1}
    .login-wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;background:#1a1a1a;padding:20px} .login{width:100%;max-width:400px;background:#fff;color:#000;border-radius:28px;padding:32px 28px;text-align:center} .login-logo{width:72px;height:72px;background:#FFD700;border-radius:20px;display:flex;align-items:center;justify-content:center;margin:0 auto;font-size:32px;font-weight:900}
    .login-input{width:100%;padding:15px;border-radius:14px;border:1.5px solid #e5e5e5;margin-top:20px;font-size:16px;outline:none}
    @media(max-width:900px){
      .side{display:none}
      .main{flex-direction:column;padding:12px;gap:12px}
      .preview-card{width:100%;position:static;order:2}
      .col-left{width:100%;order:1}
      .cards{grid-template-columns:1fr}
      .topo-main h1{font-size:19px}
      .overlay{padding:0;align-items:flex-end}
      .modal{max-width:100%;border-radius:20px 20px 0 0;max-height:92dvh;overflow-y:auto;padding:16px;padding-bottom:calc(16px + env(safe-area-inset-bottom))}
      .modal-head{top:-16px}
      .modal-foot{bottom:-16px;padding-bottom:calc(12px + env(safe-area-inset-bottom))}
      .presets{grid-template-columns:1fr 1fr}
      .row2{flex-direction:column}
      .qr-teste{flex-direction:column;align-items:flex-start}
      .video-row{flex-wrap:wrap}
    }
  `
  if(carregando) return <div className="login-wrap" style={{color:'#FFD700',fontWeight:900}}>Carregando...</div>
  if(!logado) return (<><style>{css}</style><div className="login-wrap"><div className="login"><div className="login-logo">N</div><h1 style={{margin:'16px 0 0',fontSize:26}}>NEGRET'S <span style={{color:'#EAB308'}}>PAINEL</span></h1><p style={{color:'#888',fontSize:13}}>Controle da TV da loja</p><div style={{position:'relative'}}><input className="login-input" type={mostrar?'text':'password'} placeholder="Senha" value={senha} onChange={e=>setSenha(e.target.value)} onKeyDown={e=>e.key==='Enter' && login()} /><button type="button" onClick={()=>setMostrar(!mostrar)} style={{position:'absolute',right:8,top:28,background:'#f0f0f0',border:0,borderRadius:10,padding:'8px 10px',fontSize:11,fontWeight:800,cursor:'pointer'}}>{mostrar?'OCULTAR':'VER'}</button></div><button onClick={login} style={{width:'100%',background:'#111',border:0,padding:15,borderRadius:14,fontWeight:900,marginTop:14,cursor:'pointer',fontSize:16,color:'#FFD700'}}>ENTRAR NO PAINEL →</button><button type="button" onClick={instalar} style={{width:'100%',background:'#FFD700',border:0,padding:12,borderRadius:14,fontWeight:900,marginTop:10,cursor:'pointer',fontSize:13}}>📲 Instalar como App</button></div></div></>)

  const vPreview = videos.find(v=>v.id===editId) || videos[0]
  const videoAtualPreview = cfg.usar_propaganda ? null : vPreview
  const previewTitulo = cfg.usar_propaganda ? cfg.propaganda_titulo : (form.titulo || vPreview?.titulo || 'GRANDES OFERTAS')
  const previewPreco = form.preco_novo || vPreview?.preco_novo || 'R$ 1.849'
  const previewAntigo = form.preco_antigo || vPreview?.preco_antigo || ''
  const previewSelos = form.selos.length ? form.selos : (vPreview?.selo||'').split(',').map(s=>s.trim()).filter(Boolean)
  const previewImg = cfg.usar_propaganda ? (cfg.propaganda_imagem_url || '') : thumb(form.video_url || vPreview?.video_url || '')
  const linkQRAtual = linkDoQR(cfg, videoAtualPreview)
  const qrPreview = qrUrl(linkQRAtual)
  const degradePreview = `linear-gradient(90deg, ${cfg.cor_rodape_inicio}, ${cfg.cor_rodape_fim})`
  const rodapeEhPreset = DEGRADES.some(d=>d.inicio===cfg.cor_rodape_inicio && d.fim===cfg.cor_rodape_fim)
  const qrDeQuem = cfg.qr_tipo==='instagram' ? 'Instagram da loja' : (cfg.usar_propaganda ? `Propaganda: ${formataWhats(cfg.propaganda_whatsapp)}` : videoAtualPreview?.whatsapp ? `Vídeo atual: ${formataWhats(videoAtualPreview.whatsapp)}` : `Loja: ${formataWhats(cfg.whatsapp_loja)}`)
  const fecharModal = () => setModal(null)

  return (<><style>{css}</style>{msg && <div className="msg">{msg}</div>}
  <div className="layout">
    <div className="side">
      <div className="brand"><i>N</i> NEGRET'S</div>
      <button className="on" onClick={()=>setModal(null)}><span>⊞</span>Visão Geral</button>
      <button onClick={()=>setModal('videos')}><span>🎬</span>Vídeos</button>
      <button onClick={()=>setModal('cores')}><span>🎨</span>Cores do Painel</button>
      <button onClick={()=>setModal('fontes')}><span>🔤</span>Fontes</button>
      <button onClick={()=>setModal('redes')}><span>📱</span>Redes Sociais</button>
      <button onClick={()=>setModal('propaganda')}><span>📢</span>Propaganda / Slider</button>
      <button onClick={()=>setModal('textos')}><span>✏️</span>Textos</button>
      <button onClick={()=>setModal('layout')}><span>🖼️</span>Layout / Rodapé</button>
      <button onClick={()=>setModal('ticker')}><span>📣</span>Letreiro</button>
      <div className="sep" />
      <button onClick={instalar}><span>📲</span>Instalar App</button>
      <button onClick={()=>comando('play')}><span>▶</span>Play na TV</button>
      <button onClick={()=>comando('pause')}><span>⏸</span>Pausar TV</button>
      <button onClick={()=>comando('next')}><span>⏭</span>Próximo vídeo</button>
      <button onClick={sair}><span>↩</span>Sair</button>
    </div>
    <div className="main">
      <div className="col-left">
        <div className="topo-main"><h1>Personalização e Conteúdo de Tela</h1><p>Clica num card pra abrir. Cada coisa no seu modal.</p></div>
        <div className="cards">
          <Card ico="🎬" cor="#FEF3C7" titulo="Vídeos" desc="Subir, editar, pausar - cada vídeo com seu QR e seus selos" valor={`${videos.length} vídeos • ${videos.filter(v=>v.ativo).length} ativos`} onClick={()=>setModal('videos')} />
          <Card ico="🎨" cor="#DBEAFE" titulo="Cores do Painel" desc="Cor da barra, letras da barra, preço + fume" valor={`Barra: ${cfg.cor_barra} • Fume: ${cfg.fume_intensidade}%`} onClick={()=>setModal('cores')} />
          <Card ico="🔤" cor="#E9D5FF" titulo="Fontes - TUDO" desc="Muda a fonte de tudo, incluindo o topo NEGRET'S" valor={FONTES.find(f=>f.valor===cfg.fonte_global)?.nome || 'Personalizada'} onClick={()=>setModal('fontes')} />
          <Card ico="📱" cor="#DCFCE7" titulo="Redes Sociais" desc="WhatsApp, Instagram e mensagem do QR" valor={qrDeQuem} onClick={()=>setModal('redes')} />
          <Card ico="📢" cor="#FCE7F3" titulo="Propaganda / Slider" desc="Propaganda com imagem + slider animado quando vídeo parar" valor={cfg.usar_propaganda ? 'LIGADO: '+cfg.propaganda_titulo : 'Desligado - usando vídeos'} onClick={()=>setModal('propaganda')} />
          <Card ico="✏️" cor="#FFEDD5" titulo="Textos" desc="Edita todos os textos da TV de uma vez" valor={cfg.topo_texto} onClick={()=>setModal('textos')} />
          <Card ico="🖼️" cor="#E0E7FF" titulo="Layout / Rodapé" desc="Cores + degradê + fume em cima, embaixo e lados" valor={rodapeEhPreset ? 'Pronto: '+cfg.cor_rodape_inicio+' → '+cfg.cor_rodape_fim : 'Personalizado: '+cfg.cor_rodape_inicio+' → '+cfg.cor_rodape_fim} onClick={()=>setModal('layout')} />
          <Card ico="📣" cor="#FEF9C3" titulo="Letreiro" desc="Texto que passa embaixo, velocidade e direção" valor={cfg.ticker_texto} onClick={()=>setModal('ticker')} />
        </div>
      </div>

      <div className="preview-card">
        <h3>Pré-visualização em tempo real</h3>
        <div className="tv-mock">
          <div className="tv-topo" style={{background:cfg.cor_barra || cfg.cor_topo, color:cfg.cor_letras_barra || cfg.cor_texto_topo, fontFamily:fonteTexto}}>{cfg.topo_texto}</div>
          <div className="tv-meio" style={{backgroundImage: cfg.usar_propaganda ? (cfg.propaganda_imagem_url ? `url(${cfg.propaganda_imagem_url})` : `linear-gradient(135deg, ${cfg.propaganda_cor_fundo}, #000)`) : `url(${previewImg})`, backgroundColor: cfg.usar_propaganda ? cfg.propaganda_cor_fundo : '#222'}}>
            <div className="tv-fume" style={{background:fumeCSS()}} />
            <div className="tv-conteudo">
              {cfg.mostrar_titulo && <div className="tv-titulo" style={{fontFamily:fonteTudo}}>{previewTitulo}</div>}
              {cfg.usar_propaganda ? <div style={{fontFamily:fonteTexto, fontSize:13, marginTop:6}}>{cfg.propaganda_subtitulo}</div> : <div style={{display:'flex',gap:8,alignItems:'center',marginTop:6}}>{previewAntigo && <span style={{textDecoration:'line-through',color:'#ddd',fontSize:13}}>{previewAntigo}</span>}<span className="tv-preco" style={{color:cfg.cor_preco, fontFamily:fonteTudo}}>{previewPreco}</span></div>}
              {cfg.mostrar_instagram && cfg.instagram_nome && <div style={{fontSize:11,marginTop:6,display:'flex',gap:6,alignItems:'center', fontFamily:fonteTexto}}><InstaIcon size={14} /> {cfg.instagram_nome} {cfg.whatsapp_loja ? (<><WhatsIcon size={14} /> {formataWhats(cfg.whatsapp_loja)}</>) : ''}</div>}
            </div>
            {cfg.mostrar_qr && qrPreview && <div className="tv-qr"><img src={qrPreview} alt="QR" /></div>}
            {cfg.mostrar_selo && previewSelos.length>0 && !cfg.usar_propaganda && <div className="tv-selo">{previewSelos.map((s,i)=><span key={i}>{s}</span>)}</div>}
          </div>
          {cfg.mostrar_ticker && <div className="tv-ticker" style={{background:degradePreview}}><span>{cfg.usar_propaganda && cfg.propaganda_letreiro ? cfg.propaganda_letreiro+' - ' : ''}{cfg.ticker_texto}</span></div>}
        </div>
        <div style={{fontSize:11,color:'#666',marginTop:8}}>QR atual: <b style={{color:'#111'}}>{qrDeQuem}</b> • {cfg.qr_tamanho || 70}px na TV</div>
        <div style={{display:'flex',gap:8,marginTop:8}}><a href="/outdoor" target="_blank" className="btn btn-blue" style={{flex:1,textAlign:'center',textDecoration:'none'}}>Ver na TV ↗</a><button type="button" className="btn btn-dark" onClick={()=>{ comando('tela_cheia'); setMsg('Pedido enviado pra TV! Toca 1x na TV se ela pedir.') }}>⛶ Tela Cheia na TV</button></div>
        <button type="button" className="btn btn-gold" style={{width:'100%',marginTop:8}} onClick={instalar}>📲 Instalar Painel como App</button>
      </div>
    </div>
  </div>

  {modal==='videos' && (
    <ModalShell titulo="🎬 Vídeos" subtitulo="Cada vídeo tem seus selos e seu QR" onSalvar={salvarVideo} textoSalvar={editId ? 'Salvar alteração ✅' : 'Publicar na TV 🚀'} onFechar={fecharModal}>
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button type="button" className="btn btn-dark" onClick={()=>{limparForm()}}>+ Novo vídeo</button><button type="button" className="btn btn-dark" onClick={()=>comando('play')}>▶ Play</button><button type="button" className="btn btn-dark" onClick={()=>comando('pause')}>⏸ Pausar</button><button type="button" className="btn btn-dark" onClick={()=>comando('next')}>⏭ Próximo</button></div>
      {editId && <div style={{background:'#FFFBEB',border:'1px solid #FFD700',padding:'8px 10px',borderRadius:10,fontSize:12,marginTop:10,display:'flex',justifyContent:'space-between'}}>✏️ Editando: {form.titulo} <button type="button" onClick={limparForm} style={{background:'#FFD700',border:0,borderRadius:999,padding:'4px 8px',fontWeight:800,fontSize:11,cursor:'pointer'}}>Cancelar</button></div>}
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginTop:10}}>
        <input className="input" placeholder="Título - Ex: Galaxy E16 5G" value={form.titulo} onChange={e=>setForm({...form,titulo:e.target.value})} />
        <input className="input" placeholder="Link do vídeo - MP4 / YouTube / Drive" value={form.video_url} onChange={e=>setForm({...form,video_url:e.target.value})} />
        <input className="input" placeholder="De: R$ 4.999" value={form.preco_antigo} onChange={e=>setForm({...form,preco_antigo:e.target.value})} />
        <input className="input" placeholder="Por: R$ 1.849" value={form.preco_novo} onChange={e=>setForm({...form,preco_novo:e.target.value})} />
        <input className="input" placeholder="Pagamento - Ex: PAGUE NO PIX" value={form.pagamento} onChange={e=>setForm({...form,pagamento:e.target.value})} />
        <input className="input" type="number" placeholder="Tempo (s)" value={form.duracao} onChange={e=>setForm({...form,duracao:e.target.value})} />
      </div>

      <span className="label">🏷️ SELOS - pode marcar vários por promoção</span>
      <div style={{display:'flex',flexWrap:'wrap',gap:6,marginTop:6}}>
        {SELOS_OPCOES.map(s=>{
          const tem = form.selos.includes(s)
          return <button key={s} type="button" onClick={()=>{ const novo = tem ? form.selos.filter(x=>x!==s) : [...form.selos, s]; setForm({...form, selos:novo, selo:novo.join(', ')}) }} style={{border: tem?'2px solid #111':'1px solid #ddd', background: tem?'#FFD700':'#fff', borderRadius:999, padding:'7px 10px', fontSize:11, fontWeight:800, cursor:'pointer'}}>{tem?'✅ ':''}{s}</button>
        })}
      </div>
      <div style={{display:'flex',gap:6,marginTop:8}}><input className="input" style={{marginTop:0}} placeholder="Selo personalizado - Ex: SÓ NA NEGRET'S" value={form.selo_personalizado} onChange={e=>setForm({...form, selo_personalizado:e.target.value})} /><button type="button" className="btn btn-dark" onClick={()=>{ if(!form.selo_personalizado.trim()) return; const novo=[...form.selos, form.selo_personalizado.trim()]; setForm({...form, selos:novo, selo:novo.join(', '), selo_personalizado:''}) }}>+</button></div>
      {form.selos.length>0 && <div style={{fontSize:11,marginTop:6}}>Selos desse vídeo: <b>{form.selos.join(' • ')}</b> <button type="button" onClick={()=>setForm({...form, selos:[], selo:''})} style={{background:'none',border:0,color:'#ef4444',fontWeight:800,cursor:'pointer'}}>Limpar</button></div>}

      <span className="label">📱 QR DESSE VÍDEO - WhatsApp que abre quando escanear ESSE vídeo</span>
      <input className="input" placeholder="WhatsApp desse vídeo - Ex: 31982517147" value={form.whatsapp} onChange={e=>setForm({...form,whatsapp:e.target.value})} inputMode="numeric" />
      <span className="label">Tamanho do QR desse vídeo: {form.qr_tamanho_video}px</span>
      <input className="range" type="range" min="40" max="150" value={form.qr_tamanho_video} onChange={e=>setForm({...form, qr_tamanho_video:parseInt(e.target.value)})} />
      <div style={{display:'flex',gap:6,marginTop:6}}><button type="button" className="btn" style={{flex:1,background:form.qr_posicao==='esquerda'?'#111':'#eee',color:form.qr_posicao==='esquerda'?'#FFD700':'#111'}} onClick={()=>setForm({...form,qr_posicao:'esquerda'})}>⬅ Esquerda</button><button type="button" className="btn" style={{flex:1,background:form.qr_posicao==='direita'?'#111':'#eee',color:form.qr_posicao==='direita'?'#FFD700':'#111'}} onClick={()=>setForm({...form,qr_posicao:'direita'})}>Direita ➡</button></div>
      {form.whatsapp && <div style={{display:'flex',gap:8,alignItems:'center',marginTop:8,background:'#f0fdf4',border:'1px solid #22c55e',borderRadius:10,padding:8}}><img src={qrUrl(normalizaWhats(form.whatsapp, cfg.whatsapp_mensagem))} style={{width:56,height:56,background:'#fff',borderRadius:6,padding:4}} alt="QR desse vídeo" /><div style={{fontSize:11}}><b>QR desse vídeo:</b><br />{formataWhats(form.whatsapp)}<br />{form.qr_tamanho_video}px - {form.qr_posicao}</div></div>}

      {videos.map(v=>(
        <div key={v.id} className="video-row">
          <img src={thumb(v.video_url)} alt="" onError={e=>e.target.style.display='none'} />
          <div style={{flex:1,minWidth:0}}><b>{v.titulo}</b><small>{v.preco_novo} • {v.duracao||60}s • {v.ativo?'● Ativo':'○ Pausado'} • QR: {formataWhats(v.whatsapp || cfg.whatsapp_loja)} • Selos: {v.selo||'nenhum'}</small></div>
          <button type="button" className="icon-btn" onClick={()=>editar(v)}>✎ Editar</button>
          <button type="button" className="icon-btn" style={{color:v.ativo?'#ef4444':'#22c55e'}} onClick={()=>toggle(v)}>{v.ativo?'Pausar':'Ativar'}</button>
          <button type="button" className="icon-del" onClick={()=>excluir(v.id)}>🗑</button>
        </div>
      ))}
    </ModalShell>
  )}

  {modal==='cores' && (
    <ModalShell titulo="🎨 Cores do Painel" subtitulo="Cor da barra, letras da barra, preço + fume" onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <div className="abas"><button type="button" className={abaCores==='prontos'?'on':''} onClick={()=>setAbaCores('prontos')}>🎨 Cores Prontas</button><button type="button" className={abaCores==='personalizado'?'on':''} onClick={()=>setAbaCores('personalizado')}>✏️ Personalizado + Fume</button></div>
      {abaCores==='prontos' && <div className="presets">{PRESETS.map(p=>(
        <div key={p.nome} className={`preset ${cfg.cor_topo===p.topo?'on':''}`} onClick={()=>setCfg({...cfg, cor_topo:p.topo, cor_barra:p.topo, cor_texto_topo:p.textoTopo, cor_letras_barra:p.textoTopo, cor_preco:p.preco, cor_progresso:p.barra})}><div className="faixa" style={{background:p.topo}} /><small>{p.nome}</small></div>
      ))}</div>}
      {abaCores==='personalizado' && (<>
        <span className="label">Cor da barra (topo da TV)</span>
        <div className="cor-box"><input type="color" value={cfg.cor_barra} onChange={e=>setCfg({...cfg, cor_barra:e.target.value, cor_topo:e.target.value})} /><input type="text" className="input" style={{marginTop:0}} value={cfg.cor_barra} onChange={e=>setCfg({...cfg, cor_barra:e.target.value, cor_topo:e.target.value})} /></div>
        <span className="label">Cor das letras da barra</span>
        <div className="cor-box"><input type="color" value={cfg.cor_letras_barra} onChange={e=>setCfg({...cfg, cor_letras_barra:e.target.value, cor_texto_topo:e.target.value})} /><input type="text" className="input" style={{marginTop:0}} value={cfg.cor_letras_barra} onChange={e=>setCfg({...cfg, cor_letras_barra:e.target.value, cor_texto_topo:e.target.value})} /></div>
        <span className="label">Cor do preço</span>
        <div className="cor-box"><input type="color" value={cfg.cor_preco} onChange={e=>setCfg({...cfg, cor_preco:e.target.value})} /><input type="text" className="input" style={{marginTop:0}} value={cfg.cor_preco} onChange={e=>setCfg({...cfg, cor_preco:e.target.value})} /></div>
        <span className="label">Cor da barrinha de progresso</span>
        <div className="cor-box"><input type="color" value={cfg.cor_progresso} onChange={e=>setCfg({...cfg, cor_progresso:e.target.value})} /><input type="text" className="input" style={{marginTop:0}} value={cfg.cor_progresso} onChange={e=>setCfg({...cfg, cor_progresso:e.target.value})} /></div>
        <BlocoFume cfg={cfg} setCfg={setCfg} />
      </>)}
      <div style={{height:36,borderRadius:10,marginTop:12,background:cfg.cor_barra,display:'flex',alignItems:'center',justifyContent:'center',fontWeight:900,color:cfg.cor_letras_barra,fontFamily:fonteTexto}}>Prévia da barra</div>
      <div style={{fontSize:26,fontWeight:900,marginTop:8,color:cfg.cor_preco,fontFamily:fonteTudo}}>R$ 1.849</div>
    </ModalShell>
  )}

  {modal==='fontes' && (
    <ModalShell titulo="🔤 Fontes - Muda TUDO" subtitulo="Incluindo o topo NEGRET'S ASSISTÊNCIA CELL" onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <div className="sw"><div><b>Fonte igual pra TUDO?</b><small>Topo, título, preço, selo, letreiro - tudo na mesma fonte</small></div><button type="button" style={{background:cfg.aplicar_fonte_tudo?'#22c55e':'#ddd',color:'#fff'}} onClick={()=>setCfg({...cfg, aplicar_fonte_tudo:!cfg.aplicar_fonte_tudo})}>{cfg.aplicar_fonte_tudo?'LIGADO':'DESLIGADO'}</button></div>
      <span className="label">Fonte GLOBAL - essa vai valer pra tudo quando ligado</span>
      {FONTES.map(f=>(
        <div key={'g-'+f.valor} className={`fonte-opt ${cfg.fonte_global===f.valor?'on':''}`} onClick={()=>setCfg({...cfg, fonte_global:f.valor, fonte_titulo:f.valor, fonte_texto:f.valor})}><div style={{fontFamily:f.valor,fontSize:22,fontWeight:f.peso||400,lineHeight:1}}>NEGRET'S ASSISTÊNCIA CELL - R$ 1.849</div><small style={{color:'#666'}}>{f.nome} {cfg.fonte_global===f.valor ? '✅ Selecionada' : ''}</small></div>
      ))}
      <span className="label">Fonte do título (se desligar o modo tudo)</span>
      {FONTES.map(f=>(
        <div key={f.valor} className={`fonte-opt ${cfg.fonte_titulo===f.valor?'on':''}`} onClick={()=>setCfg({...cfg, fonte_titulo:f.valor})}><div style={{fontFamily:f.valor,fontSize:26,fontWeight:f.peso||400,lineHeight:1}}>{f.demo}</div><small style={{color:'#666'}}>{f.nome}</small></div>
      ))}
      <span className="label">Fonte do texto / resto</span>
      {FONTES.map(f=>(
        <div key={'t-'+f.valor} className={`fonte-opt ${cfg.fonte_texto===f.valor?'on':''}`} onClick={()=>setCfg({...cfg, fonte_texto:f.valor})}><div style={{fontFamily:f.valor,fontSize:14,fontWeight:f.peso||400}}>Texto normal da TV, preço e rodapé - Negret's Celulares</div><small style={{color:'#666'}}>{f.nome}</small></div>
      ))}
    </ModalShell>
  )}

  {modal==='redes' && (
    <ModalShell titulo="📱 Redes Sociais" subtitulo="WhatsApp, Instagram e mensagem do QR" onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <span className="label">O QR vai abrir o quê?</span>
      <div style={{display:'flex',gap:8,marginTop:8}}><button type="button" className="btn" style={{flex:1,background:cfg.qr_tipo==='whatsapp'?'#dcfce7':'#eee',color:'#111'}} onClick={()=>setCfg({...cfg, qr_tipo:'whatsapp'})}><WhatsIcon size={18} /> WhatsApp</button><button type="button" className="btn" style={{flex:1,background:cfg.qr_tipo==='instagram'?'#fce7f3':'#eee',color:'#111'}} onClick={()=>setCfg({...cfg, qr_tipo:'instagram'})}><InstaIcon size={18} /> Instagram</button></div>
      <span className="label">WhatsApp da loja (geral)</span>
      <input className="input" placeholder="31982517147" value={cfg.whatsapp_loja} onChange={e=>setCfg({...cfg, whatsapp_loja:e.target.value})} inputMode="numeric" />
      {cfg.whatsapp_loja && <div style={{fontSize:12,color:'#16a34a',marginTop:6}}>Vai aparecer: {formataWhats(cfg.whatsapp_loja)}</div>}
      <span className="label">💬 Mensagem pronta</span>
      <input className="input" maxLength={30} value={cfg.whatsapp_mensagem} onChange={e=>setCfg({...cfg, whatsapp_mensagem:e.target.value})} />
      <div style={{marginTop:6}}>{MENSAGENS_PRONTAS.map(m=>(<button type="button" key={m} className={`chip ${cfg.whatsapp_mensagem===m?'on':''}`} onClick={()=>setCfg({...cfg, whatsapp_mensagem:m})}>{m}</button>))}</div>
      <span className="label">Instagram - link completo</span>
      <input className="input" placeholder="https://instagram.com/negrets.celulares" value={cfg.instagram_url} onChange={e=>setCfg({...cfg, instagram_url:e.target.value})} />
      <span className="label">Nome que aparece na TV</span>
      <input className="input" placeholder="@negrets.celulares" value={cfg.instagram_nome} onChange={e=>setCfg({...cfg, instagram_nome:e.target.value})} />
      <span className="label">Tamanho do QR padrão na TV: {cfg.qr_tamanho || 70}px</span>
      <input className="range" type="range" min="40" max="150" value={cfg.qr_tamanho || 70} onChange={e=>setCfg({...cfg, qr_tamanho:parseInt(e.target.value)})} />
      {linkQRAtual && <div className="qr-teste"><img src={qrPreview} style={{width:cfg.qr_tamanho||70, height:cfg.qr_tamanho||70}} alt="QR" /><div><b style={{fontSize:12}}>QR atual: {qrDeQuem}</b><div style={{fontSize:11,color:'#16a34a',wordBreak:'break-all'}}>{linkQRAtual}</div><button type="button" className="btn btn-blue" style={{marginTop:6}} onClick={()=>window.open(linkQRAtual,'_blank')}>🔗 Testar link</button></div></div>}
      <label style={{display:'flex',gap:8,alignItems:'center',fontSize:12,marginTop:12}}><input type="checkbox" checked={cfg.mostrar_instagram} onChange={e=>setCfg({...cfg, mostrar_instagram:e.target.checked})} /> Mostrar redes na TV</label>
      <label style={{display:'flex',gap:8,alignItems:'center',fontSize:12,marginTop:8}}><input type="checkbox" checked={cfg.mostrar_qr} onChange={e=>setCfg({...cfg, mostrar_qr:e.target.checked})} /> Mostrar QR na TV</label>
    </ModalShell>
  )}

  {modal==='propaganda' && (
    <ModalShell titulo="📢 Propaganda / Slider" subtitulo="Propaganda entra sozinha quando não tem vídeo ativo" onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <div className="sw"><div><b>Usar propaganda no lugar do vídeo?</b><small>Ligado = TV mostra propaganda. Desligado + sem vídeo ativo = propaganda / slider entra sozinho também</small></div><button type="button" style={{background:cfg.usar_propaganda?'#22c55e':'#ddd',color:'#fff'}} onClick={()=>setCfg({...cfg, usar_propaganda:!cfg.usar_propaganda})}>{cfg.usar_propaganda?'LIGADO':'DESLIGADO'}</button></div>
      <span className="label">🖼️ Imagem da propaganda</span>
      <input className="input" placeholder="https://.../imagem.jpg" value={cfg.propaganda_imagem_url} onChange={e=>setCfg({...cfg, propaganda_imagem_url:e.target.value})} />
      {cfg.propaganda_imagem_url && <img src={cfg.propaganda_imagem_url} style={{width:'100%',height:140,objectFit:'cover',borderRadius:10,marginTop:8}} alt="Propaganda" onError={e=>e.target.style.display='none'} />}
      <span className="label">Título da propaganda</span>
      <input className="input" value={cfg.propaganda_titulo} onChange={e=>setCfg({...cfg, propaganda_titulo:e.target.value})} />
      <span className="label">Subtítulo</span>
      <input className="input" value={cfg.propaganda_subtitulo} onChange={e=>setCfg({...cfg, propaganda_subtitulo:e.target.value})} />
      <span className="label">📣 Letreiro da propaganda</span>
      <input className="input" value={cfg.propaganda_letreiro} onChange={e=>setCfg({...cfg, propaganda_letreiro:e.target.value})} />
      <span className="label">📱 QR DESSA PROPAGANDA - só dessa propaganda</span>
      <input className="input" placeholder="31982517147" value={cfg.propaganda_whatsapp} onChange={e=>setCfg({...cfg, propaganda_whatsapp:e.target.value})} inputMode="numeric" />
      <span className="label">Tamanho QR propaganda: {cfg.propaganda_qr_tamanho}px</span>
      <input className="range" type="range" min="40" max="150" value={cfg.propaganda_qr_tamanho} onChange={e=>setCfg({...cfg, propaganda_qr_tamanho:parseInt(e.target.value)})} />
      {cfg.propaganda_whatsapp && <div style={{display:'flex',gap:8,alignItems:'center',marginTop:8,background:'#f0fdf4',border:'1px solid #22c55e',borderRadius:10,padding:8}}><img src={qrUrl(normalizaWhats(cfg.propaganda_whatsapp, cfg.whatsapp_mensagem))} style={{width:56,height:56,background:'#fff',borderRadius:6,padding:4}} alt="QR propaganda" /><div style={{fontSize:11}}><b>QR da propaganda:</b><br />{formataWhats(cfg.propaganda_whatsapp)}</div></div>}
      <span className="label">Cor de fundo (se não tiver imagem)</span>
      <div className="cor-box"><input type="color" value={cfg.propaganda_cor_fundo} onChange={e=>setCfg({...cfg, propaganda_cor_fundo:e.target.value})} /><input type="text" className="input" style={{marginTop:0}} value={cfg.propaganda_cor_fundo} onChange={e=>setCfg({...cfg, propaganda_cor_fundo:e.target.value})} /></div>
      <span className="label">🖼️ SLIDER ANIMADO - quando o vídeo parar / acabar, mostra essas imagens</span>
      <label style={{display:'flex',gap:8,fontSize:12}}><input type="checkbox" checked={cfg.mostrar_slider_quando_sem_video} onChange={e=>setCfg({...cfg, mostrar_slider_quando_sem_video:e.target.checked})} /> Mostrar slider quando não tiver vídeo</label>
      <div style={{display:'flex',gap:6,marginTop:8}}><input className="input" style={{marginTop:0}} placeholder="Cola link da imagem" value={cfg.nova_imagem_slider} onChange={e=>setCfg({...cfg, nova_imagem_slider:e.target.value})} /><button type="button" className="btn btn-dark" onClick={()=>{ if(!cfg.nova_imagem_slider.trim()) return; setCfg({...cfg, slider_imagens:[...(cfg.slider_imagens||[]), cfg.nova_imagem_slider.trim()], nova_imagem_slider:''}) }}>+</button></div>
      {(cfg.slider_imagens||[]).map((img,i)=>(
        <div key={i} style={{display:'flex',gap:8,alignItems:'center',marginTop:6}}><img src={img} style={{width:60,height:40,objectFit:'cover',borderRadius:6}} alt="" /><span style={{flex:1,fontSize:11,overflow:'hidden'}}>{img}</span><button type="button" onClick={()=>setCfg({...cfg, slider_imagens: cfg.slider_imagens.filter((_,j)=>j!==i)})}>🗑</button></div>
      ))}
      <span className="label">Tempo de cada imagem: {cfg.slider_intervalo}s</span>
      <input className="range" type="range" min="2" max="10" value={cfg.slider_intervalo} onChange={e=>setCfg({...cfg, slider_intervalo:parseInt(e.target.value)})} />
      <BlocoFume cfg={cfg} setCfg={setCfg} />
    </ModalShell>
  )}

  {modal==='textos' && (
    <ModalShell titulo="✏️ Todos os Textos" subtitulo="Edita tudo que aparece escrito na TV" onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <span className="label">Texto do cabeçalho (barra de cima) - ex: NEGRET'S ASSISTÊNCIA CELL</span>
      <input className="input" value={cfg.topo_texto} onChange={e=>setCfg({...cfg, topo_texto:e.target.value})} />
      <span className="label">Texto da propaganda</span>
      <input className="input" value={cfg.propaganda_titulo} onChange={e=>setCfg({...cfg, propaganda_titulo:e.target.value})} />
      <input className="input" value={cfg.propaganda_subtitulo} onChange={e=>setCfg({...cfg, propaganda_subtitulo:e.target.value})} />
      <span className="label">Mensagem do WhatsApp</span>
      <input className="input" value={cfg.whatsapp_mensagem} onChange={e=>setCfg({...cfg, whatsapp_mensagem:e.target.value})} />
      <div className="sw"><div><b>Mostrar título</b></div><button type="button" style={{background:cfg.mostrar_titulo?'#22c55e':'#ddd',color:'#fff'}} onClick={()=>setCfg({...cfg, mostrar_titulo:!cfg.mostrar_titulo})}>{cfg.mostrar_titulo?'SIM':'NÃO'}</button></div>
      <div className="sw"><div><b>Mostrar selo</b></div><button type="button" style={{background:cfg.mostrar_selo?'#22c55e':'#ddd',color:'#fff'}} onClick={()=>setCfg({...cfg, mostrar_selo:!cfg.mostrar_selo})}>{cfg.mostrar_selo?'SIM':'NÃO'}</button></div>
      <div className="sw"><div><b>Mostrar QR</b></div><button type="button" style={{background:cfg.mostrar_qr?'#22c55e':'#ddd',color:'#fff'}} onClick={()=>setCfg({...cfg, mostrar_qr:!cfg.mostrar_qr})}>{cfg.mostrar_qr?'SIM':'NÃO'}</button></div>
    </ModalShell>
  )}

  {modal==='layout' && (
    <ModalShell titulo="🖼️ Layout / Rodapé" subtitulo="Cores do layout, degradê e fume" onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <span className="label">Esquema de cores rápido</span>
      <div className="presets">{PRESETS.map(p=>(
        <div key={p.nome} className={`preset ${cfg.cor_topo===p.topo?'on':''}`} onClick={()=>setCfg({...cfg, cor_topo:p.topo, cor_barra:p.topo, cor_texto_topo:p.textoTopo, cor_letras_barra:p.textoTopo, cor_preco:p.preco, cor_progresso:p.barra})}><div className="faixa" style={{background:p.topo}} /><small>{p.nome}</small></div>
      ))}</div>
      <span className="label">🎨 Degradê do rodapé</span>
      <div className="abas"><button type="button" className={abaRodape==='prontos'?'on':''} onClick={()=>setAbaRodape('prontos')}>🎨 Prontos</button><button type="button" className={abaRodape==='personalizado'?'on':''} onClick={()=>setAbaRodape('personalizado')}>✏️ Personalizado + Fume</button></div>
      {abaRodape==='prontos' && <div className="presets">{DEGRADES.map(d=>(
        <div key={d.nome} className={`preset ${cfg.cor_rodape_inicio===d.inicio && cfg.cor_rodape_fim===d.fim ? 'on' : ''}`} onClick={()=>setCfg({...cfg, cor_rodape_inicio:d.inicio, cor_rodape_fim:d.fim})}><div className="faixa" style={{background:`linear-gradient(90deg, ${d.inicio}, ${d.fim})`}} /><small>{d.nome}</small></div>
      ))}</div>}
      {abaRodape==='personalizado' && (<>
        <span className="label">Cor inicial (esquerda)</span>
        <div className="cor-box"><input type="color" value={cfg.cor_rodape_inicio} onChange={e=>setCfg({...cfg, cor_rodape_inicio:e.target.value})} /><input type="text" className="input" style={{marginTop:0}} value={cfg.cor_rodape_inicio} onChange={e=>setCfg({...cfg, cor_rodape_inicio:e.target.value})} /></div>
        <span className="label">Cor final (direita)</span>
        <div className="cor-box"><input type="color" value={cfg.cor_rodape_fim} onChange={e=>setCfg({...cfg, cor_rodape_fim:e.target.value})} /><input type="text" className="input" style={{marginTop:0}} value={cfg.cor_rodape_fim} onChange={e=>setCfg({...cfg, cor_rodape_fim:e.target.value})} /></div>
        <div style={{display:'flex',gap:6,marginTop:10,flexWrap:'wrap'}}>
          <button type="button" className="chip" onClick={()=>setCfg({...cfg, cor_rodape_inicio:'#FFD700', cor_rodape_fim:'#FF0000'})}>Amarelo → Vermelho</button>
          <button type="button" className="chip" onClick={()=>setCfg({...cfg, cor_rodape_inicio:'#000000', cor_rodape_fim:'#000000'})}>Só preto</button>
          <button type="button" className="chip" onClick={()=>setCfg({...cfg, cor_rodape_inicio:'#FFFFFF', cor_rodape_fim:'#FFFFFF'})}>Só branco</button>
          <button type="button" className="chip" onClick={()=>{ const c=cfg.cor_rodape_inicio; setCfg({...cfg, cor_rodape_inicio:cfg.cor_rodape_fim, cor_rodape_fim:c}) }}>⇄ Inverter</button>
        </div>
        <BlocoFume cfg={cfg} setCfg={setCfg} />
      </>)}
      <div className="preview-cor" style={{background:degradePreview}}>{cfg.ticker_texto}</div>
    </ModalShell>
  )}

  {modal==='ticker' && (
    <ModalShell titulo="📣 Letreiro" subtitulo="Texto que passa embaixo na TV" onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <span className="label">Texto do letreiro geral</span>
      <input className="input" value={cfg.ticker_texto} onChange={e=>setCfg({...cfg, ticker_texto:e.target.value})} />
      <span className="label">Letreiro da propaganda</span>
      <input className="input" value={cfg.propaganda_letreiro} onChange={e=>setCfg({...cfg, propaganda_letreiro:e.target.value})} />
      <div className="row2"><div><span className="label">Velocidade</span><input className="range" type="range" min="6" max="30" value={velocidade} onChange={e=>setVelocidade(e.target.value)} /></div><div><span className="label">Direção</span><div style={{display:'flex',gap:6,marginTop:6}}><button type="button" className="btn" style={{background:direcao==='esq'?'#111':'#eee',color:direcao==='esq'?'#FFD700':'#111',flex:1}} onClick={()=>setDirecao('esq')}>← Direita</button><button type="button" className="btn" style={{background:direcao==='dir'?'#111':'#eee',color:direcao==='dir'?'#FFD700':'#111',flex:1}} onClick={()=>setDirecao('dir')}>Esquerda →</button></div></div></div>
      <div className="sw"><div><b>Mostrar letreiro na TV</b></div><button type="button" style={{background:cfg.mostrar_ticker?'#22c55e':'#ddd',color:'#fff'}} onClick={()=>setCfg({...cfg, mostrar_ticker:!cfg.mostrar_ticker})}>{cfg.mostrar_ticker?'LIGADO':'DESLIGADO'}</button></div>
      <div className="preview-cor" style={{background:degradePreview}}>{cfg.ticker_texto}</div>
    </ModalShell>
  )}
  </>)
}
