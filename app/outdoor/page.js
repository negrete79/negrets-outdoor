'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const EyeOpen = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
)
const EyeClosed = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 2l20 20"/><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08a9.94 9.94 0 0 1 2.54 0"/><path d="M3.5 10.5C5.5 7.5 8.5 5 12 5c1.2 0 2.3.3 3.3.8"/><path d="M20.5 13.5C18.5 16.5 15.5 19 12 19c-1.2 0-2.3-.3-3.3-.8"/></svg>
)
const DownloadIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12"/><path d="m6 11 6 6 6-6"/><path d="M4 21h16"/></svg>
)

export default function Painel(){
  const [logado, setLogado] = useState(false)
  const [carregandoLogin, setCarregandoLogin] = useState(true)
  const [senha, setSenha] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [videos, setVideos] = useState([])
  const [form, setForm] = useState({ titulo:'', preco_antigo:'', preco_novo:'', video_url:'', loja:'Todas as Lojas', qr_link:'https://wa.me/5531982517147' })
  const [msg, setMsg] = useState('')
  const [deferred, setDeferred] = useState(null)

  useEffect(()=>{
    const salvo = localStorage.getItem('negrets_logado')
    if(salvo === 'true') setLogado(true)
    setCarregandoLogin(false)
  },[])
  useEffect(()=>{
    const h = (e)=>{ e.preventDefault(); setDeferred(e) }
    window.addEventListener('beforeinstallprompt', h)
    return ()=> window.removeEventListener('beforeinstallprompt', h)
  },[])
  const instalar = async ()=>{
    if(!deferred) return alert('No Chrome, toque nos 3 pontinhos > Instalar app / Adicionar à tela inicial')
    deferred.prompt(); await deferred.userChoice; setDeferred(null)
  }
  const carregar = async () => {
    const { data, error } = await supabase.from('videos').select('*').order('ordem', { ascending: true })
    if(data) setVideos(data)
    if(error) setMsg('Erro: '+error.message)
  }
  useEffect(()=>{ if(logado) carregar() },[logado])
  const login = () => {
    if(senha === 'negrets123'){ localStorage.setItem('negrets_logado', 'true'); setLogado(true) }
    else { alert('Senha incorreta!') }
  }
  const sair = () => { localStorage.removeItem('negrets_logado'); setLogado(false); setSenha('') }
  const adicionar = async () => {
    if(!form.video_url || !form.titulo) return alert('Preencha título e link do vídeo')
    const { error } = await supabase.from('videos').insert([{ ...form, ordem: videos.length+1, ativo: true }])
    if(error) alert(error.message)
    else { setForm({ titulo:'', preco_antigo:'', preco_novo:'', video_url:'', loja:'Todas as Lojas', qr_link:'https://wa.me/5531982517147' }); setMsg('Vídeo publicado! A TV atualiza em até 10 segundos.'); carregar() }
  }
  const toggleAtivo = async (v) => { await supabase.from('videos').update({ ativo: !v.ativo }).eq('id', v.id); carregar() }
  const excluir = async (id) => { if(!confirm('Excluir este vídeo?')) return; await supabase.from('videos').delete().eq('id', id); carregar() }
  const enviarComando = async (acao) => { await supabase.from('comando').update({ acao, updated_at: new Date().toISOString() }).eq('id', 1); setMsg(`Comando ${acao} enviado para a TV.`) }

  const css = `
    .wrap{min-height:100dvh;background:#0f0f12;padding:16px}
    .container{max-width:720px;margin:0 auto}
    .top{display:flex;justify-content:space-between;align-items:center;gap:12px}
    .logo{font-size:26px;font-weight:900;letter-spacing:-1px} .logo span{color:#FFD700}
    .btn-tv{background:#fff;color:#000;padding:10px 16px;border-radius:999px;font-weight:800;font-size:13px;text-decoration:none;white-space:nowrap}
    .btn-sair{background:transparent;color:#aaa;border:1px solid #333;padding:10px 14px;border-radius:999px;font-weight:700;font-size:13px;cursor:pointer}
    .card{background:#1c1c22;border:1px solid #2a2a33;border-radius:20px;padding:18px;margin-top:16px}
    .card h2{margin:0 0 12px;font-size:17px}
    .input{width:100%;background:#111116;border:1px solid #2e2e38;color:#fff;border-radius:12px;padding:13px;margin-top:8px;font-size:15px;outline:none}
    .input:focus{border-color:#FFD700}
    .row{display:flex;gap:8px}
    .btn-main{width:100%;background:#FFD700;color:#000;border:0;padding:15px;border-radius:12px;font-weight:900;font-size:16px;margin-top:12px;cursor:pointer}
    .btn-ctrl{flex:1;border:0;padding:14px;border-radius:12px;font-weight:800;cursor:pointer;font-size:14px}
    .video-card{background:#1c1c22;border:1px solid #2a2a33;border-radius:18px;padding:12px;margin-top:12px;display:flex;gap:12px;align-items:center}
    .thumb{width:90px;height:64px;object-fit:cover;border-radius:10px;background:#000;flex-shrink:0}
    .mini{padding:7px 10px;border-radius:999px;border:0;font-size:12px;font-weight:700;cursor:pointer}
    .login-box{max-width:380px;margin:48px auto;background:#fff;color:#000;border-radius:24px;padding:28px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.5)}
    .login-input{width:100%;padding:14px 48px 14px 14px;border-radius:12px;border:1px solid #ddd;margin-top:16px;font-size:16px;outline:none}
    .login-btn{width:100%;background:#FFD700;border:0;padding:14px;border-radius:12px;font-weight:900;margin-top:12px;cursor:pointer;font-size:16px}
    .install{width:100%;background:#111;color:#FFD700;border:1px solid #333;padding:12px;border-radius:12px;font-weight:800;margin-top:12px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px}
    .install-dark{width:100%;background:#000;color:#FFD700;border:1px solid #333;padding:12px;border-radius:12px;font-weight:800;margin-top:12px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px}
    .msg{background:#123322;color:#7CFFB2;padding:12px;border-radius:12px;margin-top:12px;font-size:14px}
    .hint{font-size:12px;color:#999;margin-top:8px}
    .eye-btn{position:absolute;right:12px;top:50%;transform:translateY(-22%);background:none;border:0;cursor:pointer;padding:6px;display:flex}
    .label{font-size:12px;color:#aaa;margin:12px 0 0;display:block}
    .qr-preview{display:flex;align-items:center;gap:10px;margin-top:10px;background:#111;padding:10px;border-radius:12px}
    .qr-preview img{width:64px;height:64px;border-radius:8px;background:#fff;padding:4px}
  `
  if(carregandoLogin){ return (<><style>{css}</style><div className="wrap" style={{display:'flex',alignItems:'center',justifyContent:'center',color:'#FFD700',fontWeight:900}}>Carregando...</div></>) }
  if(!logado){
    return (<><style>{css}</style><div className="wrap"><div className="login-box">
      <div style={{width:64,height:64,background:'#FFD700',borderRadius:16,display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto',fontSize:28,fontWeight:900}}>N</div>
      <h1 style={{margin:'14px 0 0',fontSize:26}}>NEGRET'S <span style={{color:'#EAB308'}}>PAINEL</span></h1>
      <p style={{color:'#777',fontSize:13,margin:'4px 0 0'}}>Usuário: admin</p>
      <div style={{position:'relative'}}>
        <input className="login-input" type={mostrar ? 'text' : 'password'} placeholder="Senha" value={senha} onChange={e=>setSenha(e.target.value)} onKeyDown={e=>e.key==='Enter' && login()} />
        <button className="eye-btn" onClick={()=>setMostrar(!mostrar)}>{mostrar ? <EyeClosed/> : <EyeOpen/>}</button>
      </div>
      <button className="login-btn" onClick={login}>ENTRAR</button>
      <button className="install" onClick={instalar}><DownloadIcon/> Instalar App no Celular</button>
    </div></div></>)
  }
  return (<><style>{css}</style><div className="wrap"><div className="container">
    <div className="top"><div className="logo">NEGRET'S <span>PAINEL</span></div><div style={{display:'flex',gap:8}}><a href="/outdoor" target="_blank" className="btn-tv">Ver na TV</a><button className="btn-sair" onClick={sair}>Sair</button></div></div>
    <button className="install-dark" onClick={instalar}><DownloadIcon/> Instalar App no Celular</button>
    {msg && <div className="msg">{msg}</div>}
    <div className="card"><h2>Controle Remoto da TV</h2><div className="row"><button className="btn-ctrl" style={{background:'#22c55e',color:'#fff'}} onClick={()=>enviarComando('play')}>Play</button><button className="btn-ctrl" style={{background:'#ef4444',color:'#fff'}} onClick={()=>enviarComando('pause')}>Pausar</button><button className="btn-ctrl" style={{background:'#fff',color:'#000'}} onClick={()=>enviarComando('next')}>Próximo</button></div></div>
    <div className="card"><h2>Adicionar Vídeo de Propaganda</h2>
      <input className="input" placeholder="Título: iPhone 15 Pro" value={form.titulo} onChange={e=>setForm({...form, titulo:e.target.value})} />
      <div className="row"><input className="input" placeholder="Preço antigo: R$ 4.999" value={form.preco_antigo} onChange={e=>setForm({...form, preco_antigo:e.target.value})} /><input className="input" placeholder="Preço novo: R$ 1.849" value={form.preco_novo} onChange={e=>setForm({...form, preco_novo:e.target.value})} /></div>
      <input className="input" placeholder="Link do vídeo MP4 / YouTube / Google Drive" value={form.video_url} onChange={e=>setForm({...form, video_url:e.target.value})} />
      <span className="label">QR CODE que aparece no rodapé da TV (deixe vazio pra não mostrar):</span>
      <input className="input" placeholder="https://wa.me/5531982517147" value={form.qr_link} onChange={e=>setForm({...form, qr_link:e.target.value})} />
      {form.qr_link && <div className="qr-preview"><img src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(form.qr_link)}`} alt="QR" /><span style={{fontSize:13,color:'#ccc'}}>Assim vai aparecer na TV.<br/>Aponta a câmera pra testar.</span></div>}
      <select className="input" value={form.loja} onChange={e=>setForm({...form, loja:e.target.value})}><option>Todas as Lojas</option><option>Loja 1</option><option>Loja 2</option></select>
      <button className="btn-main" onClick={adicionar}>PUBLICAR NA TV</button>
      <p className="hint">Dica: QR já vem com seu WhatsApp. Se quiser, apaga e deixa vazio que não mostra QR. Vídeos antigos não tem QR, precisa excluir e cadastrar de novo com o QR.</p>
    </div>
    <h2 style={{margin:'22px 0 0'}}>Vídeos na TV ({videos.length})</h2>
    {videos.map(v=>(
      <div key={v.id} className="video-card">
        <video src={v.video_url} className="thumb" muted />
        <div style={{flex:1,minWidth:0}}><b style={{fontSize:15}}>{v.titulo}</b><div style={{fontSize:13,color:'#aaa',marginTop:4}}><s>{v.preco_antigo}</s> <b style={{color:'#fff'}}>{v.preco_novo}</b> • {v.ativo ? 'Ativo' : 'Pausado'} {v.qr_link ? ' • QR ✅' : ' • Sem QR'}</div></div>
        <div style={{display:'flex',flexDirection:'column',gap:6}}><button className="mini" style={{background:v.ativo?'#3f1d1d':'#123322',color:v.ativo?'#ff8a8a':'#7CFFB2'}} onClick={()=>toggleAtivo(v)}>{v.ativo?'Pausar':'Ativar'}</button><button className="mini" style={{background:'#ef4444',color:'#fff'}} onClick={()=>excluir(v.id)}>Excluir</button></div>
      </div>
    ))}
  </div></div></>)
}
