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
  const [form, setForm] = useState({ titulo:'', preco_antigo:'', preco_novo:'', video_url:'', whatsapp:'31982517147', selo:'', pagamento:'', duracao:60 })
  const [cfg, setCfg] = useState({ topo_texto:'NEGRET\'S CELULARES - OFERTAS', cor_topo:'#FFD700', cor_texto_topo:'#000000', cor_preco:'#FFD700', cor_progresso:'#FFD700', ticker_texto:'TROCA DE TELA R$ 99 - Apple - Samsung - Motorola', mostrar_whatsapp:true, mostrar_qr:true, mostrar_contador:true, mostrar_selo:true, mostrar_ticker:true, mostrar_titulo:true, whatsapp_loja:'31982517147', instagram_url:'', instagram_nome:'@negrets.celulares', mostrar_instagram:true })

  useEffect(()=>{ if(localStorage.getItem('negrets_logado')==='true') setLogado(true); setCarregando(false) },[])
  const carregar = async () => { const { data } = await supabase.from('videos').select('*').order('ordem',{ascending:true}); if(data) setVideos(data) }
  const carregarCfg = async () => { const { data } = await supabase.from('config').select('*').eq('id',1).single(); if(data) setCfg(prev=>({...prev, ...data})) }
  useEffect(()=>{ if(logado){ carregar(); carregarCfg() } },[logado])

  const login = () => { if(senha==='negrets123'){ localStorage.setItem('negrets_logado','true'); setLogado(true) } else alert('Senha incorreta!') }
  const sair = () => { localStorage.removeItem('negrets_logado'); setLogado(false); setSenha('') }
  const limparForm = () => { setEditId(null); setForm({titulo:'', preco_antigo:'', preco_novo:'', video_url:'', whatsapp:'31982517147', selo:'', pagamento:'', duracao:60}) }
  const editar = (v) => {
    setEditId(v.id)
    setForm({ titulo:v.titulo ?? '', preco_antigo:v.preco_antigo ?? '', preco_novo:v.preco_novo ?? '', video_url:v.video_url ?? '', whatsapp:v.whatsapp ?? '', selo:v.selo ?? '', pagamento:v.pagamento ?? '', duracao:v.duracao ?? 60 })
    setMsg('Editando: '+v.titulo)
    window.scrollTo({top:0, behavior:'smooth'})
  }
  const salvar = async () => {
    if(!form.titulo || !form.video_url) return alert('Preencha título e link do vídeo')
    const whats = soNumero(form.whatsapp)
    const qr_link = whats ? `https://wa.me/55${whats}` : ''
    const dados = { titulo:form.titulo, preco_antigo:form.preco_antigo, preco_novo:form.preco_novo, video_url:form.video_url, whatsapp:whats, qr_link, selo:(form.selo||'').trim(), pagamento:(form.pagamento||'').trim(), duracao: parseInt(form.duracao)||60 }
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
  const salvarCfg = async () => {
    const { error } = await supabase.from('config').update({ topo_texto:cfg.topo_texto, cor_topo:cfg.cor_topo, cor_texto_topo:cfg.cor_texto_topo, cor_preco:cfg.cor_preco, cor_progresso:cfg.cor_progresso, ticker_texto:cfg.ticker_texto, mostrar_whatsapp:cfg.mostrar_whatsapp, mostrar_qr:cfg.mostrar_qr, mostrar_contador:cfg.mostrar_contador, mostrar_selo:cfg.mostrar_selo, mostrar_ticker:cfg.mostrar_ticker, mostrar_titulo:cfg.mostrar_titulo, whatsapp_loja:soNumero(cfg.whatsapp_loja), instagram_url:(cfg.instagram_url||'').trim(), instagram_nome:(cfg.instagram_nome||'').trim(), mostrar_instagram:cfg.mostrar_instagram }).eq('id',1)
    if(error) return alert(error.message)
    setMsg('Layout da TV alterado! A TV atualiza em 7 segundos.')
    window.scrollTo({top:0, behavior:'smooth'})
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
    .ctrl2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px} .ctrl2 button{border:0;border-radius:999px;padding:13px 4px;font-weight:900;font-size:13px;cursor:pointer}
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
    .chip{display:inline-block;padding:5px 9px;border-radius:999px;font-size:11px;font-weight:800;margin-top:6px;margin-right:5px} .chip-red{background:#3a1a1a;color:#ff8a8a} .chip-green{background:#123322;color:#7CFFB2} .chip-yellow{background:#2a2200;color:#FFD700}
    .tempo-btns{display:flex;gap:8px;margin-top:9px;flex-wrap:wrap} .tempo-btns button{border:1px solid #333;background:#0f0f13;color:#fff;border-radius:999px;padding:9px 14px;font-size:13px;font-weight:700;cursor:pointer} .tempo-btns button.on{background:#FFD700;color:#000;border-color:#FFD700}
    .limpar{margin-top:8px;background:transparent;border:1px solid #333;color:#aaa;padding:8px 12px;border-radius:999px;font-size:12px;cursor:pointer}
    .cor-row{display:flex;gap:10px;align-items:center;margin-top:10px} .cor-row input[type=color]{width:52px;height:44px;border:0;border-radius:10px;background:none;cursor:pointer;flex-shrink:0;padding:0} .cor-row .input{margin-top:0;flex:1}
    .preview{margin-top:14px;border-radius:14px;overflow:hidden;border:1px solid #333} .preview-topo{padding:12px;text-align:center;font-weight:900;font-size:14px} .preview-baixo{background:#000;padding:12px} .preview-preco{font-size:28px;font-weight:900} .preview-barra{height:5px;border-radius:99px;margin-top:8px}
    .sw{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#0f0f13;border:1px solid #2e2e38;border-radius:13px;padding:12px 13px;margin-top:9px} .sw b{font-size:14px} .sw small{display:block;color:#888;font-size:11px;font-weight:400} .sw button{border:0;border-radius:999px;padding:8px 14px;font-weight:900;font-size:12px;cursor:pointer;flex-shrink:0;min-width:70px}
  `

  if(carregando) return <div className="wrap" style={{display:'flex',alignItems:'center',justifyContent:'center',color:'#FFD700',fontWeight:900}}>Carregando...</div>
  if(!logado) return (<><style>{css}</style><div className="wrap"><div className="login-wrap"><div className="login"><div className="login-logo">N</div><h1 style={{margin:'16px 0 0',fontSize:26}}>NEGRET'S <span style={{color:'#EAB308'}}>PAINEL</span></h1><p style={{color:'#888',fontSize:13}}>Controle da TV da loja</p><p style={{color:'#aaa',fontSize:12,marginTop:16}}>Usuário: <b style={{color:'#333'}}>admin</b></p><div className="senha-wrap"><input className="login-input" type={mostrar?'text':'password'} placeholder="Senha" value={senha} onChange={e=>setSenha(e.target.value)} onKeyDown={e=>e.key==='Enter' && login()} /><button className="btn-ver" onClick={()=>setMostrar(!mostrar)}>{mostrar?'OCULTAR':'VER'}</button></div><button className="btn-entrar" onClick={login}>ENTRAR NO PAINEL →</button></div></div></div></>)

  const ativos = videos.filter(v=>v.ativo).length
  const qrPreview = form.whatsapp ? `https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent('https://wa.me/55'+soNumero(form.whatsapp))}` : ''
  const Interruptor = ({label, desc, campo}) => (
    <div className="sw"><div><b>{label}</b><small>{desc}</small></div><button style={{background:cfg[campo]?'#22c55e':'#333', color:cfg[campo]?'#fff':'#aaa'}} onClick={()=>setCfg({...cfg, [campo]:!cfg[campo]})}>{cfg[campo]?'LIGADO ✅':'DESLIGADO'}</button></div>
  )

  return (<><style>{css}</style><div className="wrap"><div className="box">
    <div className="header"><div className="logo-icon">N</div><div className="logo"><b>NEGRET'S <span>PAINEL</span></b><small>TV • OUTDOOR • OFERTAS</small></div><a href="/outdoor" target="_blank" className="btn-top" style={{background:'#FFD700',color:'#000'}}>Ver na TV</a><button className="btn-top" style={{background:'transparent',color:'#aaa',border:'1px solid #333'}} onClick={sair}>Sair</button></div>
    <div className="stats"><div className="stat"><b>{videos.length}</b><span>Vídeos</span></div><div className="stat"><b style={{color:'#7CFFB2'}}>{ativos}</b><span>Ativos na TV</span></div><div className="stat"><b style={{color:'#FFD700'}}>{videos.length?Math.round(videos.reduce((s,v)=>s+(v.duracao||60),0)/videos.length):60}s</b><span>Tempo médio</span></div></div>
    {msg && <div className="msg">{msg}</div>}
    {editId && <div className="editando"><span>✏️ Editando oferta</span><button onClick={limparForm} style={{background:'#FFD700',border:0,borderRadius:999,padding:'6px 10px',fontWeight:800,fontSize:12,cursor:'pointer'}}>Cancelar edição</button></div>}

    <div className="card"><h2>📱 Contatos da Loja - WhatsApp de cima + Instagram</h2><p>Esse WhatsApp é o que aparece lá em cima na TV, em todas as propagandas</p>
      <span className="label">WhatsApp lá em cima na TV</span>
      <input className="input" placeholder="Ex: 31982517147" value={cfg.whatsapp_loja} onChange={e=>setCfg({...cfg, whatsapp_loja:e.target.value})} inputMode="numeric" />
      {cfg.whatsapp_loja && <div style={{fontSize:13,color:'#7CFFB2',marginTop:8}}>Vai aparecer na TV: WhatsApp {formataWhats(cfg.whatsapp_loja)}</div>}
      <span className="label">Link do Instagram</span>
      <input className="input" placeholder="Ex: https://instagram.com/negrets.celulares" value={cfg.instagram_url} onChange={e=>setCfg({...cfg, instagram_url:e.target.value})} />
      <span className="label">Nome que aparece na TV</span>
      <input className="input" placeholder="Ex: @negrets.celulares" value={cfg.instagram_nome} onChange={e=>setCfg({...cfg, instagram_nome:e.target.value})} />
      <Interruptor label="📸 Instagram na TV" desc="Mostra o @ do Instagram embaixo, junto do WhatsApp." campo="mostrar_instagram" />
      <button className="btn-main" onClick={salvarCfg}>SALVAR CONTATOS ✅</button>
    </div>

    <div className="card"><h2>🎨 Personalizar TV - Barra de cima e cores</h2><p>Muda o layout sem mexer em código</p>
      <span className="label">Texto da barra de cima</span>
      <input className="input" placeholder="Ex: NEGRET'S CELULARES - OFERTAS" value={cfg.topo_texto} onChange={e=>setCfg({...cfg, topo_texto:e.target.value})} />
      <span className="label">Cor da barra de cima</span>
      <div className="cor-row"><input type="color" value={cfg.cor_topo} onChange={e=>setCfg({...cfg, cor_topo:e.target.value})} /><input className="input" value={cfg.cor_topo} onChange={e=>setCfg({...cfg, cor_topo:e.target.value})} /></div>
      <span className="label">Cor do texto da barra</span>
      <div className="cor-row"><input type="color" value={cfg.cor_texto_topo} onChange={e=>setCfg({...cfg, cor_texto_topo:e.target.value})} /><input className="input" value={cfg.cor_texto_topo} onChange={e=>setCfg({...cfg, cor_texto_topo:e.target.value})} /></div>
      <span className="label">Cor do preço</span>
      <div className="cor-row"><input type="color" value={cfg.cor_preco} onChange={e=>setCfg({...cfg, cor_preco:e.target.value})} /><input className="input" value={cfg.cor_preco} onChange={e=>setCfg({...cfg, cor_preco:e.target.value})} /></div>
      <span className="label">Cor da barrinha de progresso</span>
      <div className="cor-row"><input type="color" value={cfg.cor_progresso} onChange={e=>setCfg({...cfg, cor_progresso:e.target.value})} /><input className="input" value={cfg.cor_progresso} onChange={e=>setCfg({...cfg, cor_progresso:e.target.value})} /></div>
      <span className="label">Texto que passa embaixo</span>
      <input className="input" placeholder="Ex: TROCA DE TELA R$ 99..." value={cfg.ticker_texto} onChange={e=>setCfg({...cfg, ticker_texto:e.target.value})} />
      <div className="preview"><div className="preview-topo" style={{background:cfg.cor_topo, color:cfg.cor_texto_topo}}>{cfg.topo_texto || 'BARRA DE CIMA'}</div><div className="preview-baixo"><div className="preview-preco" style={{color:cfg.cor_preco}}>R$ 1.849</div><div className="preview-barra" style={{background:cfg.cor_progresso}}></div><div style={{color:cfg.cor_preco, fontSize:11, marginTop:8, fontWeight:800}}>{cfg.ticker_texto}</div></div></div>
      <h2 style={{marginTop:22}}>👁️ O que aparece na TV</h2><p>Desliga o que você não quer, sem apagar o WhatsApp</p>
      <Interruptor label="📱 WhatsApp lá em cima" desc="A pílula branca no canto. Desliga e o número some da TV, mas continua salvo." campo="mostrar_whatsapp" />
      <Interruptor label="🔲 QR Code" desc="O quadradinho no canto de baixo." campo="mostrar_qr" />
      <Interruptor label="🏷️ Selo - Compre agora / OFERTA" desc="O botão vermelho no canto." campo="mostrar_selo" />
      <Interruptor label="🔤 Título do celular" desc="GALAXY E16 5G embaixo." campo="mostrar_titulo" />
      <Interruptor label="⏱️ Contador - 1/3 • 60s" desc="O contador embaixo do título." campo="mostrar_contador" />
      <Interruptor label="📰 Texto que passa embaixo" desc="A faixa preta que passa embaixo." campo="mostrar_ticker" />
      <button className="btn-main" onClick={salvarCfg}>SALVAR LAYOUT DA TV ✅</button>
    </div>

    <div className="card"><h2>🎛️ Controle da TV</h2><p>Troca, pausa ou toca na hora</p>
      <div className="ctrl"><button style={{background:'#22c55e',color:'#fff'}} onClick={()=>comando('play')}>▶ Play</button><button style={{background:'#ef4444',color:'#fff'}} onClick={()=>comando('pause')}>⏸ Pausar</button><button style={{background:'#fff',color:'#000'}} onClick={()=>comando('next')}>⏭ Próximo</button></div>
      <div className="ctrl2"><button style={{background:'#FFD700',color:'#000'}} onClick={()=>comando('desbloquear_tela')}>🔓 DESBLOQUEAR TELA</button><button style={{background:'#333',color:'#fff',border:'1px solid #555'}} onClick={()=>comando('travar_tela')}>🔒 TRAVAR TELA</button></div>
      <p style={{fontSize:11,marginTop:8}}>Só o painel destrava. Na TV, tocar na tela não destrava mais. O botão transparente ⛶ TELA CHEIA continua sempre na TV.</p>
    </div>

    <div className="card"><h2>{editId ? '✏️ Editar Oferta' : '➕ Nova Oferta'}</h2><p>{editId ? 'Altera só o que precisa e salva' : 'Publica na TV em até 7 segundos'}</p>
      <input className="input" placeholder="Ex: Galaxy E16 5G" value={form.titulo} onChange={e=>setForm({...form,titulo:e.target.value})} />
      <div className="row2"><input className="input" placeholder="De: R$ 4.999" value={form.preco_antigo} onChange={e=>setForm({...form,preco_antigo:e.target.value})} /><input className="input" placeholder="Por: R$ 1.849" value={form.preco_novo} onChange={e=>setForm({...form,preco_novo:e.target.value})} /></div>
      <input className="input" placeholder="Link do vídeo - MP4 / YouTube / Drive" value={form.video_url} onChange={e=>setForm({...form,video_url:e.target.value})} />
      <span className="label">⏱️ Tempo na TV</span>
      <div className="tempo-btns">{[15,30,45,60,90,120].map(t=>(<button key={t} className={Number(form.duracao)===t?'on':''} onClick={()=>setForm({...form,duracao:t})}>{t}s</button>))}</div>
      <div className="row2"><input className="input" type="number" min="5" max="600" value={form.duracao} onChange={e=>setForm({...form,duracao:e.target.value})} /></div>
      <span className="label">📱 WhatsApp dessa propaganda - QR</span>
      <input className="input" placeholder="Ex: 31982517147" value={form.whatsapp} onChange={e=>setForm({...form,whatsapp:e.target.value})} inputMode="numeric" />
      {qrPreview && <div className="qr-preview"><img src={qrPreview} alt="QR" /><div><b style={{fontSize:13}}>QR vai abrir: {formataWhats(form.whatsapp)}</b></div></div>}
      <div className="row2"><div><span className="label">🏷️ Selo - vazio pra sumir</span><input className="input" placeholder="Ex: OFERTA ou vazio" value={form.selo} onChange={e=>setForm({...form,selo:e.target.value})} /><button className="limpar" onClick={()=>setForm({...form,selo:''})}>✖ Tirar selo</button></div><div><span className="label">💳 Pagamento - vazio pra sumir</span><input className="input" placeholder="Ex: PAGUE NO PIX ou vazio" value={form.pagamento} onChange={e=>setForm({...form,pagamento:e.target.value})} /><button className="limpar" onClick={()=>setForm({...form,pagamento:''})}>✖ Tirar pagamento</button></div></div>
      <button className="btn-main" onClick={salvar}>{editId ? 'SALVAR ALTERAÇÃO ✅' : 'PUBLICAR NA TV 🚀'}</button>
      {editId && <button onClick={limparForm} style={{width:'100%',background:'transparent',border:'1px solid #333',color:'#aaa',padding:12,borderRadius:13,marginTop:8,cursor:'pointer',fontWeight:700}}>Cancelar e criar nova</button>}
    </div>
    <h2 style={{margin:'20px 0 0',fontSize:17}}>📺 Ofertas na TV ({videos.length})</h2>
    {videos.map(v=>(
      <div key={v.id} className="video">
        <img src={thumb(v.video_url)} className="thumb" alt="" onError={e=>e.target.style.display='none'} />
        <div className="v-info"><b>{v.titulo}</b><div className="v-preco"><s>{v.preco_antigo}</s> <b style={{color:'#FFD700'}}>{v.preco_novo}</b></div><div className="v-whats">📱 {v.whatsapp ? formataWhats(v.whatsapp) : 'Sem WhatsApp'} • ⏱️ {v.duracao||60}s</div>{v.selo && <span className="chip chip-red">{v.selo}</span>}{v.pagamento && <span className="chip chip-green">{v.pagamento}</span>}{!v.selo && !v.pagamento && <span className="chip chip-yellow">Sem selo / sem pagamento</span>}<br/><span className={`badge ${v.ativo?'b-ativo':'b-pausado'}`}>{v.ativo?'● ATIVO':'○ PAUSADO'}</span></div>
        <div className="v-btns"><button className="mini" style={{background:'#FFD700',color:'#000'}} onClick={()=>editar(v)}>✏️ Editar</button><button className="mini" style={{background:v.ativo?'#3f1d1d':'#123322',color:v.ativo?'#ff8a8a':'#7CFFB2'}} onClick={()=>toggle(v)}>{v.ativo?'Pausar':'Ativar'}</button><button className="mini" style={{background:'#ef4444',color:'#fff'}} onClick={()=>excluir(v.id)}>Excluir</button></div>
      </div>
    ))}
  </div></div></>)
}
