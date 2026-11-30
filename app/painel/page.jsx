'use client'
import { useEffect, useState, useRef, useId, useCallback, cloneElement, isValidElement } from 'react'
import { supabase } from '../../lib/supabase'
import PWAMeta from '../../components/PWAMeta'
import InstallButton from '../../components/InstallButton'

const BUCKET = 'videos'
const CHAVE_PALETAS = 'connectmedia_paletas'
const FOTO_PREVIA = 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=800&q=80'
const REGEX_YT = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
const REGEX_HEXA = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const ESCALA = 1.35

const CAMPOS_PALETA = ['cor_painel_esquerdo','cor_titulo','cor_preco','cor_preco_antigo','cor_topo_fundo','cor_topo_texto','cor_letreiro_fundo','cor_letreiro_texto','cor_rodape_fundo','cor_rodape_texto','cor_barra_progresso']
const FONTES = ['Anton','Archivo Black','Alfa Slab One','Bangers','Barlow Condensed','Bebas Neue','Fredoka','Inter','Lilita One','Luckiest Guy','Montserrat','Oswald','Poppins','Righteous','Roboto Condensed','Russo One','Titan One']

const PALETAS = [
  { nome: 'Marinho & Pêssego', tag: 'Clássico da loja', painel: '#0A1E3C', destaque: '#FFC98A' },
  { nome: 'Preto & Dourado', tag: 'Premium', painel: '#141414', destaque: '#D4AF37' },
  { nome: 'Grafite & Ciano', tag: 'Tecnologia', painel: '#1B1F24', destaque: '#00C2FF' },
  { nome: 'Vermelho & Branco', tag: 'Ofertas', painel: '#B3001B', destaque: '#FFFFFF' },
  { nome: 'Verde & Creme', tag: 'Natural', painel: '#0B3D2E', destaque: '#F4E9D8' },
  { nome: 'Vinho & Rosa', tag: 'Elegante', painel: '#4A0E2E', destaque: '#F7C5CC' },
  { nome: 'Roxo & Lilás', tag: 'Moderno', painel: '#2D1B69', destaque: '#C9B6FF' },
  { nome: 'Marinho & Laranja', tag: 'Energia', painel: '#1A1A2E', destaque: '#FF7A00' },
  { nome: 'Petróleo & Areia', tag: 'Sofisticado', painel: '#0F4C5C', destaque: '#E8D5B7' },
  { nome: 'Cinza & Branco', tag: 'Minimalista', painel: '#22252A', destaque: '#F2F2F2' },
]

const PADRAO = {
  topo_texto: '', ticker_texto: '', propaganda_titulo: '', propaganda_subtitulo: '',
  whatsapp_loja: '', whatsapp_mensagem: '', instagram_url: '', instagram_nome: '',
  qr_tipo: 'whatsapp', qr_link: '', qr_label: '', qr_cor: '#0A1E3C', qr_fundo: '#FFFFFF', qr_tamanho: 130, mostrar_qr: true,
  mostrar_icones: true, mostrar_rodape: true, rodape_texto: '', rodape_altura: 38, tamanho_rodape: 14,
  mostrar_painel_esquerdo: true, mostrar_titulo: true, painel_estilo: 'gradiente', direcao_letreiro: 'esquerda',
  velocidade_letreiro: 18, slider_imagens: [],
  fonte_topo: 'Anton', fonte_titulo: 'Anton', fonte_letreiro: 'Inter', fonte_preco: 'Anton',
  tamanho_topo: 28, tamanho_titulo: 68, tamanho_letreiro: 20, tamanho_preco: 84,
  cor_topo_fundo: '#FFC98A', cor_topo_texto: '#0A1E3C', cor_titulo: '#FFC98A', cor_preco: '#FFC98A', cor_preco_antigo: '#FFFFFF',
  cor_painel_esquerdo: '#0A1E3C', cor_letreiro_fundo: '#FFC98A', cor_letreiro_texto: '#0A1E3C',
  cor_faixa_oferta_fundo: '#FFC98A', cor_faixa_oferta_texto: '#0A1E3C',
  cor_rodape_fundo: '#0A1E3C', cor_rodape_texto: '#FFFFFF', cor_barra_progresso: '#FFC98A',
}

const ytId = (url) => ((url || '').match(REGEX_YT) || [])[1] || ''
const thumb = (url) => (ytId(url) ? `https://i.ytimg.com/vi/${ytId(url)}/mqdefault.jpg` : '')
const cor = (v, padrao) => (REGEX_HEXA.test(v || '') ? v : padrao)
const soHex = (v) => cor(v, '#000000').slice(1)
const numero = (v, padrao) => (v == null || v === '' || !Number.isFinite(Number(v)) ? padrao : Number(v))
const fonte = (nome, padrao) => `"${(nome || padrao).replace(/["\\]/g, '')}", Impact, sans-serif`

function contraste(a, b) {
  const lum = (hex) => {
    const n = parseInt(soHex(hex), 16)
    const canal = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
    return 0.2126 * canal((n >> 16) & 255) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255)
  }
  const l1 = lum(a); const l2 = lum(b)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}
function hexRgba(hex, alpha) { const n = parseInt(soHex(hex), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})` }
function lerPaletasSalvas() { try { const l = JSON.parse(localStorage.getItem(CHAVE_PALETAS) || '[]'); return Array.isArray(l) ? l : [] } catch { return [] } }
function useEscalaPrevia(ref, base, ativo) {
  const [escala, setEscala] = useState(0)
  useEffect(() => {
    const el = ref.current; if (!el) return undefined
    const medir = () => setEscala(el.clientWidth ? el.clientWidth / base : 0)
    medir()
    if (typeof ResizeObserver === 'undefined') { window.addEventListener('resize', medir); return () => window.removeEventListener('resize', medir) }
    const o = new ResizeObserver(medir); o.observe(el); return () => o.disconnect()
  }, [ref, base, ativo])
  return escala
}

function IconeWhatsApp() { return (<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" rx="10" fill="#25D366" /><path fill="#FFF" d="M24 9.5c-8 0-14.5 6.4-14.5 14.3 0 2.5.7 5 1.9 7.2L9.3 38.5l7.8-2c2.1 1.1 4.5 1.7 6.9 1.7 8 0 14.5-6.4 14.5-14.3S32 9.5 24 9.5zm8.4 20.2c-.4 1-2.1 1.9-2.9 2-.8.1-1.7.2-2.8-.2-.7-.2-1.5-.5-2.6-1-4.5-1.9-7.4-6.5-7.6-6.8-.2-.3-1.8-2.4-1.8-4.6s1.1-3.2 1.5-3.7c.4-.4.9-.5 1.2-.5h.9c.3 0 .7-.1 1 .8.4.9 1.3 3.2 1.4 3.4.1.2.2.5 0 .8-.1.3-.2.5-.4.7-.2.2-.4.5-.6.7-.2.2-.4.4-.2.8.2.4 1 1.7 2.2 2.7 1.5 1.3 2.8 1.7 3.2 1.9.4.2.6.2.9-.1.2-.3 1-1.2 1.3-1.6.3-.4.5-.3.9-.2.4.1 2.4 1.1 2.8 1.3.4.2.7.3.8.5.1.2.1 1.1-.3 2.1z" /></svg>) }
function IconeInstagram() { return (<svg viewBox="0 0 48 48" width="100%" height="100%"><defs><radialGradient id="igGradPainel" cx="30%" cy="107%" r="150%"><stop offset="0%" stopColor="#fdf497" /><stop offset="45%" stopColor="#fd5949" /><stop offset="60%" stopColor="#d6249f" /><stop offset="90%" stopColor="#285AEB" /></radialGradient></defs><rect width="48" height="48" rx="10" fill="url(#igGradPainel)" /><rect x="11" y="11" width="26" height="26" rx="7" fill="none" stroke="#FFF" strokeWidth="2.8" /><circle cx="24" cy="24" r="6.2" fill="none" stroke="#FFF" strokeWidth="2.8" /><circle cx="32.2" cy="15.8" r="1.7" fill="#FFF" /></svg>) }

function Secao({ id, numero, titulo, descricao, children }) {
  return (<section id={id} className="secao"><h3 className="secao-titulo">{numero && <span className="secao-num">{numero}</span>}{titulo}</h3>{descricao && <p className="secao-desc">{descricao}</p>}{children}</section>)
}
const EH_CAMPO = (f) => isValidElement(f) && ['input', 'select', 'textarea'].includes(f.type)
function Campo({ label, dica, children }) {
  const id = useId(); const unico = EH_CAMPO(children); const alvo = unico ? cloneElement(children, { id: children.props.id || id }) : children
  return (<div className="campo" role={unico ? undefined : 'group'} aria-labelledby={unico ? undefined : `${id}-rotulo`}><label className="campo-label" htmlFor={unico ? alvo.props.id : undefined} id={unico ? undefined : `${id}-rotulo`}>{label}</label>{alvo}{dica && <small className="campo-dica">{dica}</small>}</div>)
}
function Alternar({ ativo, aoMudar, titulo, descricao }) {
  return (<div className="toggle-box"><div><b>{titulo}</b>{descricao && <small>{descricao}</small>}</div><button type="button" role="switch" aria-checked={ativo} aria-label={titulo} className={`switch${ativo ? ' on' : ''}`} onClick={() => aoMudar(!ativo)}><span className="bola" /></button></div>)
}
function SeletorCor({ label, valor, padrao, aoMudar, atalhos }) {
  const id = useId()
  return (<div className="campo"><label className="campo-label" htmlFor={id}>{label}</label><div className="cor-row"><input id={id} type="color" value={cor(valor, padrao)} onChange={(e) => aoMudar(e.target.value)} /><code>{cor(valor, padrao)}</code></div>{atalhos && <div className="cor-presets">{atalhos.map((c) => (<button key={c} type="button" style={{ background: c }} title={c} aria-label={`Usar ${c}`} onClick={() => aoMudar(c)} />))}</div>}</div>)
}
function Faixa({ label, min, max, passo = 1, valor, padrao, aoMudar, sufixo = '', textoMin, textoMax }) {
  const id = useId(); const v = valor == null || valor === '' ? padrao : Number(valor)
  return (<div className="campo"><label className="campo-label" htmlFor={id} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{label}</span><span style={{ color: 'var(--azul)' }}>{v}{sufixo}</span></label><input id={id} type="range" className="slider" min={min} max={max} step={passo} value={Number.isFinite(v) ? v : padrao} onChange={(e) => aoMudar(Number(e.target.value))} />{(textoMin || textoMax) && <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#77808f', marginTop: 4 }}><span>{textoMin}</span><span>{textoMax}</span></div>}</div>)
}
function CartaoPaleta({ nome, tag, cores, aoEscolher, aoApagar }) {
  return (<button type="button" className="paleta" onClick={aoEscolher} title={`Aplicar ${nome}`}><span className="faixa">{cores.map((c) => <i key={c} style={{ background: c }} />)}</span><b>{nome}</b>{tag && <small>{tag}</small>}{aoApagar && <span className="apagar" role="button" title="Apagar paleta" onClick={(e) => { e.stopPropagation(); aoApagar() }}>✕</span>}</button>)
}

export default function Admin() {
  const [cfg, setCfg] = useState(null)
  const [videos, setVideos] = useState([])
  const [salvando, setSalvando] = useState(false)
  const [msg, setMsg] = useState('')
  const [erro, setErro] = useState('')
  const [sujo, setSujo] = useState(false)
  const [menuAberto, setMenuAberto] = useState(false)
  const [preVisualizacaoVertical, setPreVisualizacaoVertical] = useState(false)
  const [paletasSalvas, setPaletasSalvas] = useState([])
  const [ytLink, setYtLink] = useState('')
  const [ytTitulo, setYtTitulo] = useState('')
  const [ytPrecoNovo, setYtPrecoNovo] = useState('')
  const [ytPrecoAntigo, setYtPrecoAntigo] = useState('')
  const [ytPagamento, setYtPagamento] = useState('')
  const [ytSelo, setYtSelo] = useState('')
  const [arrastando, setArrastando] = useState(false)
  const refPrevia = useRef(null)
  const inputArquivo = useRef(null)
  const escala = useEscalaPrevia(refPrevia, preVisualizacaoVertical ? 720 : 1280, !!cfg)

  useEffect(() => { setPaletasSalvas(lerPaletasSalvas()) }, [])

  const carregar = useCallback(async () => {
    const [{ data: c, error: e1 }, { data: v, error: e2 }] = await Promise.all([
      supabase.from('config').select('*').eq('id', 1).single(),
      supabase.from('videos').select('*').order('ordem', { ascending: true }),
    ])
    if (e1) setErro('Erro ao carregar config: ' + e1.message)
    else if (c) setCfg({ ...PADRAO, ...c })
    if (e2) setErro('Erro ao carregar vídeos: ' + e2.message)
    else if (v) setVideos(v)
  }, [])
  useEffect(() => { carregar() }, [carregar])

  useEffect(() => {
    const h = (e) => { if (sujo) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [sujo])

  const mudarCfg = (patch) => { setCfg(c => ({ ...c, ...patch })); setSujo(true) }
  const mudarVideo = (id, patch) => { setVideos(vs => vs.map(x => x.id === id ? { ...x, ...patch } : x)); setSujo(true) }
  const fecharMenu = () => setMenuAberto(false)

  const salvar = async () => {
    if (!cfg) return
    setSalvando(true); setErro(''); setMsg('')
    const { id, created_at, ...dados } = cfg
    const { error } = await supabase.from('config').update(dados).eq('id', 1)
    setSalvando(false)
    if (error) { setErro('Erro ao salvar: ' + error.message); return }
    setMsg('✅ Salvo! A TV atualiza em até 7 segundos.'); setSujo(false)
    setTimeout(() => setMsg(''), 4000)
  }

  const salvarVideo = async (v) => {
    const { error } = await supabase.from('videos').update({
      titulo: v.titulo, video_url: v.video_url, youtube_url: v.youtube_url, youtube_id: v.youtube_id,
      preco_antigo: v.preco_antigo, preco_novo: v.preco_novo, pagamento: v.pagamento, selo: v.selo, whatsapp: v.whatsapp, ativo: v.ativo, ordem: v.ordem,
    }).eq('id', v.id)
    if (error) { setErro('Erro ao salvar vídeo: ' + error.message); return }
    setMsg('✅ Vídeo salvo!'); setSujo(false)
    setTimeout(() => setMsg(''), 3000)
  }

  const alternarAtivo = async (v) => {
    const { error } = await supabase.from('videos').update({ ativo: !v.ativo }).eq('id', v.id)
    if (error) { setErro(error.message); return }
    setVideos(vs => vs.map(x => x.id === v.id ? { ...x, ativo: !x.ativo } : x))
  }

  const mover = async (index, dir) => {
    const novo = [...videos]; const j = index + dir
    if (j < 0 || j >= novo.length) return
    const a = novo[index]; const b = novo[j]
    const ordemA = a.ordem ?? index; const ordemB = b.ordem ?? j
    novo[index] = { ...b, ordem: ordemA }; novo[j] = { ...a, ordem: ordemB }
    setVideos(novo)
    await supabase.from('videos').update({ ordem: ordemA }).eq('id', b.id)
    await supabase.from('videos').update({ ordem: ordemB }).eq('id', a.id)
  }

  const deletarVideo = async (id) => {
    if (!confirm('Apagar esse vídeo?')) return
    const { error } = await supabase.from('videos').delete().eq('id', id)
    if (error) setErro(error.message); else carregar()
  }

  const addYoutube = async () => {
    if (!ytLink.trim()) return setErro('Cole o link do YouTube primeiro')
    if (!ytId(ytLink)) return setErro('Esse link não é do YouTube')
    const { error } = await supabase.from('videos').insert([{ titulo: ytTitulo || 'VÍDEO DO YOUTUBE', video_url: ytLink, youtube_url: ytLink, youtube_id: ytId(ytLink), preco_novo: ytPrecoNovo, preco_antigo: ytPrecoAntigo, pagamento: ytPagamento, selo: ytSelo, ativo: true, ordem: videos.length }])
    if (error) return setErro(error.message)
    setYtLink(''); setYtTitulo(''); setYtPrecoNovo(''); setYtPrecoAntigo(''); setYtPagamento(''); setYtSelo('')
    setMsg('✅ Vídeo do YouTube adicionado!'); carregar()
  }

  const enviarArquivo = async (file) => {
    if (!file) return
    setMsg('Enviando MP4...'); setErro('')
    const nome = Date.now() + '-' + file.name.replace(/[^a-zA-Z0-9.-]/g, '')
    const { error: upErr } = await supabase.storage.from(BUCKET).upload(nome, file)
    if (upErr) return setErro('Erro upload: ' + upErr.message)
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(nome)
    const { error } = await supabase.from('videos').insert([{ titulo: file.name, video_url: data.publicUrl, ativo: true, ordem: videos.length }])
    if (error) return setErro(error.message)
    setMsg('✅ MP4 enviado!'); carregar()
  }

  const aplicarPaleta = (painel, destaque) => {
    mudarCfg({ cor_painel_esquerdo: painel, cor_topo_fundo: destaque, cor_topo_texto: painel, cor_letreiro_fundo: destaque, cor_letreiro_texto: painel, cor_rodape_fundo: painel, cor_rodape_texto: destaque, cor_titulo: destaque, cor_preco: destaque, cor_barra_progresso: destaque, cor_faixa_oferta_fundo: destaque, cor_faixa_oferta_texto: painel })
  }
  const salvarPaletaAtual = () => {
    const nome = prompt('Nome da sua paleta:'); if (!nome) return
    const cores = {}; CAMPOS_PALETA.forEach(k => cores[k] = cfg[k])
    const nova = { nome, tag: 'Minha paleta', painel: cfg.cor_painel_esquerdo, destaque: cfg.cor_topo_fundo, cores }
    const lista = [...paletasSalvas, nova]; setPaletasSalvas(lista); localStorage.setItem(CHAVE_PALETAS, JSON.stringify(lista))
  }
  const aplicarPaletaSalva = (p) => mudarCfg({ ...p.cores })
  const apagarPaletaSalva = (i) => { const lista = paletasSalvas.filter((_, j) => j !== i); setPaletasSalvas(lista); localStorage.setItem(CHAVE_PALETAS, JSON.stringify(lista)) }

  if (!cfg) return <div style={{ padding: 20, textAlign: 'center', background: '#111', color: '#fff', minHeight: '100vh' }}>Carregando...</div>

  const qrLink = cfg.qr_tipo === 'whatsapp' ? `https://wa.me/${(cfg.whatsapp_loja || '').replace(/\D/g, '')}?text=${encodeURIComponent(cfg.whatsapp_mensagem || '')}` : cfg.qr_tipo === 'instagram' ? (cfg.instagram_url || '') : (cfg.qr_link || '')
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${numero(cfg.qr_tamanho, 130)}x${numero(cfg.qr_tamanho, 130)}&color=${soHex(cfg.qr_cor)}&bgcolor=${soHex(cfg.qr_fundo)}&data=${encodeURIComponent(qrLink || 'https://wa.me/31982517147')}`
  const contrasteQr = contraste(cfg.qr_cor, cfg.qr_fundo)
  const corTopo = cor(cfg.cor_topo_fundo, '#FFC98A'); const corTopoTexto = cor(cfg.cor_topo_texto, '#0A1E3C')
  const corPainel = cor(cfg.cor_painel_esquerdo, '#0A1E3C'); const corLetreiro = cor(cfg.cor_letreiro_fundo, '#FFC98A'); const corLetreiroTexto = cor(cfg.cor_letreiro_texto, '#0A1E3C')
  const corRodape = cor(cfg.cor_rodape_fundo, '#0A1E3C'); const corRodapeTexto = cor(cfg.cor_rodape_texto, '#FFFFFF')
  const vAtivo = videos.find(v => v.ativo) || videos[0]
  const tamanhoTopo = numero(cfg.tamanho_topo, 28); const tamanhoTitulo = numero(cfg.tamanho_titulo, 68); const tamanhoPreco = numero(cfg.tamanho_preco, 84); const tamanhoLetreiro = numero(cfg.tamanho_letreiro, 20)

  const css = `
@import url('https://fonts.googleapis.com/css2?family=Anton&family=Archivo+Black&family=Alfa+Slab+One&family=Bangers&family=Barlow+Condensed:wght@700;800&family=Bebas+Neue&family=Fredoka:wght@600;700&family=Inter:wght@400;500;600;700;800;900&family=Lilita+One&family=Luckiest+Guy&family=Montserrat:wght@700;800;900&family=Poppins:wght@700;800;900&family=Righteous&family=Roboto+Condensed:wght@700&family=Russo+One&family=Titan+One&display=swap');
:root{--fundo:#0e1014;--card:#181a20;--caixa:#101216;--borda:#272b33;--texto:#f1f3f6;--suave:#9aa2b0;--azul:#7cc4ff;--verde:#25D366;--verm:#ff6b6b;--ambar:#FFC98A;--raio:14px}
*{box-sizing:border-box} body{margin:0}
.app{display:flex;min-height:100vh;background:var(--fundo);font-family:Inter,system-ui,sans-serif;color:var(--texto);font-size:14px}
.side{width:236px;background:#0b0c10;padding:16px 12px;flex-shrink:0;display:flex;flex-direction:column;gap:2px;position:sticky;top:0;height:100vh;border-right:1px solid #1a1d24;overflow-y:auto;z-index:60}
.logo{font-size:19px;font-weight:900;margin-bottom:18px;padding:6px;display:flex;justify-content:space-between;align-items:center} .logo b{color:var(--azul);font-size:26px}
.side button,.side a{width:100%;text-align:left;padding:10px 12px;border:0;border-radius:10px;background:transparent;color:#b9c0cc;font-size:14px;cursor:pointer;display:block;text-decoration:none;font-family:inherit}
.side button.ativo{background:var(--azul);color:#000;font-weight:800}
.side .rotulo{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#5d6675;margin:14px 12px 4px}
.side a.atalho{padding:7px 12px;font-size:13px}
.side .fim{margin-top:auto;border-top:1px solid #1a1d24;padding-top:8px}
.barra-mobile{display:none} .overlay{display:none} .menu-fechar{display:none}
.main{flex:1;min-width:0;padding:0 18px 96px;display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:16px;align-items:start}
.topo{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;position:sticky;top:0;z-index:45;background:var(--fundo);padding:14px 2px;border-bottom:1px solid #1a1d24}
.topo h1{margin:0;font-size:22px} .topo .user{font-size:14px;color:#c8cfda;display:flex;gap:12px;align-items:center}
.col{background:var(--card);border-radius:var(--raio);padding:16px;display:flex;flex-direction:column;gap:12px;min-width:0}
.secao{background:var(--caixa);border:1px solid var(--borda);border-radius:var(--raio);padding:16px;scroll-margin-top:80px}
.secao-titulo{margin:0 0 4px;font-size:17px;display:flex;align-items:center;gap:10px}
.secao-num{background:var(--azul);color:#000;font-weight:900;font-size:13px;width:26px;height:26px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
.secao-desc{margin:0 0 14px;color:var(--suave);font-size:13px}
.campo{display:block;margin-bottom:12px;min-width:0} .campo-label{font-size:13px;color:#c9d0da;display:block;margin-bottom:6px;font-weight:600} .campo-dica{display:block;color:var(--suave);font-size:12px;margin-top:5px}
.input,input[type=text],input[type=number],select{width:100%;padding:11px 12px;background:#0b0c10;border:1px solid #2b3039;color:var(--texto);border-radius:10px;font-size:14px;font-family:inherit;outline:none}
.input:focus,input:focus,select:focus{border-color:var(--azul)}
input[type=range].slider{width:100%;accent-color:var(--azul)}
.linha{display:grid;grid-template-columns:1fr 1fr;gap:14px} .linha-3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px}
.botao{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:11px 16px;border:0;border-radius:10px;font:700 14px Inter,sans-serif;cursor:pointer;text-decoration:none;color:#000;background:var(--azul);white-space:nowrap}
.botao:disabled{opacity:.55;cursor:not-allowed} .botao.escuro{background:#2b3039;color:#eee} .botao.vermelho{background:#FF0000;color:#fff} .botao.cheio{width:100%}
.aviso{padding:10px 12px;border-radius:10px;font-size:13px;margin-bottom:12px} .aviso.ambar{background:rgba(255,201,138,.12);color:var(--ambar);border:1px solid rgba(255,201,138,.35)} .aviso.erro{background:rgba(255,107,107,.12);color:var(--verm);border:1px solid rgba(255,107,107,.4)} .aviso.ok{background:rgba(37,211,102,.12);color:var(--verde);border:1px solid rgba(37,211,102,.4)}
.yt-box{background:#0b0c10;border:1px solid #2b3039;border-radius:12px;padding:14px} .yt-box>b{font-size:15px} .yt-box>small{color:var(--suave);display:block;margin:3px 0 12px}
.yt-previa{display:flex;gap:10px;align-items:center;margin-bottom:10px} .yt-previa img{width:110px;height:62px;border-radius:6px;object-fit:cover}
.vitem{display:block;padding:16px 0;border-top:1px solid #22262d}
.vthumb{width:100%;height:160px;object-fit:cover;border-radius:8px;background:#0b0c10;display:flex;align-items:center;justify-content:center;font-size:20px;margin-bottom:12px}
.vitem .info{width:100%;min-width:0} .vitem .info>small{color:var(--suave);font-size:11px;display:block;margin-bottom:6px} .vitem .mini{width:100%;margin-top:6px;padding:8px 10px;font-size:13px} .vitem .precos{display:flex;gap:6px;margin-top:6px}
.vitem .acoes{display:flex;flex-direction:row;flex-wrap:wrap;gap:8px;margin-top:12px} .vitem .acoes button{background:transparent;border:1px solid #2b3039;color:#c8cfda;border-radius:8px;padding:8px 12px;font:700 12px Inter,sans-serif;cursor:pointer;white-space:nowrap;flex:1} .vitem .acoes button.ativa{border-color:var(--verde);color:var(--verde)} .vitem .acoes button:disabled{opacity:.35}
.drop{border:2px dashed #2f6fa8;border-radius:12px;padding:22px;text-align:center;color:var(--azul);cursor:pointer;background:#0b0c10} .drop.sobre,.drop:hover{border-color:var(--azul);background:rgba(124,196,255,.06)}
.toggle-box{background:#0b0c10;border:1px solid #2b3039;border-radius:12px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px} .toggle-box b{font-size:14px;display:block} .toggle-box small{color:var(--suave);display:block}
.switch{position:relative;width:54px;height:30px;flex-shrink:0;cursor:pointer;border:0;border-radius:99px;background:#343943;padding:0} .switch.on{background:var(--verde)} .switch .bola{position:absolute;top:3px;left:3px;width:24px;height:24px;background:#fff;border-radius:50%;transition:left .2s} .switch.on .bola{left:27px}
.cor-row{display:flex;gap:10px;align-items:center} .cor-row input[type=color]{width:46px;height:36px;padding:2px;background:#0b0c10;border:1px solid #2b3039;border-radius:8px;cursor:pointer} .cor-row code{font:600 13px monospace;color:#c8cfda}
.cor-presets{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap} .cor-presets button{width:26px;height:26px;border-radius:50%;border:2px solid rgba(255,255,255,.25);cursor:pointer;padding:0}
.paletas{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:10px} .paleta{cursor:pointer;border:1px solid #2b3039;border-radius:12px;padding:8px;text-align:left;background:#0b0c10;color:#eee;font:inherit;position:relative} .paleta:hover{border-color:var(--azul)} .paleta .faixa{height:44px;border-radius:8px;overflow:hidden;display:flex;margin-bottom:8px} .paleta .faixa i{flex:1} .paleta b{display:block;font-size:12px} .paleta small{display:block;color:var(--suave);font-size:11px} .paleta .apagar{position:absolute;top:4px;right:4px;width:20px;height:20px;border-radius:50%;border:0;background:rgba(0,0,0,.65);color:#fff;cursor:pointer}
.previa{position:sticky;top:80px;background:var(--card);border-radius:var(--raio);padding:14px} .previa h3{margin:0 0 12px;font-size:14px}
.barra-fixa{position:fixed;bottom:0;left:236px;right:0;background:#111;padding:12px 18px;display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid #222;z-index:40}
.barra-fixa .botoes{display:flex;gap:8px}
.msg{position:fixed;top:70px;left:50%;transform:translateX(-50%);background:#d4edda;color:#000;padding:10px 16px;border-radius:8px;font-weight:700;z-index:99;max-width:92vw;text-align:center}
@media (max-width:1000px){
  .side{position:fixed;left:0;top:0;bottom:0;transform:translateX(-110%);transition:transform .25s ease;box-shadow:20px 0 60px rgba(0,0,0,.6)}
  .side.aberto{transform:translateX(0)}
  .overlay{display:block;position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:50}
  .menu-fechar{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border:0;border-radius:8px;background:#2b3039;color:#fff;cursor:pointer;font-size:16px;flex-shrink:0}
  .barra-mobile{display:flex}
  .main{grid-template-columns:1fr;padding:0 12px 170px}
  .topo{padding:12px 2px}
  .topo h1{font-size:18px}
  .previa{position:static}
  .linha,.linha-3{grid-template-columns:1fr}
  .vitem .precos{flex-direction:column}
  .barra-fixa{left:0;right:0;flex-direction:column;align-items:stretch;padding:10px 12px;gap:8px}
  .barra-fixa .botoes{flex-direction:column;width:100%}
  .barra-fixa .botoes .botao{width:100%;padding:13px}
  .vitem .acoes button{flex:1 1 40%}
}
`

  const estiloPainel = cfg.painel_estilo === 'vidro' ? { background: hexRgba(corPainel, 0.82), backdropFilter: 'blur(10px)' } : cfg.painel_estilo === 'gradiente' ? { background: `linear-gradient(180deg, ${corPainel}, #000)` } : { background: corPainel }

  return (<div className="app"><PWAMeta /><style>{css}</style>
    {msg && <div className="msg">{msg}</div>}
    {menuAberto && <div className="overlay" onClick={fecharMenu} />}
    <div className={`side${menuAberto ? ' aberto' : ''}`}>
      <div className="logo"><span><b>C</b> ConnectMedia</span><button type="button" className="menu-fechar" onClick={fecharMenu}>✕</button></div>
      <button className="ativo" onClick={fecharMenu}>⊞ Visão Geral</button>
      <div className="rotulo">Atalhos</div>
      <a className="atalho" href="#videos" onClick={fecharMenu}>1. Vídeos da TV</a>
      <a className="atalho" href="#barra" onClick={fecharMenu}>2. Barra lateral</a>
      <a className="atalho" href="#letreiro" onClick={fecharMenu}>3. Letreiro</a>
      <a className="atalho" href="#qr" onClick={fecharMenu}>4. QR Code</a>
      <a className="atalho" href="#rodape" onClick={fecharMenu}>5. Rodapé</a>
      <a className="atalho" href="#redes" onClick={fecharMenu}>6. Redes sociais</a>
      <a className="atalho" href="#paletas" onClick={fecharMenu}>7. Paletas</a>
      <a className="atalho" href="#textos" onClick={fecharMenu}>8. Textos</a>
      <div className="fim"><button>⛑ Suporte</button><button>⚙ Configurações</button><button>← Sair</button></div>
    </div>

    <div className="main">
      <div className="topo"><h1>Personalização e Conteúdo de Tela</h1><div className="user"><span>👤 Carlos Mendes</span><span>🔔</span><button className="botao escuro" onClick={() => setMenuAberto(true)}>☰ Menu</button></div></div>

      <div className="col">
        {erro && <div className="aviso erro">{erro} <button onClick={() => setErro('')} style={{ background: 'none', border: 0, color: 'inherit', cursor: 'pointer', float: 'right' }}>✕</button></div>}
        {msg && <div className="aviso ok">{msg}</div>}

        <Secao id="videos" numero="1" titulo="Vídeos da TV" descricao="YouTube, link MP4 ou arquivo. Cada vídeo tem Salvar, Pausar, Subir, Descer e Apagar.">
          <div className="yt-box">
            <b>▶ Adicionar vídeo do YouTube</b><small>Cole o link, título, preços, pagamento e selo.</small>
            <Campo label="🔗 Link do YouTube"><input className="input" value={ytLink} onChange={e => setYtLink(e.target.value)} placeholder="https://www.youtube.com/watch?v=... ou https://youtu.be/..." /></Campo>
            {ytId(ytLink) && <div className="yt-previa"><img src={`https://i.ytimg.com/vi/${ytId(ytLink)}/mqdefault.jpg`} alt="" /><small style={{ color: '#7cc4ff' }}>✅ Vídeo encontrado!</small></div>}
            <Campo label="Título do vídeo"><input className="input" value={ytTitulo} onChange={e => setYtTitulo(e.target.value)} placeholder="Ex: iPhone 14 Pro - Oferta" /></Campo>
            <div className="linha"><Campo label="Preço antigo"><input className="input" value={ytPrecoAntigo} onChange={e => setYtPrecoAntigo(e.target.value)} placeholder="R$ 3.499" /></Campo><Campo label="Preço novo"><input className="input" value={ytPrecoNovo} onChange={e => setYtPrecoNovo(e.target.value)} placeholder="R$ 1.999" /></Campo></div>
            <div className="linha"><Campo label="Pagamento"><input className="input" value={ytPagamento} onChange={e => setYtPagamento(e.target.value)} placeholder="Ex: 10x sem juros / PIX" /></Campo><Campo label="Selo"><input className="input" value={ytSelo} onChange={e => setYtSelo(e.target.value)} placeholder="Ex: PAGUE NO PIX" /></Campo></div>
            <button className="botao vermelho cheio" onClick={addYoutube}>▶ ADICIONAR VÍDEO DO YOUTUBE</button>
          </div>

          <div className="drop" onClick={() => inputArquivo.current?.click()} onDragOver={(e) => { e.preventDefault(); setArrastando(true) }} onDragLeave={() => setArrastando(false)} onDrop={(e) => { e.preventDefault(); setArrastando(false); enviarArquivo(e.dataTransfer.files[0]) }}>
            Arraste e Solte Vídeos Aqui ou Clique para enviar MP4
            <input ref={inputArquivo} type="file" accept="video/mp4,video/*" hidden onChange={e => enviarArquivo(e.target.files[0])} />
          </div>

          {videos.map((v, i) => (
            <div key={v.id} className="vitem">
              {thumb(v.video_url) ? <img className="vthumb" src={thumb(v.video_url)} alt="" /> : <div className="vthumb">▶</div>}
              <div className="info"><b>{v.titulo || 'Sem título'}</b><small>{v.preco_novo || 'Sem preço'} • {v.video_url?.includes('youtube') || v.video_url?.includes('youtu.be') ? 'YouTube' : 'MP4'} • {v.ativo ? 'Na TV' : 'Pausado'}</small>
                <input className="input mini" value={v.titulo || ''} onChange={e => mudarVideo(v.id, { titulo: e.target.value })} placeholder="Título" />
                <input className="input mini" value={v.video_url || ''} onChange={e => mudarVideo(v.id, { video_url: e.target.value })} placeholder="Link YouTube ou MP4" />
                <div className="precos"><input className="input" value={v.preco_antigo || ''} onChange={e => mudarVideo(v.id, { preco_antigo: e.target.value })} placeholder="Preço antigo" /><input className="input" value={v.preco_novo || ''} onChange={e => mudarVideo(v.id, { preco_novo: e.target.value })} placeholder="Preço novo" /></div>
                <div className="precos"><input className="input" value={v.pagamento || ''} onChange={e => mudarVideo(v.id, { pagamento: e.target.value })} placeholder="Pagamento ex: 10x sem juros / PIX" /><input className="input" value={v.selo || ''} onChange={e => mudarVideo(v.id, { selo: e.target.value })} placeholder="Selo ex: PAGUE NO PIX" /></div>
                <input className="input mini" value={v.whatsapp || ''} onChange={e => mudarVideo(v.id, { whatsapp: e.target.value })} placeholder="WhatsApp desse vídeo (opcional)" />
              </div>
              <div className="acoes">
                <button onClick={() => salvarVideo(v)}>💾 Salvar</button>
                <button className={v.ativo ? 'ativa' : ''} onClick={() => alternarAtivo(v)}>{v.ativo ? '⏸ Pausar' : '▶ Na TV'}</button>
                <button disabled={i === 0} onClick={() => mover(i, -1)}>↑ Subir</button>
                <button disabled={i === videos.length - 1} onClick={() => mover(i, 1)}>↓ Descer</button>
                <button onClick={() => deletarVideo(v.id)}>🗑 Apagar</button>
              </div>
            </div>
          ))}
        </Secao>

        <Secao id="barra" numero="2" titulo="Barra lateral" descricao="Faixa esquerda da TV. Desligar deixa o vídeo em tela cheia.">
          <Alternar ativo={!!cfg.mostrar_painel_esquerdo} aoMudar={(v) => mudarCfg({ mostrar_painel_esquerdo: v })} titulo={cfg.mostrar_painel_esquerdo ? 'Barra lateral: LIGADA' : 'Barra lateral: DESLIGADA - Vídeo em tela cheia'} descricao="Aparece título e preço do lado esquerdo" />
          <Alternar ativo={!!cfg.mostrar_titulo} aoMudar={(v) => mudarCfg({ mostrar_titulo: v })} titulo="Mostrar título na barra" />
          <div className="linha">
            <Campo label="Estilo da barra"><select value={cfg.painel_estilo || 'gradiente'} onChange={e => mudarCfg({ painel_estilo: e.target.value })}><option value="solido">Sólida</option><option value="gradiente">Gradiente</option><option value="vidro">Vidro - vídeo aparece atrás</option></select></Campo>
            <Campo label="Fonte do título"><select value={cfg.fonte_titulo || 'Anton'} onChange={e => mudarCfg({ fonte_titulo: e.target.value })}>{FONTES.map(f => <option key={f} value={f}>{f}</option>)}</select></Campo>
          </div>
          <div className="linha">
            <SeletorCor label="Cor da barra lateral" valor={cfg.cor_painel_esquerdo} padrao="#0A1E3C" aoMudar={(v) => mudarCfg({ cor_painel_esquerdo: v })} />
            <SeletorCor label="Cor do título / preço" valor={cfg.cor_titulo} padrao="#FFC98A" aoMudar={(v) => mudarCfg({ cor_titulo: v, cor_preco: v })} />
          </div>
        </Secao>

        <Secao id="letreiro" numero="3" titulo="Letreiro" descricao="Texto que passa embaixo. A cor da letra e do fundo são separadas.">
          <Campo label="Texto do letreiro"><input className="input" value={cfg.ticker_texto || ''} onChange={e => mudarCfg({ ticker_texto: e.target.value })} /></Campo>
          <div className="linha">
            <Faixa label="Velocidade do letreiro" min={5} max={40} valor={cfg.velocidade_letreiro} padrao={18} aoMudar={(v) => mudarCfg({ velocidade_letreiro: v })} textoMin="Rápida" textoMax="Lenta" />
            <Campo label="Direção"><select value={cfg.direcao_letreiro || 'esquerda'} onChange={e => mudarCfg({ direcao_letreiro: e.target.value })}><option value="esquerda">Anda para a esquerda ←</option><option value="direita">Anda para a direita →</option></select></Campo>
          </div>
          <div className="linha">
            <SeletorCor label="🎨 Cor da LETRA do letreiro" valor={cfg.cor_letreiro_texto} padrao="#0A1E3C" aoMudar={(v) => mudarCfg({ cor_letreiro_texto: v })} atalhos={['#0A1E3C', '#FFFFFF', '#000000', '#FF0000', '#FFC98A', '#25D366', '#FFD700', '#00C2FF']} />
            <SeletorCor label="Cor do FUNDO do letreiro" valor={cfg.cor_letreiro_fundo} padrao="#FFC98A" aoMudar={(v) => mudarCfg({ cor_letreiro_fundo: v, cor_faixa_oferta_fundo: v })} />
          </div>
          <div style={{ padding: 10, borderRadius: 8, background: corLetreiro, color: corLetreiroTexto, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden' }}>Prévia: {cfg.ticker_texto || 'TROCA DE TELA R$ 99 - APPLE - SAMSUNG'}</div>
          <div style={{ marginTop: 12 }}><Faixa label="Tamanho da letra do letreiro" min={10} max={40} valor={cfg.tamanho_letreiro} padrao={20} aoMudar={(v) => mudarCfg({ tamanho_letreiro: v })} sufixo="px" /></div>
        </Secao>

        <Secao id="qr" numero="4" titulo="QR Code" descricao="Para onde aponta, tamanho e cores. Se o contraste ficar baixo, a câmera pode não ler.">
          <Alternar ativo={!!cfg.mostrar_qr} aoMudar={(v) => mudarCfg({ mostrar_qr: v })} titulo="Mostrar QR Code na TV" />
          <div className="linha">
            <Campo label="Para onde aponta"><select value={cfg.qr_tipo || 'whatsapp'} onChange={e => mudarCfg({ qr_tipo: e.target.value })}><option value="whatsapp">WhatsApp da loja</option><option value="instagram">Instagram</option><option value="link">Outro link</option></select></Campo>
            <Faixa label="Tamanho" min={80} max={220} valor={cfg.qr_tamanho} padrao={130} aoMudar={(v) => mudarCfg({ qr_tamanho: v })} sufixo="px" />
          </div>
          {cfg.qr_tipo === 'link' && <Campo label="Link"><input className="input" value={cfg.qr_link || ''} onChange={e => mudarCfg({ qr_link: e.target.value })} placeholder="https://..." /></Campo>}
          <Campo label="Mensagem pronta do WhatsApp"><input className="input" value={cfg.whatsapp_mensagem || ''} onChange={e => mudarCfg({ whatsapp_mensagem: e.target.value })} /></Campo>
          <Campo label="Texto embaixo do QR"><input className="input" value={cfg.qr_label || ''} onChange={e => mudarCfg({ qr_label: e.target.value })} /></Campo>
          <div className="linha"><SeletorCor label="Cor do código" valor={cfg.qr_cor} padrao="#000000" aoMudar={(v) => mudarCfg({ qr_cor: v })} /><SeletorCor label="Cor do fundo" valor={cfg.qr_fundo} padrao="#FFFFFF" aoMudar={(v) => mudarCfg({ qr_fundo: v })} /></div>
          {contrasteQr < 4.5 && <div className="aviso ambar">⚠️ Contraste baixo ({contrasteQr.toFixed(1)}:1). A câmera pode não ler. Deixe o código escuro e o fundo claro.</div>}
        </Secao>

        <Secao id="rodape" numero="5" titulo="Barra do rodapé" descricao="Texto, altura e cores do rodapé da TV.">
          <Alternar ativo={!!cfg.mostrar_rodape} aoMudar={(v) => mudarCfg({ mostrar_rodape: v })} titulo="Mostrar rodapé" />
          <Campo label="Texto do rodapé"><input className="input" value={cfg.rodape_texto || ''} onChange={e => mudarCfg({ rodape_texto: e.target.value })} /></Campo>
          <div className="linha"><Faixa label="Altura da barra" min={28} max={80} valor={cfg.rodape_altura} padrao={38} aoMudar={(v) => mudarCfg({ rodape_altura: v })} sufixo="px" /><Faixa label="Tamanho da letra" min={10} max={30} valor={cfg.tamanho_rodape} padrao={14} aoMudar={(v) => mudarCfg({ tamanho_rodape: v })} sufixo="px" /></div>
          <div className="linha"><SeletorCor label="Cor do fundo" valor={cfg.cor_rodape_fundo} padrao="#0A1E3C" aoMudar={(v) => mudarCfg({ cor_rodape_fundo: v })} /><SeletorCor label="Cor da letra" valor={cfg.cor_rodape_texto} padrao="#FFFFFF" aoMudar={(v) => mudarCfg({ cor_rodape_texto: v })} /></div>
          <div style={{ height: numero(cfg.rodape_altura, 38), background: corRodape, color: corRodapeTexto, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: numero(cfg.tamanho_rodape, 14), borderRadius: 8 }}>Prévia: {cfg.rodape_texto || `Siga-nos: ${cfg.instagram_nome || '@negrets.celulares'}`}</div>
        </Secao>

        <Secao id="redes" numero="6" titulo="Ícones e redes sociais" descricao="WhatsApp e Instagram que aparecem na TV.">
          <Alternar ativo={!!cfg.mostrar_icones} aoMudar={(v) => mudarCfg({ mostrar_icones: v })} titulo="Mostrar ícones WhatsApp / Instagram" />
          <div className="linha"><Campo label="WhatsApp da loja"><input className="input" value={cfg.whatsapp_loja || ''} onChange={e => mudarCfg({ whatsapp_loja: e.target.value })} /></Campo><Campo label="Instagram @"><input className="input" value={cfg.instagram_nome || ''} onChange={e => mudarCfg({ instagram_nome: e.target.value })} /></Campo></div>
          <Campo label="Link do perfil Instagram"><input className="input" value={cfg.instagram_url || ''} onChange={e => mudarCfg({ instagram_url: e.target.value })} /></Campo>
        </Secao>

        <Secao id="paletas" numero="7" titulo="Paletas de cores" descricao="Um clique aplica tudo. Salve a sua combinação para usar depois.">
          <div className="paletas">{PALETAS.map(p => <CartaoPaleta key={p.nome} nome={p.nome} tag={p.tag} cores={[p.painel, p.destaque, '#FFFFFF']} aoEscolher={() => aplicarPaleta(p.painel, p.destaque)} />)}</div>
          {paletasSalvas.length > 0 && <><p style={{ margin: '14px 0 8px', fontWeight: 700 }}>Minhas paletas</p><div className="paletas">{paletasSalvas.map((p, i) => <CartaoPaleta key={i} nome={p.nome} tag={p.tag} cores={[p.painel, p.destaque, '#FFFFFF']} aoEscolher={() => aplicarPaletaSalva(p)} aoApagar={() => apagarPaletaSalva(i)} />)}</div></>}
          <button className="botao escuro" style={{ marginTop: 14 }} onClick={salvarPaletaAtual}>💾 Salvar as cores atuais como paleta</button>
        </Secao>

        <Secao id="textos" numero="8" titulo="Textos e tamanhos" descricao="Cabeçalho e propaganda quando não há vídeo.">
          <Campo label="Texto do cabeçalho"><input className="input" value={cfg.topo_texto || ''} onChange={e => mudarCfg({ topo_texto: e.target.value })} /></Campo>
          <Campo label="Texto de promoção"><input className="input" value={cfg.propaganda_titulo || ''} onChange={e => mudarCfg({ propaganda_titulo: e.target.value })} /></Campo>
          <div className="linha-3"><Campo label="Tamanho cabeçalho"><input className="input" type="number" value={cfg.tamanho_topo || 28} onChange={e => mudarCfg({ tamanho_topo: Number(e.target.value) })} /></Campo><Campo label="Tamanho título"><input className="input" type="number" value={cfg.tamanho_titulo || 68} onChange={e => mudarCfg({ tamanho_titulo: Number(e.target.value) })} /></Campo><Campo label="Tamanho preço"><input className="input" type="number" value={cfg.tamanho_preco || 84} onChange={e => mudarCfg({ tamanho_preco: Number(e.target.value) })} /></Campo></div>
          <div className="linha"><Campo label="Fonte cabeçalho"><select value={cfg.fonte_topo || 'Anton'} onChange={e => mudarCfg({ fonte_topo: e.target.value })}>{FONTES.map(f => <option key={f} value={f}>{f}</option>)}</select></Campo><Campo label="Fonte preço"><select value={cfg.fonte_preco || 'Anton'} onChange={e => mudarCfg({ fonte_preco: e.target.value })}>{FONTES.map(f => <option key={f} value={f}>{f}</option>)}</select></Campo></div>
        </Secao>
      </div>

      <div className="previa" ref={refPrevia}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><h3>Pré-visualização em tempo real</h3><button className="botao escuro" onClick={() => setPreVisualizacaoVertical(!preVisualizacaoVertical)}>{preVisualizacaoVertical ? '📺 16:9' : '📱 9:16'}</button></div>
        <div style={{ width: '100%', aspectRatio: preVisualizacaoVertical ? '9 / 16' : '16 / 9', background: '#000', borderRadius: 10, overflow: 'hidden', position: 'relative', fontFamily: fonte(cfg.fonte_titulo, 'Anton') }}>
          <img src={FOTO_PREVIA} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', inset: 0 }} />
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', transform: `scale(${escala || 0})`, transformOrigin: 'top left', width: preVisualizacaoVertical ? 720 : 1280, height: preVisualizacaoVertical ? 1280 : 720 }}>
            <div style={{ background: corTopo, color: corTopoTexto, textAlign: 'center', fontWeight: 900, fontSize: tamanhoTopo * ESCALA, padding: '10px 10px 6px', fontFamily: fonte(cfg.fonte_topo, 'Anton') }}>{cfg.topo_texto || 'NEGRET\'S ASSISTÊNCIA CELL'}</div>
            <div style={{ flex: 1, display: 'flex', position: 'relative' }}>
              {cfg.mostrar_painel_esquerdo && <div style={{ width: '38%', ...estiloPainel, padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                {cfg.mostrar_titulo && <div style={{ color: cor(cfg.cor_titulo, '#FFC98A'), fontSize: tamanhoTitulo * ESCALA, lineHeight: 1.05, textTransform: 'uppercase', fontFamily: fonte(cfg.fonte_titulo, 'Anton') }}>{cfg.propaganda_titulo || 'GRANDES OFERTAS'}</div>}
                {vAtivo?.preco_novo && <div style={{ color: cor(cfg.cor_preco, '#FFC98A'), fontSize: tamanhoPreco * ESCALA, fontWeight: 900, marginTop: 8, fontFamily: fonte(cfg.fonte_preco, 'Anton') }}>{vAtivo.preco_novo}</div>}
                {vAtivo?.selo && <div style={{ background: '#FFD700', color: '#000', display: 'inline-block', padding: '6px 10px', borderRadius: 8, fontWeight: 900, marginTop: 10, fontSize: 18 }}>{vAtivo.selo}</div>}
              </div>}
              {cfg.mostrar_qr && <div style={{ position: 'absolute', left: 14, bottom: 10, background: cor(cfg.qr_fundo, '#FFFFFF'), padding: 6, borderRadius: 8, textAlign: 'center' }}><img src={qrUrl} alt="QR" style={{ width: numero(cfg.qr_tamanho, 130), height: numero(cfg.qr_tamanho, 130), display: 'block' }} />{cfg.mostrar_icones && <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 4 }}><span style={{ width: 22, height: 22, display: 'block' }}><IconeWhatsApp /></span><span style={{ width: 22, height: 22, display: 'block' }}><IconeInstagram /></span></div>}<div style={{ fontSize: 11, color: '#000' }}>{cfg.qr_label || ''}</div></div>}
            </div>
            <div style={{ background: corLetreiro, color: corLetreiroTexto, padding: '10px 10px 10px 180px', fontWeight: 800, fontSize: tamanhoLetreiro * ESCALA, whiteSpace: 'nowrap', overflow: 'hidden', fontFamily: fonte(cfg.fonte_letreiro, 'Inter') }}>{cfg.ticker_texto}</div>
            {cfg.mostrar_rodape && <div style={{ height: numero(cfg.rodape_altura, 38), background: corRodape, color: corRodapeTexto, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: numero(cfg.tamanho_rodape, 14) }}>{cfg.rodape_texto || `Siga-nos: ${cfg.instagram_nome || '@negrets.celulares'} | Acesse nosso site!`}</div>}
          </div>
        </div>
        <p style={{ fontSize: 12, color: '#aaa' }}>Mudou aqui, já muda na prévia. Salvou, muda na TV.</p>
        <InstallButton />
      </div>

      <div className="barra-fixa"><div style={{ fontSize: 13, whiteSpace: 'nowrap' }}>{sujo ? '● Alterações não salvas' : '✓ Tudo salvo'}</div><div className="botoes"><button className="botao escuro" onClick={() => carregar()}>Desfazer</button><button className="botao" onClick={salvar} disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar Alterações'}</button><a className="botao escuro" href="/outdoor" target="_blank">Pré-visualização</a></div></div>
    </div>
  </div>)
}
