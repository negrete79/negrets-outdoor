'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function Painel(){
  const [logado, setLogado] = useState(false)
  const [senha, setSenha] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [videos, setVideos] = useState([])
  const [form, setForm] = useState({ titulo:'', preco_antigo:'', preco_novo:'', video_url:'', loja:'Todas as Lojas' })
  const [msg, setMsg] = useState('')
  const [deferred, setDeferred] = useState(null)

  useEffect(()=>{
    const h = (e)=>{ e.preventDefault(); setDeferred(e) }
    window.addEventListener('beforeinstallprompt', h)
    return ()=> window.removeEventListener('beforeinstallprompt', h)
  },[])

  const instalar = async ()=>{
    if(!deferred) return alert('No Chrome, clica nos 3 pontinhos > Instalar app / Adicionar à tela inicial')
    deferred.prompt(); await deferred.userChoice; setDeferred(null)
  }

  const carregar = async () => {
    const { data, error } = await supabase.from('videos').select('*').order('ordem', { ascending: true })
    if(data) setVideos(data)
    if(error) setMsg('Erro: '+error.message)
  }
  useEffect(()=>{ if(logado) carregar() },[logado])

  const login = () => { if(senha === 'negrets123'){ setLogado(true) } else { alert('Senha errada!') } }
  const adicionar = async () => {
    if(!form.video_url || !form.titulo) return alert('Preencha título e link do vídeo')
    const { error } = await supabase.from('videos').insert([{ ...form, ordem: videos.length+1, ativo: true }])
    if(error) alert(error.message)
    else { setForm({ titulo:'', preco_antigo:'', preco_novo:'', video_url:'', loja:'Todas as Lojas' }); setMsg('✅ Vídeo publicado! TV atualiza em até 10s'); carregar() }
  }
  const toggleAtivo = async (v) => { await supabase.from('videos').update({ ativo: !v.ativo }).eq('id', v.id); carregar() }
  const excluir = async (id) => { if(!confirm('Excluir?')) return; await supabase.from('videos').delete().eq('id', id); carregar() }
  const mover = async (v, dir) => { await supabase.from('videos').update({ ordem: v.ordem + dir }).eq('id', v.id); carregar() }
  const enviarComando = async (acao) => { await supabase.from('comando').update({ acao, updated_at: new Date().toISOString() }).eq('id', 1); setMsg(`Comando ${acao} enviado!`) }

  const css = `
    *{box-sizing:border-box} body{margin:0}
    .wrap{min-height:100vh;background:#0f0f12;font-family:Inter,system-ui,sans-serif;padding:16px;color:#fff}
    .container{max-width:720px;margin:0 auto}
    .top{display:flex;justify-content:space-between;align-items:center}
    .logo{font-size:26px;font-weight:900;letter-spacing:-1px} .logo span{color:#FFD700}
    .btn-tv{background:#fff;color:#000;padding:10px 16px;border-radius:999px;font-weight:800;font-size:13px;text-decoration:none}
    .card{background:#1c1c22;border:1px solid #2a2a33;border-radius:20px;padding:18px;margin-top:16px}
    .card h2{margin:0 0 12px;font-size:17px}
    .input{width:100%;background:#111116;border:1px solid #2e2e38;color:#fff;border-radius:12px;padding:13px;margin-top:8px;font-size:15px;outline:none}
    .input:focus{border-color:#FFD700}
    .row{display:flex;gap:8px}
    .btn-main{width:100%;background:#FFD700;color:#000;border:0;padding:15px;border-radius:12px;font-weight:900;font-size:16px;margin-top:12px;cursor:pointer}
    .btn-ctrl{flex:1;border:0;padding:14px;border-radius:12px;font-weight:800;cursor:pointer;font-size:14px}
    .video-card{background:#1c1c22;border:1px solid #2a2a33;border-radius:18px;padding:12px;margin-top:12px;display:flex;gap:12px;align-items:center}
    .thumb{width:90px;height:64px;object-fit:cover;border-radius:10px;background:#000;flex-shrink:0}
    .mini{padding:6px 10px;border-radius:999px;border:0;font-size:12px;font-weight:700;cursor:pointer}
    .login-box{max-width:380px;margin:40px auto;background:#fff;color:#000;border-radius:24px;padding:28px;text-align:center}
    .login-box input{width:100%;padding:14px 48px 14px 14px;border-radius:12px;border:1px solid #ddd;margin-top:16px;font-size:16px;outline:none}
    .login-box button{width:100%;background:#FFD700;border:0;padding:14px;border-radius:12px;font-weight:900;margin-top:12px;cursor:pointer}
    .msg{background:#123322;color:#7CFFB2;padding:12px;border-radius:12px;margin-top:12px;font-size:14px}
    .hint{font-size:12px;color:#999;margin-top:8px}
    .eye{position:absolute;right:12px;top:50%;transform:translateY(-22%);background:none!important;border:0!important;width:auto!important;padding:0!important;margin:0!important;font-size:20px;cursor:pointer}
    .install{width:100%;background:#000;color:#FFD700;border:1px solid #333;padding:12px;border-radius:12px;font-weight:800;margin-top:12px;cursor:pointer}
  `

  if(!logado){
    return (<><style>{css}</style><div className="wrap"><div className="login-box">
      <div style={{fontSize:32}}>📱</div>
      <h1 style={{margin:'8px 0 0',fontSize:26}}>NEGRET'S <span style={{color:'#EAB308'}}>PAINEL</span></h1>
      <p style={{color:'#777',fontSize:13,margin:4}}>Usuário: admin</p>
      <div style={{position:'relative'}}>
        <input type={mostrar ? 'text' : 'password'} placeholder="Senha" value={senha} onChange={e=>setSenha(e.target.value)} onKeyDown={e=>e.key==='Enter' && login()} />
        <button className="eye" onClick={()=>setMostrar(!mostrar)}>{mostrar ? '🙈' : '👁️'}</button>
      </div>
      <button onClick={login}>ENTRAR</button>
      <button className="install" onClick={instalar}>⬇️ Instalar App no Celular</button>
    </div></div></>)
  }

  return (<><style>{css}</style><div className="wrap"><div className="container">
    <div className="top"><div className="logo">NEGRET'S <span>PAINEL</span></div><a href="/outdoor" target="_blank" className="btn-tv">👁️ Ver na TV</a></div>
    <button className="install" onClick={instalar}>⬇️ Instalar App no Celular</button>
    {msg && <div className="msg">{msg}</div>}
    <div className="card"><h2>🎮 Controle Remoto da TV</h2><div className="row"><button className="btn-ctrl" style={{background:'#22c55e',color:'#fff'}} onClick={()=>enviarComando('play')}>▶ PLAY</button><button className="btn-ctrl" style={{background:'#ef4444',color:'#fff'}} onClick={()=>enviarComando('pause')}>⏸ PAUSAR</button><button className="btn-ctrl" style={{background:'#fff',color:'#000'}} onClick={()=>enviarComando('next')}>⏭ PRÓXIMO</button></div></div>
    <div className="card"><h2>+ Adicionar Vídeo de Propaganda</h2>
      <input className="input" placeholder="Título: iPhone 15 Pro" value={form.titulo} onChange={e=>setForm({...form, titulo:e.target.value})} />
      <div className="row"><input className="input" placeholder="Preço antigo: R$ 4.999" value={form.preco_antigo} onChange={e=>setForm({...form, preco_antigo:e.target.value})} /><input className="input" placeholder="Preço novo: R$ 1.849" value={form.preco_novo} onChange={e=>setForm({...form, preco_novo:e.target.value})} /></div>
      <input className="input" placeholder="Link do vídeo MP4 / YouTube / Google Drive" value={form.video_url} onChange={e=>setForm({...form, video_url:e.target.value})} />
      <select className="input" value={form.loja} onChange={e=>setForm({...form, loja:e.target.value})}><option>Todas as Lojas</option><option>Loja 1</option><option>Loja 2</option></select>
      <button className="btn-main" onClick={adicionar}>PUBLICAR NA TV 📺</button>
      <p className="hint">Dica: suba no Google Drive &gt; Compartilhar &gt; Qualquer pessoa com link, e cole aqui.</p>
    </div>
    <h2 style={{margin:'22px 0 0'}}>Vídeos na TV ({videos.length})</h2>
    {videos.map(v=>(
      <div key={v.id} className="video-card">
        <video src={v.video_url} className="thumb" muted />
        <div style={{flex:1}}><b style={{fontSize:15}}>{v.titulo}</b><div style={{fontSize:13,color:'#aaa',marginTop:4}}><s>{v.preco_antigo}</s> <b style={{color:'#fff'}}>{v.preco_novo}</b> • {v.ativo ? '🟢 Ativo' : '🔴 Pausado'}</div></div>
        <div style={{display:'flex',flexDirection:'column',gap:6}}><button className="mini" style={{background:v.ativo?'#3f1d1d':'#123322',color:v.ativo?'#ff8a8a':'#7CFFB2'}} onClick={()=>toggleAtivo(v)}>{v.ativo?'Pausar':'Ativar'}</button><button className="mini" style={{background:'#2a2a33',color:'#fff'}} onClick={()=>mover(v,-1)}>↑ Subir</button><button className="mini" style={{background:'#2a2a33',color:'#fff'}} onClick={()=>mover(v,1)}>↓ Descer</button><button className="mini" style={{background:'#ef4444',color:'#fff'}} onClick={()=>excluir(v.id)}>Excluir</button></div>
      </div>
    ))}
  </div></div></>)
}
