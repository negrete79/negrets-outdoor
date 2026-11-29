'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function Painel() {
  const [logado, setLogado] = useState(false)
  const [senha, setSenha] = useState('')
  const [videos, setVideos] = useState([])
  const [cfg, setCfg] = useState({
    topo_texto: "NEGRET'S ASSISTÊNCIA CELL - OFERTAS",
    ticker_texto: 'TROCA DE TELA R$ 99 - Apple - Samsung - Motorola',
    propaganda_titulo: 'GRANDES OFERTAS',
    whatsapp_loja: '31982517147',
    cor_barra: '#FFD700',
    cor_preco: '#FFD700',
  })
  const [form, setForm] = useState({ titulo: '', video_url: '', preco_antigo: '', preco_novo: '', whatsapp: '31982517147', duracao_segundos: 30, usar_tempo_inteiro: true })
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
      duracao_segundos: form.usar_tempo_inteiro ? 0 : (parseInt(form.duracao_segundos) || 30),
      usar_tempo_inteiro: form.usar_tempo_inteiro,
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
    if (error) return alert('ERRO SUPABASE: ' + error.message + '\n\nRode no SQL: ALTER TABLE videos ADD COLUMN IF NOT EXISTS usar_tempo_inteiro BOOLEAN DEFAULT true;')
    setMsg('✅ Salvo! TV atualiza em 7s')
    setForm({ titulo: '', video_url: '', preco_antigo: '', preco_novo: '', whatsapp: '31982517147', duracao_segundos: 30, usar_tempo_inteiro: true })
    setEditId(null)
    carregarVideos()
    setTimeout(() => setMsg(''), 3000)
  }

  async function salvarCfg() {
    const { error } = await supabase.from('config').update({
      topo_texto: cfg.topo_texto,
      ticker_texto: cfg.ticker_texto,
      propaganda_titulo: cfg.propaganda_titulo,
      whatsapp_loja: cfg.whatsapp_loja.replace(/\D/g, ''),
      cor_barra: cfg.cor_barra,
      cor_preco: cfg.cor_preco,
    }).eq('id', 1)
    if (error) return alert('ERRO SUPABASE: ' + error.message)
    setMsg('✅ Config salva! TV atualiza em 7s')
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
    setForm({ titulo: v.titulo || '', video_url: v.video_url || '', preco_antigo: v.preco_antigo || '', preco_novo: v.preco_novo || '', whatsapp: v.whatsapp || '31982517147', duracao_segundos: v.duracao_segundos || 30, usar_tempo_inteiro: v.usar_tempo_inteiro !== false })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function formatarTempo(seg) {
    const s = parseInt(seg) || 0
    if (s === 0) return 'Vídeo inteiro'
    if (s < 60) return s + 's'
    if (s < 3600) {
      const m = Math.floor(s / 60)
      const r = s % 60
      return r === 0 ? m + ' min' : m + 'min ' + r + 's'
    }
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    return h + 'h ' + (m > 0 ? m + 'min' : '')
  }

  const css = `
    *{box-sizing:border-box} body{margin:0;font-family:Arial,sans-serif;background:#f3f4f6}
    .wrap{max-width:600px;margin:0 auto;padding:16px}
    .card{background:#fff;border-radius:16px;padding:16px;margin-bottom:14px;box-shadow:0 2px 8px rgba(0,0,0,.05)}
    .card h2{margin:0 0 10px;font-size:17px}
    .input{width:100%;padding:13px;border:1px solid #ddd;border-radius:12px;margin-top:8px;font-size:15px}
    .btn{width:100%;padding:14px;border:0;border-radius:12px;font-weight:900;font-size:15px;cursor:pointer;margin-top:10px}
    .btn-gold{background:#FFD700;color:#000} .btn-black{background:#111;color:#FFD700} .btn-green{background:#22c55e;color:#fff}
    .btn-small{width:auto;padding:8px 12px;font-size:12px;margin:4px 4px 0 0}
    .row{display:flex;gap:8px} .row>*{flex:1}
    .msg{background:#dcfce7;color:#166534;padding:12px;border-radius:12px;text-align:center;font-weight:700;margin-bottom:12px}
    .vrow{background:#f9fafb;border:1px solid #eee;border-radius:12px;padding:10px;margin-top:8px}
    .vrow b{font-size:14px} .vrow small{color:#888}
    .login{max-width:380px;margin:60px auto;background:#fff;border-radius:24px;padding:28px;text-align:center}
    .tempo-box{background:#fefce8;border:1px solid #fde68a;border-radius:12px;padding:12px;margin-top:10px}
    .tempo-badge{background:#111;color:#FFD700;padding:6px 10px;border-radius:20px;font-size:12px;font-weight:900}
    .opt{flex:1;padding:12px;border:2px solid #ddd;border-radius:12px;text-align:center;cursor:pointer;background:#fff}
    .opt.ativo{border-color:#111;background:#111;color:#FFD700}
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

  const isMp4 = form.video_url?.toLowerCase().includes('.mp4')
  const isYoutube = form.video_url?.includes('youtube.com') || form.video_url?.includes('youtu.be')
  const horas = Math.floor((parseInt(form.duracao_segundos) || 0) / 3600)
  const minutos = Math.floor(((parseInt(form.duracao_segundos) || 0) % 3600) / 60)
  const segundos = (parseInt(form.duracao_segundos) || 0) % 60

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
        <input className="input" placeholder="Título - Ex: Galaxy E16 5G" value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value })} />
        <input className="input" placeholder="Link do vídeo - YouTube / MP4 / Drive" value={form.video_url} onChange={e => setForm({ ...form, video_url: e.target.value })} />

        <div className="tempo-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <b style={{ fontSize: 14 }}>⏱️ Tempo na TV</b>
            <span className="tempo-badge">{form.usar_tempo_inteiro ? 'VÍDEO INTEIRO' : formatarTempo(form.duracao_segundos)}</span>
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <div className={`opt ${form.usar_tempo_inteiro ? 'ativo' : ''}`} onClick={() => setForm({ ...form, usar_tempo_inteiro: true })}><b>▶️ Vídeo inteiro</b><div style={{ fontSize: 11, marginTop: 3 }}>Mostra até acabar<br />Mesmo se for 2 horas</div></div>
            <div className={`opt ${!form.usar_tempo_inteiro ? 'ativo' : ''}`} onClick={() => setForm({ ...form, usar_tempo_inteiro: false })}><b>✂️ Cortar</b><div style={{ fontSize: 11, marginTop: 3 }}>Troca antes de acabar<br />Ex: só 30s de um vídeo de 2h</div></div>
          </div>

          {!form.usar_tempo_inteiro && (
            <>
              <p style={{ fontSize: 12, color: '#666', margin: '10px 0 0' }}>Quanto tempo ele fica na TV antes de trocar? Funciona até 2 horas:</p>
              <div className="row" style={{ marginTop: 8, alignItems: 'center' }}>
                <div><label style={{ fontSize: 11 }}>Horas</label><input className="input" style={{ marginTop: 2 }} type="number" min="0" max="2" value={horas} onChange={e => { const h = parseInt(e.target.value) || 0; setForm(f => ({ ...f, duracao_segundos: h * 3600 + Math.floor((f.duracao_segundos % 3600) / 60) * 60 + (f.duracao_segundos % 60) })) }} /></div>
                <div><label style={{ fontSize: 11 }}>Minutos</label><input className="input" style={{ marginTop: 2 }} type="number" min="0" max="59" value={minutos} onChange={e => { const m = parseInt(e.target.value) || 0; setForm(f => ({ ...f, duracao_segundos: Math.floor(f.duracao_segundos / 3600) * 3600 + m * 60 + (f.duracao_segundos % 60) })) }} /></div>
                <div><label style={{ fontSize: 11 }}>Segundos</label><input className="input" style={{ marginTop: 2 }} type="number" min="0" max="59" value={segundos} onChange={e => { const s = parseInt(e.target.value) || 0; setForm(f => ({ ...f, duracao_segundos: Math.floor(f.duracao_segundos / 60) * 60 + s })) }} /></div>
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                <button type="button" className="btn btn-small" style={{ background: '#111', color: '#FFD700', flex: 1 }} onClick={() => setForm({ ...form, duracao_segundos: 15 })}>15s</button>
                <button type="button" className="btn btn-small" style={{ background: '#111', color: '#FFD700', flex: 1 }} onClick={() => setForm({ ...form, duracao_segundos: 30 })}>30s</button>
                <button type="button" className="btn btn-small" style={{ background: '#111', color: '#FFD700', flex: 1 }} onClick={() => setForm({ ...form, duracao_segundos: 60 })}>1min</button>
                <button type="button" className="btn btn-small" style={{ background: '#111', color: '#FFD700', flex: 1 }} onClick={() => setForm({ ...form, duracao_segundos: 300 })}>5min</button>
                <button type="button" className="btn btn-small" style={{ background: '#111', color: '#FFD700', flex: 1 }} onClick={() => setForm({ ...form, duracao_segundos: 3600 })}>1h</button>
                <button type="button" className="btn btn-small" style={{ background: '#111', color: '#FFD700', flex: 1 }} onClick={() => setForm({ ...form, duracao_segundos: 7200 })}>2h</button>
              </div>
            </>
          )}

          <p style={{ fontSize: 12, color: '#666', margin: '8px 0 0' }}>
            {form.usar_tempo_inteiro
              ? 'A TV vai mostrar o vídeo do começo até o fim, não importa o tamanho. Se for 2h, fica 2h.'
              : isMp4
                ? 'MP4: a TV vai cortar nesse tempo exato.'
                : isYoutube
                  ? 'YouTube: a TV vai cortar nesse tempo exato.'
                  : 'Escolha acima se quer o vídeo inteiro ou cortar.'}
          </p>
          {isMp4 && form.usar_tempo_inteiro && (
            <video src={form.video_url} preload="metadata" style={{ display: 'none' }} onLoadedMetadata={e => { const seg = Math.round(e.target.duration); if (seg > 0) setForm(f => ({ ...f, duracao_segundos: seg })) }} />
          )}
        </div>

        <div className="row">
          <input className="input" placeholder="De: R$ 4.999" value={form.preco_antigo} onChange={e => setForm({ ...form, preco_antigo: e.target.value })} />
          <input className="input" placeholder="Por: R$ 1.849" value={form.preco_novo} onChange={e => setForm({ ...form, preco_novo: e.target.value })} />
        </div>
        <input className="input" placeholder="WhatsApp desse vídeo - 31982517147" value={form.whatsapp} onChange={e => setForm({ ...form, whatsapp: e.target.value })} inputMode="numeric" />
        <button className="btn btn-gold" onClick={salvarVideo}>{editId ? '✅ Salvar Alteração' : '🚀 Publicar na TV'}</button>
        {editId && <button className="btn" style={{ background: '#eee' }} onClick={() => { setEditId(null); setForm({ titulo: '', video_url: '', preco_antigo: '', preco_novo: '', whatsapp: '31982517147', duracao_segundos: 30, usar_tempo_inteiro: true }) }}>Cancelar edição</button>}
      </div>

      <div className="card">
        <h2>📺 Textos e Cores da TV</h2>
        <label style={{ fontSize: 12, color: '#666' }}>Texto do topo</label>
        <input className="input" style={{ marginTop: 4 }} value={cfg.topo_texto || ''} onChange={e => setCfg({ ...cfg, topo_texto: e.target.value })} />
        <label style={{ fontSize: 12, color: '#666', display: 'block', marginTop: 10 }}>Letreiro que passa embaixo</label>
        <input className="input" style={{ marginTop: 4 }} value={cfg.ticker_texto || ''} onChange={e => setCfg({ ...cfg, ticker_texto: e.target.value })} />
        <label style={{ fontSize: 12, color: '#666', display: 'block', marginTop: 10 }}>Título da propaganda</label>
        <input className="input" style={{ marginTop: 4 }} value={cfg.propaganda_titulo || ''} onChange={e => setCfg({ ...cfg, propaganda_titulo: e.target.value })} />
        <label style={{ fontSize: 12, color: '#666', display: 'block', marginTop: 10 }}>WhatsApp da loja</label>
        <input className="input" style={{ marginTop: 4 }} value={cfg.whatsapp_loja || ''} onChange={e => setCfg({ ...cfg, whatsapp_loja: e.target.value })} inputMode="numeric" />
        <div className="row" style={{ marginTop: 10 }}>
          <div><label style={{ fontSize: 12 }}>Cor da barra</label><input type="color" value={cfg.cor_barra || '#FFD700'} onChange={e => setCfg({ ...cfg, cor_barra: e.target.value })} style={{ width: '100%', height: 44, border: '1px solid #ddd', borderRadius: 10 }} /></div>
          <div><label style={{ fontSize: 12 }}>Cor do preço</label><input type="color" value={cfg.cor_preco || '#FFD700'} onChange={e => setCfg({ ...cfg, cor_preco: e.target.value })} style={{ width: '100%', height: 44, border: '1px solid #ddd', borderRadius: 10 }} /></div>
        </div>
        <button className="btn btn-green" onClick={salvarCfg}>💾 Salvar Textos e Cores</button>
      </div>

      <div className="card">
        <h2>📋 Vídeos na TV ({videos.length})</h2>
        {videos.length === 0 && <p style={{ color: '#888' }}>Nenhum vídeo. Adiciona um acima.</p>}
        {videos.map(v => (
          <div key={v.id} className="vrow">
            <b>{v.titulo}</b><br /><small>{v.preco_novo} • {v.ativo ? '● Ativo' : '○ Pausado'} • {v.whatsapp} • ⏱️ {v.usar_tempo_inteiro === false ? formatarTempo(v.duracao_segundos || 30) : 'Vídeo inteiro'}</small>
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
