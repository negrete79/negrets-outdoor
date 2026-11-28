'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function Painel(){
  const [logado, setLogado] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [senha, setSenha] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [videos, setVideos] = useState([])
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState({
    titulo:'', preco_antigo:'', preco_novo:'', video_url:'',
    loja:'', qr_link:'https://wa.me/5531982517147'
  })

  useEffect(()=>{
    if(localStorage.getItem('negrets_logado') === 'true') setLogado(true)
    setCarregando(false)
  },[])

  const carregar = async () => {
    const { data } = await supabase.from('videos').select('*').order('ordem', {ascending:true})
    if(data) setVideos(data)
  }
  useEffect(()=>{ if(logado) carregar() },[logado])

  const login = () => {
    if(senha === 'negrets123'){
      localStorage.setItem('negrets_logado','true')
      setLogado(true)
    } else alert('Senha incorreta!')
  }
  const sair = () => { localStorage.removeItem('negrets_logado'); setLogado(false); setSenha('') }
  const adicionar = async () => {
    if(!form.titulo || !form.video_url) return alert('Preencha título e link do vídeo')
    const { error } = await supabase.from('videos').insert([{...form, ordem: videos.length+1, ativo:true}])
    if(error) return alert(error.message)
    setForm({titulo:'', preco_antigo:'', preco_novo:'', video_url:'', loja:'', qr_link:'https://wa.me/5531982517147'})
    setMsg('Publicado! A TV atualiza em 7 segundos.')
    carregar()
  }
  const toggle = async (v) => { await supabase.from('videos').update({ativo:!v.ativo}).eq('id',v.id); carregar() }
  const excluir = async (id) => { if(!confirm('Excluir?')) return; await supabase.from('videos').delete().eq('id',id); carregar() }
  const comando = async (acao) => { await supabase.from('comando').update({acao, updated_at: new Date().toISOString()}).eq('id',1); setMsg('Comando enviado: '+acao) }

  const css = `
    *{box-sizing:border-box} body{margin:0}
    .wrap{min-height:100vh;background:#0f0f12;padding:16px;font-family:Inter,system-ui,sans-serif;color:#fff}
    .box{max-width:720px;margin:0 auto}
    .top{display:flex;justify-content:space-between;align-items:center}
    .logo{font-size:24px;font-weight:900} .logo span{color:#FFD700}
    .btn{border:0;border-radius:999px;padding:10px 16px;font-weight:800;cursor:pointer;font-size:13px;text-decoration:none}
    .card{background:#1c1c22;border:1px solid #2a2a33;border-radius:20px;padding:18px;margin-top:16px}
    .input,.select{width:100%;background:#111116;border:1px solid #2e2e38;color:#fff;border-radius:12px;padding:13px;margin-top:8px;font-size:15px;outline:none}
    .row{display:flex;gap:8px}
    .btn-main{width:100%;background:#FFD700;color:#000;border:0;padding:15px;border-radius:12px;font-weight:900;font-size:16px;margin-top:12px;cursor:pointer}
    .video{background:#1c1c22;border:1px solid #2a2a33;border-radius:18px;padding:12px;margin-top:12px;display:flex;gap:12px;align-items:center}
    .thumb{width:90px;height:64px;object-fit:cover;border-radius:10px;background:#000}
    .mini{padding:7px 10px;border-radius:999px;border:0;font-size:12px;font-weight:700;cursor:pointer}
    .login{max-width:380px;margin:50px auto;background:#fff;color:#000;border-radius:24px;padding:28px;text-align:center}
    .login-input{width:100%;padding:14px 70px 14px 14px;border-radius:12px;border:1px solid #ddd;margin-top:16px;font-size:16px;outline:none}
    .login button.entrar{width:100%;background:#FFD700;border:0;padding:14px;border-radius:12px;font-weight:900;margin-top:12px;cursor:pointer;font-size:16px}
    .msg{background:#123322;color:#7CFFB2;padding:12px;border-radius:12px;margin-top:12px;font-size:14px}
    .label{font-size:12px;color:#aaa;display:block;margin-top:12px}
    .senha-wrap{position:relative;width:100%}
    .btn-ver{position:absolute;right:8px;top:50%;transform:translateY(-8%);background:#eee;border:0;border-radius:8px;padding:8px 12px;font-size:12px;font-weight:800;cursor:pointer;color:#333}
  `

  if(carregando) return <div className="wrap" style={{display:'flex',alignItems:'center',justifyContent:'center',color:'#FFD700',fontWeight:900}}>Carregando...</div>
  if(!logado) return (<><style>{css}</style><div className="wrap"><div className="login">
    <div style={{width:64,height:64,background:'#FFD700',borderRadius:16,display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto',fontSize:28,fontWeight:900}}>N</div>
    <h1 style={{margin:'14px 0 0'}}>NEGRET'S <span style={{color:'#EAB308'}}>PAINEL</span></h1>
    <p style={{color:'#777',fontSize:13}}>Usuário: admin</p>
    <div className="senha-wrap">
      <input className="login-input" type={mostrar?'text':'password'} placeholder="Senha" value={senha} onChange={e=>setSenha(e.target.value)} onKeyDown={e=>e.key==='Enter' && login()} />
      <button className="btn-ver" onClick={()=>setMostrar(!mostrar)}>{mostrar?'OCULTAR':'VER'}</button>
    </div>
    <button className="entrar" onClick={login}>ENTRAR</button>
  </div></div></>)

  return (<><style>{css}</style><div className="wrap"><div className="box">
    <div className="top"><div className="logo">NEGRET'S <span>PAINEL</span></div><div style={{display:'flex',gap:8}}><a href="/outdoor" target="_blank" className="btn" style={{background:'#fff',color:'#000'}}>Ver na TV</a><button className="btn" style={{background:'transparent',color:'#aaa',border:'1px solid #333'}} onClick={sair}>Sair</button></div></div>
    {msg && <div className="msg">{msg}</div>}
    <div className="card"><h2 style={{margin:0}}>Controle da TV</h2><div className="row" style={{marginTop:12}}><button className="btn" style={{flex:1,background:'#22c55e',color:'#fff',padding:14}} onClick={()=>comando('play')}>▶ Play</button><button className="btn" style={{flex:1,background:'#ef4444',color:'#fff',padding:14}} onClick={()=>comando('pause')}>⏸ Pausar</button><button className="btn" style={{flex:1,background:'#fff',color:'#000',padding:14}} onClick={()=>comando('next')}>⏭ Próximo</button></div></div>
    <div className="card"><h2 style={{margin:0}}>Adicionar Vídeo</h2>
      <input className="input" placeholder="Título: iPhone 15 Pro" value={form.titulo} onChange={e=>setForm({...form,titulo:e.target.value})} />
      <div className="row"><input className="input" placeholder="Preço antigo: R$ 4.999" value={form.preco_antigo} onChange={e=>setForm({...form,preco_antigo:e.target.value})} /><input className="input" placeholder="Preço novo: R$ 1.849" value={form.preco_novo} onChange={e=>setForm({...form,preco_novo:e.target.value})} /></div>
      <input className="input" placeholder="Link do vídeo MP4 / YouTube / Drive" value={form.video_url} onChange={e=>setForm({...form,video_url:e.target.value})} />
      <span className="label">QR CODE no rodapé da TV (vazio = sem QR):</span>
      <input className="input" placeholder="https://wa.me/5531982517147" value={form.qr_link} onChange={e=>setForm({...form,qr_link:e.target.value})} />
      {form.qr_link && <div style={{display:'flex',gap:10,alignItems:'center',marginTop:10,background:'#111',padding:10,borderRadius:12}}><img src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(form.qr_link)}`} style={{width:60,height:60,background:'#fff',borderRadius:8,padding:4}} alt="QR" /><span style={{fontSize:13,color:'#ccc'}}>Assim vai aparecer na TV.<br/>Aponta a câmera pra testar.</span></div>}
      <span className="label">Loja:</span>
      <select className="select" value={form.loja} onChange={e=>setForm({...form,loja:e.target.value})}>
        <option value="">— Sem loja / Não mostrar —</option>
        <option value="Loja 1">Loja 1</option>
        <option value="Loja 2">Loja 2</option>
      </select>
      <button className="btn-main" onClick={adicionar}>PUBLICAR NA TV</button>
    </div>
    <h2>Vídeos na TV ({videos.length})</h2>
    {videos.map(v=>(
      <div key={v.id} className="video">
        <video src={v.video_url} className="thumb" muted />
        <div style={{flex:1,minWidth:0}}><b>{v.titulo}</b><div style={{fontSize:13,color:'#aaa',marginTop:4}}><s>{v.preco_antigo}</s> <b style={{color:'#fff'}}>{v.preco_novo}</b> • {v.ativo?'Ativo':'Pausado'} {v.qr_link?'• QR ✅':'• Sem QR'} {v.loja && v.loja!=='Todas as Lojas' ? `• ${v.loja}` : '• Sem loja'}</div></div>
        <div style={{display:'flex',flexDirection:'column',gap:6}}><button className="mini" style={{background:v.ativo?'#3f1d1d':'#123322',color:v.ativo?'#ff8a8a':'#7CFFB2'}} onClick={()=>toggle(v)}>{v.ativo?'Pausar':'Ativar'}</button><button className="mini" style={{background:'#ef4444',color:'#fff'}} onClick={()=>excluir(v.id)}>Excluir</button></div>
      </div>
    ))}
  </div></div></>)
}
