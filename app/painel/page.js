'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function Admin(){
  const [cfg, setCfg] = useState(null)
  const [videos, setVideos] = useState([])
  const [salvando, setSalvando] = useState(false)
  const [msg, setMsg] = useState('')
  const [direcao, setDirecao] = useState('esq-dir')
  const [ytLink, setYtLink] = useState('')
  const [ytTitulo, setYtTitulo] = useState('')
  const [ytPrecoNovo, setYtPrecoNovo] = useState('')
  const [ytPrecoAntigo, setYtPrecoAntigo] = useState('')

  const carregar = async () => {
    const [{ data: c }, { data: v }] = await Promise.all([
      supabase.from('config').select('*').eq('id',1).single(),
      supabase.from('videos').select('*').order('ordem',{ascending:true}),
    ])
    if(c) setCfg({ ...c, mostrar_painel_esquerdo: c.mostrar_painel_esquerdo ?? true })
    if(v) setVideos(v)
  }
  useEffect(()=>{ carregar() },[])

  const salvar = async () => {
    setSalvando(true)
    const { error } = await supabase.from('config').update(cfg).eq('id',1)
    setSalvando(false)
    setMsg(error ? 'Erro: '+error.message : '✅ Salvo! TV atualiza em 7 segundos.')
    setTimeout(()=>setMsg(''),4000)
  }

  const ytId = (url) => {
    const m = (url||'').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
    return m ? m[1] : ''
  }
  const addYoutube = async () => {
    if(!ytLink.trim()) return setMsg('❌ Cola o link do YouTube primeiro')
    if(!ytId(ytLink)) return setMsg('❌ Esse link não é do YouTube')
    const { error } = await supabase.from('videos').insert([{ titulo: ytTitulo || 'VÍDEO DO YOUTUBE', video_url: ytLink, youtube_url: ytLink, youtube_id: ytId(ytLink), preco_novo: ytPrecoNovo, preco_antigo: ytPrecoAntigo, ativo: true, ordem: videos.length }])
    if(error) return setMsg('Erro: '+error.message)
    setYtLink(''); setYtTitulo(''); setYtPrecoNovo(''); setYtPrecoAntigo('')
    setMsg('✅ Vídeo do YouTube adicionado!'); carregar()
  }

  if(!cfg) return <div style={{padding:20, textAlign:'center', background:'#111', color:'#fff', minHeight:'100vh'}}>Carregando...</div>

  const esquemas = [
    {nome:'Clássico', cores:['#0A1E3C','#FFC98A']},
    {nome:'Vibrante', cores:['#FF2D55','#00C2FF']},
    {nome:'Elegante', cores:['#1A1A1A','#FFC98A']},
    {nome:'Elegante', cores:['#F5E6D0','#7A5A3A']},
    {nome:'Pastel', cores:['#FFD6D6','#A8E6CF']},
    {nome:'Pastel', cores:['#D6E4FF','#B8A9FF']},
  ]
  const aplicarEsquema = (s) => setCfg({...cfg, cor_painel_esquerdo: s.cores[0], cor_letreiro_fundo: s.cores[1], cor_topo_fundo: s.cores[1], cor_titulo: s.cores[1], cor_preco: s.cores[1]})
  const thumb = (url) => { const id = ytId(url); return id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : '' }

  const css = `
    *{box-sizing:border-box} body{margin:0}
    .app{display:flex;min-height:100vh;background:#111;font-family:Inter, sans-serif;color:#fff}
    .side{width:210px;background:#000;padding:14px;flex-shrink:0;display:flex;flex-direction:column;gap:2px;position:sticky;top:0;height:100vh}
    .logo{font-size:19px;font-weight:900;margin-bottom:18px;padding:6px} .logo b{color:#7cc4ff;font-size:24px}
    .side button{width:100%;text-align:left;padding:11px 12px;border:0;border-radius:10px;background:transparent;color:#bbb;font-size:14px;cursor:pointer}
    .side button.ativo{background:#7cc4ff;color:#000;font-weight:800}
    .side .fim{margin-top:auto;border-top:1px solid #222;padding-top:8px}
    .main{flex:1;padding:18px 18px 90px;display:grid;grid-template-columns:1fr 520px;gap:16px;align-items:start}
    .topo{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center}
    .topo h1{margin:0;font-size:20px} .topo .user{font-size:14px;color:#ddd;display:flex;gap:12px}
    .col{background:#1E1E1E;border-radius:12px;padding:16px}
    .col h3{margin:0 0 12px;font-size:15px}
    .yt-box{background:#000;border:1px solid #333;border-radius:10px;padding:12px;margin-bottom:16px}
    .yt-box b{font-size:14px} .yt-box small{color:#999;display:block;margin:2px 0 10px}
    .field{margin-bottom:10px} .field label{font-size:13px;color:#ccc;display:block;margin-bottom:5px}
    .field input,.field select{width:100%;padding:11px;background:#000;border:1px solid #333;color:#fff;border-radius:8px;font-size:14px}
    .row2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
    .btn-yt{width:100%;padding:13px;background:#FF0000;color:#fff;border:0;border-radius:8px;font-weight:800;font-size:15px;cursor:pointer;margin-top:4px}
    .btn-up{background:#7cc4ff;color:#000;border:0;border-radius:8px;padding:9px 14px;font-weight:700;font-size:14px;margin-bottom:12px;cursor:pointer}
    .vitem{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #2a2a2a}
    .vitem img,.vthumb{width:88px;height:52px;object-fit:cover;border-radius:6px;background:#333;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:20px}
    .vitem .info{flex:1;min-width:0} .vitem .info b{font-size:13px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .vitem .info small{color:#999;font-size:11px}
    .vitem .acoes{font-size:12px;color:#aaa;display:flex;gap:10px} .vitem .acoes span{cursor:pointer}
    .drop{border:2px dashed #7cc4ff;border-radius:8px;padding:12px;text-align:center;color:#7cc4ff;font-size:13px;margin:10px 0 18px;cursor:pointer}
    .slider{width:100%;accent-color:#7cc4ff}
    .dir{display:flex;gap:4px} .dir button{flex:1;padding:8px 4px;background:#2a2a2a;color:#ccc;border:0;border-radius:6px;font-size:12px;cursor:pointer} .dir button.ativo{background:#7cc4ff;color:#000;font-weight:700}
    .qr-row{display:flex;gap:8px} .qr-row input{flex:1} .btn-qr{background:#7cc4ff;color:#000;border:0;border-radius:8px;padding:11px 12px;font-weight:700;white-space:nowrap;cursor:pointer}
    .check{font-size:13px;display:flex;gap:8px;align-items:center;margin:10px 0 18px} .check input{accent-color:#7cc4ff;width:16px;height:16px}
    .cores-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    .paleta{cursor:pointer;text-align:center;font-size:11px;color:#aaa} .paleta .faixa{height:32px;border-radius:6px;display:flex;overflow:hidden;margin-bottom:4px} .paleta .faixa div{flex:1}
    .paleta .faixa2{height:20px;border-radius:4px;display:flex;overflow:hidden;margin-top:3px} .paleta .faixa2 div{flex:1}
    /* NOVO - BOTÃO LIGA/DESLIGA BARRA AZUL */
    .toggle-box{background:#000;border:1px solid #333;border-radius:10px;padding:12px;margin:12px 0;display:flex;justify-content:space-between;align-items:center;gap:10px}
    .toggle-box b{font-size:14px} .toggle-box small{color:#999;display:block;font-weight:400}
    .switch{position:relative;width:56px;height:30px;flex-shrink:0;cursor:pointer;border:0;border-radius:99px;background:#333;padding:0}
    .switch.on{background:#25D366} .switch .bola{position:absolute;top:3px;left:3px;width:24px;height:24px;background:#fff;border-radius:50%;transition:.2s} .switch.on .bola{left:29px}
    /* NOVO - CORES DO LETREIRO */
    .letreiro-cores{background:#000;border:1px solid #333;border-radius:10px;padding:12px;margin-top:10px}
    .letreiro-cores b{font-size:14px} .letreiro-cores small{color:#999;display:block;margin-bottom:10px}
    .cor-row{display:flex;gap:10px;align-items:center} .cor-row .mini{flex:1} .cor-row input[type=color]{width:100%;height:42px;padding:2px;background:#222;border:1px solid #444;border-radius:8px}
    .cor-presets{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap} .cor-presets button{width:32px;height:32px;border-radius:50%;border:2px solid #fff;cursor:pointer;padding:0}
    .bottom-bar{position:fixed;bottom:0;left:210px;right:0;background:#111;padding:12px 18px;display:flex;justify-content:flex-end;gap:8px;border-top:1px solid #222;z-index:20}
    .btn-salvar{padding:10px 16px;background:#333;color:#fff;border:0;border-radius:8px;font-weight:600;cursor:pointer}
    .btn-prev{padding:10px 16px;background:#7cc4ff;color:#000;border:0;border-radius:8px;font-weight:700;cursor:pointer}
    .preview{background:#1E1E1E;border-radius:12px;padding:14px;position:sticky;top:18px}
    .preview h3{margin:0 0 12px;font-size:14px}
    .outdoor{border-radius:8px;overflow:hidden;background:#eee;position:relative}
    .outdoor img{width:100%;display:block}
    .outdoor-overlay{position:absolute;inset:0;display:flex;flex-direction:column}
    .od-topo{text-align:center;font-weight:900;padding:10px 10px 6px;font-size:16px}
    .od-meio{flex:1;display:flex;padding:10px}
    .od-esq{width:38%;display:flex;flex-direction:column;justify-content:center}
    .od-esq b{font-size:30px;line-height:1.05;text-transform:uppercase}
    .od-preco{font-size:20px;font-weight:900;margin-top:8px}
    .od-qr{position:absolute;left:12px;bottom:78px;background:#fff;padding:4px;border-radius:6px;display:flex;flex-direction:column;align-items:center;gap:2px}
    .od-qr img{width:64px;height:64px}
    .od-faixa{padding:8px 8px 8px 90px;font-weight:800;font-size:12px;white-space:nowrap;overflow:hidden}
    .od-rodape{padding:7px;text-align:center;font-size:11px}
    .msg{position:fixed;top:16px;left:50%;transform:translateX(-50%);background:#d4edda;color:#000;padding:10px 16px;border-radius:8px;font-weight:700;z-index:99}
    @media (max-width: 1000px){ .side{display:none} .main{grid-template-columns:1fr;padding:12px 12px 90px} .preview{position:static} .bottom-bar{left:0} .od-esq b{font-size:22px} }
  `

  return (<div className="app"><style>{css}</style>
    {msg && <div className="msg">{msg}</div>}
    <div className="side">
      <div className="logo"><b>C</b> ConnectMedia</div>
      <button className="ativo">⊞ Visão Geral</button><button>◎ Outdoors</button><button>⚐ Campanhas</button><button>▽ Mídias ⌄</button><button>💲 Financeiro</button><button>📊 Relatórios</button>
      <div className="fim"><button>⛑ Suporte</button><button>⚙ Configurações</button><button>← Sair</button></div>
    </div>

    <div className="main">
      <div className="topo"><h1>Personalização e Conteúdo de Tela</h1><div className="user"><span>👤 Carlos Mendes</span><span>🔔</span></div></div>

      <div className="col">
        <h3>1) Upload e Gerenciamento de Vídeos</h3>
        <div className="yt-box">
          <b>▶ Adicionar vídeo do YouTube</b><small>Cole o link, título e preço. Aceita link normal, Shorts e youtu.be</small>
          <div className="field"><label>🔗 Link do YouTube:</label><input value={ytLink} onChange={e=>setYtLink(e.target.value)} placeholder="https://www.youtube.com/watch?v=... ou https://youtu.be/..." /></div>
          {ytId(ytLink) && <div style={{display:'flex',gap:10,alignItems:'center',marginBottom:10}}><img src={`https://i.ytimg.com/vi/${ytId(ytLink)}/mqdefault.jpg`} style={{width:110,height:62,borderRadius:6,objectFit:'cover'}} /><small style={{color:'#7cc4ff'}}>✅ Vídeo encontrado! Prévia acima.</small></div>}
          <div className="field"><label>Título do vídeo:</label><input value={ytTitulo} onChange={e=>setYtTitulo(e.target.value)} placeholder="Ex: iPhone 14 Pro - Oferta" /></div>
          <div className="row2">
            <div className="field"><label>Preço antigo:</label><input value={ytPrecoAntigo} onChange={e=>setYtPrecoAntigo(e.target.value)} placeholder="R$ 3.499" /></div>
            <div className="field"><label>Preço novo:</label><input value={ytPrecoNovo} onChange={e=>setYtPrecoNovo(e.target.value)} placeholder="R$ 1.999" /></div>
          </div>
          <button className="btn-yt" onClick={addYoutube}>▶ ADICIONAR VÍDEO DO YOUTUBE</button>
        </div>

        <button className="btn-up" onClick={async()=>{ const url = prompt('Cole o link do vídeo MP4'); if(url){ await supabase.from('videos').insert([{titulo:'NOVO VÍDEO', video_url:url, ativo:true, ordem: videos.length}]); carregar() } }}>+ Upload de Vídeo (MP4)</button>
        {videos.map(v=>(
          <div key={v.id} className="vitem">
            {thumb(v.video_url) ? <img src={thumb(v.video_url)} /> : <div className="vthumb">▶</div>}
            <div className="info"><b>{v.titulo||'Sem título'}</b><small>{v.preco_novo||'Sem preço'} • {v.video_url?.includes('youtube')||v.video_url?.includes('youtu.be') ? 'YouTube' : 'MP4'} • {v.ativo?'Ativo':'Pausado'}</small>
              <input value={v.titulo||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, titulo:e.target.value}:x))} placeholder="Título" style={{width:'100%',marginTop:6,padding:8,background:'#000',color:'#fff',border:'1px solid #333',borderRadius:6}} />
              <input value={v.video_url||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, video_url:e.target.value}:x))} placeholder="Link YouTube ou MP4" style={{width:'100%',marginTop:4,padding:8,background:'#000',color:'#fff',border:'1px solid #333',borderRadius:6}} />
              <div style={{display:'flex',gap:6,marginTop:4}}><input value={v.preco_antigo||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, preco_antigo:e.target.value}:x))} placeholder="Antigo" style={{flex:1,padding:7,background:'#000',color:'#fff',border:'1px solid #333',borderRadius:6}} /><input value={v.preco_novo||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, preco_novo:e.target.value}:x))} placeholder="Novo" style={{flex:1,padding:7,background:'#000',color:'#fff',border:'1px solid #333',borderRadius:6}} /></div>
            </div>
            <div className="acoes"><span onClick={async()=>{ await supabase.from('videos').update(v).eq('id', v.id); setMsg('✅ Vídeo salvo!') }}>✎ Editar</span><span onClick={async()=>{ if(confirm('Deletar?')){ await supabase.from('videos').delete().eq('id', v.id); carregar() } }}>🗑</span></div>
          </div>
        ))}
        <div className="drop">Arraste e Solte Vídeos Aqui ou Clique</div>

        {/* NOVO 1 - TIRAR BARRA AZUL */}
        <h3>🟦 Barra Lateral Azul da TV</h3>
        <div className="toggle-box">
          <div><b>{cfg.mostrar_painel_esquerdo ? 'Barra lateral azul: LIGADA' : 'Barra lateral azul: DESLIGADA - Vídeo em tela cheia'}</b><small>{cfg.mostrar_painel_esquerdo ? 'Aparece o título e preço do lado esquerdo' : 'Some tudo, vídeo ocupa a tela toda'}</small></div>
          <button className={`switch ${cfg.mostrar_painel_esquerdo ? 'on' : ''}`} onClick={()=>setCfg({...cfg, mostrar_painel_esquerdo: !cfg.mostrar_painel_esquerdo})}><span className="bola"></span></button>
        </div>
        {cfg.mostrar_painel_esquerdo && <div className="row2">
          <div className="field"><label>Cor da barra lateral</label><input type="color" value={cfg.cor_painel_esquerdo||'#0A1E3C'} onChange={e=>setCfg({...cfg, cor_painel_esquerdo:e.target.value})} style={{height:42}} /></div>
          <div className="field"><label>Cor do título / preço</label><input type="color" value={cfg.cor_titulo||'#FFC98A'} onChange={e=>setCfg({...cfg, cor_titulo:e.target.value, cor_preco:e.target.value})} style={{height:42}} /></div>
        </div>}

        <h3>2) Letreiro de Promoção (Ticker)</h3>
        <div className="field"><input value={cfg.ticker_texto||''} onChange={e=>setCfg({...cfg, ticker_texto:e.target.value})} /></div>
        <div className="row2">
          <div className="field"><label>Velocidade do Letreiro</label><input type="range" min="5" max="40" className="slider" value={cfg.velocidade_letreiro||18} onChange={e=>setCfg({...cfg, velocidade_letreiro:Number(e.target.value)})} /><div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'#999'}}><span>Lenta</span><span>Rápida</span></div></div>
          <div className="field"><label>Direção</label><div className="dir"><button className={direcao==='esq-dir'?'ativo':''} onClick={()=>setDirecao('esq-dir')}>Esquerda → Direita</button><button className={direcao==='dir-esq'?'ativo':''} onClick={()=>setDirecao('dir-esq')}>Direita ← Esquerda</button></div></div>
        </div>

        {/* NOVO 2 - COR DA LETRA DO LETREIRO BEM NA CARA */}
        <div className="letreiro-cores">
          <b>🎨 Cor da LETRA do Letreiro</b><small>Muda só a cor da letra que passa embaixo. O fundo muda separado.</small>
          <div className="cor-row">
            <div className="mini"><label style={{fontSize:12,color:'#ccc'}}>Cor da LETRA:</label><input type="color" value={cfg.cor_letreiro_texto||'#0A1E3C'} onChange={e=>setCfg({...cfg, cor_letreiro_texto:e.target.value})} /></div>
            <div className="mini"><label style={{fontSize:12,color:'#ccc'}}>Cor do FUNDO:</label><input type="color" value={cfg.cor_letreiro_fundo||'#FFC98A'} onChange={e=>setCfg({...cfg, cor_letreiro_fundo:e.target.value, cor_topo_fundo:e.target.value})} /></div>
          </div>
          <div className="cor-presets">
            {['#0A1E3C','#FFFFFF','#000000','#FF0000','#FFC98A','#25D366','#FFD700','#00C2FF'].map(c=>(
              <button key={c} style={{background:c}} onClick={()=>setCfg({...cfg, cor_letreiro_texto:c})} title={c}></button>
            ))}
            <span style={{fontSize:12,color:'#aaa',alignSelf:'center',marginLeft:4}}>Letra atual: {cfg.cor_letreiro_texto}</span>
          </div>
          <div style={{marginTop:10,padding:10,borderRadius:6,background: cfg.cor_letreiro_fundo||'#FFC98A', color: cfg.cor_letreiro_texto||'#0A1E3C', fontWeight:800, fontSize:13, whiteSpace:'nowrap', overflow:'hidden'}}>Prévia: {cfg.ticker_texto || 'TROCA DE TELA R$ 99 - APPLE - SAMSUNG'}</div>
        </div>

        <h3>3) QR Code e Redes Sociais</h3>
        <div className="row2">
          <div className="field"><label>Link para QR Code</label><div className="qr-row"><input value={cfg.instagram_url||''} onChange={e=>setCfg({...cfg, instagram_url:e.target.value})} placeholder="https://site.com/promo" /><button className="btn-qr" onClick={()=>setMsg('✅ QR Code gerado!')}>Gerar QR Code</button></div></div>
          <div className="field"><label>Selecionar Ícones</label><select value={cfg.qr_tipo||'whatsapp'} onChange={e=>setCfg({...cfg, qr_tipo:e.target.value})}><option value="whatsapp">💬 📸</option><option value="instagram">📸 Instagram</option><option value="whatsapp">💬 WhatsApp</option></select></div>
        </div>
        <div className="row2">
          <div className="field"><label>WhatsApp</label><input value={cfg.whatsapp_loja||''} onChange={e=>setCfg({...cfg, whatsapp_loja:e.target.value})} /></div>
          <div className="field"><label>Instagram @</label><input value={cfg.instagram_nome||''} onChange={e=>setCfg({...cfg, instagram_nome:e.target.value})} /></div>
        </div>
        <label className="check"><input type="checkbox" defaultChecked /> Exibir Ícones de Redes Sociais no Rodapé.</label>

        <div className="row2">
          <div><h3>4) Cores do Layout</h3><div className="field"><label>Esquema de Cores</label><div style={{display:'flex',gap:8,marginBottom:10}}><input type="color" value={cfg.cor_painel_esquerdo||'#0A1E3C'} onChange={e=>setCfg({...cfg, cor_painel_esquerdo:e.target.value})} style={{flex:1,height:36,padding:2}} /><input type="color" value={cfg.cor_letreiro_fundo||'#FFC98A'} onChange={e=>setCfg({...cfg, cor_letreiro_fundo:e.target.value, cor_topo_fundo:e.target.value})} style={{flex:1,height:36,padding:2}} /></div>
            <div className="cores-grid">{esquemas.map((s,i)=>(<div key={i} className="paleta" onClick={()=>aplicarEsquema(s)}><div className="faixa"><div style={{background:s.cores[0]}}></div><div style={{background:s.cores[1]}}></div></div>{s.nome}<div className="faixa2"><div style={{background:s.cores[0]}}></div><div style={{background:'#fff'}}></div><div style={{background:s.cores[1]}}></div></div></div>))}</div>
          </div></div>
          <div><h3>5) Edição de Texto</h3>
            <div className="field"><label>Texto do Cabeçalho:</label><input value={cfg.topo_texto||''} onChange={e=>setCfg({...cfg, topo_texto:e.target.value})} /></div>
            <div className="field"><label>Texto de Promoção:</label><input value={cfg.propaganda_titulo||''} onChange={e=>setCfg({...cfg, propaganda_titulo:e.target.value})} /></div>
            <div className="field"><label>Texto de Rodapé:</label><input value={cfg.instagram_nome||''} onChange={e=>setCfg({...cfg, instagram_nome:e.target.value})} /></div>
            <div className="field"><label>Tamanho Título</label><input type="number" value={cfg.tamanho_titulo||68} onChange={e=>setCfg({...cfg, tamanho_titulo:Number(e.target.value)})} /></div>
            <div className="field"><label>Tamanho Preço</label><input type="number" value={cfg.tamanho_preco||84} onChange={e=>setCfg({...cfg, tamanho_preco:Number(e.target.value)})} /></div>
          </div>
        </div>
      </div>

      <div className="preview">
        <h3>Pré-visualização em tempo real</h3>
        <div className="outdoor">
          <img src="https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=800&q=80" alt="Outdoor" />
          <div className="outdoor-overlay">
            <div className="od-topo" style={{background: cfg.cor_topo_fundo||'#FFC98A', color: cfg.cor_topo_texto||'#0A1E3C'}}>{cfg.topo_texto || 'ConnectMedia Digital Billboard'}</div>
            <div className="od-meio">
              {cfg.mostrar_painel_esquerdo ? <div className="od-esq" style={{background: cfg.cor_painel_esquerdo||'#0A1E3C', padding:10, borderRadius:6}}><b style={{color: cfg.cor_titulo||'#FFC98A'}}>{cfg.propaganda_titulo || 'GRANDES OFERTAS DE VERÃO'}</b><div className="od-preco" style={{color: cfg.cor_preco||'#FFC98A'}}>{videos[0]?.preco_novo || ''}</div></div> : <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',fontWeight:800}}>VÍDEO EM TELA CHEIA - SEM BARRA AZUL</div>}
            </div>
            <div className="od-qr"><img src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(cfg.instagram_url||'https://wa.me/31982517147')}`} alt="QR" /><div style={{fontSize:10}}>💬 📸</div></div>
            <div className="od-faixa" style={{background: cfg.cor_letreiro_fundo||'#FFC98A', color: cfg.cor_letreiro_texto||'#0A1E3C'}}>{cfg.ticker_texto}</div>
            <div className="od-rodape" style={{background: cfg.cor_rodape_fundo||'#0A1E3C', color: cfg.cor_rodape_texto||'#fff'}}>Siga-nos: {cfg.instagram_nome} | Acesse nosso site!</div>
          </div>
        </div>
        <p style={{fontSize:12,color:'#aaa'}}>Mudou aqui, já muda na prévia. Salvou, muda na TV.</p>
      </div>

      <div className="bottom-bar"><button className="btn-salvar" onClick={salvar}>{salvando ? 'Salvando...' : 'Salvar Alterações'}</button><a href="/outdoor" target="_blank"><button className="btn-prev">Pré-visualização</button></a></div>
    </div>
  </div>)
}
