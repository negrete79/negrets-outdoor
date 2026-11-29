'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import {
  LayoutDashboard, Monitor, Megaphone, Film, DollarSign, BarChart3,
  HelpCircle, Settings, LogOut, Plus, Trash2, Play, Check, Maximize2, X, Bell
} from 'lucide-react'

const COLOR_THEMES = {
  classico: { name:'Clássico', swatches:['#1E3A5F','#F4F4F6','#D97724'], headerBg:'#F8FAFC', headerText:'#1E293B', sidebarBg:'#1E3A5F', promoText:'#F59E0B', tickerBg:'#D97724', tickerText:'#FFFFFF', footerBg:'#0F172A', footerText:'#E2E8F0' },
  vibrante: { name:'Vibrante', swatches:['#7C3AED','#EC4899','#FACC15'], headerBg:'#7C3AED', headerText:'#FFFFFF', sidebarBg:'#1E1B4B', promoText:'#FACC15', tickerBg:'#EC4899', tickerText:'#FFFFFF', footerBg:'#090D16', footerText:'#F8FAFC' },
  elegante: { name:'Elegante', swatches:['#18181B','#E5E7EB','#B45309'], headerBg:'#18181B', headerText:'#FBBF24', sidebarBg:'#09090B', promoText:'#F3F4F6', tickerBg:'#B45309', tickerText:'#FFFFFF', footerBg:'#18181B', footerText:'#D1D5DB' },
  pastel: { name:'Pastel', swatches:['#E0F2FE','#FEF3C7','#93C5FD'], headerBg:'#E0F2FE', headerText:'#0369A1', sidebarBg:'#1E293B', promoText:'#FDE68A', tickerBg:'#38BDF8', tickerText:'#0F172A', footerBg:'#0F172A', footerText:'#BAE6FD' },
}

function extractYouTubeId(url){
  if(!url) return null
  const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/
  const match = url.match(regExp)
  return match ? match[1] : null
}
function soNumero(s){ return (s||'').replace(/\D/g,'') }
function thumb(url){
  const m=(url||'').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  if(m) return `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`
  return url||''
}

export default function BillboardAdmin(){
  const [logado,setLogado]=useState(false)
  const [senha,setSenha]=useState('')
  const [activeNav,setActiveNav]=useState('Mídias')
  const [youtubeUrl,setYoutubeUrl]=useState('')
  const [videos,setVideos]=useState([])
  const [selectedVideoId,setSelectedVideoId]=useState(null)
  const [tickerText,setTickerText]=useState('TROCA DE TELA R$ 99 • APPLE • SAMSUNG • MOTOROLA')
  const [tickerSpeed,setTickerSpeed]=useState(15)
  const [tickerDirection,setTickerDirection]=useState('right-to-left')
  const [qrUrl,setQrUrl]=useState('https://wa.me/5531982517147?text=Olá! Vim pela TV')
  const [activeQrUrl,setActiveQrUrl]=useState('https://wa.me/5531982517147?text=Olá! Vim pela TV')
  const [showSocialIcons,setShowSocialIcons]=useState(true)
  const [selectedIcons,setSelectedIcons]=useState({whatsapp:true,instagram:true})
  const [themeKey,setThemeKey]=useState('classico')
  const currentTheme=COLOR_THEMES[themeKey]
  const [headerText,setHeaderText]=useState("NEGRET'S ASSISTÊNCIA CELL")
  const [promoText,setPromoText]=useState('GRANDES\nOFERTAS\nDE VERÃO')
  const [footerText,setFooterText]=useState('Siga-nos: @negrets.celulares | Acesse nosso site!')
  const [savedToast,setSavedToast]=useState(false)
  const [isFullscreenPreview,setIsFullscreenPreview]=useState(false)
  const [precoNovo,setPrecoNovo]=useState('R$ 1.849')
  const [precoAntigo,setPrecoAntigo]=useState('R$ 4.999')
  const [whatsappLoja,setWhatsappLoja]=useState('31982517147')

  useEffect(()=>{ if(localStorage.getItem('negrets_logado')==='true') setLogado(true) },[])

  const carregar=async()=>{
    const r1=await supabase.from('videos').select('*').order('ordem',{ascending:true})
    if(r1.data && r1.data.length>0){
      const v=r1.data.map(x=>({id:String(x.id), youtubeId:extractYouTubeId(x.video_url), title:x.titulo, url:x.video_url, preco_novo:x.preco_novo, preco_antigo:x.preco_antigo, ativo:x.ativo}))
      setVideos(v); if(!selectedVideoId) setSelectedVideoId(v[0].id)
    }
    const r2=await supabase.from('config').select('*').eq('id',1).single()
    if(r2.data){
      setHeaderText(r2.data.topo_texto||headerText)
      setTickerText(r2.data.ticker_texto||tickerText)
      setPromoText(r2.data.propaganda_titulo||promoText)
      setWhatsappLoja(r2.data.whatsapp_loja||'31982517147')
      if(r2.data.cor_barra) setThemeKey(r2.data.cor_barra==='#7C3AED'?'vibrante':r2.data.cor_barra==='#18181B'?'elegante':r2.data.cor_barra==='#E0F2FE'?'pastel':'classico')
    }
  }
  useEffect(()=>{ if(logado) carregar() },[logado])

  const login=()=>{ if(senha==='negrets123'){ localStorage.setItem('negrets_logado','true'); setLogado(true) } else alert('Senha incorreta!') }
  const activeVideo=videos.find(v=>v.id===selectedVideoId)||videos[0]

  const handleAddVideo=async(e)=>{
    e.preventDefault()
    const ytId=extractYouTubeId(youtubeUrl)
    if(!ytId){ alert('Insira um link válido do YouTube'); return }
    const { data, error }=await supabase.from('videos').insert([{titulo:`Vídeo YouTube (${ytId})`, video_url:youtubeUrl, preco_novo:precoNovo, preco_antigo:precoAntigo, ordem:videos.length+1, ativo:true}]).select().single()
    if(error) return alert(error.message)
    const novo={id:String(data.id), youtubeId:ytId, title:data.titulo, url:youtubeUrl}
    setVideos([novo,...videos]); setSelectedVideoId(novo.id); setYoutubeUrl('')
  }
  const handleDeleteVideo=async(id)=>{
    if(!confirm('Excluir?')) return
    await supabase.from('videos').delete().eq('id',Number(id))
    const filtered=videos.filter(v=>v.id!==id); setVideos(filtered)
    if(selectedVideoId===id && filtered.length>0) setSelectedVideoId(filtered[0].id)
  }

  const handleSave=async()=>{
    const payload={topo_texto:headerText, ticker_texto:tickerText, propaganda_titulo:promoText, whatsapp_loja:soNumero(whatsappLoja), cor_barra:currentTheme.headerBg, cor_barra_inferior:currentTheme.tickerBg, cor_preco:currentTheme.promoText}
    const { error }=await supabase.from('config').update(payload).eq('id',1)
    if(error) return alert('ERRO: '+error.message)
    setSavedToast(true); setTimeout(()=>setSavedToast(false),3000)
  }

  const BillboardScreen=({expanded=false})=>(
    <div className={`w-full overflow-hidden rounded-lg border-4 border-zinc-800 shadow-2xl flex flex-col select-none ${expanded?'aspect-video max-w-6xl mx-auto':'aspect-[16/9]'}`}>
      <div style={{backgroundColor:currentTheme.headerBg,color:currentTheme.headerText}} className="px-4 py-1.5 text-center font-bold tracking-wide text-sm md:text-lg truncate">{headerText||'Título do Cabeçalho'}</div>
      <div className="flex-1 flex min-h-0">
        <div style={{backgroundColor:currentTheme.sidebarBg}} className="w-[34%] p-3 md:p-4 flex flex-col justify-between">
          <div style={{color:currentTheme.promoText}} className="font-extrabold text-sm sm:text-base md:text-xl leading-tight whitespace-pre-line uppercase tracking-tight">{promoText}</div>
          <div className="flex items-end gap-2 mt-2">
            <div className="bg-white p-1 rounded shadow shrink-0">
              <img src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=1&data=${encodeURIComponent(activeQrUrl||'https://wa.me/5531982517147')}`} alt="QR Code" className="w-12 h-12 md:w-16 md:h-16 block" />
            </div>
            {showSocialIcons&&(<div className="flex flex-col gap-1.5">
              {selectedIcons.whatsapp&&<span className="w-5 h-5 md:w-6 md:h-6 rounded bg-emerald-500 text-white flex items-center justify-center text-[10px] font-bold shadow">WA</span>}
              {selectedIcons.instagram&&<span className="w-5 h-5 md:w-6 md:h-6 rounded bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white flex items-center justify-center text-[10px] font-bold shadow">IG</span>}
            </div>)}
          </div>
        </div>
        <div className="w-[66%] bg-black relative">
          {activeVideo?.youtubeId ? (
            <iframe key={activeVideo.youtubeId} className="w-full h-full" src={`https://www.youtube.com/embed/${activeVideo.youtubeId}?autoplay=1&mute=1&loop=1&playlist=${activeVideo.youtubeId}&controls=0&modestbranding=1`} title="YouTube Outdoor Player" allow="autoplay; encrypted-media" allowFullScreen />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-zinc-500 text-xs">Adicione um link do YouTube para exibir</div>
          )}
        </div>
      </div>
      <div style={{backgroundColor:currentTheme.tickerBg,color:currentTheme.tickerText}} className="py-1 overflow-hidden font-bold text-xs md:text-sm uppercase tracking-wider">
        <div style={{animationDuration:`${tickerSpeed}s`}} className={tickerDirection==='left-to-right'?'animate-marquee-right':'animate-marquee-left'}>{tickerText} &nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp; {tickerText}</div>
      </div>
      <div style={{backgroundColor:currentTheme.footerBg,color:currentTheme.footerText}} className="py-1 px-3 text-center text-[11px] md:text-xs font-medium truncate">{footerText}</div>
    </div>
  )

  if(!logado) return (
    <div className="min-h-screen bg-[#121316] flex items-center justify-center p-4">
      <style>{`@keyframes marquee-left{from{transform:translateX(100%)}to{transform:translateX(-100%)}} @keyframes marquee-right{from{transform:translateX(-100%)}to{transform:translateX(100%)}} .animate-marquee-left{animation-name:marquee-left;animation-timing-function:linear;animation-iteration-count:infinite} .animate-marquee-right{animation-name:marquee-right;animation-timing-function:linear;animation-iteration-count:infinite}`}</style>
      <div className="bg-[#181A1F] border border-zinc-800 rounded-2xl p-8 w-full max-w-sm text-center text-white">
        <h1 className="text-2xl font-black">NEGRET'S PAINEL</h1><p className="text-zinc-400 text-sm">Controle da TV da loja</p>
        <input type="password" placeholder="Senha" value={senha} onChange={e=>setSenha(e.target.value)} onKeyDown={e=>e.key==='Enter'&&login()} className="w-full mt-6 bg-black border border-zinc-700 rounded-xl px-4 py-3 text-white outline-none" />
        <button onClick={login} className="w-full mt-3 bg-sky-400 text-black font-black py-3 rounded-xl">ENTRAR →</button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#121316] text-zinc-200 flex font-sans">
      <style>{`@keyframes marquee-left{from{transform:translateX(100%)}to{transform:translateX(-100%)}} @keyframes marquee-right{from{transform:translateX(-100%)}to{transform:translateX(100%)}} .animate-marquee-left{animation-name:marquee-left;animation-timing-function:linear;animation-iteration-count:infinite;white-space:nowrap;display:inline-block} .animate-marquee-right{animation-name:marquee-right;animation-timing-function:linear;animation-iteration-count:infinite;white-space:nowrap;display:inline-block}`}</style>
      {savedToast&&<div className="fixed top-4 left-1/2 -translate-x-1/2 bg-green-900 text-green-300 px-4 py-2 rounded-xl font-bold z-50">Salvo! TV atualiza em 7s</div>}
      <aside className="w-60 bg-[#181A1F] border-r border-zinc-800/80 flex flex-col justify-between shrink-0 max-md:hidden">
        <div>
          <div className="h-16 px-5 flex items-center gap-2.5 border-b border-zinc-800/80"><div className="w-8 h-8 rounded-full bg-sky-500/20 border-2 border-sky-400 flex items-center justify-center font-black text-sky-400">N</div><span className="font-bold text-lg tracking-tight text-white">NEGRET'S</span></div>
          <nav className="p-3 space-y-1">
            {[{name:'Visão Geral',icon:LayoutDashboard},{name:'Outdoors',icon:Monitor},{name:'Campanhas',icon:Megaphone},{name:'Mídias',icon:Film},{name:'Financeiro',icon:DollarSign},{name:'Relatórios',icon:BarChart3}].map(item=>(
              <button key={item.name} onClick={()=>setActiveNav(item.name)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm ${activeNav===item.name?'bg-sky-400 text-black font-bold':'text-zinc-400 hover:bg-zinc-800'}`}><item.icon size={18} />{item.name}</button>
            ))}
          </nav>
        </div>
        <div className="p-3 space-y-1 border-t border-zinc-800/80">
          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-zinc-400"><HelpCircle size={18} />Suporte</button>
          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-zinc-400"><Settings size={18} />Configurações</button>
          <button onClick={()=>{localStorage.removeItem('negrets_logado');setLogado(false)}} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-400"><LogOut size={18} />Sair</button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-6 overflow-y-auto">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div><h1 className="text-xl font-bold text-white">Personalização e Conteúdo de Tela</h1><p className="text-zinc-500 text-sm">Gerencie o conteúdo exibido no seu outdoor digital</p></div>
          <div className="flex gap-2"><button onClick={()=>setIsFullscreenPreview(true)} className="bg-zinc-800 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2"><Maximize2 size={16} />Pré-visualização</button><button onClick={handleSave} className="bg-sky-400 text-black px-4 py-2 rounded-lg text-sm font-black flex items-center gap-2"><Check size={16} />Salvar Alterações</button></div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-[#181A1F] border border-zinc-800 rounded-xl p-4">
              <h3 className="font-bold text-white flex items-center gap-2"><Film size={18} /> 1) Upload e Gerenciamento de Vídeos</h3>
              <form onSubmit={handleAddVideo} className="flex gap-2 mt-3"><input value={youtubeUrl} onChange={e=>setYoutubeUrl(e.target.value)} placeholder="Cole o link do YouTube aqui..." className="flex-1 bg-black border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-white outline-none" /><button type="submit" className="bg-sky-400 text-black px-4 rounded-lg font-bold text-sm flex items-center gap-1"><Plus size={16} />Adicionar</button></form>
              <div className="flex gap-2 mt-2"><input value={precoAntigo} onChange={e=>setPrecoAntigo(e.target.value)} placeholder="De: R$ 4.999" className="flex-1 bg-black border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white" /><input value={precoNovo} onChange={e=>setPrecoNovo(e.target.value)} placeholder="Por: R$ 1.849" className="flex-1 bg-black border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white" /></div>
              <div className="space-y-2 mt-3">{videos.map(v=>(
                <div key={v.id} onClick={()=>setSelectedVideoId(v.id)} className={`flex items-center gap-3 p-2 rounded-lg border cursor-pointer ${selectedVideoId===v.id?'border-sky-400 bg-sky-400/10':'border-zinc-800'}`}>
                  <img src={thumb(v.url)} className="w-16 h-10 object-cover rounded bg-black" alt="" />
                  <div className="flex-1 min-w-0"><p className="text-sm font-medium text-white truncate">{v.title}</p><p className="text-xs text-zinc-500">{v.url}</p></div>
                  <button onClick={e=>{e.stopPropagation();setSelectedVideoId(v.id)}} className="text-sky-400"><Play size={18} /></button>
                  <button onClick={e=>{e.stopPropagation();handleDeleteVideo(v.id)}} className="text-red-400"><Trash2 size={18} /></button>
                </div>
              ))}{videos.length===0&&<p className="text-zinc-500 text-sm">Nenhum vídeo ainda. Cola um link do YouTube acima.</p>}</div>
            </div>

            <div className="bg-[#181A1F] border border-zinc-800 rounded-xl p-4">
              <h3 className="font-bold text-white">2) Letreiro de Promoção (Ticker)</h3>
              <input value={tickerText} onChange={e=>setTickerText(e.target.value)} className="w-full mt-3 bg-black border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-white outline-none" />
              <div className="flex gap-4 mt-3 flex-wrap"><label className="text-sm text-zinc-400">Velocidade: {tickerSpeed}s <input type="range" min="5" max="30" value={tickerSpeed} onChange={e=>setTickerSpeed(Number(e.target.value))} className="block w-40" /></label><label className="text-sm text-zinc-400">Direção: <select value={tickerDirection} onChange={e=>setTickerDirection(e.target.value)} className="bg-black border border-zinc-700 rounded-lg px-2 py-1 text-white ml-1"><option value="right-to-left">Da direita pra esquerda →</option><option value="left-to-right">Da esquerda pra direita ←</option></select></label></div>
            </div>

            <div className="bg-[#181A1F] border border-zinc-800 rounded-xl p-4">
              <h3 className="font-bold text-white">3) QR Code e Redes Sociais</h3>
              <div className="flex gap-2 mt-3"><input value={qrUrl} onChange={e=>setQrUrl(e.target.value)} placeholder="Link do QR - Ex: https://wa.me/..." className="flex-1 bg-black border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-white outline-none" /><button onClick={()=>setActiveQrUrl(qrUrl)} className="bg-sky-400 text-black px-4 rounded-lg font-bold text-sm">Gerar QR Code</button></div>
              <input value={whatsappLoja} onChange={e=>setWhatsappLoja(e.target.value)} placeholder="WhatsApp loja - 31982517147" className="w-full mt-2 bg-black border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-white outline-none" />
              <div className="flex gap-2 mt-3"><button onClick={()=>setSelectedIcons({...selectedIcons,whatsapp:!selectedIcons.whatsapp})} className={`px-3 py-2 rounded-lg text-sm font-bold ${selectedIcons.whatsapp?'bg-emerald-500 text-white':'bg-zinc-800 text-zinc-400'}`}>💬 WhatsApp {selectedIcons.whatsapp?'✅':''}</button><button onClick={()=>setSelectedIcons({...selectedIcons,instagram:!selectedIcons.instagram})} className={`px-3 py-2 rounded-lg text-sm font-bold ${selectedIcons.instagram?'bg-pink-600 text-white':'bg-zinc-800 text-zinc-400'}`}>📸 Instagram {selectedIcons.instagram?'✅':''}</button><button onClick={()=>setShowSocialIcons(!showSocialIcons)} className="px-3 py-2 rounded-lg text-sm bg-zinc-800">Ícones: {showSocialIcons?'ON':'OFF'}</button></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#181A1F] border border-zinc-800 rounded-xl p-4">
                <h3 className="font-bold text-white">4) Cores do Layout</h3>
                <p className="text-xs text-zinc-500 mt-1">Esquema de Cores</p>
                <div className="grid grid-cols-2 gap-2 mt-2">{Object.entries(COLOR_THEMES).map(([key,t])=>(
                  <button key={key} onClick={()=>setThemeKey(key)} className={`p-2 rounded-lg border text-left ${themeKey===key?'border-sky-400':'border-zinc-700'}`}><div className="flex gap-1">{t.swatches.map((c,i)=><span key={i} style={{backgroundColor:c}} className="w-6 h-6 rounded-full border border-white/20 inline-block" />)}</div><p className="text-xs mt-1 text-white">{t.name} {themeKey===key?'✅':''}</p></button>
                ))}</div>
              </div>
              <div className="bg-[#181A1F] border border-zinc-800 rounded-xl p-4">
                <h3 className="font-bold text-white">5) Edição de Texto</h3>
                <label className="text-xs text-zinc-500">Texto do Cabeçalho:</label><input value={headerText} onChange={e=>setHeaderText(e.target.value)} className="w-full mb-2 bg-black border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white" />
                <label className="text-xs text-zinc-500">Texto de Promoção:</label><textarea value={promoText} onChange={e=>setPromoText(e.target.value)} rows={3} className="w-full mb-2 bg-black border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white" />
                <label className="text-xs text-zinc-500">Texto de Rodapé:</label><input value={footerText} onChange={e=>setFooterText(e.target.value)} className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white" />
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-[#181A1F] border border-zinc-800 rounded-xl p-4 sticky top-4">
              <div className="flex items-center justify-between mb-3"><h3 className="font-bold text-white flex items-center gap-2"><Bell size={16} />Pré-visualização em tempo real</h3><span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded-full">● AO VIVO</span></div>
              <BillboardScreen />
              <div className="flex gap-2 mt-3"><button onClick={handleSave} className="flex-1 bg-zinc-800 py-2.5 rounded-lg text-sm font-bold">Salvar Alterações</button><a href="/outdoor" target="_blank" className="flex-1 bg-sky-400 text-black py-2.5 rounded-lg text-sm font-black text-center">Ver na TV ↗</a></div>
              <p className="text-xs text-zinc-500 mt-2">Vídeo ativo: {activeVideo?.title||'Nenhum'} • Tema: {currentTheme.name}</p>
            </div>
          </div>
        </div>
      </main>

      {isFullscreenPreview&&(
        <div className="fixed inset-0 bg-black/90 z-50 flex flex-col items-center justify-center p-4">
          <button onClick={()=>setIsFullscreenPreview(false)} className="self-end mb-3 bg-white text-black px-4 py-2 rounded-lg font-bold flex items-center gap-2"><X size={18} />Fechar</button>
          <BillboardScreen expanded={true} />
        </div>
      )}
    </div>
  )
}
