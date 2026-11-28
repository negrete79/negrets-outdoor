'use client'
import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function Outdoor(){
  const [videos, setVideos] = useState([])
  const [index, setIndex] = useState(0)
  const [pausado, setPausado] = useState(false)
  const videoRef = useRef(null)

  // Busca vídeos na nuvem
  const carregar = async () => {
    const { data } = await supabase.from('videos').select('*').eq('ativo', true).order('ordem', { ascending: true })
    if(data) setVideos(data)
    const { data: cmd } = await supabase.from('comando').select('*').eq('id', 1).single()
    if(cmd){
      if(cmd.acao === 'pause') setPausado(true)
      if(cmd.acao === 'play') setPausado(false)
      if(cmd.acao === 'next') setIndex(i => i+1)
    }
  }

  useEffect(()=>{
    carregar()
    // Polling a cada 10s - funciona de outra cidade / outro wifi
    const t = setInterval(carregar, 10000)
    // Realtime também
    const ch = supabase.channel('videos-rt').on('postgres_changes', {event:'*', schema:'public', table:'videos'}, carregar).on('postgres_changes', {event:'*', schema:'public', table:'comando'}, carregar).subscribe()
    return ()=>{ clearInterval(t); supabase.removeChannel(ch) }
  },[])

  useEffect(()=>{
    if(!pausado && videoRef.current) videoRef.current.play().catch(()=>{})
    if(pausado && videoRef.current) videoRef.current.pause()
  },[pausado])

  const atual = videos[index % videos.length]

  // Converte link YouTube / Drive para embed
  const getVideoUrl = (url) => {
    if(!url) return ''
    if(url.includes('youtube.com/watch')) return url.replace('watch?v=', 'embed/')
    if(url.includes('youtu.be/')) return url.replace('youtu.be/', 'youtube.com/embed/')
    if(url.includes('drive.google.com')) {
      const id = url.match(/\/d\/(.+?)\//)?.[1]
      if(id) return `https://drive.google.com/file/d/${id}/preview`
    }
    return url
  }

  const proximo = () => setIndex(i => (i+1) % Math.max(videos.length,1))

  // Se não tiver vídeo, mostra banner padrão
  if(videos.length === 0){
    return (
      <div className="w-screen h-screen bg-black flex flex-col relative overflow-hidden efeito-led">
        <div className="bg-[#FFD700] text-black text-center py-2 font-black text-3xl z-10">★ NEGRET'S CELULARES ★ BLACK FRIDAY ★</div>
        <div className="flex-1 flex flex-col items-center justify-center text-center z-10">
          <h1 className="text-[11vw] leading-none text-red-500 font-black piscar" style={{textShadow:'0 0 30px red'}}>63% OFF</h1>
          <h2 className="text-[5vw] text-green-400 font-black">BLACK FRIDAY - NEGRET'S</h2>
          <div className="bg-white text-black px-8 py-3 rounded-xl font-black text-4xl mt-4">R$ 1.849</div>
        </div>
        <div className="h-[70px] bg-[#111] border-y-4 border-yellow-400 overflow-hidden whitespace-nowrap flex items-center z-10"><span className="faixa-passando text-yellow-300 text-2xl font-black">➤ BLACK FRIDAY NEGRET'S ➤ iPhone 15 por R$ 1.849 ➤ Galaxy S24 por R$ 999 ➤ TROCA DE TELA R$ 99 ➤</span></div>
        <div className="flex justify-between px-5 py-3 text-white font-bold z-10"><span>Apple • Samsung • Motorola • Xiaomi</span><span>WhatsApp <b className="text-yellow-400">(31) 98251-7147</b></span></div>
      </div>
    )
  }

  return (
    <div className="w-screen h-screen bg-black flex flex-col relative overflow-hidden" onClick={()=>{ if(document.documentElement.requestFullscreen) document.documentElement.requestFullscreen() }}>
      <div className="bg-[#FFD700] text-black text-center py-2 font-black text-2xl md:text-3xl z-10">★ NEGRET'S CELULARES ★ BLACK FRIDAY ★</div>
      <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
        {atual.video_url.includes('youtube') || atual.video_url.includes('drive') ? (
          <iframe src={getVideoUrl(atual.video_url)} className="w-full h-full" allow="autoplay; fullscreen" />
        ) : (
          <video ref={videoRef} key={atual.id} src={atual.video_url} autoPlay muted loop playsInline className="w-full h-full object-cover" onEnded={proximo} />
        )}
        <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end pointer-events-none">
          <div>
            <h1 className="text-6xl md:text-7xl font-black text-red-500 piscar" style={{textShadow:'0 0 20px red'}}>{atual.titulo}</h1>
            <div className="bg-white text-black px-4 py-2 rounded-lg font-black text-2xl inline-block mt-2"><s className="text-gray-500 text-lg mr-2">{atual.preco_antigo}</s>{atual.preco_novo}</div>
          </div>
          <div className="bg-black/70 text-white px-3 py-1 rounded-full text-sm">{(index % videos.length)+1} / {videos.length}</div>
        </div>
      </div>
      {/* Troca automática a cada 15s se for iframe */}
      <div className="h-[60px] bg-[#111] border-y-4 border-yellow-400 overflow-hidden whitespace-nowrap flex items-center z-10"><span className="faixa-passando text-yellow-300 text-xl font-black">➤ BLACK FRIDAY NEGRET'S ➤ {atual.titulo} por {atual.preco_novo} ➤ TROCA DE TELA R$ 99 ➤ PAGUE NO PIX ➤</span></div>
      <div className="flex justify-between px-5 py-2 text-white font-bold text-sm md:text-base"><span>Apple • Samsung • Motorola • Xiaomi</span><span>WhatsApp <b className="text-yellow-400">(31) 98251-7147</b></span></div>
      {/* Timer de 15s para trocar */}
      <AutoNext onNext={proximo} pausado={pausado} />
    </div>
  )
}

function AutoNext({ onNext, pausado }){
  useEffect(()=>{
    if(pausado) return
    const t = setTimeout(onNext, 15000)
    return ()=> clearTimeout(t)
  },[onNext, pausado])
  return null
}
