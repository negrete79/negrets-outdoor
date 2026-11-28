'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function Painel(){
  const [logado, setLogado] = useState(false)
  const [senha, setSenha] = useState('')
  const [videos, setVideos] = useState([])
  const [form, setForm] = useState({ titulo:'', preco_antigo:'', preco_novo:'', video_url:'', loja:'Todas as Lojas' })
  const [msg, setMsg] = useState('')

  const carregar = async () => {
    const { data } = await supabase.from('videos').select('*').order('ordem', { ascending: true })
    if(data) setVideos(data)
  }
  useEffect(()=>{ if(logado) carregar() },[logado])

  const login = () => {
    if(senha === 'negrets123'){ setLogado(true) } else { alert('Senha errada!') }
  }

  const adicionar = async () => {
    if(!form.video_url || !form.titulo) return alert('Preencha título e link do vídeo')
    const { error } = await supabase.from('videos').insert([{ ...form, ordem: videos.length+1, ativo: true }])
    if(error) alert(error.message)
    else { setForm({ titulo:'', preco_antigo:'', preco_novo:'', video_url:'', loja:'Todas as Lojas' }); setMsg('✅ Vídeo publicado! TV atualiza em até 10s'); carregar() }
  }

  const toggleAtivo = async (v) => {
    await supabase.from('videos').update({ ativo: !v.ativo }).eq('id', v.id); carregar()
  }
  const excluir = async (id) => {
    if(!confirm('Excluir?')) return
    await supabase.from('videos').delete().eq('id', id); carregar()
  }
  const mover = async (v, dir) => {
    const novaOrdem = v.ordem + dir
    await supabase.from('videos').update({ ordem: novaOrdem }).eq('id', v.id); carregar()
  }
  const enviarComando = async (acao) => {
    await supabase.from('comando').update({ acao, updated_at: new Date().toISOString() }).eq('id', 1)
    setMsg(`Comando ${acao} enviado!`)
  }

  if(!logado){
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
          <h1 className="text-2xl font-black text-center">NEGRET'S <span className="text-yellow-500">PAINEL</span></h1>
          <p className="text-center text-gray-500 text-sm mt-1">Usuário: admin</p>
          <input type="password" placeholder="Senha" value={senha} onChange={e=>setSenha(e.target.value)} className="w-full border rounded-lg p-3 mt-4" />
          <button onClick={login} className="w-full bg-yellow-400 font-bold py-3 rounded-lg mt-3">ENTRAR</button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 pb-20 font-sans">
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-black">NEGRET'S <span className="text-yellow-500">PAINEL</span></h1>
          <a href="/outdoor" target="_blank" className="bg-black text-white px-4 py-2 rounded-full text-sm font-bold">👁️ Ver como está na TV</a>
        </div>
        {msg && <div className="bg-green-100 text-green-800 p-3 rounded-lg mt-3 text-sm">{msg}</div>}

        {/* Controle remoto */}
        <div className="bg-white rounded-2xl p-4 mt-4">
          <h2 className="font-bold">🎮 Controle Remoto da TV</h2>
          <div className="flex gap-2 mt-3">
            <button onClick={()=>enviarComando('play')} className="flex-1 bg-green-500 text-white py-3 rounded-lg font-bold">▶ PLAY</button>
            <button onClick={()=>enviarComando('pause')} className="flex-1 bg-red-500 text-white py-3 rounded-lg font-bold">⏸ PAUSAR</button>
            <button onClick={()=>enviarComando('next')} className="flex-1 bg-black text-white py-3 rounded-lg font-bold">⏭ PRÓXIMO</button>
          </div>
        </div>

        {/* Adicionar */}
        <div className="bg-white rounded-2xl p-4 mt-4">
          <h2 className="font-bold">+ Adicionar Vídeo de Propaganda</h2>
          <input placeholder="Título: iPhone 15 Pro" value={form.titulo} onChange={e=>setForm({...form, titulo:e.target.value})} className="w-full border rounded-lg p-3 mt-3" />
          <div className="flex gap-2">
            <input placeholder="Preço antigo: R$ 4.999" value={form.preco_antigo} onChange={e=>setForm({...form, preco_antigo:e.target.value})} className="flex-1 border rounded-lg p-3 mt-2" />
            <input placeholder="Preço novo: R$ 1.849" value={form.preco_novo} onChange={e=>setForm({...form, preco_novo:e.target.value})} className="flex-1 border rounded-lg p-3 mt-2" />
          </div>
          <input placeholder="Link do vídeo MP4 / YouTube / Google Drive" value={form.video_url} onChange={e=>setForm({...form, video_url:e.target.value})} className="w-full border rounded-lg p-3 mt-2" />
          <select value={form.loja} onChange={e=>setForm({...form, loja:e.target.value})} className="w-full border rounded-lg p-3 mt-2">
            <option>Todas as Lojas</option><option>Loja 1</option><option>Loja 2</option>
          </select>
          <button onClick={adicionar} className="w-full bg-yellow-400 font-black py-3 rounded-lg mt-3">PUBLICAR NA TV 📺</button>
          <p className="text-xs text-gray-500 mt-2">Dica: suba o vídeo no Google Drive, clique em Compartilhar &gt; Qualquer pessoa com link, e cole o link aqui.</p>
        </div>

        {/* Lista */}
        <h2 className="font-bold mt-6">Vídeos na TV ({videos.length})</h2>
        {videos.map(v=>(
          <div key={v.id} className="bg-white rounded-2xl p-3 mt-3 flex gap-3 items-center">
            <video src={v.video_url} className="w-24 h-16 object-cover rounded-lg bg-black" muted />
            <div className="flex-1">
              <p className="font-bold">{v.titulo} <span className="text-xs font-normal bg-gray-100 px-2 py-0.5 rounded-full">{v.loja}</span></p>
              <p className="text-sm"><s className="text-gray-400">{v.preco_antigo}</s> <b>{v.preco_novo}</b> • Ordem {v.ordem} • {v.ativo ? '🟢 Ativo' : '🔴 Pausado'}</p>
            </div>
            <div className="flex flex-col gap-1">
              <button onClick={()=>toggleAtivo(v)} className={`px-3 py-1 rounded-full text-xs font-bold ${v.ativo ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>{v.ativo ? 'Pausar' : 'Ativar'}</button>
              <button onClick={()=>mover(v,-1)} className="bg-gray-100 px-3 py-1 rounded-full text-xs">↑ Subir</button>
              <button onClick={()=>mover(v,1)} className="bg-gray-100 px-3 py-1 rounded-full text-xs">↓ Descer</button>
              <button onClick={()=>excluir(v.id)} className="bg-red-500 text-white px-3 py-1 rounded-full text-xs">Excluir</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
