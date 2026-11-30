'use client'
import { useEffect, useRef, useState } from 'react'

// Painel de LED em tela cheia: o letreiro estilo placa de LED que a TV mostra
// quando não há vídeo para passar (cfg.letreiro_led_ativo). Também é usado na
// prévia do painel admin: ao vivo dentro da prévia da TV e na caixinha de teste.
//
// Modelos: pontos, neon, classico, contorno, bloco, matriz, plasma, cromo,
//          sombra3d e onibus (placa âmbar de destino de ônibus).
// Animações: rolar_esquerda, rolar_direita, piscar e estatico — com "piscar junto" opcional.
// Layouts: tela_cheia (só letreiro), ponto_onibus (imagens em cima e letreiro na faixa
//          de baixo, como os painéis de parada de ônibus), faixa (imagens na tela toda
//          com faixa de letreiro embaixo) e sobre_imagem (letreiro por cima da imagem).

const REGEX_HEXA = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

const cor = (v, padrao) => (REGEX_HEXA.test(v || '') ? v : padrao)
// Número vindo do banco: null, vazio ou texto inválido caem no padrão
const numero = (v, padrao) => (v == null || v === '' || !Number.isFinite(Number(v)) ? padrao : Number(v))
const limita = (v, min, max) => Math.min(max, Math.max(min, v))
const fonte = (nome, padrao) => `"${(nome || padrao).replace(/["\\]/g, '')}", Impact, sans-serif`

function hexRgba(hex, alpha) {
  const h = cor(hex, '#000000').slice(1)
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`
}

// Estilos do painel. Cada página (TV e painel admin) inclui esta constante no
// próprio <style>, porque o CSS das duas telas é autocontido.
export const CSS_LED = `
@keyframes led-marq{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes led-marq-rev{from{transform:translateX(-50%)}to{transform:translateX(0)}}
@keyframes led-blink{0%,100%{opacity:1}50%{opacity:0}}
@keyframes led-plasma{from{transform:rotate(0deg) scale(1.15)}to{transform:rotate(180deg) scale(1.5)}}
.painel-led{position:absolute;inset:0;z-index:60;background:var(--led-fundo);display:flex;align-items:center;justify-content:center;overflow:hidden;container-type:size;--led-cap:14vw}
.painel-led.gradiente-fundo{background:linear-gradient(155deg,var(--led-fundo) 0%,var(--led-fundo2) 100%)}
/* Em telas giradas (totem vertical), vh/vw medem a tela e não a caixa do painel;
   onde o navegador entende container queries, o limite de tamanho usa a altura da própria caixa. */
.layout-ponto_onibus{--led-cap:10vh}
.layout-faixa{--led-cap:8vh}
@supports (font-size: 1cqh){
  .layout-ponto_onibus{--led-cap:11cqh}
  .layout-faixa{--led-cap:9cqh}
}
.painel-led .led-moldura{position:relative;width:100%;display:flex;flex-direction:column;justify-content:center;padding:2.5vh 2vw;min-width:0}
.modelo-pontos .led-moldura{margin:0 3vw;width:auto;border:10px dotted var(--led-acento);border-radius:12px;padding:4vh 2.5vw;box-shadow:0 0 5vh var(--led-acento-sombra),inset 0 0 6vh rgba(0,0,0,.55)}
.modelo-pontos::after{content:'';position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(circle,var(--led-fundo) 1.3px,transparent 1.45px);background-size:5px 5px}
.modelo-neon .led-linha{text-shadow:0 0 6px rgba(255,255,255,.4),0 0 14px var(--led-acento),0 0 40px var(--led-acento),0 0 80px var(--led-acento)}
.modelo-pontos .led-linha,.modelo-classico .led-linha{text-shadow:0 0 12px var(--led-acento-sombra),0 0 28px var(--led-acento-sombra)}
.modelo-contorno .led-linha{color:transparent;-webkit-text-stroke:var(--led-traco) var(--led-texto);text-shadow:none}
.modelo-bloco .led-linha{text-shadow:calc(var(--led-tam) * .075) calc(var(--led-tam) * .075) 0 var(--led-acento)}
/* matriz: grade de pontinhos por cima, como placas de matriz de LED */
.modelo-matriz .led-moldura{margin:0 4vw;width:auto;border:6px solid var(--led-acento);border-radius:14px;padding:4vh 3vw;box-shadow:inset 0 0 7vh rgba(0,0,0,.7),0 0 4vh var(--led-acento-sombra)}
.modelo-matriz::after{content:'';position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(circle,var(--led-fundo) 1.55px,transparent 1.7px);background-size:4px 4px}
.modelo-matriz .led-linha{letter-spacing:.06em;text-shadow:0 0 10px var(--led-acento-sombra)}
/* plasma: nuvens de cor girando atrás do texto */
.modelo-plasma::before{content:'';position:absolute;inset:-25%;background:radial-gradient(circle at 25% 30%,var(--led-acento) 0%,transparent 45%),radial-gradient(circle at 75% 70%,var(--led-acento) 0%,transparent 45%),radial-gradient(circle at 50% 50%,var(--led-acento-sombra) 0%,transparent 60%);filter:blur(30px);opacity:.55;animation:led-plasma 14s linear infinite alternate}
.modelo-plasma .led-moldura{position:relative;z-index:1}
.modelo-plasma .led-linha{text-shadow:0 0 8px rgba(255,255,255,.35),0 0 24px var(--led-acento),0 0 60px var(--led-acento)}
/* cromo: letra metálica (quando o navegador não aceita, fica brilho simples).
   O gradiente vai no elemento que carrega o texto (a linha parada ou o span do rolar),
   porque o recorte background-clip:text não acompanha elementos filhos animados. */
.modelo-cromo .led-linha{filter:drop-shadow(0 3px 6px rgba(0,0,0,.6));text-shadow:none}
@supports ((-webkit-background-clip:text) or (background-clip:text)){
  .modelo-cromo .led-track span,.modelo-cromo .led-fixa{background:linear-gradient(180deg,var(--led-texto) 0%,rgba(255,255,255,.55) 42%,var(--led-texto) 52%,rgba(0,0,0,.45) 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent}
}
/* sombra3d: letra com profundidade, bloco atrás de bloco */
.modelo-sombra3d .led-moldura{margin:0 5vw}
.modelo-sombra3d .led-linha{text-shadow:2px 2px 0 var(--led-acento),4px 4px 0 var(--led-acento),6px 6px 0 var(--led-acento),8px 8px 0 var(--led-acento),10px 10px 0 var(--led-acento),12px 12px 18px rgba(0,0,0,.55)}
/* onibus: placa âmbar de destino, moldura escura e grade de pontinhos grossa */
.modelo-onibus .led-moldura{margin:0 4vw;width:auto;border:4px solid rgba(255,255,255,.16);border-radius:10px;padding:3.5vh 2.5vw;background:rgba(0,0,0,.4);box-shadow:inset 0 0 5vh rgba(0,0,0,.8)}
.modelo-onibus::after{content:'';position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(circle,var(--led-fundo) 1.15px,transparent 1.3px);background-size:4px 4px}
.modelo-onibus .led-linha{letter-spacing:.08em;text-shadow:0 0 8px var(--led-acento-sombra)}
/* nos layouts com foto, os pontinhos ficam só na faixa do letreiro, nunca sobre a imagem */
.tem-imagem.layout-ponto_onibus.modelo-pontos::after,.tem-imagem.layout-ponto_onibus.modelo-matriz::after,.tem-imagem.layout-ponto_onibus.modelo-onibus::after{inset:auto 0 0 0;height:34%}
.tem-imagem.layout-faixa.modelo-pontos::after,.tem-imagem.layout-faixa.modelo-matriz::after,.tem-imagem.layout-faixa.modelo-onibus::after{inset:auto 0 0 0;height:27%}
.tem-imagem.layout-sobre_imagem.modelo-pontos::after,.tem-imagem.layout-sobre_imagem.modelo-matriz::after,.tem-imagem.layout-sobre_imagem.modelo-onibus::after{display:none}
.led-conteudo{display:flex;flex-direction:column;gap:1.4vh;min-width:0}
.led-pisca .led-conteudo{animation:led-blink var(--led-pisca-dur) steps(1,end) infinite}
.led-linha{font-family:var(--led-fonte);font-size:min(var(--led-tam),var(--led-cap));line-height:1.05;text-transform:uppercase;letter-spacing:.02em;white-space:nowrap;overflow:hidden;color:var(--led-texto);text-align:center}
.led-linha.segunda{font-size:calc(min(var(--led-tam),var(--led-cap)) * .52)}
.led-track{display:flex;will-change:transform;text-align:left}
.led-track span{white-space:nowrap;padding-right:6vw}
.led-fixa{white-space:nowrap}
.led-fixa.pisca-so{animation:led-blink var(--led-pisca-dur) steps(1,end) infinite}

/* ---------- layouts com imagens ---------- */
.led-img-area{position:absolute;inset:0;overflow:hidden;background:#020409}
.led-img{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .7s ease}
.led-img.ativa{opacity:1}
.led-img.aj-cobrir{object-fit:cover}
.led-img.aj-conter{object-fit:contain}
.led-img-dots{position:absolute;right:12px;bottom:10px;display:flex;gap:6px;z-index:5}
.led-img-dots i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.38)}
.led-img-dots i.ativa{background:#fff}
.led-vazio{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:#93a4bd;font:600 15px/1.4 Inter,sans-serif;text-align:center;padding:14px}
.tem-imagem.layout-ponto_onibus{flex-direction:column;align-items:stretch;justify-content:flex-start}
.tem-imagem.layout-ponto_onibus .led-img-area{position:relative;inset:auto;flex:1;min-height:0}
.tem-imagem.layout-ponto_onibus .led-banda{height:34%;flex-shrink:0;display:flex;align-items:center;overflow:hidden;background:var(--led-fundo)}
.gradiente-fundo.tem-imagem.layout-ponto_onibus .led-banda{background:linear-gradient(155deg,var(--led-fundo) 0%,var(--led-fundo2) 100%)}
.tem-imagem.layout-faixa .led-banda{position:absolute;left:0;right:0;bottom:0;height:27%;display:flex;align-items:center;overflow:hidden;background:var(--led-fundo-t);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
.tem-imagem.layout-sobre_imagem .led-sobre{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;justify-content:center;background:linear-gradient(180deg,rgba(0,0,0,.28),rgba(0,0,0,.6))}
.led-banda{position:relative;width:100%}
`

// Configurações que vêm do banco; qualquer valor estranho cai no padrão
const MODELOS = ['pontos', 'neon', 'classico', 'contorno', 'bloco', 'matriz', 'plasma', 'cromo', 'sombra3d', 'onibus']
const LAYOUTS = ['tela_cheia', 'ponto_onibus', 'faixa', 'sobre_imagem']
const ANIMACOES = ['rolar_esquerda', 'rolar_direita', 'piscar', 'estatico']
const AJUSTES_IMG = ['cobrir', 'conter']

export default function PainelLED({ cfg, demo = false }) {
  const refRaiz = useRef(null)
  const [copias, setCopias] = useState(3)
  const [idxImg, setIdxImg] = useState(0)

  const modelo = MODELOS.includes(cfg.letreiro_led_modelo) ? cfg.letreiro_led_modelo : 'pontos'
  const layout = LAYOUTS.includes(cfg.letreiro_led_layout) ? cfg.letreiro_led_layout : 'tela_cheia'
  const ajuste = AJUSTES_IMG.includes(cfg.letreiro_led_imagem_ajuste) ? cfg.letreiro_led_imagem_ajuste : 'cobrir'
  const animacao = ANIMACOES.includes(cfg.letreiro_led_animacao) ? cfg.letreiro_led_animacao : 'rolar_esquerda'
  const rolando = animacao === 'rolar_esquerda' || animacao === 'rolar_direita'
  // "Piscar junto": pisca por cima do rolar/parado. Quando a animação já é piscar, não duplica.
  const piscarJunto = animacao !== 'piscar' && cfg.letreiro_led_piscar === true
  const piscarSo = animacao === 'piscar'

  const texto = (cfg.letreiro_led_texto || '').trim() || 'AUMENTE SUAS VENDAS'
  const texto2 = (cfg.letreiro_led_texto2 || '').trim()
  const velocidade = limita(numero(cfg.letreiro_led_velocidade, 10), 3, 60)
  const durPisca = Math.min(2, Math.max(0.3, velocidade / 10)) // piscar não pode ficar tão lento quanto o rolar
  const tam = limita(numero(cfg.letreiro_led_tamanho, 90), 24, 200)
  const acento = cor(cfg.letreiro_led_cor_acento, '#2A46FF')
  const fundo = cor(cfg.letreiro_led_cor_fundo, '#04071C')
  const fundo2 = cor(cfg.letreiro_led_cor_fundo2, '#0B1034')
  const gradiente = cfg.letreiro_led_gradiente === true

  // Imagens do slider: só endereços de texto; qualquer outra coisa na lista é ignorada
  const imagens = (Array.isArray(cfg.letreiro_led_imagens) ? cfg.letreiro_led_imagens : [])
    .filter((u) => typeof u === 'string' && u.trim())
  const comImagem = layout !== 'tela_cheia' && imagens.length > 0
  // Na TV, sem imagem o layout com foto cai para o letreiro de tela cheia (nunca fica um buraco);
  // na caixinha de teste do painel admin a área vazia aparece para o lojista ver a estrutura.
  const layoutEfetivo = comImagem || demo ? layout : 'tela_cheia'

  const vars = {
    '--led-fundo': fundo,
    '--led-fundo2': fundo2,
    '--led-fundo-t': hexRgba(fundo, 0.85),
    '--led-texto': cor(cfg.letreiro_led_cor_texto, '#FFFFFF'),
    '--led-acento': acento,
    '--led-acento-sombra': hexRgba(acento, 0.5),
    '--led-fonte': fonte(cfg.letreiro_led_fonte, 'Anton'),
    '--led-tam': `${tam}px`,
    // Espessura da borda do modelo "contorno": calculada aqui, porque max()/calc()
    // dentro de -webkit-text-stroke não é aceito por todo navegador.
    '--led-traco': `${Math.max(2, Math.round(tam * 0.04))}px`,
    '--led-vel': `${velocidade}s`,
    '--led-pisca-dur': `${durPisca}s`,
  }

  // Troca sozinha a imagem do slider a cada X segundos
  useEffect(() => {
    if (imagens.length <= 1) return undefined
    const intervalo = limita(numero(cfg.letreiro_led_imagem_intervalo, 6), 2, 60) * 1000
    const t = setInterval(() => setIdxImg((i) => i + 1), intervalo)
    return () => clearInterval(t)
  }, [imagens.length, cfg.letreiro_led_imagem_intervalo])

  // Repete o texto até passar da largura da caixa, senão o rolar dá um salto no fim
  useEffect(() => {
    const medir = () => {
      const el = refRaiz.current
      if (!el) return
      const largura = el.clientWidth || 1280
      const estimado = texto.length * tam * 0.62 + 90
      setCopias(limita(Math.ceil((largura * 1.15) / estimado), 2, 40))
    }
    medir()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', medir)
      return () => window.removeEventListener('resize', medir)
    }
    const observador = new ResizeObserver(medir)
    if (refRaiz.current) observador.observe(refRaiz.current)
    return () => observador.disconnect()
  }, [texto, tam])

  const repetido = (t) => Array(copias).fill(`${t}   •   `).join('')

  const linha = (conteudo, segunda, chave) => {
    const classe = `led-linha${segunda ? ' segunda' : ''}`
    if (rolando) {
      return (
        <div key={chave} className={classe}>
          <div className="led-track" style={{ animation: `${animacao === 'rolar_direita' ? 'led-marq-rev' : 'led-marq'} var(--led-vel) linear infinite` }}>
            <span>{conteudo}</span>
            <span>{conteudo}</span>
          </div>
        </div>
      )
    }
    return <div key={chave} className={`${classe} led-fixa${piscarSo ? ' pisca-so' : ''}`}>{conteudo}</div>
  }

  const conteudo = (
    <div className="led-conteudo">
      {linha(rolando ? repetido(texto) : texto, false, 'l1')}
      {texto2 && linha(rolando ? repetido(texto2) : texto2, true, 'l2')}
    </div>
  )

  const imgAtiva = imagens.length ? idxImg % imagens.length : 0
  const areaImagem = comImagem && (
    <div className="led-img-area">
      {imagens.map((url, i) => (
        <img
          key={`${i}-${url}`}
          className={`led-img${ajuste === 'conter' ? ' aj-conter' : ' aj-cobrir'}${i === imgAtiva ? ' ativa' : ''}`}
          src={url}
          alt=""
        />
      ))}
      {imagens.length > 1 && (
        <div className="led-img-dots">{imagens.map((_, i) => <i key={i} className={i === imgAtiva ? 'ativa' : ''} />)}</div>
      )}
    </div>
  )
  const vazio = !comImagem && demo && (
    <div className="led-vazio">
      <b>Sem imagens por enquanto</b>
      <span>Envie fotos na lista “Imagens do painel”, ali em cima,<br />para elas aparecerem nesta área.</span>
    </div>
  )

  let corpo
  if (layoutEfetivo === 'ponto_onibus' || layoutEfetivo === 'faixa') {
    corpo = (
      <>
        {areaImagem || vazio}
        <div className="led-banda"><div className="led-moldura">{conteudo}</div></div>
      </>
    )
  } else if (layoutEfetivo === 'sobre_imagem') {
    corpo = (
      <>
        {areaImagem || vazio}
        <div className="led-sobre"><div className="led-moldura">{conteudo}</div></div>
      </>
    )
  } else {
    corpo = <div className="led-moldura">{conteudo}</div>
  }

  return (
    <div
      ref={refRaiz}
      className={`painel-led modelo-${modelo} layout-${layoutEfetivo}${gradiente ? ' gradiente-fundo' : ''}${comImagem ? ' tem-imagem' : ''}${demo ? ' led-demo' : ''}${piscarJunto ? ' led-pisca' : ''}`}
      style={vars}
      aria-hidden={demo ? undefined : true}
    >
      {corpo}
    </div>
  )
}
