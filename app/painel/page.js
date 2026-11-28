'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

function soNumero(s){ return (s||'').replace(/\D/g,'') }
function formataWhats(s){
  const n = soNumero(s)
  if(n.length===11) return `(${n.slice(0,2)}) ${n.slice(2,7)}-${n.slice(7)}`
  return s || ''
}
function thumb(url){
  const m = (url||'').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  if(m) return `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`
  return url || ''
}

export default function Painel(){
  const [logado, setLogado] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [senha, setSenha] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [videos, setVideos] = useState([])
  const [msg, setMsg] = useState('')
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState({ titulo:'', preco_antigo:'', preco_novo:'', video_url:'', whatsapp:'31982517147', selo:'OFERTA', pagamento:'PAGUE NO PIX' })

  useEffect(()=>{ if(localStorage.getItem('negrets_logado')==='true') setLogado(true); setCarregando(false) },[])
  const carregar = async () => { const { data } = await supabase.from('videos').select('*').order('ordem',{ascending:true}); if(data) setVideos(data) }
  useEffect(()=>{ if(logado) carregar() },[logado])

  const login = () => { if(senha==='negrets123'){ localStorage.setItem('negrets_logado','true'); setLogado(true) } else alert('Senha incorreta!') }
  const sair = () => { localStorage.removeItem('negrets_logado'); setLogado(false); setSenha('') }
  const limparForm = () => { setEditId(null); setForm({titulo:'', preco_antigo:'', preco_novo:'', video_url:'', whatsapp:'31982517147', selo:'OFERTA', pagamento:'PAGUE NO PIX'}) }
  const editar = (v) => {
    setEditId(v.id)
    setForm({ titulo:v.titulo||'', preco_antigo:v.preco_antigo||'', preco_novo:v.preco_novo||'', video_url:v.video_url||'', whatsapp:v.whatsapp||'', selo:v.selo||'OFERTA', pagamento:v.pagamento||'PAGUE NO PIX' })
    setMsg('Editando: '+v.titulo+' - altera e clica em SALVAR')
    window.scrollTo({top:0, behavior:'smooth'})
  }
  const salvar = async () => {
    if(!form.titulo || !form.video_url) return alert('Preencha título e link do vídeo')
    const whats = soNumero(form.whatsapp)
    const qr_link = whats ? `https://wa.me/55${whats}` : ''
    const dados = { titulo:form.titulo, preco_antigo:form.preco_antigo, preco_novo:form.preco_novo, video_url:form.video_url, whatsapp:whats, qr_link, selo:form.selo, pagamento:form.pagamento }
    if(editId){
      const { error } = await supabase.from('videos').update(dados).eq('id',editId)
      if(error) return alert(error.message)
      setMsg('Alterado! A TV atualiza em 7 segundos.')
    } else {
      const { error } = await supabase.from('videos').insert([{...dados, ordem:videos.length+1, ativo:true}])
      if(error) return alert(error.message)
      setMsg('Publicado! A TV atualiza em 7 segundos.')
    }
    limparForm(); carregar()
  }
  const toggle = async (v) => { await supabase.from('videos').update({ativo:!v.ativo}).eq('id',v.id); carregar() }
  const excluir = async (id) => { if(!confirm('Excluir?')) return; await supabase.from('videos').delete().eq('id',id); carregar() }
  const comando = async (acao) => { await supabase.from('comando').update({acao, updated_at:new Date().toISOString()}).eq('id',1); setMsg('Comando enviado: '+acao) }

  const css = `
    *{box-sizing:border-box} body{margin:0}
    .wrap{min-height:100vh;background:#0a0a0d;padding:14px 12px 40px;font-family:Inter,system-ui,sans-serif;color:#fff}
    .box{max-width:680px;margin:0 auto}
    .header{background:#16161c;border:1px solid #26262f;border-radius:18px;padding:14px;display:flex;align-items:center;gap:10px}
    .logo-icon{width:40px;height:40px;background:#FFD700;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;color:#000;flex-shrink:0}
    .logo{flex:1;min-width:0} .logo b{font-size:17px;line-height:1.1;display:block;white-space:nowrap} .logo span{color:#FFD700} .logo small{font-size:10px;color:#888;letter-spacing:1px}
    .btn-top{border:0;border-radius:999px;padding:9px 13px;font-weight:700;cursor:pointer;font-size:12px;text-decoration:none;white-space:nowrap}
    .stats{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-top:12px} .stat{background:#16161c;border:1px solid #26262f;border-radius:16px;padding:14px 8px;text-align:center} .stat b{font-size:24px;display:block} .stat span{font-size:11px;color:#999}
    .card{background:#16161c;border:1px solid #26262f;border-radius:20px;padding:18px;margin-top:12px} .card h2{margin:0;font-size:17px} .card p{margin:5px 0 0;color:#888;font-size:12px}
    .input{width:100%;background:#0f0f13;border:1px solid #2e2e38;color:#fff;border-radius:13px;padding:13px;margin-top:9px;font-size:15px;outline:none} .input:focus{border-color:#FFD700}
    .row2{display:flex;gap:9px} .row2>*{flex:1;min-width:0}
    .btn-main{width:100%;background:#FFD700;color:#000;border:0;padding:15px;border-radius:13px;font-weight:900;font-size:16px;margin-top:14px;cursor:pointer}
    .label{font-size:11px;color:#aaa;display:block;margin-top:14px;font-weight:700;letter-spacing:.5px;text-transform:uppercase}
    .qr-preview{display:flex;gap:10px;align-items:center;margin-top:10px;background:#0f0f13;border:1px dashed #333;padding:10px;border-radius:13px} .qr-preview img{width:52px;height:52px;background:#fff;border-radius:8px;padding:3px;flex-shrink:0}
    .ctrl{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:14px} .ctrl button{border:0;border-radius:999px;padding:12px 4px;font-weight:800;font-size:13px;cursor:pointer}
    .video{background:#16161c;border:1px solid #26262f;border-radius:18px;padding:12px;margin-top:10px;display:flex;gap:12px}
    .thumb{width:96px;height:68px;object-fit:cover;border-radius:11px;background:#000;flex-shrink:0}
    .v-info{flex:1;min-width:0} .v-info b{font-size:15px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .v-preco{font-size:13px;color:#aaa;margin-top:5px} .v-whats{font-size:12px;color:#aaa;margin-top:3px}
    .v-btns{display:flex;flex-direction:column;gap:6px;flex-shrink:0} .mini{padding:8px 11px;border-radius:999px;border:0;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap}
    .badge{display:inline-block;padding:4px 9px;border-radius:999px;font-size:11px;font-weight:800;margin-top:7px} .b-ativo{background:#123322;color:#7CFFB2} .b-pausado{background:#3a1a1a;color:#ff8a8a}
    .login-wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px} .login{width:100%;max-width:400px;background:#fff;color:#000;border-radius:28px;padding:32px 28px;text-align:center} .login-logo{width:72px;height:72px;background:#FFD700;border-radius:20px;display:flex;align-items:center;justify-content:center;margin:0 auto;font-size:32px;font-weight:900}
    .login-input{width:100%;padding:15px 70px 15px 15px;border-radius:14px;border:1.5px solid #e5e5e5;margin-top:20px;font-size:16px;outline:none} .btn-entrar{width:100%;background:#111;border:0;padding:15px;border-radius:14px;font-weight:900;margin-top:14px;cursor:pointer;font-size:16px;color:#FFD700}
    .msg{background:#123322;color:#7CFFB2;padding:12px;border-radius:13px;margin-top:12px;font-size:13px;font-weight:600;text-align:center}
    .editando{background:#2a2200;border:1px solid #FFD700;color:#FFD700;padding:10px 12px;border-radius:12px;font-size:13px;font-weight:700;margin-top:12px;display:flex;justify-content:space-between;align-items:center;gap:8px}
    .senha-wrap{position:relative;width:100%} .btn-ver{position:absolute;right:8px;top:50%;transform:translateY(-12%);background:#f0f0f0;border:0;border-radius:10px;padding:9px 12px;font-size:12px;font-weight:800;cursor:pointer;color:#333}
    .chip{display:inline-block;padding:5px 9px;border-radius:999px;font-size:11px;font-weight:800;margin-top:6px;margin-right:5px} .chip-red{background:#3a1a1a;color:#ff8a8a} .chip-green{background:#123322;color:#7CFFB2}
  `

  if(carregando) return <div className="wrap" style={{display:'flex',alignItems:'center',justifyContent:'center',color:'#FFD700',fontWeight:900}}>Carregando...</div>
  if(!logado) return (<><style>{css}</style><div className="wrap"><div className="login-wrap"><div className="login"><div className="login-logo">N</div><h1 style={{margin:'16px 0 0',fontSize:26}}>NEGRET'S <span style={{color:'#EAB308'}}>PAINEL</span></h1><p style={{color:'#888',fontSize:13}}>Controle da TV da loja</p><p style={{color:'#aaa',fontSize:12,marginTop:16}}>Usuário: <b style={{color:'#333'}}>admin</b></p><div className="senha-wrap"><input className="login-input" type={mostrar?'text':'password'} placeholder="Senha" value={senha} onChange={e=>setSenha(e.target.value)} onKeyDown={e=>e.key==='Enter' && login()} /><button className="btn-ver" onClick={()=>setMostrar(!mostrar)}>{mostrar?'OCULTAR':'VER'}</button></div><button className="btn-entrar" onClick={login}>ENTRAR NO PAINEL →</button></div></div></div></>)

  const ativos = videos.filter(v=>v.ativo).length
  const qrPreview = form.whatsapp ? `https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent('https://wa.me/55'+soNumero(form.whatsapp))}` : ''

  return (<><style>{css}</style><div className="wrap"><div className="box">
    <div className="header"><div className="logo-icon">N</div><div className="logo"><b>NEGRET'S <span>PAINEL</span></b><small>TV • OUTDOOR • OFERTAS</small></div><a href="/outdoor" target="_blank" className="btn-top" style={{background:'#FFD700',color:'#000'}}>Ver na TV</a><button className="btn-top" style={{background:'transparent',color:'#aaa',border:'1px solid #333'}} onClick={sair}>Sair</button></div>
    <div className="stats"><div className="stat"><b>{videos.length}</b><span>Vídeos</span></div><div className="stat"><b style={{color:'#7CFFB2'}}>{ativos}</b><span>Ativos na TV</span></div><div className="stat"><b style={{color:'#FFD700'}}>60s</b><span>Por oferta</span></div></div>
    {msg && <div className="msg">{msg}</div>}
    {editId && <div className="editando"><span>✏️ Editando oferta</span><button onClick={limparForm} style={{background:'#FFD700',border:0,borderRadius:999,padding:'6px 10px',fontWeight:800,fontSize:12,cursor:'pointer'}}>Cancelar edição</button></div>}
    <div className="card"><h2>🎛️ Controle da TV</h2><p>Troca, pausa ou toca na hora</p><div className="ctrl"><button style={{background:'#22c55e',color:'#fff'}} onClick={()=>comando('play')}>▶ Play</button><button style={{background:'#ef4444',color:'#fff'}} onClick={()=>comando('pause')}>⏸ Pausar</button><button style={{background:'#fff',color:'#000'}} onClick={()=>comando('next')}>⏭ Próximo</button></div></div>
    <div className="card"><h2>{editId ? '✏️ Editar Oferta' : '➕ Nova Oferta'}</h2><p>{editId ? 'Altera só o que precisa e salva' : 'Publica na TV em até 7 segundos'}</p>
      <input className="input" placeholder="Ex: Galaxy E16 5G" value={form.titulo} onChange={e=>setForm({...form,titulo:e.target.value})} />
      <div className="row2"><input className="input" placeholder="De: R$ 4.999" value={form.preco_antigo} onChange={e=>setForm({...form,preco_antigo:e.target.value})} /><input className="input" placeholder="Por: R$ 1.849" value={form.preco_novo} onChange={e=>setForm({...form,preco_novo:e.target.value})} /></div>
      <input className="input" placeholder="Link do vídeo - MP4 / YouTube / Drive" value={form.video_url} onChange={e=>setForm({...form,video_url:e.target.value})} />
      <span className="label">📱 WhatsApp dessa propaganda - EDITÁVEL</span>
      <input className="input" placeholder="Ex: 31982517147 - só números com DDD" value={form.whatsapp} onChange={e=>setForm({...form,whatsapp:e.target.value})} inputMode="numeric" />
      <div style={{fontSize:12,color:'#888',marginTop:6}}>Cada propaganda com seu número. Vazio = sem QR e sem número na TV.</div>
      {qrPreview && <div className="qr-preview"><img src={qrPreview} alt="QR" /><div><b style={{fontSize:13}}>QR vai abrir: {formataWhats(form.whatsapp)}</b><div style={{fontSize:11,color:'#aaa',marginTop:2}}>Na TV fica pequenininho no canto.</div></div></div>}
      <div className="row2"><div><span className="label">🏷️ Selo - OFERTA</span><input className="input" placeholder="OFERTA" value={form.selo} onChange={e=>setForm({...form,selo:e.target.value})} /></div><div><span className="label">💳 Pagamento - PAGUE NO PIX</span><input className="input" placeholder="PAGUE NO PIX" value={form.pagamento} onChange={e=>setForm({...form,pagamento:e.target.value})} /></div></div>
      <div style={{fontSize:12,color:'#888',marginTop:6}}>Ex: Selo = OFERTA, NOVIDADE, BLACK FRIDAY, LIQUIDAÇÃO<br/>Ex: Pagamento = PAGUE NO PIX, 12x SEM JUROS, À VISTA, PARCELADO</div>
      <button className="btn-main" onClick={salvar}>{editId ? 'SALVAR ALTERAÇÃO ✅' : 'PUBLICAR NA TV 🚀'}</button>
      {editId && <button onClick={limparForm} style={{width:'100%',background:'transparent',border:'1px solid #333',color:'#aaa',padding:12,borderRadius:13,marginTop:8,cursor:'pointer',fontWeight:700}}>Cancelar e criar nova</button>}
    </div>
    <h2 style={{margin:'20px 0 0',fontSize:17}}>📺 Ofertas na TV ({videos.length})</h2>
    {videos.map(v=>(
      <div key={v.id} className="video">
        <img src={thumb(v.video_url)} className="thumb" alt="" onError={e=>e.target.style.display='none'} />
        <div className="v-info"><b>{v.titulo}</b><div className="v-preco"><s>{v.preco_antigo}</s> <b style={{color:'#FFD700'}}>{v.preco_novo}</b></div><div className="v-whats">📱 {v.whatsapp ? formataWhats(v.whatsapp) : 'Sem WhatsApp'}</div><span className="chip chip-red">{v.selo || 'OFERTA'}</span><span className="chip chip-green">{v.pagamento || 'PAGUE NO PIX'}</span><br/><span className={`badge ${v.ativo?'b-ativo':'b-pausado'}`}>{v.ativo?'● ATIVO':'○ PAUSADO'}</span></div>
        <div className="v-btns"><button className="mini" style={{background:'#FFD700',color:'#000'}} onClick={()=>editar(v)}>✏️ Editar</button><button className="mini" style={{background:v.ativo?'#3f1d1d':'#123322',color:v.ativo?'#ff8a8a':'#7CFFB2'}} onClick={()=>toggle(v)}>{v.ativo?'Pausar':'Ativar'}</button><button className="mini" style={{background:'#ef4444',color:'#fff'}} onClick={()=>excluir(v.id)}>Excluir</button></div>
      </div>
    ))}
  </div></div></>)
}
