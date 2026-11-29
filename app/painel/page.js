'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const CAMPOS = [
  { secao: 'TEXTOS' },
  { k: 'topo_texto', label: 'Texto do Topo (barra pêssego em cima)' },
  { k: 'ticker_texto', label: 'Letreiro (barra pêssego embaixo)' },
  { k: 'propaganda_titulo', label: 'Título Propaganda' },
  { k: 'propaganda_subtitulo', label: 'Subtítulo Propaganda' },
  { k: 'propaganda_letreiro', label: 'Letreiro Propaganda' },
  { k: 'instagram_nome', label: 'Instagram Nome (@...)' },
  { k: 'instagram_url', label: 'Instagram Link' },
  { k: 'whatsapp_loja', label: 'WhatsApp Loja (só número)' },
  { k: 'whatsapp_mensagem', label: 'Mensagem do WhatsApp' },
  { secao: 'QR CODE E ÍCONES - É AQUI QUE MUDA A POSIÇÃO' },
  { k: 'qr_bottom', label: 'QR - Altura da base (38 = em cima da barra azul, maior = sobe)', tipo: 'number' },
  { k: 'qr_tamanho', label: 'QR - Tamanho (130 = normal, 100 = menor, 160 = maior)', tipo: 'number' },
  { k: 'icones_bottom', label: 'Ícones - Altura da base (92 = em cima da barra pêssego, maior = sobe)', tipo: 'number' },
  { k: 'qr_tipo', label: 'QR leva pra onde? (whatsapp ou instagram)' },
  { secao: 'FONTES - NOME DA LETRA' },
  { k: 'fonte_topo', label: 'Fonte Topo (ex: Anton, Bebas Neue, Poppins)' },
  { k: 'fonte_titulo', label: 'Fonte Título' },
  { k: 'fonte_letreiro', label: 'Fonte Letreiro' },
  { k: 'fonte_preco', label: 'Fonte Preço' },
  { secao: 'TAMANHOS DAS LETRAS' },
  { k: 'tamanho_topo', label: 'Tamanho Topo', tipo: 'number' },
  { k: 'tamanho_titulo', label: 'Tamanho Título', tipo: 'number' },
  { k: 'tamanho_letreiro', label: 'Tamanho Letreiro', tipo: 'number' },
  { k: 'tamanho_preco', label: 'Tamanho Preço', tipo: 'number' },
  { k: 'velocidade_letreiro', label: 'Velocidade Letreiro (menor = mais rápido)', tipo: 'number' },
  { secao: 'CORES' },
  { k: 'cor_topo_fundo', label: 'Cor Fundo Topo', tipo: 'color' },
  { k: 'cor_topo_texto', label: 'Cor Texto Topo', tipo: 'color' },
  { k: 'cor_painel_esquerdo', label: 'Cor Painel Esquerdo (azul)', tipo: 'color' },
  { k: 'cor_titulo', label: 'Cor Título', tipo: 'color' },
  { k: 'cor_preco', label: 'Cor Preço Novo', tipo: 'color' },
  { k: 'cor_preco_antigo', label: 'Cor Preço Antigo', tipo: 'color' },
  { k: 'cor_faixa_oferta_fundo', label: 'Cor Fundo Faixa Oferta (pêssego)', tipo: 'color' },
  { k: 'cor_faixa_oferta_texto', label: 'Cor Texto Faixa Oferta', tipo: 'color' },
  { k: 'cor_rodape_fundo', label: 'Cor Fundo Rodapé (azul)', tipo: 'color' },
  { k: 'cor_rodape_texto', label: 'Cor Texto Rodapé', tipo: 'color' },
  { k: 'cor_barra_progresso', label: 'Cor Barra Progresso', tipo: 'color' },
  { secao: 'PROPAGANDA / SLIDER' },
  { k: 'propaganda_imagem_url', label: 'Imagem Propaganda (link)' },
  { k: 'slider_intervalo', label: 'Intervalo Slider (segundos)', tipo: 'number' },
]

export default function Admin(){
  const [cfg, setCfg] = useState(null)
  const [videos, setVideos] = useState([])
  const [salvando, setSalvando] = useState(false)
  const [msg, setMsg] = useState('')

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
    setSalvando(true); setMsg('')
    const { error } = await supabase.from('config').update(cfg).eq('id',1)
    setSalvando(false)
    setMsg(error ? 'Erro: '+error.message : '✅ Salvo! A TV atualiza em 7 segundos.')
    setTimeout(()=>setMsg(''), 4000)
  }

  const salvarVideo = async (v) => {
    await supabase.from('videos').update(v).eq('id', v.id)
    setMsg('✅ Vídeo salvo!')
    setTimeout(()=>setMsg(''), 3000)
  }

  if(!cfg) return <div style={{padding:20}}>Carregando painel...</div>

  return (
    <div style={{maxWidth:800, margin:'0 auto', padding:16, fontFamily:'sans-serif', background:'#f5f5f5', minHeight:'100vh'}}>
      <h1 style={{textAlign:'center'}}>📺 PAINEL NEGRET'S</h1>
      <p style={{textAlign:'center', background:'#FFC98A', padding:10, borderRadius:8, fontWeight:700}}>Mudou aqui, muda na TV em 7 segundos. Sem precisar de código!</p>
      {msg && <div style={{background:'#d4edda', padding:12, borderRadius:8, textAlign:'center', fontWeight:700, marginBottom:12}}>{msg}</div>}

      {CAMPOS.map((c,i)=>{
        if(c.secao) return <h2 key={i} style={{background:'#0A1E3C', color:'#fff', padding:10, borderRadius:8, marginTop:24}}>{c.secao}</h2>
        return (
          <div key={c.k} style={{background:'#fff', padding:12, borderRadius:8, marginBottom:8}}>
            <label style={{fontWeight:700, display:'block', marginBottom:6}}>{c.label}</label>
            <input
              type={c.tipo==='color' ? 'color' : c.tipo==='number' ? 'number' : 'text'}
              value={cfg[c.k] ?? ''}
              onChange={e=>setCfg({...cfg, [c.k]: c.tipo==='number' ? Number(e.target.value) : e.target.value})}
              style={{width:'100%', padding:10, fontSize:16, border:'1px solid #ccc', borderRadius:6}}
            />
            {c.tipo==='color' && <small>{cfg[c.k]}</small>}
          </div>
        )
      })}

      <div style={{background:'#fff', padding:12, borderRadius:8, marginTop:16}}>
        <label style={{fontWeight:700}}>Mostrar Título? </label>
        <select value={cfg.mostrar_titulo ? 'true' : 'false'} onChange={e=>setCfg({...cfg, mostrar_titulo: e.target.value==='true'})} style={{padding:10, fontSize:16, marginLeft:8}}>
          <option value="true">Sim</option><option value="false">Não</option>
        </select>
        <label style={{fontWeight:700, marginLeft:16}}>Usar Propaganda? </label>
        <select value={cfg.usar_propaganda ? 'true' : 'false'} onChange={e=>setCfg({...cfg, usar_propaganda: e.target.value==='true'})} style={{padding:10, fontSize:16, marginLeft:8}}>
          <option value="true">Sim</option><option value="false">Não</option>
        </select>
      </div>

      <button onClick={salvar} disabled={salvando} style={{width:'100%', padding:16, fontSize:20, fontWeight:900, background:'#25D366', color:'#fff', border:0, borderRadius:10, marginTop:16, cursor:'pointer'}}>
        {salvando ? 'Salvando...' : '💾 SALVAR TUDO'}
      </button>

      <h2 style={{background:'#0A1E3C', color:'#fff', padding:10, borderRadius:8, marginTop:32}}>🎬 VÍDEOS / PRODUTOS</h2>
      {videos.map(v=>(
        <div key={v.id} style={{background:'#fff', padding:12, borderRadius:8, marginBottom:10}}>
          <input value={v.titulo||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, titulo:e.target.value}:x))} placeholder="Título" style={{width:'100%', padding:10, marginBottom:6}} />
          <input value={v.video_url||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, video_url:e.target.value}:x))} placeholder="Link do vídeo" style={{width:'100%', padding:10, marginBottom:6}} />
          <div style={{display:'flex', gap:6}}>
            <input value={v.preco_antigo||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, preco_antigo:e.target.value}:x))} placeholder="Preço antigo" style={{flex:1, padding:10}} />
            <input value={v.preco_novo||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, preco_novo:e.target.value}:x))} placeholder="Preço novo" style={{flex:1, padding:10}} />
          </div>
          <input value={v.pagamento||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, pagamento:e.target.value}:x))} placeholder="Pagamento ex: 10x sem juros" style={{width:'100%', padding:10, marginTop:6}} />
          <input value={v.selo||''} onChange={e=>setVideos(videos.map(x=>x.id===v.id?{...x, selo:e.target.value}:x))} placeholder="Selo ex: OFERTA, NOVO" style={{width:'100%', padding:10, marginTop:6}} />
          <div style={{display:'flex', gap:8, marginTop:8}}>
            <button onClick={()=>salvarVideo(v)} style={{flex:1, padding:12, background:'#0A1E3C', color:'#fff', border:0, borderRadius:8, fontWeight:700}}>Salvar vídeo</button>
            <button onClick={async()=>{ await supabase.from('videos').update({ativo: !v.ativo}).eq('id', v.id); carregar() }} style={{padding:12, background: v.ativo ? '#ff4444' : '#25D366', color:'#fff', border:0, borderRadius:8, fontWeight:700}}>{v.ativo ? 'Desativar' : 'Ativar'}</button>
          </div>
        </div>
      ))}
      <a href="/outdoor" target="_blank" style={{display:'block', textAlign:'center', marginTop:20, fontWeight:700}}>Abrir TV ↗</a>
    </div>
  )
}
