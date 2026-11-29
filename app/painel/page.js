'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
export default function Admin(){
  const [cfg, setCfg] = useState(null); const [videos, setVideos] = useState([]); const [salvando, setSalvando] = useState(false); const [msg, setMsg] = useState(''); const [mostraRedes, setMostraRedes] = useState(false)
  const carregar = async () => { const [{ data: c }, { data: v }] = await Promise.all([ supabase.from('config').select('*').eq('id',1).single(), supabase.from('videos').select('*').order('ordem',{ascending:true}) ]); if(c) setCfg(c); if(v) setVideos(v) }
  useEffect(()=>{ carregar() },[])
  const salvar = async () => { setSalvando(true); const { error } = await supabase.from('config').update(cfg).eq('id',1); setSalvando(false); setMsg(error ? 'Erro: '+error.message : '✅ Salvo! TV atualiza em 7 segundos.'); setTimeout(()=>setMsg(''),4000) }
  const campo = (k, label, tipo='text') => (<div style={{background:'#fff', padding:12, borderRadius:8, marginBottom:8}}><label style={{fontWeight:700, display:'block', marginBottom:6}}>{label}</label><input type={tipo==='color'?'color':tipo==='number'?'number':'text'} value={cfg[k] ?? ''} onChange={e=>setCfg({...cfg, [k]: tipo==='number' ? Number(e.target.value) : e.target.value})} style={{width:'100%', padding:10, fontSize:16, border:'1px solid #ccc', borderRadius:6, height: tipo==='color' ? 50 : 'auto'}} />{tipo==='color' && <small>{cfg[k]}</small>}</div>)
  const secao = (t) => <h2 style={{background:'#0A1E3C', color:'#fff', padding:10, borderRadius:8, marginTop:24}}>{t}</h2>
  if(!cfg) return <div style={{padding:20}}>Carregando...</div>
  return (
    <div style={{maxWidth:800, margin:'0 auto', padding:16, fontFamily:'sans-serif', background:'#f5f5f5', minHeight:'100vh'}}>
      <h1 style={{textAlign:'center'}}>📺 PAINEL NEGRET'S</h1>
      {msg && <div style={{background:'#d4edda', padding:12, borderRadius:8, textAlign:'center', fontWeight:700, marginBottom:12}}>{msg}</div>}
      <button onClick={()=>setMostraRedes(true)} style={{width:'100%', padding:16, background:'#0A1E3C', color:'#fff', border:0, borderRadius:10, fontWeight:900, fontSize:18}}>📱 ABRIR REDES SOCIAIS (WhatsApp / Instagram / QR)</button>

      {secao('1. TEXTOS')}
      {campo('topo_texto','Texto do Topo')}{campo('ticker_texto','Letreiro')}{campo('propaganda_titulo','Título Propaganda')}{campo('propaganda_subtitulo','Subtítulo Propaganda')}{campo('propaganda_letreiro','Letreiro Propaganda')}

      {secao('2. COR DA LETRA DO LETREIRO - AGORA FUNCIONA')}
      {campo('cor_letreiro_texto','Cor da letra do letreiro','color')}
      {campo('cor_letreiro_fundo','Fundo do letreiro','color')}
      {campo('cor_topo_texto','Cor letra do topo','color')}{campo('cor_topo_fundo','Fundo do topo','color')}
      {campo('cor_titulo','Cor do título','color')}{campo('cor_preco','Cor preço novo','color')}{campo('cor_preco_antigo','Cor preço antigo','color')}
      {campo('cor_painel_esquerdo','Cor painel esquerdo','color')}{campo('cor_rodape_fundo','Fundo rodapé','color')}{campo('cor_rodape_texto','Cor letra rodapé','color')}{campo('cor_barra_progresso','Cor barra progresso','color')}

      {secao('3. LETRAS E TAMANHOS')}
      {campo('fonte_topo','Fonte Topo')}{campo('fonte_titulo','Fonte Título')}{campo('fonte_letreiro','Fonte Letreiro')}{campo('fonte_preco','Fonte Preço')}
      {campo('tamanho_topo','Tamanho Topo','number')}{campo('tamanho_titulo','Tamanho Título','number')}{campo('tamanho_letreiro','Tamanho Letreiro','number')}{campo('tamanho_preco','Tamanho Preço','number')}{campo('velocidade_letreiro','Velocidade Letreiro','number')}

      {secao('4. QR E ÍCONES')}
      {campo('qr_bottom','QR - Altura (38 = na barra azul)','number')}{campo('qr_tamanho','QR - Tamanho','number')}{campo('icones_bottom','Ícones - Altura (92 = na barra pêssego)','number')}

      {secao('5. PROPAGANDA')}
      {campo('propaganda_imagem_url','Imagem Propaganda (link)')}{campo('slider_intervalo','Intervalo Slider','number')}

      <button onClick={salvar} disabled={salvando} style={{width:'100%', padding:16, fontSize:20, fontWeight:900, background:'#25D366', color:'#fff', border:0, borderRadius:10, marginTop:16}}>{salvando ? 'Salvando...' : '💾 SALVAR TUDO'}</button>

      {secao('🎬 VÍDEOS')}
      {videos.map(v=>(
        <div key={v.id} style={{background:'#fff', padding:12, borderRadius:8, marginBottom:10}}>
          <input value={v.titulo||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, titulo:e.target.value}:x))} placeholder="Título" style={{width:'100%', padding:10, marginBottom:6}} />
          <input value={v.video_url||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, video_url:e.target.value}:x))} placeholder="Link do vídeo" style={{width:'100%', padding:10, marginBottom:6}} />
          <div style={{display:'flex', gap:6}}><input value={v.preco_antigo||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, preco_antigo:e.target.value}:x))} placeholder="Preço antigo" style={{flex:1, padding:10}} /><input value={v.preco_novo||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, preco_novo:e.target.value}:x))} placeholder="Preço novo" style={{flex:1, padding:10}} /></div>
          <input value={v.pagamento||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, pagamento:e.target.value}:x))} placeholder="Pagamento" style={{width:'100%', padding:10, marginTop:6}} />
          <input value={v.selo||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, selo:e.target.value}:x))} placeholder="Selo" style={{width:'100%', padding:10, marginTop:6}} />
          <button onClick={async()=>{ await supabase.from('videos').update(v).eq('id', v.id); setMsg('✅ Vídeo salvo!') }} style={{width:'100%', padding:12, background:'#0A1E3C', color:'#fff', border:0, borderRadius:8, fontWeight:700, marginTop:8}}>Salvar vídeo</button>
        </div>
      ))}

      {mostraRedes && (
        <div style={{position:'fixed', inset:0, background:'rgba(0,0,0,.7)', zIndex:99, display:'flex', alignItems:'center', justifyContent:'center', padding:16}} onClick={()=>setMostraRedes(false)}>
          <div style={{background:'#fff', width:'100%', maxWidth:500, borderRadius:16, padding:20, maxHeight:'90vh', overflow:'auto'}} onClick={e=>e.stopPropagation()}>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}><h2 style={{margin:0}}>📱 Redes Sociais</h2><button onClick={()=>setMostraRedes(false)} style={{fontSize:24, border:0, background:'none'}}>✕</button></div>
            <p style={{color:'#666'}}>QR, WhatsApp e Instagram. Salvou, mudou na TV.</p>
            <label style={{fontWeight:700}}>QR leva pra onde?</label>
            <select value={cfg.qr_tipo||'whatsapp'} onChange={e=>setCfg({...cfg, qr_tipo:e.target.value})} style={{width:'100%', padding:12, fontSize:16, borderRadius:8, marginBottom:12}}><option value="whatsapp">WhatsApp</option><option value="instagram">Instagram</option></select>
            <label style={{fontWeight:700}}>WhatsApp da loja</label><input value={cfg.whatsapp_loja||''} onChange={e=>setCfg({...cfg, whatsapp_loja:e.target.value})} style={{width:'100%', padding:12, fontSize:16, borderRadius:8, marginBottom:12}} />
            <label style={{fontWeight:700}}>Mensagem do WhatsApp</label><input value={cfg.whatsapp_mensagem||''} onChange={e=>setCfg({...cfg, whatsapp_mensagem:e.target.value})} style={{width:'100%', padding:12, fontSize:16, borderRadius:8, marginBottom:12}} />
            <label style={{fontWeight:700}}>Instagram @</label><input value={cfg.instagram_nome||''} onChange={e=>setCfg({...cfg, instagram_nome:e.target.value})} style={{width:'100%', padding:12, fontSize:16, borderRadius:8, marginBottom:12}} />
            <label style={{fontWeight:700}}>Link Instagram</label><input value={cfg.instagram_url||''} onChange={e=>setCfg({...cfg, instagram_url:e.target.value})} style={{width:'100%', padding:12, fontSize:16, borderRadius:8, marginBottom:12}} />
            <label style={{fontWeight:700}}>QR - Altura</label><input type="number" value={cfg.qr_bottom ?? 38} onChange={e=>setCfg({...cfg, qr_bottom:Number(e.target.value)})} style={{width:'100%', padding:12, fontSize:16, borderRadius:8, marginBottom:12}} />
            <label style={{fontWeight:700}}>QR - Tamanho</label><input type="number" value={cfg.qr_tamanho ?? 130} onChange={e=>setCfg({...cfg, qr_tamanho:Number(e.target.value)})} style={{width:'100%', padding:12, fontSize:16, borderRadius:8, marginBottom:12}} />
            <label style={{fontWeight:700}}>Ícones - Altura</label><input type="number" value={cfg.icones_bottom ?? 92} onChange={e=>setCfg({...cfg, icones_bottom:Number(e.target.value)})} style={{width:'100%', padding:12, fontSize:16, borderRadius:8, marginBottom:12}} />
            <button onClick={async()=>{ await salvar(); setMostraRedes(false) }} style={{width:'100%', padding:14, background:'#25D366', color:'#fff', border:0, borderRadius:10, fontWeight:900, fontSize:18}}>💾 SALVAR REDES SOCIAIS</button>
          </div>
        </div>
      )}
      <a href="/outdoor" target="_blank" style={{display:'block', textAlign:'center', marginTop:20, fontWeight:700}}>Abrir TV ↗</a>
    </div>
  )
}
