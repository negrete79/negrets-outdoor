'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function Admin(){
  const [cfg, setCfg] = useState(null)
  const [videos, setVideos] = useState([])
  const [salvando, setSalvando] = useState(false)
  const [msg, setMsg] = useState('')
  const [mostraRedes, setMostraRedes] = useState(false)
  const [aba, setAba] = useState('textos')

  const carregar = async () => {
    const [{ data: c }, { data: v }] = await Promise.all([
      supabase.from('config').select('*').eq('id',1).single(),
      supabase.from('videos').select('*').order('ordem',{ascending:true}),
    ])
    if(c) setCfg(c)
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

  if(!cfg) return <div style={{padding:20, textAlign:'center'}}>Carregando...</div>

  const campo = (k, label, tipo='text') => (
    <div className="field">
      <label>{label}</label>
      <input type={tipo==='color'?'color':tipo==='number'?'number':'text'} value={cfg[k] ?? ''} onChange={e=>setCfg({...cfg, [k]: tipo==='number' ? Number(e.target.value) : e.target.value})} />
      {tipo==='color' && <small>{cfg[k]}</small>}
    </div>
  )
  const secao = (t) => <h2 className="secao">{t}</h2>

  const css = `
    *{box-sizing:border-box}
    .wrap{max-width:1000px;margin:0 auto;padding:12px;font-family:sans-serif;background:#f5f5f5;min-height:100vh}
    .topo{position:sticky;top:0;z-index:10;background:#fff;padding:12px;border-radius:12px;box-shadow:0 2px 10px rgba(0,0,0,.08);margin-bottom:12px}
    .topo h1{margin:0 0 10px;font-size:22px;text-align:center}
    .abas{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none}
    .abas::-webkit-scrollbar{display:none}
    .abas button{flex:1;min-width:90px;white-space:nowrap;padding:11px 10px;border:0;border-radius:999px;background:#eee;font-weight:800;font-size:14px;cursor:pointer}
    .abas button.ativo{background:#0A1E3C;color:#fff}
    .msg{background:#d4edda;padding:12px;border-radius:10px;text-align:center;font-weight:700;margin-bottom:12px}
    .btn-redes{width:100%;padding:15px;background:#0A1E3C;color:#fff;border:0;border-radius:12px;font-weight:900;font-size:16px}
    .secao{background:#0A1E3C;color:#fff;padding:12px;border-radius:10px;margin-top:18px;font-size:16px}
    .grid{display:grid;grid-template-columns:1fr;gap:10px}
    .field{background:#fff;padding:12px;border-radius:10px}
    .field label{font-weight:700;display:block;margin-bottom:6px;font-size:14px}
    .field input{width:100%;padding:12px;font-size:16px;border:1px solid #ccc;border-radius:8px}
    .field input[type=color]{height:52px;padding:4px}
    .btn-salvar{width:100%;padding:16px;font-size:18px;font-weight:900;background:#25D366;color:#fff;border:0;border-radius:12px;margin-top:16px;position:sticky;bottom:12px;box-shadow:0 4px 16px rgba(0,0,0,.2)}
    .card-video{background:#fff;padding:12px;border-radius:12px;margin-bottom:10px}
    .card-video input{width:100%;padding:12px;margin-bottom:8px;font-size:16px;border:1px solid #ddd;border-radius:8px}
    .row2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    .row2 input{width:100%}
    .btn-video{width:100%;padding:13px;background:#0A1E3C;color:#fff;border:0;border-radius:8px;font-weight:700;font-size:16px}
    .link-tv{display:block;text-align:center;margin:20px 0;font-weight:800;font-size:16px}
    /* MODAL */
    .overlay{position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:99;display:flex;align-items:flex-end;justify-content:center;padding:0}
    .modal{background:#fff;width:100%;max-width:560px;border-radius:20px 20px 0 0;padding:20px;padding-bottom:calc(20px + env(safe-area-inset-bottom));max-height:92vh;overflow:auto}
    .modal-head{display:flex;justify-content:space-between;align-items:center}
    .modal-head button{font-size:26px;border:0;background:none}
    .modal label{font-weight:700;display:block;margin:12px 0 4px;font-size:14px}
    .modal input,.modal select{width:100%;padding:13px;font-size:16px;border:1px solid #ddd;border-radius:8px}
    .modal .btn{width:100%;padding:14px;background:#25D366;color:#fff;border:0;border-radius:10px;font-weight:900;font-size:17px;margin-top:16px}
    /* TABLET / PC */
    @media (min-width: 640px){
      .wrap{padding:20px}
      .topo h1{font-size:28px}
      .grid{grid-template-columns:1fr 1fr}
      .grid.full{grid-template-columns:1fr}
      .overlay{align-items:center;padding:16px}
      .modal{border-radius:16px;padding:24px;max-height:90vh}
    }
    @media (min-width: 900px){
      .grid{grid-template-columns:1fr 1fr 1fr}
    }
  `

  return (
    <div className="wrap"><style>{css}</style>
      <div className="topo">
        <h1>📺 PAINEL NEGRET'S</h1>
        <div className="abas">
          <button className={aba==='textos'?'ativo':''} onClick={()=>setAba('textos')}>📝 Textos</button>
          <button className={aba==='cores'?'ativo':''} onClick={()=>setAba('cores')}>🎨 Cores</button>
          <button className={aba==='letras'?'ativo':''} onClick={()=>setAba('letras')}>🔤 Letras</button>
          <button className={aba==='qr'?'ativo':''} onClick={()=>setAba('qr')}>📱 QR</button>
          <button className={aba==='videos'?'ativo':''} onClick={()=>setAba('videos')}>🎬 Vídeos</button>
        </div>
      </div>

      {msg && <div className="msg">{msg}</div>}
      <button className="btn-redes" onClick={()=>setMostraRedes(true)}>📱 ABRIR REDES SOCIAIS (WhatsApp / Instagram / QR)</button>

      {aba==='textos' && (<>
        {secao('1. TEXTOS')}
        <div className="grid full">
          {campo('topo_texto','Texto do Topo')}
          {campo('ticker_texto','Letreiro')}
          {campo('propaganda_titulo','Título Propaganda')}
          {campo('propaganda_subtitulo','Subtítulo Propaganda')}
          {campo('propaganda_letreiro','Letreiro Propaganda')}
        </div>
      </>)}

      {aba==='cores' && (<>
        {secao('2. COR DA LETRA DO LETREIRO')}
        <div className="grid">
          {campo('cor_letreiro_texto','Cor da letra do letreiro','color')}
          {campo('cor_letreiro_fundo','Fundo do letreiro','color')}
          {campo('cor_topo_texto','Cor letra do topo','color')}
          {campo('cor_topo_fundo','Fundo do topo','color')}
          {campo('cor_titulo','Cor do título','color')}
          {campo('cor_preco','Cor preço novo','color')}
          {campo('cor_preco_antigo','Cor preço antigo','color')}
          {campo('cor_painel_esquerdo','Cor painel esquerdo','color')}
          {campo('cor_rodape_fundo','Fundo rodapé','color')}
          {campo('cor_rodape_texto','Cor letra rodapé','color')}
          {campo('cor_barra_progresso','Cor barra progresso','color')}
        </div>
      </>)}

      {aba==='letras' && (<>
        {secao('3. LETRAS E TAMANHOS')}
        <div className="grid">
          {campo('fonte_topo','Fonte Topo')}
          {campo('fonte_titulo','Fonte Título')}
          {campo('fonte_letreiro','Fonte Letreiro')}
          {campo('fonte_preco','Fonte Preço')}
          {campo('tamanho_topo','Tamanho Topo','number')}
          {campo('tamanho_titulo','Tamanho Título','number')}
          {campo('tamanho_letreiro','Tamanho Letreiro','number')}
          {campo('tamanho_preco','Tamanho Preço','number')}
          {campo('velocidade_letreiro','Velocidade Letreiro','number')}
        </div>
      </>)}

      {aba==='qr' && (<>
        {secao('4. QR E ÍCONES')}
        <div className="grid">
          {campo('qr_bottom','QR - Altura (38 = na barra azul)','number')}
          {campo('qr_tamanho','QR - Tamanho','number')}
          {campo('icones_bottom','Ícones - Altura (92 = na barra pêssego)','number')}
          {campo('propaganda_imagem_url','Imagem Propaganda (link)')}
          {campo('slider_intervalo','Intervalo Slider','number')}
        </div>
      </>)}

      {aba==='videos' && (<>
        {secao('🎬 VÍDEOS')}
        {videos.map(v=>(
          <div key={v.id} className="card-video">
            <input value={v.titulo||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, titulo:e.target.value}:x))} placeholder="Título" />
            <input value={v.video_url||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, video_url:e.target.value}:x))} placeholder="Link do vídeo" />
            <div className="row2">
              <input value={v.preco_antigo||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, preco_antigo:e.target.value}:x))} placeholder="Preço antigo" />
              <input value={v.preco_novo||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, preco_novo:e.target.value}:x))} placeholder="Preço novo" />
            </div>
            <input value={v.pagamento||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, pagamento:e.target.value}:x))} placeholder="Pagamento" />
            <input value={v.selo||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, selo:e.target.value}:x))} placeholder="Selo" />
            <button className="btn-video" onClick={async()=>{ await supabase.from('videos').update(v).eq('id', v.id); setMsg('✅ Vídeo salvo!') }}>Salvar vídeo</button>
          </div>
        ))}
      </>)}

      <button className="btn-salvar" onClick={salvar} disabled={salvando}>{salvando ? 'Salvando...' : '💾 SALVAR TUDO'}</button>

      {mostraRedes && (
        <div className="overlay" onClick={()=>setMostraRedes(false)}>
          <div className="modal" onClick={e=>e.stopPropagation()}>
            <div className="modal-head"><h2 style={{margin:0}}>📱 Redes Sociais</h2><button onClick={()=>setMostraRedes(false)}>✕</button></div>
            <p style={{color:'#666', margin:'6px 0 0'}}>QR, WhatsApp e Instagram. Salvou, mudou na TV.</p>
            <label>QR leva pra onde?</label>
            <select value={cfg.qr_tipo||'whatsapp'} onChange={e=>setCfg({...cfg, qr_tipo:e.target.value})}><option value="whatsapp">WhatsApp</option><option value="instagram">Instagram</option></select>
            <label>WhatsApp da loja</label><input value={cfg.whatsapp_loja||''} onChange={e=>setCfg({...cfg, whatsapp_loja:e.target.value})} />
            <label>Mensagem do WhatsApp</label><input value={cfg.whatsapp_mensagem||''} onChange={e=>setCfg({...cfg, whatsapp_mensagem:e.target.value})} />
            <label>Instagram @</label><input value={cfg.instagram_nome||''} onChange={e=>setCfg({...cfg, instagram_nome:e.target.value})} />
            <label>Link Instagram</label><input value={cfg.instagram_url||''} onChange={e=>setCfg({...cfg, instagram_url:e.target.value})} />
            <label>QR - Altura</label><input type="number" value={cfg.qr_bottom ?? 38} onChange={e=>setCfg({...cfg, qr_bottom:Number(e.target.value)})} />
            <label>QR - Tamanho</label><input type="number" value={cfg.qr_tamanho ?? 130} onChange={e=>setCfg({...cfg, qr_tamanho:Number(e.target.value)})} />
            <label>Ícones - Altura</label><input type="number" value={cfg.icones_bottom ?? 92} onChange={e=>setCfg({...cfg, icones_bottom:Number(e.target.value)})} />
            <button className="btn" onClick={async()=>{ await salvar(); setMostraRedes(false) }}>💾 SALVAR REDES SOCIAIS</button>
          </div>
        </div>
      )}
      <a className="link-tv" href="/outdoor" target="_blank">Abrir TV ↗</a>
    </div>
  )
}
