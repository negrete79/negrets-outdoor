'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const FONTES = [
  { nome: '🔥 Anton - Forte Loja', valor: 'Anton' },
  { nome: '💥 Bebas Neue - Promoção', valor: 'Bebas Neue' },
  { nome: '💣 Archivo Black - Impacto', valor: 'Archivo Black' },
  { nome: '🎯 Alfa Slab One - Retrô Forte', valor: 'Alfa Slab One' },
  { nome: '🍭 Luckiest Guy - Divertido', valor: 'Luckiest Guy' },
  { nome: '🧸 Titan One - Gordinha', valor: 'Titan One' },
  { nome: '🎨 Fredoka - Moderna Redonda', valor: 'Fredoka' },
  { nome: '⚡ Lilita One - Pop', valor: 'Lilita One' },
  { nome: '💎 Righteous - Estilosa', valor: 'Righteous' },
  { nome: '🚀 Russo One - Tech', valor: 'Russo One' },
  { nome: '🎬 Bangers - Quadrinhos', valor: 'Bangers' },
  { nome: '👑 Oswald - Elegante', valor: 'Oswald' },
  { nome: '✨ Montserrat - Moderna', valor: 'Montserrat' },
  { nome: '🟢 Poppins - Redonda', valor: 'Poppins' },
  { nome: '🧼 Inter - Limpa', valor: 'Inter' },
  { nome: '📺 Roboto Condensed - TV', valor: 'Roboto Condensed' },
  { nome: '🖤 Barlow Condensed - Jornal', valor: 'Barlow Condensed' },
  { nome: '⭐ Archivo - Profissional', valor: 'Archivo' },
]

export default function Painel() {
  const [logado, setLogado] = useState(false)
  const [senha, setSenha] = useState('')
  const [videos, setVideos] = useState([])
  const [cfg, setCfg] = useState({
    topo_texto: "NEGRET'S ASSISTÊNCIA CELL",
    ticker_texto: 'TROCA DE TELA R$ 99 - Apple - Samsung - Motorola',
    propaganda_titulo: 'GRANDES OFERTAS',
    propaganda_subtitulo: "Só hoje na Negret's",
    whatsapp_loja: '31982517147',
    fonte_topo: 'Anton',
    fonte_titulo: 'Anton',
    fonte_letreiro: 'Inter',
    fonte_preco: 'Anton',
    tamanho_topo: 28,
    tamanho_titulo: 68,
    tamanho_letreiro: 20,
    tamanho_preco: 84,
    cor_topo_fundo: '#FFD700',
    cor_topo_texto: '#000000',
    cor_titulo: '#FFFFFF',
    cor_preco: '#FFD700',
    cor_preco_antigo: '#E5E5E5',
    cor_letreiro_fundo: '#000000',
    cor_letreiro_texto: '#FFFFFF',
    cor_barra_progresso: '#FFD700',
    velocidade_letreiro: 18,
  })
  const [form, setForm] = useState({ titulo: '', video_url: '', preco_antigo: '', preco_novo: '', whatsapp: '31982517147' })
  const [editId, setEditId] = useState(null)
  const [msg, setMsg] = useState('')
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    if (localStorage.getItem('negrets_logado') === 'true') setLogado(true)
    setCarregando(false)
  }, [])

  useEffect(() => { if (logado) { carregarVideos(); carregarCfg() } }, [logado])

  async function carregarVideos() {
    const { data } = await supabase.from('videos').select('*').order('id', { ascending: false })
    if (data) setVideos(data)
  }
  async function carregarCfg() {
    const { data } = await supabase.from('config').select('*').eq('id', 1).single()
    if (data) setCfg(prev => ({ ...prev, ...data }))
  }

  function login() {
    if (senha === 'negrets123') {
      localStorage.setItem('negrets_logado', 'true')
      setLogado(true)
    } else alert('Senha incorreta! É negrets123')
  }

  async function salvarVideo() {
    if (!form.titulo || !form.video_url) return alert('Preencha título e link do vídeo')
    const dados = {
      titulo: form.titulo,
      video_url: form.video_url,
      preco_antigo: form.preco_antigo,
      preco_novo: form.preco_novo,
      whatsapp: form.whatsapp.replace(/\D/g, ''),
      ativo: true,
    }
    let error
    if (editId) {
      const r = await supabase.from('videos').update(dados).eq('id', editId)
      error = r.error
    } else {
      const r = await supabase.from('videos').insert([dados])
      error = r.error
    }
    if (error) return alert('ERRO: ' + error.message)
    setMsg('✅ Vídeo salvo! TV atualiza em 7s')
    setForm({ titulo: '', video_url: '', preco_antigo: '', preco_novo: '', whatsapp: '31982517147' })
    setEditId(null)
    carregarVideos()
    setTimeout(() => setMsg(''), 3000)
  }

  async function salvarCfg() {
    const dados = {
      id: 1,
      topo_texto: cfg.topo_texto,
      ticker_texto: cfg.ticker_texto,
      propaganda_titulo: cfg.propaganda_titulo,
      propaganda_subtitulo: cfg.propaganda_subtitulo,
      whatsapp_loja: (cfg.whatsapp_loja || '').replace(/\D/g, ''),
      fonte_topo: cfg.fonte_topo,
      fonte_titulo: cfg.fonte_titulo,
      fonte_letreiro: cfg.fonte_letreiro,
      fonte_preco: cfg.fonte_preco,
      tamanho_topo: cfg.tamanho_topo,
      tamanho_titulo: cfg.tamanho_titulo,
      tamanho_letreiro: cfg.tamanho_letreiro,
      tamanho_preco: cfg.tamanho_preco,
      cor_topo_fundo: cfg.cor_topo_fundo,
      cor_topo_texto: cfg.cor_topo_texto,
      cor_titulo: cfg.cor_titulo,
      cor_preco: cfg.cor_preco,
      cor_preco_antigo: cfg.cor_preco_antigo,
      cor_letreiro_fundo: cfg.cor_letreiro_fundo,
      cor_letreiro_texto: cfg.cor_letreiro_texto,
      cor_barra_progresso: cfg.cor_barra_progresso,
      velocidade_letreiro: cfg.velocidade_letreiro || 18,
    }
    const { error } = await supabase.from('config').upsert(dados, { onConflict: 'id' })
    if (error) return alert('ERRO AO SALVAR: ' + error.message + '\nRoda o SQL do Passo 1 no Supabase!')
    setMsg('✅ Salvo! Textos, cores, fontes e velocidade gravados. TV atualiza em 7s')
    setTimeout(() => setMsg(''), 3000)
  }

  async function excluir(id) {
    if (!confirm('Excluir esse vídeo?')) return
    await supabase.from('videos').delete().eq('id', id)
    carregarVideos()
  }

  async function toggle(v) {
    await supabase.from('videos').update({ ativo: !v.ativo }).eq('id', v.id)
    carregarVideos()
  }

  function editar(v) {
    setEditId(v.id)
    setForm({ titulo: v.titulo || '', video_url: v.video_url || '', preco_antigo: v.preco_antigo || '', preco_novo: v.preco_novo || '', whatsapp: v.whatsapp || '31982517147' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Anton&family=Archivo+Black&family=Archivo:wght@700;800;900&family=Alfa+Slab+One&family=Bangers&family=Barlow+Condensed:wght@700;800&family=Bebas+Neue&family=Fredoka:wght@600;700&family=Inter:wght@400;700;800;900&family=Lilita+One&family=Luckiest+Guy&family=Montserrat:wght@700;800;900&family=Oswald:wght@600;700&family=Poppins:wght@700;800;900&family=Righteous&family=Roboto+Condensed:wght@700&family=Russo+One&family=Titan+One&display=swap');
    *{box-sizing:border-box} body{margin:0;font-family:Inter,Arial,sans-serif;background:#f3f4f6}
    .wrap{max-width:620px;margin:0 auto;padding:16px}
    .card{background:#fff;border-radius:16px;padding:16px;margin-bottom:14px;box-shadow:0 2px 8px rgba(0,0,0,.05)}
    .card h2{margin:0 0 6px;font-size:17px}
    .card h3{font-size:14px;margin:18px 0 6px;padding-top:14px;border-top:1px solid #eee}
    .card h3:first-of-type{border-top:0;padding-top:0}
    .input{width:100%;padding:12px;border:1px solid #ddd;border-radius:12px;margin-top:6px;font-size:15px;background:#fff}
    select.input{appearance:auto}
    input[type=range]{width:100%;accent-color:#FFD700}
    .btn{width:100%;padding:14px;border:0;border-radius:12px;font-weight:900;font-size:15px;cursor:pointer;margin-top:10px}
    .btn-gold{background:#FFD700;color:#000} .btn-black{background:#111;color:#FFD700} .btn-green{background:#22c55e;color:#fff}
    .btn-small{width:auto;padding:8px 12px;font-size:12px;margin:4px 4px 0 0}
    .row{display:flex;gap:8px} .row>*{flex:1}
    .msg{background:#dcfce7;color:#166534;padding:12px;border-radius:12px;text-align:center;font-weight:700;margin-bottom:12px}
    .vrow{background:#f9fafb;border:1px solid #eee;border-radius:12px;padding:10px;margin-top:8px}
    .vrow b{font-size:14px} .vrow small{color:#888}
    .login{max-width:380px;margin:60px auto;background:#fff;border-radius:24px;padding:28px;text-align:center}
    .previa{border-radius:12px;overflow:hidden;border:1px solid #ddd;margin-top:10px}
    .previa-topo{text-align:center;padding:10px;font-weight:900}
    .previa-meio{padding:16px;background:#222}
    .previa-letreiro{padding:8px 12px;font-weight:700;white-space:nowrap;overflow:hidden}
    label{font-size:12px;color:#666}
  `

  if (carregando) return <div style={{ padding: 40, textAlign: 'center' }}>Carregando...</div>

  if (!logado) return (<><style>{css}</style>
    <div className="login">
      <div style={{ width: 70, height: 70, background: '#FFD700', borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 900, margin: '0 auto' }}>N</div>
      <h1>NEGRET'S <span style={{ color: '#EAB308' }}>PAINEL</span></h1>
      <p style={{ color: '#888' }}>Controle da TV da loja</p>
      <input className="input" type="password" placeholder="Senha" value={senha} onChange={e => setSenha(e.target.value)} onKeyDown={e => e.key === 'Enter' && login()} />
      <button className="btn btn-black" onClick={login}>ENTRAR NO PAINEL →</button>
      <p style={{ fontSize: 12, color: '#aaa' }}>Senha: negrets123</p>
      <a href="/outdoor" style={{ display: 'block', marginTop: 10, color: '#111', fontWeight: 700 }}>Ver TV ↗</a>
    </div>
  </>)

  return (<><style>{css}</style>
    <div className="wrap">
      {msg && <div className="msg">{msg}</div>}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontSize: 20, margin: 0 }}>NEGRET'S PAINEL</h1>
        <button onClick={() => { localStorage.removeItem('negrets_logado'); setLogado(false) }} style={{ border: 0, background: '#eee', padding: '8px 12px', borderRadius: 10, fontWeight: 700 }}>Sair</button>
      </div>
      <p style={{ color: '#666', fontSize: 13 }}>TV atualiza sozinha em 7 segundos após salvar.</p>

      <div className="card">
        <h2>🎬 {editId ? 'Editando vídeo' : 'Novo Vídeo'}</h2>
        <input className="input" placeholder="Título - Ex: Galaxy Z Fold8" value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value })} />
        <input className="input" placeholder="Link do vídeo - YouTube / MP4 / Drive" value={form.video_url} onChange={e => setForm({ ...form, video_url: e.target.value })} />
        <div className="row">
          <input className="input" placeholder="De: R$ 4.999" value={form.preco_antigo} onChange={e => setForm({ ...form, preco_antigo: e.target.value })} />
          <input className="input" placeholder="Por: R$ 1.849" value={form.preco_novo} onChange={e => setForm({ ...form, preco_novo: e.target.value })} />
        </div>
        <input className="input" placeholder="WhatsApp desse vídeo - 31982517147" value={form.whatsapp} onChange={e => setForm({ ...form, whatsapp: e.target.value })} inputMode="numeric" />
        <button className="btn btn-gold" onClick={salvarVideo}>{editId ? '✅ Salvar Alteração' : '🚀 Publicar na TV'}</button>
        {editId && <button className="btn" style={{ background: '#eee' }} onClick={() => { setEditId(null); setForm({ titulo: '', video_url: '', preco_antigo: '', preco_novo: '', whatsapp: '31982517147' }) }}>Cancelar edição</button>}
      </div>

      <div className="card">
        <h2>📺 Textos, Cores e Fontes - GERAL</h2>
        <p style={{ fontSize: 12, color: '#666', margin: '0 0 10px' }}>Vale para TODOS os vídeos da TV.</p>

        <h3>1. Texto do topo</h3>
        <input className="input" style={{ marginTop: 0 }} value={cfg.topo_texto || ''} onChange={e => setCfg({ ...cfg, topo_texto: e.target.value })} />
        <div className="row">
          <div><label>Fonte do topo</label>
            <select className="input" value={cfg.fonte_topo || 'Anton'} onChange={e => setCfg({ ...cfg, fonte_topo: e.target.value })}>
              {FONTES.map(f => <option key={f.valor} value={f.valor}>{f.nome}</option>)}
            </select>
          </div>
          <div><label>Tamanho: {cfg.tamanho_topo || 28}px</label>
            <input type="range" min="14" max="48" value={cfg.tamanho_topo || 28} onChange={e => setCfg({ ...cfg, tamanho_topo: Number(e.target.value) })} />
          </div>
        </div>
        <div className="row">
          <div><label>Cor do fundo do topo</label><input type="color" value={cfg.cor_topo_fundo || '#FFD700'} onChange={e => setCfg({ ...cfg, cor_topo_fundo: e.target.value })} style={{ width: '100%', height: 44, border: '1px solid #ddd', borderRadius: 10 }} /></div>
          <div><label>Cor do texto do topo</label><input type="color" value={cfg.cor_topo_texto || '#000000'} onChange={e => setCfg({ ...cfg, cor_topo_texto: e.target.value })} style={{ width: '100%', height: 44, border: '1px solid #ddd', borderRadius: 10 }} /></div>
        </div>

        <h3>2. Título e Preço do vídeo</h3>
        <div className="row">
          <div><label>Fonte do título</label>
            <select className="input" value={cfg.fonte_titulo || 'Anton'} onChange={e => setCfg({ ...cfg, fonte_titulo: e.target.value })}>
              {FONTES.map(f => <option key={f.valor} value={f.valor}>{f.nome}</option>)}
            </select>
          </div>
          <div><label>Tamanho título: {cfg.tamanho_titulo || 68}px</label>
            <input type="range" min="30" max="110" value={cfg.tamanho_titulo || 68} onChange={e => setCfg({ ...cfg, tamanho_titulo: Number(e.target.value) })} />
          </div>
        </div>
        <div className="row">
          <div><label>Fonte do preço</label>
            <select className="input" value={cfg.fonte_preco || 'Anton'} onChange={e => setCfg({ ...cfg, fonte_preco: e.target.value })}>
              {FONTES.map(f => <option key={f.valor} value={f.valor}>{f.nome}</option>)}
            </select>
          </div>
          <div><label>Tamanho preço: {cfg.tamanho_preco || 84}px</label>
            <input type="range" min="40" max="140" value={cfg.tamanho_preco || 84} onChange={e => setCfg({ ...cfg, tamanho_preco: Number(e.target.value) })} />
          </div>
        </div>
        <div className="row">
          <div><label>Cor do título</label><input type="color" value={cfg.cor_titulo || '#FFFFFF'} onChange={e => setCfg({ ...cfg, cor_titulo: e.target.value })} style={{ width: '100%', height: 44, border: '1px solid #ddd', borderRadius: 10 }} /></div>
          <div><label>Cor do preço</label><input type="color" value={cfg.cor_preco || '#FFD700'} onChange={e => setCfg({ ...cfg, cor_preco: e.target.value })} style={{ width: '100%', height: 44, border: '1px solid #ddd', borderRadius: 10 }} /></div>
          <div><label>Cor preço antigo</label><input type="color" value={cfg.cor_preco_antigo || '#E5E5E5'} onChange={e => setCfg({ ...cfg, cor_preco_antigo: e.target.value })} style={{ width: '100%', height: 44, border: '1px solid #ddd', borderRadius: 10 }} /></div>
        </div>

        <h3>3. Letreiro que passa embaixo</h3>
        <input className="input" style={{ marginTop: 0 }} value={cfg.ticker_texto || ''} onChange={e => setCfg({ ...cfg, ticker_texto: e.target.value })} />
        <div className="row">
          <div><label>Fonte do letreiro</label>
            <select className="input" value={cfg.fonte_letreiro || 'Inter'} onChange={e => setCfg({ ...cfg, fonte_letreiro: e.target.value })}>
              {FONTES.map(f => <option key={f.valor} value={f.valor}>{f.nome}</option>)}
            </select>
          </div>
          <div><label>Tamanho: {cfg.tamanho_letreiro || 20}px</label>
            <input type="range" min="12" max="36" value={cfg.tamanho_letreiro || 20} onChange={e => setCfg({ ...cfg, tamanho_letreiro: Number(e.target.value) })} />
          </div>
        </div>
        <div style={{ marginTop: 10 }}>
          <label>Velocidade do letreiro: {cfg.velocidade_letreiro || 18}s - {(cfg.velocidade_letreiro || 18) <= 10 ? '⚡ Muito rápido' : (cfg.velocidade_letreiro || 18) <= 18 ? '▶ Normal' : (cfg.velocidade_letreiro || 18) <= 30 ? '🐢 Devagar' : '🐌 Bem devagar'}</label>
          <input type="range" min="6" max="60" value={cfg.velocidade_letreiro || 18} onChange={e => setCfg({ ...cfg, velocidade_letreiro: Number(e.target.value) })} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#888' }}><span>⚡ Rápido 6s</span><span>Normal 18s</span><span>Devagar 60s</span></div>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <div><label>Cor do letreiro</label><input type="color" value={cfg.cor_letreiro_texto || '#FFFFFF'} onChange={e => setCfg({ ...cfg, cor_letreiro_texto: e.target.value })} style={{ width: '100%', height: 44, border: '1px solid #ddd', borderRadius: 10 }} /></div>
          <div><label>Fundo do letreiro</label><input type="color" value={cfg.cor_letreiro_fundo || '#000000'} onChange={e => setCfg({ ...cfg, cor_letreiro_fundo: e.target.value })} style={{ width: '100%', height: 44, border: '1px solid #ddd', borderRadius: 10 }} /></div>
          <div><label>Barra de progresso</label><input type="color" value={cfg.cor_barra_progresso || '#FFD700'} onChange={e => setCfg({ ...cfg, cor_barra_progresso: e.target.value })} style={{ width: '100%', height: 44, border: '1px solid #ddd', borderRadius: 10 }} /></div>
        </div>

        <h3>4. Propaganda e WhatsApp</h3>
        <label>Título da propaganda</label>
        <input className="input" style={{ marginTop: 4 }} value={cfg.propaganda_titulo || ''} onChange={e => setCfg({ ...cfg, propaganda_titulo: e.target.value })} />
        <label style={{ display: 'block', marginTop: 10 }}>Subtítulo da propaganda</label>
        <input className="input" style={{ marginTop: 4 }} value={cfg.propaganda_subtitulo || ''} onChange={e => setCfg({ ...cfg, propaganda_subtitulo: e.target.value })} />
        <label style={{ display: 'block', marginTop: 10 }}>WhatsApp da loja</label>
        <input className="input" style={{ marginTop: 4 }} value={cfg.whatsapp_loja || ''} onChange={e => setCfg({ ...cfg, whatsapp_loja: e.target.value })} inputMode="numeric" />

        <div className="previa">
          <div className="previa-topo" style={{ background: cfg.cor_topo_fundo, color: cfg.cor_topo_texto, fontFamily: cfg.fonte_topo, fontSize: Math.min(24, (cfg.tamanho_topo || 28) * 0.6) }}>{cfg.topo_texto}</div>
          <div className="previa-meio">
            <div style={{ color: cfg.cor_titulo, fontFamily: cfg.fonte_titulo, fontSize: Math.min(32, (cfg.tamanho_titulo || 68) * 0.45), fontWeight: 900, lineHeight: 1 }}>GALAXY Z FOLD8</div>
            <div style={{ color: cfg.cor_preco, fontFamily: cfg.fonte_preco, fontSize: Math.min(36, (cfg.tamanho_preco || 84) * 0.4), fontWeight: 900 }}>R$ 5.390</div>
          </div>
          <div className="previa-letreiro" style={{ background: cfg.cor_letreiro_fundo, color: cfg.cor_letreiro_texto, fontFamily: cfg.fonte_letreiro, fontSize: Math.min(16, (cfg.tamanho_letreiro || 20) * 0.7) }}>{cfg.ticker_texto}</div>
          <div style={{ height: 5, background: cfg.cor_barra_progresso, width: '60%' }}></div>
        </div>
        <p style={{ fontSize: 11, color: '#888', textAlign: 'center' }}>👆 Prévia de como vai ficar na TV</p>

        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
          <button type="button" className="btn btn-small" style={{ background: '#FFD700', color: '#000', flex: 1 }} onClick={() => setCfg({ ...cfg, cor_topo_fundo: '#FFD700', cor_topo_texto: '#000000', cor_titulo: '#FFFFFF', cor_preco: '#FFD700', cor_letreiro_fundo: '#000000', cor_letreiro_texto: '#FFFFFF', cor_barra_progresso: '#FFD700' })}>🟡 Amarelo Profissional</button>
          <button type="button" className="btn btn-small" style={{ background: '#FF0000', color: '#fff', flex: 1 }} onClick={() => setCfg({ ...cfg, cor_topo_fundo: '#FF0000', cor_topo_texto: '#FFFFFF', cor_titulo: '#FFFFFF', cor_preco: '#FF0000', cor_letreiro_fundo: '#111111', cor_letreiro_texto: '#FFD700', cor_barra_progresso: '#FF0000' })}>🔴 Vermelho Oferta</button>
          <button type="button" className="btn btn-small" style={{ background: '#111', color: '#fff', flex: 1 }} onClick={() => setCfg({ ...cfg, cor_topo_fundo: '#111111', cor_topo_texto: '#FFD700', cor_titulo: '#FFFFFF', cor_preco: '#FFD700', cor_letreiro_fundo: '#111111', cor_letreiro_texto: '#FFFFFF', cor_barra_progresso: '#FFD700' })}>⚫ Premium Preto</button>
        </div>

        <button className="btn btn-green" onClick={salvarCfg}>💾 Salvar Tudo - GERAL</button>
      </div>

      <div className="card">
        <h2>📋 Vídeos na TV ({videos.length})</h2>
        {videos.length === 0 && <p style={{ color: '#888' }}>Nenhum vídeo. Adiciona um acima.</p>}
        {videos.map(v => (
          <div key={v.id} className="vrow">
            <b>{v.titulo}</b><br /><small>{v.preco_novo} • {v.ativo ? '● Ativo' : '○ Pausado'} • {v.whatsapp}</small>
            <div>
              <button className="btn btn-small btn-black" onClick={() => editar(v)}>✎ Editar</button>
              <button className="btn btn-small" style={{ background: v.ativo ? '#fee2e2' : '#dcfce7' }} onClick={() => toggle(v)}>{v.ativo ? 'Pausar' : 'Ativar'}</button>
              <button className="btn btn-small" style={{ background: '#fee2e2', color: '#b91c1c' }} onClick={() => excluir(v.id)}>🗑 Excluir</button>
            </div>
          </div>
        ))}
      </div>

      <a href="/outdoor" target="_blank" className="btn btn-black" style={{ display: 'block', textAlign: 'center', textDecoration: 'none' }}>📺 Ver na TV ↗</a>
    </div>
  </>)
}
