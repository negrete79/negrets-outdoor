'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

function soNumero(s){ return (s||'').replace(/\D/g,'') }
function formataWhats(s){
  const n = soNumero(s)
  if(n.length===11) return `(${n.slice(0,2)}) ${n.slice(2,7)}-${n.slice(7)}`
  return s || ''
}

export default function Painel(){
  const [logado, setLogado] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [senha, setSenha] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [videos, setVideos] = useState([])
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState({ titulo:'', preco_antigo:'', preco_novo:'', video_url:'', whatsapp:'31982517147' })

  useEffect(()=>{ if(localStorage.getItem('negrets_logado')==='true') setLogado(true); setCarregando(false) },[])
  const carregar = async () => { const { data } = await supabase.from('videos').select('*').order('ordem',{ascending:true}); if(data) setVideos(data) }
  useEffect(()=>{ if(logado) carregar() },[logado])

  const login = () => { if(senha==='negrets123'){ localStorage.setItem('negrets_logado','true'); setLogado(true) } else alert('Senha incorreta!') }
  const sair = () => { localStorage.removeItem('negrets_logado'); setLogado(false); setSenha('') }

  const adicionar = async () => {
    if(!form.titulo || !form.video_url) return alert('Preencha título e link do vídeo')
    const whats = soNumero(form.whatsapp)
    const qr_link = whats ? `https://wa.me/55${whats}` : ''
    const { error } = await supabase.from('videos').insert([{ titulo:form.titulo, preco_antigo:form.preco_antigo, preco_novo:form.preco_novo, video_url:form.video_url, whatsapp:whats, qr_link, ordem:videos.length+1, ativo:true }])
    if(error) return alert(error.message)
    setForm({titulo:'', preco_antigo:'', preco_novo:'', video_url:'', whatsapp:'31982517147'})
    setMsg('Publicado! A TV atualiza em 7 segundos.')
    carregar()
  }
  const toggle = async (v) => { await supabase.from('videos').update({ativo:!v.ativo}).eq('id',v.id); carregar() }
  const excluir = async (id) => { if(!confirm('Excluir?')) return; await supabase.from('videos').delete().eq('id',id); carregar() }
  const comando = async (acao) => { await supabase.from('comando').update({acao, updated_at:new Date().toISOString()}).eq('id',1); setMsg('Comando enviado: '+acao) }

  const css = `
    *{box-sizing:border-box} body{margin:0}
    .wrap{min-height:100vh;background:#0a0a0d;background-image:radial-gradient(600px 300px at 50% -50px, rgba(255,215,0,.18), transparent);padding:20px 16px 40px;font-family:Inter,system-ui,sans-serif;color:#fff}
    .box{max-width:760px;margin:0 auto}
    .header{display:flex;justify-content:space-between;align-items:center;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);border-radius:20px;padding:16px 20px}
    .logo{display:flex;align-items:center;gap:12px} .logo-icon{width:44px;height:44px;background:linear-gradient(135deg,#FFD700,#FFA500);border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:900;color:#000}
    .logo b{font-size:20px;line-height:1} .logo span{color:#FFD700} .logo small{display:block;font-size:11px;color:#888;font-weight:600;letter-spacing:1px}
    .btn-top{border:0;border-radius:999px;padding:10px 16px;font-weight:700;cursor:pointer;font-size:13px;text-decoration:none}
    .stats{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-top:16px} .stat{background:#16161c;border:1px solid #26262f;border-radius:18px;padding:16px;text-align:center} .stat b{font-size:28px;display:block} .stat span{font-size:12px;color:#999}
    .card{background:#16161c;border:1px solid #26262f;border-radius:22px;padding:22px;margin-top:16px} .card h2{margin:0;font-size:18px} .card p{margin:6px 0 0;color:#888;font-size:13px}
    .input{width:100%;background:#0f0f13;border:1px solid #2e2e38;color:#fff;border-radius:14px;padding:14px;margin-top:10px;font-size:15px;outline:none} .input:focus{border-color:#FFD700}
    .row{display:flex;gap:10px} .row>*{flex:1}
    .btn-main{width:100%;background:linear-gradient(135deg,#FFD700,#FFB800);color:#000;border:0;padding:16px;border-radius:14px;font-weight:900;font-size:16px;margin-top:16px;cursor:pointer}
    .label{font-size:12px;color:#aaa;display:block;margin-top:16px;font-weight:700;letter-spacing:.5px;text-transform:uppercase}
    .qr-preview{display:flex;gap:12px;align-items:center;margin-top:10px;background:#0f0f13;border:1px dashed #333;padding:12px;border-radius:14px} .qr-preview img{width:56px;height:56px;background:#fff;border-radius:10px;padding:4px}
    .video{background:#16161c;border:1px solid #26262f;border-radius:18px;padding:14px;margin-top:12px;display:flex;gap:14px;align-items:center} .thumb{width:110px;height:72px;object-fit:cover;border-radius:12px;background:#000;flex-shrink:0} .mini{padding:8px 12px;border-radius:999px;border:0;font-size:12px;font-weight:700;cursor:pointer}
    .login-wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px} .login{width:100%;max-width:400px;background:#fff;color:#000;border-radius:28px;padding:32px 28px;text-align:center} .login-logo{width:72px;height:72px;background:linear-gradient(135deg,#FFD700,#FFA500);border-radius:20px;display:flex;align-items:center;justify-content:center;margin:0 auto;font-size:32px;font-weight:900}
    .login-input{width:100%;padding:15px 70px 15px 15px;border-radius:14px;border:1.5px solid #e5e5e5;margin-top:20px;font-size:16px;outline:none} .btn-entrar{width:100%;background:#111;border:0;padding:15px;border-radius:14px;font-weight:900;margin-top:14px;cursor:pointer;font-size:16px;color:#FFD700}
    .msg{background:#123322;color:#7CFFB2;padding:14px;border-radius:14px;margin-top:16px;font-size:14px;font-weight:600;text-align:center}
    .senha-wrap{position:relative;width:100%} .btn-ver{position:absolute;right:8px;top:50%;transform:translateY(-12%);background:#f0f0f0;border:0;border-radius:10px;padding:9px 12px;font-size:12px;font-weight:800;cursor:pointer;color:#333}
    .badge-ativo{background:#123322;color:#7CFFB2;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:800} .badge-pausado{background:#3a1a1a;color:#ff8a8a;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:800}
    @media(max-width:600px){ .row{flex-direction:column} .thumb{width:80px;height:60px} }
  `

  if(carregando) return <div className="wrap" style={{display:'flex',alignItems:'center',justifyContent:'center',color:'#FFD700',fontWeight:900}}>Carregando...</div>
  if(!logado) return (<><style>{css}</style><div className="wrap"><div className="login-wrap"><div className="login"><div className="login-logo">N</div><h1 style={{margin:'16px 0 0',fontSize:26}}>NEGRET'S <span style={{color:'#EAB308'}}>PAINEL</span></h1><p style={{color:'#888',fontSize:13}}>Controle da TV da loja</p><p style={{color:'#aaa',fontSize:12,marginTop:16}}>Usuário: <b style={{color:'#333'}}>admin</b></p><div className="senha-wrap"><input className="login-input" type={mostrar?'text':'password'} placeholder="Senha" value={senha} onChange={e=>setSenha(e.target.value)} onKeyDown={e=>e.key==='Enter' && login()} /><button className="btn-ver" onClick={()=>setMostrar(!mostrar)}>{mostrar?'OCULTAR':'VER'}</button></div><button className="btn-entrar" onClick={login}>ENTRAR NO PAINEL →</button></div></div></div></>)

  const ativos = videos.filter(v=>v.ativo).length
  const qrPreview = form.whatsapp ? `https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent('https://wa.me/55'+soNumero(form.whatsapp))}` : ''

  return (<><style>{css}</style><div className="wrap"><div className="box">
    <div className="header"><div className="logo"><div className="logo-icon">N</div><div><b>NEGRET'S <span>PAINEL</span></b><small>TV • OUTDOOR • OFERTAS</small></div></div><div style={{display:'flex',gap:8}}><a href="/outdoor" target="_blank" className="btn-top" style={{background:'#FFD700',color:'#000'}}>📺 Ver na TV</a><button className="btn-top" style={{background:'transparent',color:'#aaa',border:'1px solid #333'}} onClick={sair}>Sair</button></div></div>
    <div className="stats"><div className="stat"><b>{videos.length}</b><span>Vídeos</span></div><div className="stat"><b style={{color:'#7CFFB2'}}>{ativos}</b><span>Ativos na TV</span></div><div className="stat"><b style={{color:'#FFD700'}}>60s</b><span>Por oferta</span></div></div>
    {msg && <div className="msg">{msg}</div>}
    <div className="card"><h2>🎛️ Controle da TV</h2><p>Manda a TV trocar, pausar ou tocar na hora</p><div className="row" style={{marginTop:16}}><button className="btn-top" style={{flex:1,background:'#22c55e',color:'#fff',padding:14,fontSize:15}} onClick={()=>comando('play')}>▶ Play</button><button className="btn-top" style={{flex:1,background:'#ef4444',color:'#fff',padding:14,fontSize:15}} onClick={()=>comando('pause')}>⏸ Pausar</button><button className="btn-top" style={{flex:1,background:'#fff',color:'#000',padding:14,fontSize:15}} onClick={()=>comando('next')}>⏭ Próximo</button></div></div>
    <div className="card"><h2>➕ Nova Oferta</h2><p>Publica na TV em até 7 segundos</p>
      <input className="input" placeholder="Ex: iPhone 15 Pro 128GB" value={form.titulo} onChange={e=>setForm({...form,titulo:e.target.value})} />
      <div className="row"><input className="input" placeholder="De: R$ 4.999" value={form.preco_antigo} onChange={e=>setForm({...form,preco_antigo:e.target.value})} /><input className="input" placeholder="Por: R$ 1.849" value={form.preco_novo} onChange={e=>setForm({...form,preco_novo:e.target.value})} /></div>
      <input className="input" placeholder="Link do vídeo - MP4 / YouTube / Drive" value={form.video_url} onChange={e=>setForm({...form,video_url:e.target.value})} />
      <span className="label">📱 WhatsApp dessa propaganda</span>
      <input className="input" placeholder="Ex: 31982517147 - só números, com DDD" value={form.whatsapp} onChange={e=>setForm({...form,whatsapp:e.target.value})} inputMode="numeric" />
      <div style={{fontSize:12,color:'#888',marginTop:6}}>Cada propaganda pode ter um número diferente. Vazio = sem QR e sem número na TV.<br/>Ex: propaganda da Negret's = 31982517147, propaganda de outra loja = número dela.</div>
      {qrPreview && <div className="qr-preview"><img src={qrPreview} alt="QR" /><div><b style={{fontSize:14}}>QR vai abrir: {formataWhats(form.whatsapp)}</b><div style={{fontSize:12,color:'#aaa',marginTop:2}}>Assim vai aparecer na TV, pequenininho no canto.</div></div></div>}
      <button className="btn-main" onClick={adicionar}>PUBLICAR NA TV 🚀</button>
    </div>
    <h2 style={{margin:'24px 0 0',fontSize:18}}>📺 Ofertas na TV ({videos.length})</h2>
    {videos.map(v=>(
      <div key={v.id} className="video">
        <video src={v.video_url} className="thumb" muted />
        <div style={{flex:1,minWidth:0}}><b style={{fontSize:15}}>{v.titulo}</b><div style={{fontSize:13,color:'#aaa',marginTop:6}}><s>{v.preco_antigo}</s> <b style={{color:'#FFD700',fontSize:15}}>{v.preco_novo}</b></div><div style={{fontSize:12,color:'#aaa',marginTop:4}}>📱 {v.whatsapp ? formataWhats(v.whatsapp) : 'Sem WhatsApp'}</div><div style={{marginTop:8}}><span className={v.ativo?'badge-ativo':'badge-pausado'}>{v.ativo?'● ATIVO':'○ PAUSADO'}</span></div></div>
        <div style={{display:'flex',flexDirection:'column',gap:8}}><button className="mini" style={{background:v.ativo?'#3f1d1d':'#123322',color:v.ativo?'#ff8a8a':'#7CFFB2'}} onClick={()=>toggle(v)}>{v.ativo?'Pausar':'Ativar'}</button><button className="mini" style={{background:'#ef4444',color:'#fff'}} onClick={()=>excluir(v.id)}>Excluir</button></div>
      </div>
    ))}
  </div></div></>)
    }
