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
  if(msg) return `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`
  return `https://wa.me/${numero}`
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
// CORRIGIDO: ecc=L = QR mais limpo, poucos quadradinhos, lê de longe. 800px.
function qrUrl(link){
  if(!link) return ''
  return `https://api.qrserver.com/v1/create-qr-code/?size=800x800&margin=4&ecc=L&data=${encodeURIComponent(link)}`
}
function linkDoQR(cfg){
  if(cfg.qr_tipo==='instagram') return normalizaInsta(cfg.instagram_url)
  return normalizaWhats(cfg.whatsapp_loja, cfg.whatsapp_mensagem)
}
const WhatsIcon = ({size=16}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="#25D366"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.3-.7.8-.9 1-.2.2-.3.2-.6.1a6.7 6.7 0 0 1-3.4-3c-.3-.4 0-.5.1-.7l.4-.5c.1-.2.1-.3 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.9 2.9 4.6 4 .6.3 1.1.4 1.5.6.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.2-.2-.2-.5-.3z"/></svg>
)
const InstaIcon = ({size=16}) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><defs><linearGradient id="ig" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#feda75"/><stop offset=".5" stopColor="#d62976"/><stop offset="1" stopColor="#4f5bd5"/></linearGradient></defs><rect x="2" y="2" width="20" height="20" rx="5" fill="url(#ig)"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="#fff" strokeWidth="2"/><circle cx="17.4" cy="6.6" r="1.3" fill="#fff"/></svg>
)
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
// MENSAGENS CURTAS = QR LIMPO, LÊ DE LONGE. Mensagem longa = QR cheio de quadradinho, não lê.
const MENSAGENS_PRONTAS = [
  'Olá! Vim pela TV',
  'Olá! Quero saber o preço',
  'Olá! Ainda disponível?',
  'Olá! Quero fazer um pedido',
  'Olá! Vocês fazem entrega?',
]
export default function Painel(){
  const [logado, setLogado] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [senha, setSenha] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [menu, setMenu] = useState('visao')
  const [videos, setVideos] = useState([])
  const [msg, setMsg] = useState('')
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState({ titulo:'', preco_antigo:'', preco_novo:'', video_url:'', whatsapp:'31982517147', selo:'', pagamento:'', duracao:60 })
  const [cfg, setCfg] = useState({ topo_texto:'NEGRET\'S CELULARES - OFERTAS', cor_topo:'#FFD700', cor_texto_topo:'#000000', cor_preco:'#FFD700', cor_progresso:'#FFD700', cor_rodape_inicio:'#FFD700', cor_rodape_fim:'#FF0000', qr_tipo:'whatsapp', ticker_texto:'TROCA DE TELA R$ 99 - Apple - Samsung - Motorola', mostrar_qr:true, mostrar_selo:true, mostrar_ticker:true, mostrar_titulo:true, whatsapp_loja:'31982517147', whatsapp_mensagem:'Olá! Vim pela TV', instagram_url:'https://instagram.com/negrets.celulares', instagram_nome:'@negrets.celulares', mostrar_instagram:true })
  const [velocidade, setVelocidade] = useState(16)
  const [direcao, setDirecao] = useState('esq')
  useEffect(()=>{ if(localStorage.getItem('negrets_logado')==='true') setLogado(true); setCarregando(false) },[])
  const carregar = async () => { const { data } = await supabase.from('videos').select('*').order('ordem',{ascending:true}); if(data) setVideos(data) }
  const carregarCfg = async () => { const { data } = await supabase.from('config').select('*').eq('id',1).single(); if(data) setCfg(prev=>({...prev, ...data})) }
  useEffect(()=>{ if(logado){ carregar(); carregarCfg() } },[logado])
  const login = () => { if(senha==='negrets123'){ localStorage.setItem('negrets_logado','true'); setLogado(true) } else alert('Senha incorreta!') }
  const sair = () => { localStorage.removeItem('negrets_logado'); setLogado(false); setSenha('') }
  const limparForm = () => { setEditId(null); setForm({titulo:'', preco_antigo:'', preco_novo:'', video_url:'', whatsapp:'31982517147', selo:'', pagamento:'', duracao:60}) }
  const editar = (v) => { setEditId(v.id); setMenu('visao'); setForm({ titulo:v.titulo ?? '', preco_antigo:v.preco_antigo ?? '', preco_novo:v.preco_novo ?? '', video_url:v.video_url ?? '', whatsapp:v.whatsapp ?? '', selo:v.selo ?? '', pagamento:v.pagamento ?? '', duracao:v.duracao ?? 60 }); setMsg('Editando: '+v.titulo); window.scrollTo({top:0, behavior:'smooth'}) }
  const salvar = async () => {
    if(!form.titulo || !form.video_url) return alert('Preencha título e link do vídeo')
    const whats = soNumero(form.whatsapp)
    const qr_link = normalizaWhats(form.whatsapp, cfg.whatsapp_mensagem)
    const dados = { titulo:form.titulo, preco_antigo:form.preco_antigo, preco_novo:form.preco_novo, video_url:form.video_url, whatsapp:whats, qr_link, selo:(form.selo||'').trim(), pagamento:(form.pagamento||'').trim(), duracao: parseInt(form.duracao)||60 }
    if(editId){ const { error } = await supabase.from('videos').update(dados).eq('id',editId); if(error) return alert(error.message); setMsg('Alterado! A TV atualiza em 7 segundos.') }
    else { const { error } = await supabase.from('videos').insert([{...dados, ordem:videos.length+1, ativo:true}]); if(error) return alert(error.message); setMsg('Publicado! A TV atualiza em 7 segundos.') }
    limparForm(); carregar()
  }
  const salvarCfg = async () => {
    const { error } = await supabase.from('config').update({ topo_texto:cfg.topo_texto, cor_topo:cfg.cor_topo, cor_texto_topo:cfg.cor_texto_topo, cor_preco:cfg.cor_preco, cor_progresso:cfg.cor_progresso, cor_rodape_inicio:cfg.cor_rodape_inicio, cor_rodape_fim:cfg.cor_rodape_fim, qr_tipo:cfg.qr_tipo, ticker_texto:cfg.ticker_texto, mostrar_qr:cfg.mostrar_qr, mostrar_selo:cfg.mostrar_selo, mostrar_ticker:cfg.mostrar_ticker, mostrar_titulo:cfg.mostrar_titulo, whatsapp_loja:soNumero(cfg.whatsapp_loja), whatsapp_mensagem:(cfg.whatsapp_mensagem||'').trim(), instagram_url:normalizaInsta(cfg.instagram_url), instagram_nome:(cfg.instagram_nome||'').trim(), mostrar_instagram:cfg.mostrar_instagram }).eq('id',1)
    if(error) return alert(error.message)
    setMsg('Salvo! QR da TV atualizado em 7 segundos.')
  }
  const salvarTudo = async () => { await salvarCfg(); setMsg('Tudo salvo! QR da TV atualizado em 7 segundos.') }
  const toggle = async (v) => { await supabase.from('videos').update({ativo:!v.ativo}).eq('id',v.id); carregar() }
  const excluir = async (id) => { if(!confirm('Excluir?')) return; await supabase.from('videos').delete().eq('id',id); carregar() }
  const comando = async (acao) => { await supabase.from('comando').update({acao, updated_at:new Date().toISOString()}).eq('id',1); setMsg('Comando enviado: '+acao) }
  const css = `
    *{box-sizing:border-box} body{margin:0}
    .layout{min-height:100vh;background:#1a1a1a;color:#fff;font-family:Inter,system-ui,sans-serif;display:flex}
    .side{width:210px;background:#111;padding:18px 12px;display:flex;flex-direction:column;flex-shrink:0;border-right:1px solid #2a2a2a}
    .brand{display:flex;align-items:center;gap:8px;font-weight:900;font-size:17px;margin-bottom:22px} .brand i{width:28px;height:28px;background:#FFD700;color:#000;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:18px}
    .side button{display:flex;align-items:center;gap:10px;width:100%;background:transparent;border:0;color:#aaa;padding:11px 10px;border-radius:10px;cursor:pointer;font-size:13px;font-weight:600;text-align:left;margin-bottom:2px} .side button.on{background:#8ED8FF;color:#000;font-weight:800}
    .side .sep{flex:1}
    .main{flex:1;padding:18px 18px 30px;min-width:0}
    .topo-main{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px} .topo-main h1{margin:0;font-size:20px} .topo-main .user{display:flex;align-items:center;gap:10px;font-size:13px;color:#ccc} .avatar{width:32px;height:32px;border-radius:50%;background:#FFD700;color:#000;display:flex;align-items:center;justify-content:center;font-weight:900}
    .grid{display:grid;grid-template-columns:560px 1fr;gap:16px;align-items:start}
    .col{display:flex;flex-direction:column;gap:14px}
    .card{background:#242424;border:1px solid #333;border-radius:14px;padding:16px} .card h3{margin:0 0 10px;font-size:14px}
    .input{width:100%;background:#111;border:1px solid #333;color:#fff;border-radius:10px;padding:11px 12px;font-size:13px;outline:none;margin-top:6px} .input:focus{border-color:#8ED8FF}
    .label{font-size:11px;color:#aaa;margin-top:12px;display:block;font-weight:600}
    .row2{display:flex;gap:8px} .row2>*{flex:1;min-width:0}
    .btn{border:0;border-radius:10px;padding:10px 14px;font-weight:800;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px}
    .btn-blue{background:#8ED8FF;color:#000} .btn-dark{background:#333;color:#fff} .btn-green{background:#22c55e;color:#fff}
    .video-row{display:flex;gap:10px;align-items:center;background:#1a1a1a;border:1px solid #333;border-radius:10px;padding:8px;margin-top:8px} .video-row img{width:72px;height:44px;object-fit:cover;border-radius:8px;background:#000} .video-row b{font-size:13px;display:block} .video-row small{color:#888;font-size:11px}
    .icon-btn{background:transparent;border:0;color:#8ED8FF;cursor:pointer;font-size:12px;font-weight:700} .icon-del{background:transparent;border:0;color:#ff6b6b;cursor:pointer;font-size:14px}
    .drop{border:1.5px dashed #8ED8FF;border-radius:10px;padding:12px;text-align:center;color:#8ED8FF;font-size:12px;margin-top:8px}
    .presets{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:8px} .preset{border:1px solid #333;border-radius:10px;overflow:hidden;cursor:pointer;background:#1a1a1a;padding:4px} .preset .faixa{height:22px;border-radius:6px} .preset small{display:block;text-align:center;font-size:10px;color:#aaa;padding:4px 0 2px} .preset.on{border-color:#8ED8FF;outline:2px solid #8ED8FF}
    .sw{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#1a1a1a;border:1px solid #333;border-radius:10px;padding:10px;margin-top:8px} .sw b{font-size:12px} .sw small{display:block;color:#888;font-size:10px} .sw button{border:0;border-radius:999px;padding:6px 10px;font-size:11px;font-weight:800;cursor:pointer;min-width:62px}
    .preview-card{background:#242424;border:1px solid #333;border-radius:14px;padding:14px;position:sticky;top:16px} .preview-card h3{margin:0 0 10px;font-size:14px}
    .tv-mock{border-radius:10px;overflow:hidden;border:6px solid #000;background:#000;position:relative;aspect-ratio:16/10;display:flex;flex-direction:column}
    .tv-topo{padding:8px;text-align:center;font-weight:900;font-size:13px}
    .tv-meio{flex:1;position:relative;background-size:cover;background-position:center;display:flex;flex-direction:column;justify-content:flex-end;padding:12px 12px 34px;color:#fff}
    .tv-titulo{font-size:28px;font-weight:900;line-height:.95;text-transform:uppercase;text-shadow:0 2px 10px #000}
    .tv-preco{font-size:30px;font-weight:900;text-shadow:0 2px 10px #000}
    .tv-ticker{position:absolute;left:0;right:0;bottom:0;padding:7px 10px;font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;color:#fff}
    .tv-ticker span{display:inline-block;animation:marq ${velocidade}s linear infinite} @keyframes marq{from{transform:translateX(${direcao==='esq'?'100%':'-100%'})}to{transform:translateX(${direcao==='esq' ? '-100%' : '100%'})}}
    .tv-qr{position:absolute;top:10px;left:10px;background:#fff;padding:5px;border-radius:8px} .tv-qr img{width:60px;height:60px;display:block}
    .tv-selo{position:absolute;top:10px;right:10px;background:#FF0000;color:#fff;font-weight:900;font-size:10px;padding:5px 9px;border-radius:999px}
    .barra-fixa{position:sticky;bottom:0;background:#111;border-top:1px solid #333;padding:12px 18px;display:flex;justify-content:flex-end;gap:8px;z-index:50;margin:16px -18px -18px}
    .msg{position:fixed;top:16px;left:50%;transform:translateX(-50%);background:#123322;color:#7CFFB2;padding:10px 16px;border-radius:999px;font-size:13px;font-weight:700;z-index:100}
    .range{width:100%;margin-top:8px}
    .logo-row{display:flex;gap:8px;align-items:center;background:#1a1a1a;border:1px solid #333;border-radius:10px;padding:10px;margin-top:8px;font-size:12px} .logo-row.on{border-color:#25D366;outline:1px solid #25D366} .logo-row.on-ig{border-color:#d62976;outline:1px solid #d62976}
    .qr-teste{display:flex;gap:10px;align-items:center;background:#1a1a1a;border:1px solid #333;border-radius:10px;padding:10px;margin-top:10px} .qr-teste img{width:110px;height:110px;background:#fff;border-radius:8px;padding:6px}
    .msg-preview{background:#0b2e1a;border:1px solid #25D366;border-radius:12px;padding:10px;margin-top:8px;font-size:12px} .msg-preview b{color:#25D366;font-size:11px} .msg-bubble{background:#dcf8c6;color:#000;border-radius:10px;padding:8px 10px;margin-top:6px;display:inline-block;max-width:100%}
    .chip{border:1px solid #333;background:#1a1a1a;color:#ccc;border-radius:999px;padding:6px 10px;font-size:11px;cursor:pointer;margin:4px 4px 0 0} .chip.on{border-color:#25D366;color:#7CFFB2;background:#1a2b1a}
    .alerta-qr{background:#3a1a1a;border:1px solid #ff6b6b;color:#ffb3b3;padding:10px;border-radius:10px;font-size:12px;margin-top:8px}
    .login-wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;background:#1a1a1a;padding:20px} .login{width:100%;max-width:400px;background:#fff;color:#000;border-radius:28px;padding:32px 28px;text-align:center} .login-logo{width:72px;height:72px;background:#FFD700;border-radius:20px;display:flex;align-items:center;justify-content:center;margin:0 auto;font-size:32px;font-weight:900}
    .login-input{width:100%;padding:15px;border-radius:14px;border:1.5px solid #e5e5e5;margin-top:20px;font-size:16px;outline:none}
    @media(max-width:900px){ .side{display:none} .grid{grid-template-columns:1fr} .preview-card{position:static} .barra-fixa{margin:16px -18px -30px} }
  `
  if(carregando) return <div className="login-wrap" style={{color:'#FFD700',fontWeight:900}}>Carregando...</div>
  if(!logado) return (<><style>{css}</style><div className="login-wrap"><div className="login"><div className="login-logo">N</div><h1 style={{margin:'16px 0 0',fontSize:26}}>NEGRET'S <span style={{color:'#EAB308'}}>PAINEL</span></h1><p style={{color:'#888',fontSize:13}}>Controle da TV da loja</p><div style={{position:'relative'}}><input className="login-input" type={mostrar?'text':'password'} placeholder="Senha" value={senha} onChange={e=>setSenha(e.target.value)} onKeyDown={e=>e.key==='Enter' && login()} /><button onClick={()=>setMostrar(!mostrar)} style={{position:'absolute',right:8,top:28,background:'#f0f0f0',border:0,borderRadius:10,padding:'8px 10px',fontSize:11,fontWeight:800,cursor:'pointer'}}>{mostrar?'OCULTAR':'VER'}</button></div><button onClick={login} style={{width:'100%',background:'#111',border:0,padding:15,borderRadius:14,fontWeight:900,marginTop:14,cursor:'pointer',fontSize:16,color:'#FFD700'}}>ENTRAR NO PAINEL →</button></div></div></>)
  const vPreview = videos.find(v=>v.id===editId) || videos[0]
  const previewTitulo = form.titulo || vPreview?.titulo || 'GRANDES OFERTAS'
  const previewPreco = form.preco_novo || vPreview?.preco_novo || 'R$ 1.849'
  const previewAntigo = form.preco_antigo || vPreview?.preco_antigo || ''
  const previewSelo = form.selo || vPreview?.selo || 'OFERTA'
  const previewImg = thumb(form.video_url || vPreview?.video_url || '')
  const linkQRAtual = linkDoQR(cfg)
  const qrPreview = qrUrl(linkQRAtual)
  const MenuBtn = ({id, icone, label}) => (<button className={menu===id?'on':''} onClick={()=>setMenu(id)}><span>{icone}</span>{label}</button>)
  const degradePreview = `linear-gradient(90deg, ${cfg.cor_rodape_inicio}, ${cfg.cor_rodape_fim})`
  return (<><style>{css}</style>{msg && <div className="msg">{msg}</div>}
  <div className="layout">
    <div className="side">
      <div className="brand"><i>N</i> NEGRET'S</div>
      <MenuBtn id="visao" icone="⊞" label="Visão Geral" />
      <MenuBtn id="outdoors" icone="📺" label="Outdoors" />
      <MenuBtn id="campanhas" icone="🎯" label="Campanhas" />
      <MenuBtn id="midias" icone="🎬" label="Mídias" />
      <MenuBtn id="financeiro" icone="💰" label="Financeiro" />
      <MenuBtn id="relatorios" icone="📊" label="Relatórios" />
      <div className="sep" />
      <MenuBtn id="suporte" icone="💬" label="Suporte" />
      <MenuBtn id="config" icone="⚙️" label="Configurações" />
      <button onClick={sair}><span>↩</span>Sair</button>
    </div>
    <div className="main">
      <div className="topo-main"><h1>Personalização e Conteúdo de Tela</h1><div className="user"><span style={{fontSize:16}}>🔔</span><div className="avatar">N</div> Negret's Celulares</div></div>
      {(menu==='financeiro' || menu==='relatorios' || menu==='suporte') && (
        <div className="card"><h3>Em breve</h3><p style={{color:'#888',fontSize:13}}>Essa parte ainda não está ligada. Usa Visão Geral, Outdoors e Configurações que já funcionam na TV.</p><button className="btn btn-blue" onClick={()=>setMenu('visao')}>← Voltar pra Visão Geral</button></div>
      )}
      {(menu==='visao' || menu==='outdoors' || menu==='campanhas' || menu==='midias' || menu==='config') && (
      <div className="grid">
        <div className="col">
          {(menu==='visao' || menu==='outdoors' || menu==='campanhas' || menu==='midias') && (<>
            <div className="card"><h3>1) Upload e Gerenciamento de Vídeos</h3>
              <div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button className="btn btn-blue" onClick={()=>{limparForm(); window.scrollTo({top:0,behavior:'smooth'})}}>+ Upload de Vídeo</button><button className="btn btn-dark" onClick={()=>comando('play')}>▶ Play</button><button className="btn btn-dark" onClick={()=>comando('pause')}>⏸ Pausar</button><button className="btn btn-dark" onClick={()=>comando('next')}>⏭ Próximo</button><button className="btn btn-dark" onClick={()=>comando('desbloquear_tela')}>🔓 Desbloquear</button><button className="btn btn-dark" onClick={()=>comando('travar_tela')}>🔒 Travar</button></div>
              {editId && <div style={{background:'#2a2200',border:'1px solid #FFD700',color:'#FFD700',padding:'8px 10px',borderRadius:10,fontSize:12,marginTop:10,display:'flex',justifyContent:'space-between'}}>✏️ Editando: {form.titulo} <button onClick={limparForm} style={{background:'#FFD700',border:0,borderRadius:999,padding:'4px 8px',fontWeight:800,fontSize:11,cursor:'pointer'}}>Cancelar</button></div>}
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginTop:10}}>
                <input className="input" placeholder="Título - Ex: Galaxy E16 5G" value={form.titulo} onChange={e=>setForm({...form,titulo:e.target.value})} />
                <input className="input" placeholder="Link do vídeo - MP4 / YouTube / Drive" value={form.video_url} onChange={e=>setForm({...form,video_url:e.target.value})} />
                <input className="input" placeholder="De: R$ 4.999" value={form.preco_antigo} onChange={e=>setForm({...form,preco_antigo:e.target.value})} />
                <input className="input" placeholder="Por: R$ 1.849" value={form.preco_novo} onChange={e=>setForm({...form,preco_novo:e.target.value})} />
                <input className="input" placeholder="Selo - Ex: OFERTA" value={form.selo} onChange={e=>setForm({...form,selo:e.target.value})} />
                <input className="input" placeholder="Pagamento - Ex: PAGUE NO PIX" value={form.pagamento} onChange={e=>setForm({...form,pagamento:e.target.value})} />
              </div>
              <div className="row2"><input className="input" placeholder="WhatsApp do QR - Ex: 31982517147" value={form.whatsapp} onChange={e=>setForm({...form,whatsapp:e.target.value})} inputMode="numeric" /><input className="input" type="number" placeholder="Tempo (s)" value={form.duracao} onChange={e=>setForm({...form,duracao:e.target.value})} /></div>
              <div style={{display:'flex',gap:8,marginTop:10}}><button className="btn btn-green" style={{flex:1}} onClick={salvar}>{editId?'SALVAR ALTERAÇÃO ✅':'PUBLICAR NA TV 🚀'}</button></div>
              {videos.map(v=>(
                <div key={v.id} className="video-row">
                  <img src={thumb(v.video_url)} alt="" onError={e=>e.target.style.display='none'} />
                  <div style={{flex:1,minWidth:0}}><b>{v.titulo}</b><small>{v.preco_novo} • {v.duracao||60}s • {v.ativo?'● Ativo':'○ Pausado'}</small></div>
                  <button className="icon-btn" onClick={()=>editar(v)}>✎ Editar</button>
                  <button className="icon-btn" style={{color:v.ativo?'#ff8a8a':'#7CFFB2'}} onClick={()=>toggle(v)}>{v.ativo?'Pausar':'Ativar'}</button>
                  <button className="icon-del" onClick={()=>excluir(v.id)}>🗑</button>
                </div>
              ))}
              <div className="drop">Arraste e Solte Vídeos Aqui ou Clique - cole o link acima e clique em Publicar</div>
            </div>
            <div className="card"><h3>2) Letreiro de Promoção (Ticker) + Cor do Rodapé em Degradê</h3>
              <input className="input" value={cfg.ticker_texto} onChange={e=>setCfg({...cfg, ticker_texto:e.target.value})} />
              <span className="label">🎨 Cor do rodapé - Degradê (preenche a tela toda)</span>
              <div className="presets">{DEGRADES.map(d=>(
                <div key={d.nome} className={`preset ${cfg.cor_rodape_inicio===d.inicio && cfg.cor_rodape_fim===d.fim ? 'on' : ''}`} onClick={()=>setCfg({...cfg, cor_rodape_inicio:d.inicio, cor_rodape_fim:d.fim})}><div className="faixa" style={{background:`linear-gradient(90deg, ${d.inicio}, ${d.fim})`}} /><small>{d.nome}</small></div>
              ))}</div>
              <div className="row2"><div><span className="label">Cor inicial (esquerda)</span><input className="input" type="color" value={cfg.cor_rodape_inicio} onChange={e=>setCfg({...cfg, cor_rodape_inicio:e.target.value})} /></div><div><span className="label">Cor final (direita)</span><input className="input" type="color" value={cfg.cor_rodape_fim} onChange={e=>setCfg({...cfg, cor_rodape_fim:e.target.value})} /></div></div>
              <div style={{height:28,borderRadius:8,marginTop:10,background:degradePreview,display:'flex',alignItems:'center',padding:'0 10px',fontSize:11,fontWeight:800,color:'#fff',overflow:'hidden',whiteSpace:'nowrap'}}><span>Prévia do rodapé: {cfg.ticker_texto}</span></div>
              <div className="row2"><div><span className="label">Velocidade do Letreiro</span><input className="range" type="range" min="6" max="30" value={velocidade} onChange={e=>setVelocidade(e.target.value)} /><div style={{display:'flex',justifyContent:'space-between',fontSize:10,color:'#888'}}><span>Lenta</span><span>Rápida</span></div></div><div><span className="label">Direção</span><div style={{display:'flex',gap:6,marginTop:6}}><button className="btn" style={{background:direcao==='esq'?'#8ED8FF':'#333',color:direcao==='esq'?'#000':'#fff',flex:1}} onClick={()=>setDirecao('esq')}>Esquerda → Direita</button><button className="btn" style={{background:direcao==='dir'?'#8ED8FF':'#333',color:direcao==='dir'?'#000':'#fff',flex:1}} onClick={()=>setDirecao('dir')}>Direita ← Esquerda</button></div></div></div>
              <div className="sw"><div><b>Mostrar letreiro na TV</b></div><button style={{background:cfg.mostrar_ticker?'#22c55e':'#333',color:'#fff'}} onClick={()=>setCfg({...cfg, mostrar_ticker:!cfg.mostrar_ticker})}>{cfg.mostrar_ticker?'LIGADO':'DESLIGADO'}</button></div>
            </div>
            <div className="card"><h3>3) QR Code + Mensagem do WhatsApp</h3>
              <span className="label">O QR vai abrir o quê?</span>
              <div style={{display:'flex',gap:8,marginTop:8,flexWrap:'wrap'}}>
                <button className="btn btn-dark" style={{flex:1,background:cfg.qr_tipo==='whatsapp' ? '#1a2b1a' : '#333',border:cfg.qr_tipo==='whatsapp' ? '2px solid #25D366' : '1px solid #444'}} onClick={()=>setCfg({...cfg, qr_tipo:'whatsapp'})}><WhatsIcon size={18} /> WhatsApp {cfg.qr_tipo==='whatsapp' ? '✅' : ''}</button>
                <button className="btn btn-dark" style={{flex:1,border:cfg.qr_tipo==='instagram' ? '2px solid #d62976' : '1px solid #444'}} onClick={()=>setCfg({...cfg, qr_tipo:'instagram'})}><InstaIcon size={18} /> Instagram {cfg.qr_tipo==='instagram' ? '✅' : ''}</button>
              </div>
              <span className="label">✅ WhatsApp da loja - digita SÓ 11 dígitos: DDD + número</span>
              <input className="input" placeholder="Ex: 31982517147 - NÃO coloca 55, NÃO coloca +55" value={cfg.whatsapp_loja} onChange={e=>setCfg({...cfg, whatsapp_loja:e.target.value})} inputMode="numeric" />
              <span className="label">💬 Mensagem pronta - USE CURTA! Mensagem longa deixa o QR cheio de quadradinho e não lê de longe</span>
              <input className="input" maxLength={30} placeholder="Olá! Vim pela TV" value={cfg.whatsapp_mensagem} onChange={e=>setCfg({...cfg, whatsapp_mensagem:e.target.value})} />
              <div style={{display:'flex',justifyContent:'space-between',fontSize:11,marginTop:4}}><span style={{color:'#aaa'}}>Máx 30 letras pra ler de longe</span><span style={{color:(cfg.whatsapp_mensagem||'').length>25 ? '#ff6b6b' : '#7CFFB2'}}>{(cfg.whatsapp_mensagem||'').length}/30</span></div>
              <div style={{marginTop:6}}>{MENSAGENS_PRONTAS.map(m=>(
                <button key={m} className={`chip ${cfg.whatsapp_mensagem===m?'on':''}`} onClick={()=>setCfg({...cfg, whatsapp_mensagem:m})}>{m}</button>
              ))}</div>
              {(cfg.whatsapp_mensagem||'').length>30 && <div className="alerta-qr">⚠️ Mensagem muito longa! O QR fica denso e não abre de longe. Usa uma curta aí de cima.</div>}
              {cfg.whatsapp_mensagem && (
                <div className="msg-preview"><b>👀 ASSIM QUE O CLIENTE VAI VER NO WHATSAPP:</b><br /><div className="msg-bubble">{cfg.whatsapp_mensagem}</div><div style={{fontSize:11,color:'#aaa',marginTop:6}}>Ele escaneia → abre a conversa → a mensagem já tá escrita → ele só aperta enviar ✅</div></div>
              )}
              <span className="label">Instagram - link completo (tem que começar com https://)</span>
              <input className="input" placeholder="https://instagram.com/negrets.celulares" value={cfg.instagram_url} onChange={e=>setCfg({...cfg, instagram_url:e.target.value})} />
              <span className="label">Nome que aparece na TV</span>
              <input className="input" placeholder="@negrets.celulares" value={cfg.instagram_nome} onChange={e=>setCfg({...cfg, instagram_nome:e.target.value})} />
              {linkQRAtual ? (
                <div className="qr-teste">
                  <img src={qrPreview} alt="QR teste" />
                  <div style={{minWidth:0}}><b style={{fontSize:12}}>Aponta o celular pra esse QR aqui 👈</b><div style={{fontSize:11,color:'#7CFFB2',wordBreak:'break-all'}}>Vai abrir: {linkQRAtual}</div><div style={{fontSize:11,color:'#aaa'}}>Agora com poucos quadradinhos, lê de longe.</div><button className="btn btn-blue" style={{marginTop:6}} onClick={()=>window.open(linkQRAtual,'_blank')}>🔗 Testar link agora</button></div>
                </div>
              ) : (
                <div style={{background:'#3a1a1a',border:'1px solid #ff6b6b',color:'#ffb3b3',padding:10,borderRadius:10,fontSize:12,marginTop:10}}>⚠️ QR vazio! Preencha o WhatsApp ou o link do Instagram acima.</div>
              )}
              <div className="logo-row"><WhatsIcon size={22} /><span><b>WhatsApp</b> - escaneou, abre a conversa com a mensagem pronta</span></div>
              <div className="logo-row"><InstaIcon size={22} /><span><b>Instagram</b> - escaneou, abre o perfil da loja</span></div>
              <label style={{display:'flex',gap:8,alignItems:'center',fontSize:12,marginTop:12}}><input type="checkbox" checked={cfg.mostrar_instagram} onChange={e=>setCfg({...cfg, mostrar_instagram:e.target.checked})} /> Exibir Ícones de Redes Sociais no Rodapé.</label>
              <label style={{display:'flex',gap:8,alignItems:'center',fontSize:12,marginTop:8}}><input type="checkbox" checked={cfg.mostrar_qr} onChange={e=>setCfg({...cfg, mostrar_qr:e.target.checked})} /> Mostrar QR na TV.</label>
            </div>
          </>)}
          {(menu==='visao' || menu==='config') && (<>
            <div className="card"><h3>4) Cores do Layout</h3><span className="label" style={{marginTop:0}}>Esquema de Cores</span>
              <div className="presets">{PRESETS.map(p=>(
                <div key={p.nome} className={`preset ${cfg.cor_topo===p.topo?'on':''}`} onClick={()=>setCfg({...cfg, cor_topo:p.topo, cor_texto_topo:p.textoTopo, cor_preco:p.preco, cor_progresso:p.barra})}><div className="faixa" style={{background:p.topo}} /><small>{p.nome}</small></div>
              ))}</div>
              <div className="row2"><div><span className="label">Cor da barra</span><input className="input" type="color" value={cfg.cor_topo} onChange={e=>setCfg({...cfg, cor_topo:e.target.value})} /></div><div><span className="label">Cor do texto</span><input className="input" type="color" value={cfg.cor_texto_topo} onChange={e=>setCfg({...cfg, cor_texto_topo:e.target.value})} /></div></div>
              <div className="row2"><div><span className="label">Cor do preço</span><input className="input" type="color" value={cfg.cor_preco} onChange={e=>setCfg({...cfg, cor_preco:e.target.value})} /></div><div><span className="label">Cor da barrinha</span><input className="input" type="color" value={cfg.cor_progresso} onChange={e=>setCfg({...cfg, cor_progresso:e.target.value})} /></div></div>
              <div className="sw"><div><b>QR Code</b></div><button style={{background:cfg.mostrar_qr?'#22c55e':'#333',color:'#fff'}} onClick={()=>setCfg({...cfg, mostrar_qr:!cfg.mostrar_qr})}>{cfg.mostrar_qr?'LIGADO':'DESLIGADO'}</button></div>
              <div className="sw"><div><b>Selo</b></div><button style={{background:cfg.mostrar_selo?'#22c55e':'#333',color:'#fff'}} onClick={()=>setCfg({...cfg, mostrar_selo:!cfg.mostrar_selo})}>{cfg.mostrar_selo?'LIGADO':'DESLIGADO'}</button></div>
              <div className="sw"><div><b>Título</b></div><button style={{background:cfg.mostrar_titulo?'#22c55e':'#333',color:'#fff'}} onClick={()=>setCfg({...cfg, mostrar_titulo:!cfg.mostrar_titulo})}>{cfg.mostrar_titulo?'LIGADO':'DESLIGADO'}</button></div>
            </div>
            <div className="card"><h3>5) Edição de Texto</h3>
              <span className="label">Texto do Cabeçalho:</span><input className="input" value={cfg.topo_texto} onChange={e=>setCfg({...cfg, topo_texto:e.target.value})} />
              <span className="label">Texto de Promoção:</span><input className="input" value={form.titulo || previewTitulo} onChange={e=>setForm({...form, titulo:e.target.value})} />
              <span className="label">Texto de Rodapé:</span><input className="input" value={`Siga-nos: ${cfg.instagram_nome} | Acesse nosso site!`} onChange={e=>setCfg({...cfg, instagram_nome:e.target.value})} />
            </div>
          </>)}
        </div>
        <div className="preview-card">
          <h3>Pré-visualização em tempo real</h3>
          <div className="tv-mock">
            <div className="tv-topo" style={{background:cfg.cor_topo, color:cfg.cor_texto_topo}}>{cfg.topo_texto}</div>
            <div className="tv-meio" style={{backgroundImage:`linear-gradient(to bottom, transparent 30%, rgba(0,0,0,.85)), url(${previewImg})`, backgroundColor:'#222'}}>
              {cfg.mostrar_qr && qrPreview && <div className="tv-qr"><img src={qrPreview} alt="QR" /></div>}
              {cfg.mostrar_selo && previewSelo && <div className="tv-selo">{previewSelo}</div>}
              {cfg.mostrar_titulo && <div className="tv-titulo">{previewTitulo}</div>}
              <div style={{display:'flex',gap:8,alignItems:'center',marginTop:6}}>{previewAntigo && <span style={{textDecoration:'line-through',color:'#ddd',fontSize:14}}>{previewAntigo}</span>}<span className="tv-preco" style={{color:cfg.cor_preco}}>{previewPreco}</span></div>
              {cfg.mostrar_instagram && cfg.instagram_nome && <div style={{fontSize:11,marginTop:6,display:'flex',gap:6,alignItems:'center'}}><InstaIcon size={14} /> {cfg.instagram_nome} {cfg.whatsapp_loja ? (<><WhatsIcon size={14} /> {formataWhats(cfg.whatsapp_loja)}</>) : ''}</div>}
            </div>
            {cfg.mostrar_ticker && <div className="tv-ticker" style={{background:degradePreview}}><span>{cfg.ticker_texto}</span></div>}
          </div>
          <div style={{display:'flex',gap:8,marginTop:12}}><a href="/outdoor" target="_blank" className="btn btn-blue" style={{flex:1,textAlign:'center',textDecoration:'none'}}>Ver na TV ↗</a><button className="btn btn-dark" onClick={()=>comando('tela_cheia')}>⛶ Tela Cheia</button></div>
          <p style={{fontSize:11,color:'#888',marginTop:8}}>QR limpo, sem logo por cima, pra ler de longe. Mensagem curta.</p>
        </div>
      </div>
      )}
    </div>
  </div>
  <div className="barra-fixa"><button className="btn btn-blue" style={{width:'100%',padding:14,fontSize:14}} onClick={salvarTudo}>💾 Salvar Alterações</button></div>
  </>)
}
