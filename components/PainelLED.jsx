'use client'
import { useEffect, useRef, useState } from 'react'

// Painel de LED em tela cheia: o letreiro estilo placa de LED que a TV mostra
// quando não há vídeo para passar (cfg.letreiro_led_ativo). Também é usado na
// prévia do painel admin: ao vivo dentro da prévia da TV e na caixinha de teste.
//
// Modelos: pontos (placa de pontinhos, como a foto), neon, classico, contorno e bloco.
// Animações: rolar_esquerda, rolar_direita, piscar e estatico — com "piscar junto" opcional.

const REGEX_HEXA = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

const cor = (v, padrao) => (REGEX_HEXA.test(v || '') ? v : padrao)
// Número vindo do banco: null, vazio ou texto inválido caem no padrão
const numero = (v, padrao) => (v == null || v === '' || !Number.isFinite(Number(v)) ? padrao : Number(v))
const limita = (v, min, max) => Math.min(max, Math.max(min, v))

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
.painel-led{position:absolute;inset:0;z-index:60;background:var(--led-fundo);display:flex;align-items:center;justify-content:center;overflow:hidden}
.painel-led .led-moldura{position:relative;width:100%;display:flex;flex-direction:column;justify-content:center;padding:2.5vh 2vw;min-width:0}
.modelo-pontos .led-moldura{margin:0 3vw;width:auto;border:10px dotted var(--led-acento);border-radius:12px;padding:4vh 2.5vw;box-shadow:0 0 5vh var(--led-acento-sombra),inset 0 0 6vh rgba(0,0,0,.55)}
.modelo-pontos::after{content:'';position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(circle,var(--led-fundo) 1.3px,transparent 1.45px);background-size:5px 5px}
.modelo-neon .led-linha{text-shadow:0 0 6px rgba(255,255,255,.4),0 0 14px var(--led-acento),0 0 40px var(--led-acento),0 0 80px var(--led-acento)}
.modelo-pontos .led-linha,.modelo-classico .led-linha{text-shadow:0 0 12px var(--led-acento-sombra),0 0 28px var(--led-acento-sombra)}
.modelo-contorno .led-linha{color:transparent;-webkit-text-stroke:var(--led-traco) var(--led-texto);text-shadow:none}
.modelo-bloco .led-linha{text-shadow:calc(var(--led-tam) * .075) calc(var(--led-tam) * .075) 0 var(--led-acento)}
.led-conteudo{display:flex;flex-direction:column;gap:1.4vh;min-width:0}
.led-pisca .led-conteudo{animation:led-blink var(--led-pisca-dur) steps(1,end) infinite}
.led-linha{font-family:'Anton','Archivo Black',Impact,sans-serif;font-size:min(var(--led-tam),14vw);line-height:1.05;text-transform:uppercase;letter-spacing:.02em;white-space:nowrap;overflow:hidden;color:var(--led-texto);text-align:center}
.led-linha.segunda{font-size:calc(min(var(--led-tam),14vw) * .52)}
.led-track{display:flex;will-change:transform;text-align:left}
.led-track span{white-space:nowrap;padding-right:6vw}
.led-fixa{white-space:nowrap}
.led-fixa.pisca-so{animation:led-blink var(--led-pisca-dur) steps(1,end) infinite}
`

// Configurações que vêm do banco; qualquer valor estranho cai no padrão
const MODELOS = ['pontos', 'neon', 'classico', 'contorno', 'bloco']
const ANIMACOES = ['rolar_esquerda', 'rolar_direita', 'piscar', 'estatico']

export default function PainelLED({ cfg, demo = false }) {
  const refRaiz = useRef(null)
  const [copias, setCopias] = useState(3)

  const modelo = MODELOS.includes(cfg.letreiro_led_modelo) ? cfg.letreiro_led_modelo : 'pontos'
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

  const vars = {
    '--led-fundo': cor(cfg.letreiro_led_cor_fundo, '#04071C'),
    '--led-texto': cor(cfg.letreiro_led_cor_texto, '#FFFFFF'),
    '--led-acento': acento,
    '--led-acento-sombra': hexRgba(acento, 0.5),
    '--led-tam': `${tam}px`,
    // Espessura da borda do modelo "contorno": calculada aqui, porque max()/calc()
    // dentro de -webkit-text-stroke não é aceito por todo navegador.
    '--led-traco': `${Math.max(2, Math.round(tam * 0.04))}px`,
    '--led-vel': `${velocidade}s`,
    '--led-pisca-dur': `${durPisca}s`,
  }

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

  return (
    <div
      ref={refRaiz}
      className={`painel-led modelo-${modelo}${demo ? ' led-demo' : ''}${piscarJunto ? ' led-pisca' : ''}`}
      style={vars}
      aria-hidden={demo ? undefined : true}
    >
      <div className="led-moldura">
        <div className="led-conteudo">
          {linha(rolando ? repetido(texto) : texto, false, 'l1')}
          {texto2 && linha(rolando ? repetido(texto2) : texto2, true, 'l2')}
        </div>
      </div>
    </div>
  )
}
