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
const FONTES = [
  { nome:'Anton - Grossa, Outdoor', valor:"'Anton', sans-serif", demo:'GRANDES OFERTAS' },
  { nome:'Bebas Neue - Alta e fina', valor:"'Bebas Neue', sans-serif", demo:'GRANDES OFERTAS' },
  { nome:'Oswald - Forte', valor:"'Oswald', sans-serif", demo:'GRANDES OFERTAS' },
  { nome:'Poppins Black', valor:"'Poppins', sans-serif", demo:'Grandes Ofertas', peso:900 },
  { nome:'Montserrat Extra Bold', valor:"'Montserrat', sans-serif", demo:'Grandes Ofertas', peso:800 },
  { nome:'Inter - Moderna', valor:"'Inter', sans-serif", demo:'Grandes Ofertas', peso:800 },
]
const PRESETS = [
  { nome:'Clássico', topo:'#FFD700', textoTopo:'#000000', preco:'#FFD700', inferior:'#FFD700' },
  { nome:'Vibrante', topo:'#FF0000', textoTopo:'#FFFFFF', preco:'#FFD700', inferior:'#FF0000' },
  { nome:'Elegante', topo:'#111111', textoTopo:'#FFD700', preco:'#FFFFFF', inferior:'#FFD700' },
  { nome:'Pastel', topo:'#FFD6A5', textoTopo:'#333333', preco:'#FF6B6B', inferior:'#FFD6A5' },
  { nome:'Verde', topo:'#22C55E', textoTopo:'#FFFFFF', preco:'#FFD700', inferior:'#22C55E' },
  { nome:'Azul', topo:'#2563EB', textoTopo:'#FFFFFF', preco:'#FFD700', inferior:'#2563EB' },
]
const TEMAS = [
  { id:'nenhum', nome:'Nenhum / Normal', desc:'Volta pro visual normal', cor:'#FFD700', emoji:'✨' },
  { id:'quadrilha', nome:'Quadrilha / Festa Junina', desc:'Laranja + amarelo', cor:'#FF6B00', emoji:'🎉' },
  { id:'final_ano', nome:'Final de Ano / Natal', desc:'Vermelho + verde', cor:'#C8102E', emoji:'🎄' },
  { id:'black_friday', nome:'Black Friday', desc:'Preto + amarelo', cor:'#000000', emoji:'🖤' },
  { id:'halloween', nome:'Halloween', desc:'Laranja + roxo', cor:'#FF6B00', emoji:'🎃' },
  { id:'dia_trabalhador', nome:'Dia do Trabalhador', desc:'Azul + amarelo', cor:'#0057B8', emoji:'👷' },
]
const TEMAS_CORES = {
  nenhum: {},
  quadrilha: { cor_barra:'#FF6B00', cor_letras_barra:'#FFFFFF', cor_barra_inferior:'#FFD700', cor_preco:'#FFD700' },
  final_ano: { cor_barra:'#C8102E', cor_letras_barra:'#FFFFFF', cor_barra_inferior:'#2E9E5B', cor_preco:'#FFD700' },
  black_friday: { cor_barra:'#000000', cor_letras_barra:'#FFD700', cor_barra_inferior:'#FFD700', cor_preco:'#FFD700' },
  halloween: { cor_barra:'#FF6B00', cor_letras_barra:'#000000', cor_barra_inferior:'#7B2CBF', cor_preco:'#FF6B00' },
  dia_trabalhador: { cor_barra:'#0057B8', cor_letras_barra:'#FFFFFF', cor_barra_inferior:'#FFD700', cor_preco:'#FFD700' },
}
const LETRAS_CONFIG = {
  titulo: { label:'Título Grande', campoCor:'cor_titulo', campoTamanho:'tamanho_titulo', padraoCor:'#FFFFFF', padraoTamanho:'4.2vw', exemplo:'GRANDES OFERTAS' },
  preco: { label:'Preço', campoCor:'cor_preco', campoTamanho:'tamanho_preco', padraoCor:'#FFD700', padraoTamanho:'5.2vw', exemplo:'R$ 1.849' },
  topo: { label:'Barra de cima (Topo)', campoCor:'cor_topo', campoTamanho:'tamanho_topo', padraoCor:'#000000', padraoTamanho:'1.45vw', exemplo:"NEGRET'S ASSISTÊNCIA CELL" },
  marca: { label:'Marca / Instagram', campoCor:'cor_marca', campoTamanho:'', padraoCor:'#FFD700', padraoTamanho:'', exemplo:"NEGRET'S • @negrets.celulares" },
  ticker: { label:'Letreiro de baixo', campoCor:'cor_ticker', campoTamanho:'tamanho_ticker', padraoCor:'#FFFFFF', padraoTamanho:'1.15vw', exemplo:'TROCA DE TELA R$ 99 • APPLE • SAMSUNG' },
}
const SELOS_OPCOES = ['OFERTA','PROMOÇÃO','SÓ HOJE','IMPERDÍVEL','NOVIDADE','LIQUIDAÇÃO','BLACK','TOP VENDAS','-50%','2ª UNIDADE GRÁTIS']
const MENSAGENS_PRONTAS = ['Olá! Vim pela TV','Olá! Quero saber o preço','Olá! Ainda disponível?','Olá! Quero fazer um pedido','Olá! Vocês fazem entrega?']
const POSICOES_SELO = [
  { id:'cima', nome:'Em cima - Centro' },
  { id:'baixo', nome:'Em baixo - Centro' },
  { id:'cima-esquerda', nome:'Em cima - Esquerda' },
  { id:'cima-direita', nome:'Em cima - Direita' },
  { id:'baixo-esquerda', nome:'Em baixo - Esquerda' },
  { id:'baixo-direita', nome:'Em baixo - Direita' },
  { id:'centro', nome:'Centro da tela' },
]

export default function Painel(){
  const [logado, setLogado] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [senha, setSenha] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [modal, setModal] = useState(null)
  const [videos, setVideos] = useState([])
  const [msg, setMsg] = useState('')
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState({ titulo:'', preco_antigo:'', preco_novo:'', video_url:'', whatsapp:'31982517147', selo:'', selos:[], selo_personalizado:'', pagamento:'', duracao:60 })
  const [cfg, setCfg] = useState({ topo_texto:"NEGRET'S ASSISTÊNCIA CELL", cor_preco:'#FFD700', qr_tipo:'whatsapp', ticker_texto:'TROCA DE TELA R$ 99 • APPLE • SAMSUNG • MOTOROLA', mostrar_titulo:true, whatsapp_loja:'31982517147', whatsapp_mensagem:'Olá! Vim pela TV', instagram_url:'https://instagram.com/negrets.celulares', instagram_nome:'@negrets.celulares', fonte_titulo:"'Anton', sans-serif", fonte_texto:"'Inter', sans-serif", fonte_global:"'Anton', sans-serif", aplicar_fonte_tudo:true, cor_barra:'#FFD700', cor_letras_barra:'#000', cor_barra_inferior:'#FFD700', propaganda_titulo:'GRANDES OFERTAS', propaganda_subtitulo:"Só hoje na Negret's", usar_propaganda:false, propaganda_imagem_url:'', propaganda_letreiro:'PROMOÇÃO IMPERDÍVEL', propaganda_whatsapp:'31982517147', slider_imagens:[], slider_intervalo:4, tema:'nenhum', cor_titulo:'', cor_marca:'', cor_topo:'', cor_ticker:'', tamanho_titulo:'', tamanho_preco:'', tamanho_topo:'', tamanho_ticker:'', propaganda_modo:'video', selos_png:[], nova_imagem_slider:'', novo_selo_url:'', novo_selo_posicao:'cima', novo_selo_largura:'9vw' })
  const [velocidade, setVelocidade] = useState(16)
  const [direcao, setDirecao] = useState('esq')
  const [instalavel, setInstalavel] = useState(null)
  const [letraEditando, setLetraEditando] = useState('titulo')

  useEffect(()=>{ if(localStorage.getItem('negrets_logado')==='true') setLogado(true); setCarregando(false) },[])
  useEffect(()=>{ const h=(e)=>{ e.preventDefault(); setInstalavel(e) }; window.addEventListener('beforeinstallprompt', h); return ()=>window.removeEventListener('beforeinstallprompt', h) },[])
  const carregar = async () => { const { data } = await supabase.from('videos').select('*').order('ordem',{ascending:true}); if(data) setVideos(data) }
  const carregarCfg = async () => { const { data } = await supabase.from('config').select('*').eq('id',1).single(); if(data) setCfg(prev=>({...prev, ...data, cor_barra_inferior: data.cor_barra_inferior || data.cor_barra || '#FFD700', selos_png: Array.isArray(data.selos_png) ? data.selos_png : [] })) }
  useEffect(()=>{ if(logado){ carregar(); carregarCfg() } },[logado])
  useEffect(()=>{ document.body.style.overflow = modal ? 'hidden' : ''; return ()=>{ document.body.style.overflow = '' } },[modal])
  const login = () => { if(senha==='negrets123'){ localStorage.setItem('negrets_logado','true'); setLogado(true) } else alert('Senha incorreta!') }
  const sair = () => { localStorage.removeItem('negrets_logado'); setLogado(false); setSenha('') }
  const limparForm = () => { setEditId(null); setForm({titulo:'', preco_antigo:'', preco_novo:'', video_url:'', whatsapp:'31982517147', selo:'', selos:[], selo_personalizado:'', pagamento:'', duracao:60}) }
  const editar = (v) => { const lista = (v.selo||'').split(',').map(s=>s.trim()).filter(Boolean); setEditId(v.id); setForm({ titulo:v.titulo ?? '', preco_antigo:v.preco_antigo ?? '', preco_novo:v.preco_novo ?? '', video_url:v.video_url ?? '', whatsapp:v.whatsapp ?? '', selo:v.selo ?? '', selos:lista, selo_personalizado:'', pagamento:v.pagamento ?? '', duracao:v.duracao ?? 60 }); setModal('videos'); setMsg('Editando: '+v.titulo) }
  const salvarVideo = async () => {
    if(!form.titulo || !form.video_url) return alert('Preencha título e link do vídeo')
    const dados = { titulo:form.titulo, preco_antigo:form.preco_antigo, preco_novo:form.preco_novo, video_url:form.video_url, whatsapp:soNumero(form.whatsapp), selo:form.selos.join(', '), pagamento:(form.pagamento||'').trim(), duracao: parseInt(form.duracao)||60 }
    if(editId){ const { error } = await supabase.from('videos').update(dados).eq('id',editId); if(error) return alert(error.message); setMsg('Vídeo alterado!') }
    else { const { error } = await supabase.from('videos').insert([{...dados, ordem:videos.length+1, ativo:true}]); if(error) return alert(error.message); setMsg('Publicado!') }
    limparForm(); carregar(); setModal(null)
  }
  const salvarCfg = async () => {
    const payload = { topo_texto:cfg.topo_texto, cor_preco:cfg.cor_preco, qr_tipo:cfg.qr_tipo, ticker_texto:cfg.ticker_texto, mostrar_titulo:cfg.mostrar_titulo, whatsapp_loja:soNumero(cfg.whatsapp_loja), whatsapp_mensagem:(cfg.whatsapp_mensagem||'').trim(), instagram_url:normalizaInsta(cfg.instagram_url), instagram_nome:(cfg.instagram_nome||'').trim(), fonte_titulo:cfg.fonte_titulo, fonte_texto:cfg.fonte_texto, fonte_global:cfg.fonte_global, aplicar_fonte_tudo:cfg.aplicar_fonte_tudo, cor_barra:cfg.cor_barra, cor_letras_barra:cfg.cor_letras_barra, cor_barra_inferior:cfg.cor_barra_inferior, propaganda_titulo:cfg.propaganda_titulo, propaganda_subtitulo:cfg.propaganda_subtitulo, usar_propaganda:cfg.usar_propaganda, propaganda_imagem_url:cfg.propaganda_imagem_url, propaganda_letreiro:cfg.propaganda_letreiro, propaganda_whatsapp:soNumero(cfg.propaganda_whatsapp), slider_imagens:cfg.slider_imagens, slider_intervalo:cfg.slider_intervalo, tema:cfg.tema||'nenhum', cor_titulo:cfg.cor_titulo||'', cor_marca:cfg.cor_marca||'', cor_topo:cfg.cor_topo||'', cor_ticker:cfg.cor_ticker||'', tamanho_titulo:cfg.tamanho_titulo||'', tamanho_preco:cfg.tamanho_preco||'', tamanho_topo:cfg.tamanho_topo||'', tamanho_ticker:cfg.tamanho_ticker||'', propaganda_modo:cfg.propaganda_modo||'video', selos_png:cfg.selos_png||[] }
    const { error } = await supabase.from('config').update(payload).eq('id',1)
    if(error) return alert('ERRO AO SALVAR: '+error.message+' - Roda o SQL das colunas no Supabase!')
    setMsg('Salvo! A TV atualiza em 7 segundos.')
    setModal(null)
  }
  const toggle = async (v) => { await supabase.from('videos').update({ativo:!v.ativo}).eq('id',v.id); carregar() }
  const excluir = async (id) => { if(!confirm('Excluir?')) return; await supabase.from('videos').delete().eq('id',id); carregar() }
  const proximoVideo = async () => {
    const atual = videos.find(v=>v.ativo)
    if(!atual) return alert('Nenhum vídeo ativo')
    await supabase.from('videos').update({ativo:false}).eq('id',atual.id); carregar(); setMsg('Vídeo atual pausado, TV vai pro próximo!')
  }
  const instalar = async () => { if(!instalavel) return alert('No iPhone: Compartilhar > Adicionar à Tela de Início. No Android: menu ⋮ > Instalar app'); instalavel.prompt(); await instalavel.userChoice; setInstalavel(null) }
  const fonteTudo = cfg.aplicar_fonte_tudo ? cfg.fonte_global : cfg.fonte_titulo
  const fonteTexto = cfg.aplicar_fonte_tudo ? cfg.fonte_global : cfg.fonte_texto

  // PRÉVIA DE VERDADE - usa tema + vídeo ativo, não o form
  const coresTema = TEMAS_CORES[cfg.tema] || {}
  const corBarraPreview = coresTema.cor_barra || cfg.cor_barra
  const corLetrasPreview = coresTema.cor_letras_barra || cfg.cor_letras_barra
  const corInferiorPreview = coresTema.cor_barra_inferior || cfg.cor_barra_inferior
  const corPrecoPreview = coresTema.cor_preco || cfg.cor_preco
  const corTituloPreview = cfg.cor_titulo || '#FFFFFF'
  const corTickerPreview = cfg.cor_ticker || '#FFFFFF'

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
    .tv-conteudo{position:relative;z-index:2}
    .tv-titulo{font-size:24px;font-weight:900;line-height:.95;text-transform:uppercase;text-shadow:0 2px 10px #000}
    .tv-preco{font-size:26px;font-weight:900;text-shadow:0 2px 10px #000}
    .tv-ticker{position:absolute;left:0;right:0;bottom:0;padding:6px 10px;font-size:10px;font-weight:800;white-space:nowrap;overflow:hidden;color:#fff;z-index:3;background:#000}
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
    .fonte-opt{border:1px solid #ddd;border-radius:10px;padding:10px;margin-top:8px;cursor:pointer;background:#fff} .fonte-opt.on{border-color:#111;outline:2px solid #111}
    .abas{display:flex;gap:6px;margin-top:10px;background:#f3f4f6;padding:4px;border-radius:999px} .abas button{flex:1;border:0;border-radius:999px;padding:9px;font-size:12px;font-weight:800;cursor:pointer;background:transparent} .abas button.on{background:#111;color:#FFD700}
    .cor-box{display:flex;gap:8px;align-items:center;margin-top:8px} .cor-box input[type=color]{width:52px;height:44px;border:1px solid #ddd;border-radius:10px;padding:2px;background:#fff;flex-shrink:0;cursor:pointer} .cor-box input[type=text]{flex:1}
    .preview-cor{height:36px;border-radius:10px;margin-top:10px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:12px;color:#fff;text-shadow:0 1px 4px #000;overflow:hidden;background:#000}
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

  const vPreviewReal = videos.find(v=>v.ativo) || videos[0]
  const videoAtualPreview = cfg.usar_propaganda ? null : vPreviewReal
  const previewTituloReal = cfg.usar_propaganda ? cfg.propaganda_titulo : (vPreviewReal?.titulo || 'GRANDES OFERTAS')
  const previewPrecoReal = cfg.usar_propaganda ? '' : (vPreviewReal?.preco_novo || 'R$ 1.849')
  const previewAntigoReal = cfg.usar_propaganda ? '' : (vPreviewReal?.preco_antigo || '')
  const previewSelosReal = cfg.usar_propaganda ? [] : (vPreviewReal?.selo||'').split(',').map(s=>s.trim()).filter(Boolean)
  const previewImgReal = cfg.usar_propaganda ? (cfg.propaganda_imagem_url || '') : thumb(vPreviewReal?.video_url || '')
  const linkQRAtual = linkDoQR(cfg, videoAtualPreview)
  const qrPreview = qrUrl(linkQRAtual)
  const qrDeQuem = cfg.qr_tipo==='instagram' ? 'Instagram da loja' : (cfg.usar_propaganda ? `Propaganda: ${formataWhats(cfg.propaganda_whatsapp)}` : videoAtualPreview?.whatsapp ? `Vídeo atual: ${formataWhats(videoAtualPreview.whatsapp)}` : `Loja: ${formataWhats(cfg.whatsapp_loja)}`)
  const fecharModal = () => setModal(null)

  return (<><style>{css}</style>{msg && <div className="msg">{msg}</div>}
  <div className="layout">
    <div className="side">
      <div className="brand"><i>N</i> NEGRET'S</div>
      <button className="on" onClick={()=>setModal(null)}><span>⊞</span>Visão Geral</button>
      <button onClick={()=>setModal('videos')}><span>🎬</span>Vídeos</button>
      <button onClick={()=>setModal('letras')}><span>🔤</span>Letras - Editar</button>
      <button onClick={()=>setModal('temas')}><span>🎉</span>Temas / Temporadas</button>
      <button onClick={()=>setModal('selos_png')}><span>🏷️</span>Selos PNG</button>
      <button onClick={()=>setModal('cores')}><span>🎨</span>Cores do Painel</button>
      <button onClick={()=>setModal('fontes')}><span>🔤</span>Fontes</button>
      <button onClick={()=>setModal('redes')}><span>📱</span>Redes Sociais</button>
      <button onClick={()=>setModal('propaganda')}><span>📢</span>Propaganda / Slider</button>
      <button onClick={()=>setModal('textos')}><span>✏️</span>Textos</button>
      <button onClick={()=>setModal('ticker')}><span>📣</span>Letreiro</button>
      <div className="sep" />
      <button onClick={instalar}><span>📲</span>Instalar App</button>
      <button onClick={proximoVideo}><span>⏭</span>Próximo vídeo</button>
      <button onClick={sair}><span>↩</span>Sair</button>
    </div>
    <div className="main">
      <div className="col-left">
        <div className="topo-main"><h1>Personalização e Conteúdo de Tela</h1><p>Agora com cor da barra superior e inferior separadas.</p></div>
        <div className="cards">
          <Card ico="🎬" cor="#FEF3C7" titulo="Vídeos" desc="Subir, editar, pausar - cada vídeo com seu QR e seus selos" valor={`${videos.length} vídeos • ${videos.filter(v=>v.ativo).length} ativos`} onClick={()=>setModal('videos')} />
          <Card ico="🔤" cor="#FEF3C7" titulo="Letras - Editar" desc="Cor, tamanho e modelo de cada letra - modal só pra isso" valor="Título • Preço • Topo • Marca • Letreiro" onClick={()=>setModal('letras')} />
          <Card ico="🎉" cor="#FFEDD5" titulo="Temas / Temporadas" desc="Quadrilha, Final de Ano, Black Friday, Halloween, Dia do Trabalhador" valor={TEMAS.find(t=>t.id===cfg.tema)?.nome || 'Nenhum'} onClick={()=>setModal('temas')} />
          <Card ico="🏷️" cor="#FCE7F3" titulo="Selos PNG" desc="Criar ou subir selo em PNG e colocar onde quiser" valor={`${(cfg.selos_png||[]).length} selos na TV`} onClick={()=>setModal('selos_png')} />
          <Card ico="🎨" cor="#DBEAFE" titulo="Cores do Painel" desc="Barra superior, barra inferior e preço" valor={`Cima: ${corBarraPreview} • Baixo: ${corInferiorPreview}`} onClick={()=>setModal('cores')} />
          <Card ico="🔤" cor="#E9D5FF" titulo="Fontes - TUDO" desc="Muda a fonte de tudo, incluindo o topo NEGRET'S" valor={FONTES.find(f=>f.valor===cfg.fonte_global)?.nome || 'Personalizada'} onClick={()=>setModal('fontes')} />
          <Card ico="📱" cor="#DCFCE7" titulo="Redes Sociais" desc="WhatsApp, Instagram e mensagem do QR" valor={qrDeQuem} onClick={()=>setModal('redes')} />
          <Card ico="📢" cor="#FCE7F3" titulo="Propaganda / Slider" desc="Escolha o que vai pro ar: vídeo, slider ou letreiro" valor={cfg.usar_propaganda ? `LIGADO: ${cfg.propaganda_modo==='slider'?'Slider':cfg.propaganda_modo==='letreiro'?'Letreiro':'Vídeo'} - ${cfg.propaganda_titulo}` : 'Desligado - usando vídeos'} onClick={()=>setModal('propaganda')} />
          <Card ico="✏️" cor="#FFEDD5" titulo="Textos" desc="Edita todos os textos da TV de uma vez" valor={cfg.topo_texto} onClick={()=>setModal('textos')} />
          <Card ico="📣" cor="#FEF9C3" titulo="Letreiro" desc="Texto que passa embaixo, velocidade e direção" valor={cfg.ticker_texto} onClick={()=>setModal('ticker')} />
        </div>
      </div>
      <div className="preview-card">
        <h3>Pré-visualização em tempo real</h3>
        <div className="tv-mock">
          <div className="tv-topo" style={{background:corBarraPreview, color:cfg.cor_topo || corLetrasPreview, fontFamily:fonteTexto}}>{cfg.topo_texto}</div>
          <div className="tv-meio" style={{backgroundImage: cfg.usar_propaganda ? (cfg.propaganda_imagem_url ? `url(${cfg.propaganda_imagem_url})` : `linear-gradient(135deg, #111, #000)`) : `url(${previewImgReal})`, backgroundColor: cfg.usar_propaganda ? '#111' : '#222'}}>
            <div className="tv-conteudo">
              {cfg.mostrar_titulo && <div className="tv-titulo" style={{fontFamily:fonteTudo, color:corTituloPreview}}>{previewTituloReal}</div>}
              {cfg.usar_propaganda ? <div style={{fontFamily:fonteTexto, fontSize:13, marginTop:6}}>{cfg.propaganda_subtitulo}</div> : <div style={{display:'flex',gap:8,alignItems:'center',marginTop:6}}>{previewAntigoReal && <span style={{textDecoration:'line-through',color:'#ddd',fontSize:13}}>{previewAntigoReal}</span>}<span className="tv-preco" style={{color:corPrecoPreview, fontFamily:fonteTudo}}>{previewPrecoReal}</span></div>}
              {cfg.instagram_nome && <div style={{fontSize:11,marginTop:6,display:'flex',gap:6,alignItems:'center', fontFamily:fonteTexto}}><InstaIcon size={14} /> {cfg.instagram_nome} {cfg.whatsapp_loja ? (<><WhatsIcon size={14} /> {formataWhats(cfg.whatsapp_loja)}</>) : ''}</div>}
            </div>
            {qrPreview && <div className="tv-qr"><img src={qrPreview} alt="QR" /></div>}
            {previewSelosReal.length>0 && <div className="tv-selo">{previewSelosReal.map((s,i)=><span key={i}>{s}</span>)}</div>}
          </div>
          <div style={{height:8, background:corInferiorPreview}} />
          <div className="tv-ticker"><span style={{color:corTickerPreview}}>{cfg.usar_propaganda && cfg.propaganda_letreiro ? cfg.propaganda_letreiro+' - ' : ''}{cfg.ticker_texto}</span></div>
        </div>
        <div style={{fontSize:11,color:'#666',marginTop:8}}>QR atual: <b style={{color:'#111'}}>{qrDeQuem}</b> • Tema: {TEMAS.find(t=>t.id===cfg.tema)?.nome || 'Nenhum'}</div>
        <div style={{display:'flex',gap:8,marginTop:8}}><a href="/outdoor" target="_blank" className="btn btn-blue" style={{flex:1,textAlign:'center',textDecoration:'none'}}>Ver na TV ↗</a><button type="button" className="btn btn-dark" onClick={()=>setMsg('Na TV, toca 1x na tela e aperta F11. A TV atualiza sozinha em 7s.')}>⛶ Tela Cheia na TV</button></div>
        <button type="button" className="btn btn-gold" style={{width:'100%',marginTop:8}} onClick={instalar}>📲 Instalar Painel como App</button>
      </div>
    </div>
  </div>

  {modal==='videos' && (
    <ModalShell titulo="🎬 Vídeos" subtitulo="Cada vídeo tem seus selos e seu QR" onSalvar={salvarVideo} textoSalvar={editId ? 'Salvar alteração ✅' : 'Publicar na TV 🚀'} onFechar={fecharModal}>
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button type="button" className="btn btn-dark" onClick={()=>{limparForm()}}>+ Novo vídeo</button><button type="button" className="btn btn-dark" onClick={proximoVideo}>⏭ Próximo vídeo (pausa o atual)</button></div>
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
      <span className="label">📱 QR DESSE VÍDEO</span>
      <input className="input" placeholder="WhatsApp desse vídeo - Ex: 31982517147" value={form.whatsapp} onChange={e=>setForm({...form,whatsapp:e.target.value})} inputMode="numeric" />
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

  {modal==='letras' && (
    <ModalShell titulo="🔤 Letras - Editar TUDO" subtitulo="Cor, tamanho e modelo de cada letra. Salva e a TV muda em 7s." onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <span className="label">1. QUAL LETRA VOCÊ QUER EDITAR?</span>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:6}}>
        {Object.keys(LETRAS_CONFIG).map(k=>(
          <button key={k} type="button" onClick={()=>setLetraEditando(k)} style={{border: letraEditando===k?'2px solid #111':'1px solid #ddd', background: letraEditando===k?'#FFD700':'#fff', borderRadius:999, padding:'10px 14px', fontSize:12, fontWeight:800, cursor:'pointer'}}>{LETRAS_CONFIG[k].label}</button>
        ))}
      </div>
      <div style={{background:'#111', borderRadius:12, padding:18, marginTop:12, textAlign:'center'}}>
        <div style={{color: cfg[LETRAS_CONFIG[letraEditando].campoCor] || LETRAS_CONFIG[letraEditando].padraoCor, fontFamily: fonteTudo, fontSize: letraEditando==='titulo'?30: letraEditando==='preco'?32:16, fontWeight:900, lineHeight:1.1}}>{LETRAS_CONFIG[letraEditando].exemplo}</div>
        <div style={{color:'#888', fontSize:11, marginTop:8}}>Prévia - {LETRAS_CONFIG[letraEditando].label} • Cor: {cfg[LETRAS_CONFIG[letraEditando].campoCor] || LETRAS_CONFIG[letraEditando].padraoCor}</div>
      </div>
      <span className="label">2. 🎨 COR DESSA LETRA</span>
      <div className="cor-box"><input type="color" value={cfg[LETRAS_CONFIG[letraEditando].campoCor] || LETRAS_CONFIG[letraEditando].padraoCor} onChange={e=>setCfg({...cfg, [LETRAS_CONFIG[letraEditando].campoCor]: e.target.value})} /><input type="text" className="input" style={{marginTop:0}} value={cfg[LETRAS_CONFIG[letraEditando].campoCor] || ''} placeholder={LETRAS_CONFIG[letraEditando].padraoCor} onChange={e=>setCfg({...cfg, [LETRAS_CONFIG[letraEditando].campoCor]: e.target.value})} /></div>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:8}}>
        {['#FFFFFF','#000000','#FFD700','#FF0000','#22C55E','#2563EB','#FF6B00','#FF69B4','#7B2CBF'].map(c=>(
          <button key={c} type="button" onClick={()=>setCfg({...cfg, [LETRAS_CONFIG[letraEditando].campoCor]: c})} style={{width:36,height:36,borderRadius:'50%',background:c,border: (cfg[LETRAS_CONFIG[letraEditando].campoCor]||LETRAS_CONFIG[letraEditando].padraoCor)===c?'3px solid #111':'1px solid #ddd',cursor:'pointer'}} />
        ))}
        <button type="button" onClick={()=>setCfg({...cfg, [LETRAS_CONFIG[letraEditando].campoCor]: ''})} style={{border:'1px solid #ddd',background:'#fff',borderRadius:999,padding:'8px 12px',fontSize:11,fontWeight:800,cursor:'pointer'}}>↩ Padrão</button>
      </div>
      {LETRAS_CONFIG[letraEditando].campoTamanho && (<><span className="label">3. 🔠 TAMANHO - Atual: {cfg[LETRAS_CONFIG[letraEditando].campoTamanho] || LETRAS_CONFIG[letraEditando].padraoTamanho}</span>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:6}}>
        {['1vw','1.15vw','1.45vw','2vw','3vw','4.2vw','5.2vw','6vw','7vw'].map(t=>(
          <button key={t} type="button" onClick={()=>setCfg({...cfg, [LETRAS_CONFIG[letraEditando].campoTamanho]: t})} style={{border: (cfg[LETRAS_CONFIG[letraEditando].campoTamanho]||'')===t?'2px solid #111':'1px solid #ddd', background: (cfg[LETRAS_CONFIG[letraEditando].campoTamanho]||'')===t?'#FFD700':'#fff', borderRadius:999, padding:'8px 11px', fontSize:11, fontWeight:800, cursor:'pointer'}}>{t}</button>
        ))}
      </div>
      <input className="input" placeholder="Ou digita - Ex: 4.5vw" value={cfg[LETRAS_CONFIG[letraEditando].campoTamanho] || ''} onChange={e=>setCfg({...cfg, [LETRAS_CONFIG[letraEditando].campoTamanho]: e.target.value})} /></>)}
      <span className="label">4. 🔤 MODELO DA FONTE (vale pra tudo)</span>
      {FONTES.map(f=>(
        <div key={'letra-'+f.valor} className={`fonte-opt ${cfg.fonte_global===f.valor?'on':''}`} onClick={()=>setCfg({...cfg, fonte_global:f.valor, fonte_titulo:f.valor, fonte_texto:f.valor, aplicar_fonte_tudo:true})}><div style={{fontFamily:f.valor,fontSize:22,fontWeight:f.peso||400}}>{LETRAS_CONFIG[letraEditando].exemplo}</div><small style={{color:'#666'}}>{f.nome} {cfg.fonte_global===f.valor ? '✅ Selecionada' : ''}</small></div>
      ))}
      <div className="sw"><div><b>Zerar tudo?</b><small>Volta todas as letras pro padrão</small></div><button type="button" style={{background:'#ef4444',color:'#fff'}} onClick={()=>setCfg({...cfg, cor_titulo:'', cor_marca:'', cor_topo:'', cor_ticker:'', tamanho_titulo:'', tamanho_preco:'', tamanho_topo:'', tamanho_ticker:''})}>ZERAR</button></div>
    </ModalShell>
  )}

  {modal==='temas' && (
    <ModalShell titulo="🎉 Temas / Temporadas" subtitulo="Clicou, aplicou na prévia na hora. Depois clica em Salvar." onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <span className="label">Escolha o tema da TV</span>
      {TEMAS.map(t=>(
        <div key={t.id} onClick={()=>{ const c = TEMAS_CORES[t.id] || {}; setCfg({...cfg, tema:t.id, ...(t.id!=='nenhum' ? c : {})}) }} style={{display:'flex',gap:10,alignItems:'center',border: cfg.tema===t.id?'2px solid #111':'1px solid #ddd', borderRadius:12, padding:12, marginTop:8, cursor:'pointer', background: cfg.tema===t.id?'#FFFBEB':'#fff'}}>
          <div style={{width:44,height:44,borderRadius:12,background:t.cor,display:'flex',alignItems:'center',justifyContent:'center',fontSize:22,flexShrink:0}}>{t.emoji}</div>
          <div style={{flex:1}}><b style={{fontSize:13}}>{t.nome} {cfg.tema===t.id?'✅':''}</b><div style={{fontSize:11,color:'#666'}}>{t.desc}</div></div>
        </div>
      ))}
    </ModalShell>
  )}

  {modal==='selos_png' && (
    <ModalShell titulo="🏷️ Selos PNG" subtitulo="Criar ou subir selo em PNG e colocar onde quiser" onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <span className="label">📤 Subir selo PNG do celular / computador</span>
      <input className="input" type="file" accept="image/png,image/*" onChange={e=>{ const f=e.target.files?.[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ setCfg(prev=>({...prev, selos_png:[...(prev.selos_png||[]), {url:r.result, posicao:prev.novo_selo_posicao||'cima', largura:prev.novo_selo_largura||'9vw'}]})); setMsg('Selo adicionado! Clica em Salvar.') }; r.readAsDataURL(f) }} />
      <span className="label">🔗 Ou colar link do selo PNG</span>
      <div style={{display:'flex',gap:6,marginTop:6}}><input className="input" style={{marginTop:0}} placeholder="https://.../selo.png" value={cfg.novo_selo_url} onChange={e=>setCfg({...cfg, novo_selo_url:e.target.value})} /><button type="button" className="btn btn-dark" onClick={()=>{ if(!cfg.novo_selo_url.trim()) return; setCfg({...cfg, selos_png:[...(cfg.selos_png||[]), {url:cfg.novo_selo_url.trim(), posicao:cfg.novo_selo_posicao||'cima', largura:cfg.novo_selo_largura||'9vw'}], novo_selo_url:''}) }}>+</button></div>
      <span className="label">📍 Onde colocar o selo?</span>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:6}}>
        {POSICOES_SELO.map(p=>(
          <button key={p.id} type="button" onClick={()=>setCfg({...cfg, novo_selo_posicao:p.id})} style={{border: cfg.novo_selo_posicao===p.id?'2px solid #111':'1px solid #ddd', background: cfg.novo_selo_posicao===p.id?'#FFD700':'#fff', borderRadius:999, padding:'8px 10px', fontSize:11, fontWeight:800, cursor:'pointer'}}>{p.nome}</button>
        ))}
      </div>
      <span className="label">📐 Tamanho do selo</span>
      <div style={{display:'flex',gap:6,marginTop:6}}>
        {['6vw','9vw','12vw','15vw'].map(t=>(
          <button key={t} type="button" onClick={()=>setCfg({...cfg, novo_selo_largura:t})} style={{border: cfg.novo_selo_largura===t?'2px solid #111':'1px solid #ddd', background: cfg.novo_selo_largura===t?'#FFD700':'#fff', borderRadius:999, padding:'7px 10px', fontSize:11, fontWeight:800, cursor:'pointer'}}>{t}</button>
        ))}
      </div>
      <span className="label">Selos que já estão na TV ({(cfg.selos_png||[]).length})</span>
      {(cfg.selos_png||[]).length===0 && <div style={{fontSize:12,color:'#666',marginTop:6}}>Nenhum selo PNG ainda.</div>}
      {(cfg.selos_png||[]).map((s,i)=>{ const url=typeof s==='string'?s:s.url; const pos=typeof s==='string'?'cima':(s.posicao||'cima'); return (
        <div key={i} style={{display:'flex',gap:8,alignItems:'center',background:'#f9fafb',border:'1px solid #eee',borderRadius:10,padding:8,marginTop:8}}>
          <img src={url} style={{width:52,height:52,objectFit:'contain',background:'#fff',borderRadius:8}} alt="" />
          <div style={{flex:1}}><b style={{fontSize:12}}>Selo {i+1}</b><div style={{fontSize:11,color:'#666'}}>Posição: {POSICOES_SELO.find(p=>p.id===pos)?.nome || pos}</div></div>
          <select value={pos} onChange={e=>{ const nova=[...cfg.selos_png]; nova[i]={url, posicao:e.target.value, largura: typeof s==='string'?'9vw':(s.largura||'9vw')}; setCfg({...cfg, selos_png:nova}) }} style={{padding:8,borderRadius:8,border:'1px solid #ddd'}}>{POSICOES_SELO.map(p=><option key={p.id} value={p.id}>{p.nome}</option>)}</select>
          <button type="button" className="icon-del" onClick={()=>setCfg({...cfg, selos_png: cfg.selos_png.filter((_,j)=>j!==i)})}>🗑</button>
        </div>
      )})}
    </ModalShell>
  )}

  {modal==='cores' && (
    <ModalShell titulo="🎨 Cores do Painel" subtitulo="Barra superior, barra inferior e preço - separadas" onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <div className="presets">{PRESETS.map(p=>(
        <div key={p.nome} className={`preset ${cfg.cor_barra===p.topo?'on':''}`} onClick={()=>setCfg({...cfg, cor_barra:p.topo, cor_letras_barra:p.textoTopo, cor_preco:p.preco, cor_barra_inferior:p.inferior, tema:'nenhum'})}><div className="faixa" style={{background:p.topo}} /><small>{p.nome}</small></div>
      ))}</div>
      <span className="label">Cor da barra SUPERIOR</span>
      <div className="cor-box"><input type="color" value={cfg.cor_barra} onChange={e=>setCfg({...cfg, cor_barra:e.target.value, tema:'nenhum'})} /><input type="text" className="input" style={{marginTop:0}} value={cfg.cor_barra} onChange={e=>setCfg({...cfg, cor_barra:e.target.value, tema:'nenhum'})} /></div>
      <span className="label">Cor das letras da barra superior</span>
      <div className="cor-box"><input type="color" value={cfg.cor_letras_barra} onChange={e=>setCfg({...cfg, cor_letras_barra:e.target.value})} /><input type="text" className="input" style={{marginTop:0}} value={cfg.cor_letras_barra} onChange={e=>setCfg({...cfg, cor_letras_barra:e.target.value})} /></div>
      <span className="label">⭐ Cor da barra INFERIOR</span>
      <div className="cor-box"><input type="color" value={cfg.cor_barra_inferior} onChange={e=>setCfg({...cfg, cor_barra_inferior:e.target.value})} /><input type="text" className="input" style={{marginTop:0}} value={cfg.cor_barra_inferior} onChange={e=>setCfg({...cfg, cor_barra_inferior:e.target.value})} /></div>
      <span className="label">Cor do preço</span>
      <div className="cor-box"><input type="color" value={cfg.cor_preco} onChange={e=>setCfg({...cfg, cor_preco:e.target.value})} /><input type="text" className="input" style={{marginTop:0}} value={cfg.cor_preco} onChange={e=>setCfg({...cfg, cor_preco:e.target.value})} /></div>
    </ModalShell>
  )}

  {modal==='fontes' && (
    <ModalShell titulo="🔤 Fontes - Muda TUDO" subtitulo="Incluindo o topo NEGRET'S ASSISTÊNCIA CELL" onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <div className="sw"><div><b>Fonte igual pra TUDO?</b><small>Topo, título, preço, selo, letreiro - tudo na mesma fonte</small></div><button type="button" style={{background:cfg.aplicar_fonte_tudo?'#22c55e':'#ddd',color:'#fff'}} onClick={()=>setCfg({...cfg, aplicar_fonte_tudo:!cfg.aplicar_fonte_tudo})}>{cfg.aplicar_fonte_tudo?'LIGADO':'DESLIGADO'}</button></div>
      <span className="label">Fonte GLOBAL</span>
      {FONTES.map(f=>(
        <div key={'g-'+f.valor} className={`fonte-opt ${cfg.fonte_global===f.valor?'on':''}`} onClick={()=>setCfg({...cfg, fonte_global:f.valor, fonte_titulo:f.valor, fonte_texto:f.valor})}><div style={{fontFamily:f.valor,fontSize:22,fontWeight:f.peso||400,lineHeight:1}}>NEGRET'S ASSISTÊNCIA CELL - R$ 1.849</div><small style={{color:'#666'}}>{f.nome} {cfg.fonte_global===f.valor ? '✅ Selecionada' : ''}</small></div>
      ))}
    </ModalShell>
  )}

  {modal==='redes' && (
    <ModalShell titulo="📱 Redes Sociais" subtitulo="WhatsApp, Instagram e mensagem do QR" onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <span className="label">O QR vai abrir o quê?</span>
      <div style={{display:'flex',gap:8,marginTop:8}}><button type="button" className="btn" style={{flex:1,background:cfg.qr_tipo==='whatsapp'?'#dcfce7':'#eee',color:'#111'}} onClick={()=>setCfg({...cfg, qr_tipo:'whatsapp'})}><WhatsIcon size={18} /> WhatsApp</button><button type="button" className="btn" style={{flex:1,background:cfg.qr_tipo==='instagram'?'#fce7f3':'#eee',color:'#111'}} onClick={()=>setCfg({...cfg, qr_tipo:'instagram'})}><InstaIcon size={18} /> Instagram</button></div>
      <span className="label">WhatsApp da loja (geral)</span>
      <input className="input" placeholder="31982517147" value={cfg.whatsapp_loja} onChange={e=>setCfg({...cfg, whatsapp_loja:e.target.value})} inputMode="numeric" />
      <span className="label">💬 Mensagem pronta</span>
      <input className="input" maxLength={30} value={cfg.whatsapp_mensagem} onChange={e=>setCfg({...cfg, whatsapp_mensagem:e.target.value})} />
      <div style={{marginTop:6}}>{MENSAGENS_PRONTAS.map(m=>(<button type="button" key={m} className={`chip ${cfg.whatsapp_mensagem===m?'on':''}`} onClick={()=>setCfg({...cfg, whatsapp_mensagem:m})}>{m}</button>))}</div>
      <span className="label">Instagram - link completo</span>
      <input className="input" placeholder="https://instagram.com/negrets.celulares" value={cfg.instagram_url} onChange={e=>setCfg({...cfg, instagram_url:e.target.value})} />
      <span className="label">Nome que aparece na TV</span>
      <input className="input" placeholder="@negrets.celulares" value={cfg.instagram_nome} onChange={e=>setCfg({...cfg, instagram_nome:e.target.value})} />
    </ModalShell>
  )}

  {modal==='propaganda' && (
    <ModalShell titulo="📢 Propaganda / Slider" subtitulo="Propaganda entra sozinha quando não tem vídeo ativo" onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <div className="sw"><div><b>Usar propaganda no lugar do vídeo?</b><small>Ligado = TV mostra propaganda.</small></div><button type="button" style={{background:cfg.usar_propaganda?'#22c55e':'#ddd',color:'#fff'}} onClick={()=>setCfg({...cfg, usar_propaganda:!cfg.usar_propaganda})}>{cfg.usar_propaganda?'LIGADO':'DESLIGADO'}</button></div>
      <span className="label">🎯 O QUE VOCÊ DESEJA COLOCAR NO AR?</span>
      <div style={{display:'flex',gap:6,marginTop:6}}>
        {[{id:'video',label:'🎬 Vídeo'},{id:'slider',label:'🖼️ Slider'},{id:'letreiro',label:'📣 Letreiro'}].map(m=>(
          <button key={m.id} type="button" onClick={()=>setCfg({...cfg, propaganda_modo:m.id})} style={{flex:1,border: cfg.propaganda_modo===m.id?'2px solid #111':'1px solid #ddd', background: cfg.propaganda_modo===m.id?'#FFD700':'#fff', borderRadius:12, padding:'12px 6px', fontSize:13, fontWeight:900, cursor:'pointer'}}>{m.label}{cfg.propaganda_modo===m.id?' ✅':''}</button>
        ))}
      </div>
      <span className="label">🖼️ Imagem da propaganda</span>
      <input className="input" placeholder="https://.../imagem.jpg" value={cfg.propaganda_imagem_url} onChange={e=>setCfg({...cfg, propaganda_imagem_url:e.target.value})} />
      <span className="label">Título da propaganda</span>
      <input className="input" value={cfg.propaganda_titulo} onChange={e=>setCfg({...cfg, propaganda_titulo:e.target.value})} />
      <span className="label">Subtítulo</span>
      <input className="input" value={cfg.propaganda_subtitulo} onChange={e=>setCfg({...cfg, propaganda_subtitulo:e.target.value})} />
      <span className="label">📣 Letreiro da propaganda</span>
      <input className="input" value={cfg.propaganda_letreiro} onChange={e=>setCfg({...cfg, propaganda_letreiro:e.target.value})} />
      <span className="label">📱 QR DESSA PROPAGANDA</span>
      <input className="input" placeholder="31982517147" value={cfg.propaganda_whatsapp} onChange={e=>setCfg({...cfg, propaganda_whatsapp:e.target.value})} inputMode="numeric" />
      <span className="label">🖼️ SLIDER ANIMADO</span>
      <div style={{display:'flex',gap:6,marginTop:8}}><input className="input" style={{marginTop:0}} placeholder="Cola link da imagem" value={cfg.nova_imagem_slider} onChange={e=>setCfg({...cfg, nova_imagem_slider:e.target.value})} /><button type="button" className="btn btn-dark" onClick={()=>{ if(!cfg.nova_imagem_slider.trim()) return; setCfg({...cfg, slider_imagens:[...(cfg.slider_imagens||[]), cfg.nova_imagem_slider.trim()], nova_imagem_slider:''}) }}>+</button></div>
      {(cfg.slider_imagens||[]).map((img,i)=>(
        <div key={i} style={{display:'flex',gap:8,alignItems:'center',marginTop:6}}><img src={img} style={{width:60,height:40,objectFit:'cover',borderRadius:6}} alt="" /><span style={{flex:1,fontSize:11,overflow:'hidden'}}>{img}</span><button type="button" onClick={()=>setCfg({...cfg, slider_imagens: cfg.slider_imagens.filter((_,j)=>j!==i)})}>🗑</button></div>
      ))}
      <span className="label">Tempo de cada imagem: {cfg.slider_intervalo}s</span>
      <input className="range" type="range" min="2" max="10" value={cfg.slider_intervalo} onChange={e=>setCfg({...cfg, slider_intervalo:parseInt(e.target.value)})} />
    </ModalShell>
  )}

  {modal==='textos' && (
    <ModalShell titulo="✏️ Todos os Textos" subtitulo="Edita tudo que aparece escrito na TV" onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <span className="label">Texto do cabeçalho (barra de cima)</span>
      <input className="input" value={cfg.topo_texto} onChange={e=>setCfg({...cfg, topo_texto:e.target.value})} />
      <span className="label">Texto da propaganda</span>
      <input className="input" value={cfg.propaganda_titulo} onChange={e=>setCfg({...cfg, propaganda_titulo:e.target.value})} />
      <input className="input" value={cfg.propaganda_subtitulo} onChange={e=>setCfg({...cfg, propaganda_subtitulo:e.target.value})} />
      <span className="label">Mensagem do WhatsApp</span>
      <input className="input" value={cfg.whatsapp_mensagem} onChange={e=>setCfg({...cfg, whatsapp_mensagem:e.target.value})} />
      <div className="sw"><div><b>Mostrar título</b></div><button type="button" style={{background:cfg.mostrar_titulo?'#22c55e':'#ddd',color:'#fff'}} onClick={()=>setCfg({...cfg, mostrar_titulo:!cfg.mostrar_titulo})}>{cfg.mostrar_titulo?'SIM':'NÃO'}</button></div>
    </ModalShell>
  )}

  {modal==='ticker' && (
    <ModalShell titulo="📣 Letreiro" subtitulo="Texto que passa embaixo na TV" onSalvar={()=>salvarCfg()} onFechar={fecharModal}>
      <span className="label">Texto do letreiro geral</span>
      <input className="input" value={cfg.ticker_texto} onChange={e=>setCfg({...cfg, ticker_texto:e.target.value})} />
      <span className="label">Letreiro da propaganda</span>
      <input className="input" value={cfg.propaganda_letreiro} onChange={e=>setCfg({...cfg, propaganda_letreiro:e.target.value})} />
      <div className="preview-cor" style={{color: cfg.cor_ticker || '#FFFFFF'}}>{cfg.ticker_texto}</div>
      <button type="button" className="btn btn-dark" style={{width:'100%',marginTop:10}} onClick={()=>setModal('letras')}>🔤 Editar cor e tamanho do letreiro aqui →</button>
    </ModalShell>
  )}
  </>)
}
