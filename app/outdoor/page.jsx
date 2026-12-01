'use client'
import { useEffect, useState, useRef, useCallback, useMemo } from 'react'
import { supabase } from '../../lib/supabase'
import PWAMeta from '../../components/PWAMeta'
import InstallButton from '../../components/InstallButton'
import PainelLED, { CSS_LED } from '../../components/PainelLED'
import TelaCamadas from '../../components/TelaCamadas'

// Tudo o que a TV mostra vem da tabela "config" (id = 1). Estes valores só são usados
// enquanto o banco não responde, ou para campos que ainda não existem lá.
const PADRAO = {
  topo_texto: "NEGRET'S ASSISTÊNCIA CELL",
  ticker_texto: 'TROCA DE TELA R$ 99 - Apple - Samsung - Motorola',
  propaganda_titulo: 'GRANDES OFERTAS DE VERÃO',
  propaganda_subtitulo: "Só hoje na Negret's",
  propaganda_letreiro: 'OFERTA IMPERDÍVEL',
  propaganda_imagem_url: '',
  usar_propaganda: false,
  slider_imagens: [],
  slider_intervalo: 4,
  whatsapp_loja: '31982517147',
  whatsapp_mensagem: 'Olá! Vim pela TV',
  instagram_url: 'https://instagram.com/negrets.celulares',
  instagram_nome: '@negrets.celulares',
  qr_tipo: 'whatsapp',
  qr_link: '',
  qr_label: '',
  qr_posicao: 'inferior_esquerdo',
  qr_cor: '#0A1E3C',
  qr_fundo: '#FFFFFF',
  qr_tamanho: 130,
  mostrar_qr: true,
  mostrar_icones: true,
  mostrar_rodape: true,
  rodape_texto: '',
  rodape_altura: 38,
  tamanho_rodape: 14,
  mostrar_painel_esquerdo: true,
  mostrar_titulo: true,
  painel_estilo: 'gradiente',
  direcao_letreiro: 'esquerda',
  fonte_topo: 'Anton',
  fonte_titulo: 'Anton',
  fonte_letreiro: 'Inter',
  fonte_preco: 'Anton',
  tamanho_topo: 28,
  tamanho_titulo: 68,
  tamanho_letreiro: 20,
  tamanho_preco: 84,
  velocidade_letreiro: 18,
  cor_topo_fundo: '#FFC98A',
  cor_topo_texto: '#0A1E3C',
  cor_titulo: '#FFC98A',
  cor_preco: '#FFC98A',
  cor_preco_antigo: '#FFFFFF',
  cor_painel_esquerdo: '#0A1E3C',
  cor_letreiro_fundo: '#FFC98A',
  cor_letreiro_texto: '#0A1E3C',
  cor_faixa_oferta_fundo: '#FFC98A',
  cor_faixa_oferta_texto: '#0A1E3C',
  cor_rodape_fundo: '#0A1E3C',
  cor_rodape_texto: '#FFFFFF',
  cor_barra_progresso: '#FFC98A',
  videos_ativo: true,
  letreiro_led_ativo: false,
  letreiro_led_texto: 'AUMENTE SUAS VENDAS',
  letreiro_led_texto2: '',
  letreiro_led_modelo: 'pontos',
  letreiro_led_animacao: 'rolar_esquerda',
  letreiro_led_piscar: false,
  letreiro_led_velocidade: 10,
  letreiro_led_cor_fundo: '#04071C',
  letreiro_led_cor_texto: '#FFFFFF',
  letreiro_led_cor_acento: '#2A46FF',
  letreiro_led_tamanho: 90,
  letreiro_led_layout: 'tela_cheia',
  letreiro_led_orientacao: 'auto',
  letreiro_led_fonte: 'Anton',
  letreiro_led_gradiente: false,
  letreiro_led_cor_fundo2: '#0B1034',
  letreiro_led_imagens: [],
  letreiro_led_imagem_intervalo: 6,
  letreiro_led_imagem_ajuste: 'cobrir',
  modo_camadas: false,
  modo_camadas_fundo: '#000000',
}

const REGEX_YT = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
const REGEX_HEXA = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

function soNumero(s) { return (s || '').replace(/\D/g, '') }

function normalizaWhats(s, mensagem) {
  let n = soNumero(s)
  if (n.startsWith('55') && n.length === 13) n = n.slice(2)
  if (!n) n = '31982517147'
  const numero = n.length === 13 ? n : `55${n}`
  return mensagem ? `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}` : `https://wa.me/${numero}`
}

// Cor válida em "#RRGGBB"; qualquer coisa estranha no banco cai no valor padrão
function cor(v, padrao) { return REGEX_HEXA.test(v || '') ? v : padrao }

// "#0A1E3C" com transparência -> "rgba(10,30,60,0.55)"
function hexRgba(hex, alpha) {
  const h = cor(hex, '#000000').slice(1)
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`
}

// Número vindo do banco: null, vazio ou texto inválido caem no padrão
function numero(v, padrao) {
  if (v == null || v === '') return padrao
  const n = Number(v)
  return Number.isFinite(n) ? n : padrao
}

const limita = (n, min, max) => Math.min(max, Math.max(min, n))

const fonte = (nome, padrao) => `"${(nome || padrao).replace(/["\\]/g, '')}", Impact, sans-serif`

function ytId(url) {
  const m = (url || '').match(REGEX_YT)
  return m ? m[1] : ''
}

function thumb(url) {
  const id = ytId(url)
  return id ? `https://i.ytimg.com/vi/${id}/maxresdefault.jpg` : url || ''
}

// QR Code colorido: o serviço pede a cor sem o "#". A correção de erro fica em "H"
// (a mais forte) para o código continuar legível com o ícone da rede no centro.
function qrUrl(link, cfg) {
  if (!link) return ''
  const escura = cor(cfg.qr_cor, '#000000').slice(1)
  const clara = cor(cfg.qr_fundo, '#FFFFFF').slice(1)
  return `https://api.qrserver.com/v1/create-qr-code/?size=800x800&margin=1&ecc=H&color=${escura}&bgcolor=${clara}&data=${encodeURIComponent(link)}`
}

function tipoVideo(url) {
  const u = url || ''
  const yt = u.match(REGEX_YT)
  if (yt) {
    return {
      tipo: 'youtube',
      id: yt[1],
      embed: `https://www.youtube.com/embed/${yt[1]}?autoplay=1&mute=1&loop=1&playlist=${yt[1]}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&fs=0&enablejsapi=1&vq=hd2160&hd=1&quality=hd2160&iv_load_policy=3&disablekb=1`,
    }
  }
  const drive = u.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)
  if (drive) return { tipo: 'mp4', src: `https://drive.google.com/uc?export=download&id=${drive[1]}` }
  if (u.includes('drive.google.com') && u.includes('id=')) {
    try {
      const id = new URLSearchParams(u.split('?')[1]).get('id')
      if (id) return { tipo: 'mp4', src: `https://drive.google.com/uc?export=download&id=${id}` }
    } catch (e) { /* link do Drive malformado: segue para as próximas regras */ }
  }
  if (u.match(/\.(mp4|webm|mov)(\?|$)/i)) return { tipo: 'mp4', src: u }
  if (u.startsWith('http')) return { tipo: 'mp4', src: u }
  return { tipo: 'nenhum' }
}

function IconeWhatsApp() {
  return (
    <svg viewBox="0 0 48 48" width="100%" height="100%">
      <rect width="48" height="48" rx="10" fill="#25D366" />
      <path fill="#FFF" d="M24 9.5c-8 0-14.5 6.4-14.5 14.3 0 2.5.7 5 1.9 7.2L9.3 38.5l7.8-2c2.1 1.1 4.5 1.7 6.9 1.7 8 0 14.5-6.4 14.5-14.3S32 9.5 24 9.5zm8.4 20.2c-.4 1-2.1 1.9-2.9 2-.8.1-1.7.2-2.8-.2-.7-.2-1.5-.5-2.6-1-4.5-1.9-7.4-6.5-7.6-6.8-.2-.3-1.8-2.4-1.8-4.6s1.1-3.2 1.5-3.7c.4-.4.9-.5 1.2-.5h.9c.3 0 .7-.1 1 .8.4.9 1.3 3.2 1.4 3.4.1.2.2.5 0 .8-.1.3-.2.5-.4.7-.2.2-.4.5-.6.7-.2.2-.4.4-.2.8.2.4 1 1.7 2.2 2.7 1.5 1.3 2.8 1.7 3.2 1.9.4.2.6.2.9-.1.2-.3 1-1.2 1.3-1.6.3-.4.5-.3.9-.2.4.1 2.4 1.1 2.8 1.3.4.2.7.3.8.5.1.2.1 1.1-.3 2.1z" />
    </svg>
  )
}

function IconeInstagram() {
  return (
    <svg viewBox="0 0 48 48" width="100%" height="100%">
      <defs>
        <radialGradient id="igGrad" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect width="48" height="48" rx="10" fill="url(#igGrad)" />
      <rect x="11" y="11" width="26" height="26" rx="7" fill="none" stroke="#FFF" strokeWidth="2.8" />
      <circle cx="24" cy="24" r="6.2" fill="none" stroke="#FFF" strokeWidth="2.8" />
      <circle cx="32.2" cy="15.8" r="1.7" fill="#FFF" />
    </svg>
  )
}

function IconeLink() {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%">
      <rect width="24" height="24" rx="5" fill="#DCE3EA" />
      <path fill="none" stroke="#2A3440" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path fill="none" stroke="#2A3440" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  )
}

// Ícone da rede escolhida no QR Code: WhatsApp quando o destino é WhatsApp,
// Instagram quando é Instagram, e o ícone de link quando é outro endereço
function IconeDoQR(tipo) {
  if (tipo === 'instagram') return <IconeInstagram />
  if (tipo === 'link') return <IconeLink />
  return <IconeWhatsApp />
}

// Todas as medidas e cores entram como variáveis CSS no elemento de fora (.raiz).
// Assim o bloco "@media (orientation: portrait)" pode trocar só o que precisa na vertical.
const css = `
@import url('https://fonts.googleapis.com/css2?family=Anton&family=Archivo+Black&family=Archivo:wght@700;800;900&family=Alfa+Slab+One&family=Bangers&family=Barlow+Condensed:wght@700;800&family=Bebas+Neue&family=Fredoka:wght@600;700&family=Inter:wght@400;500;700;800;900&family=Lilita+One&family=Luckiest+Guy&family=Montserrat:wght@700;800;900&family=Oswald:wght@600;700&family=Poppins:wght@700;800;900&family=Righteous&family=Roboto+Condensed:wght@700&family=Russo+One&family=Titan+One&display=swap');
*{box-sizing:border-box;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
html,body{margin:0;background:#000;overflow:hidden;height:100%}
@keyframes marq{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes marq-rev{from{transform:translateX(-50%)}to{transform:translateX(0)}}
.raiz{position:relative;width:100vw;height:100vh;height:100dvh;background:#000;color:#fff;font-family:var(--fonte-letreiro)}
/* Coluna do QR Code no canto esquerdo: o letreiro começa depois dela, para não passar por trás do código.
   Os valores ficam em .tv porque é lá que --qr-w pode ser reduzido em telas baixas. */
.tv{--faixa-pad:calc(var(--qr-w) + 24px);--pad-b-ret:calc(var(--qr-w) + 24px)}
.raiz.sem-qr .tv{--faixa-pad:12px;--pad-b-ret:20px}
.tv{width:100%;height:100%;position:relative;overflow:hidden;cursor:pointer}

.video-bg{position:absolute;inset:0;z-index:1;background:#000;overflow:hidden}
.video-bg video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
/* Alguns navegadores de TV e box mostram por cima do vídeo os controles deles
   (botão "Tela cheia", barra do vídeo, botão de play). O vídeo já fica preso no
   modo cinema por conta da própria página, então este sumidouro esconde os
   controles nativos do Chromium/WebView — e o vídeo nem recebe mais cliques. */
.video-bg video::-webkit-media-controls,.video-bg video::-webkit-media-controls-enclosure,.video-bg video::-webkit-media-controls-panel,.video-bg video::-webkit-media-controls-overlay-enclosure,.video-bg video::-webkit-media-controls-overlay-play-button,.video-bg video::-webkit-media-controls-fullscreen-button{display:none!important}
/* Player do YouTube em 16:9 cobrindo a tela: 25% maior, para o painel não tampar o centro do vídeo */
.video-bg iframe{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) scale(1.25);width:177.78vh;height:100vh;min-width:100vw;min-height:56.25vw;border:0;pointer-events:none}
.video-bg .bgimg,.slider-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}

/* z-index 13: fica acima do painel lateral (10), senão o painel cobra o começo do nome da loja */
.topo{position:absolute;top:0;left:0;right:0;z-index:13;display:flex;align-items:center;justify-content:center;padding:16px;text-align:center;line-height:1;font-weight:900;font-family:var(--fonte-topo);font-size:var(--tam-topo);background:var(--cor-topo);color:var(--cor-topo-texto)}

.painel{position:absolute;left:0;top:0;bottom:0;z-index:10;width:36%;display:flex;flex-direction:column;justify-content:flex-start;padding:calc(var(--tam-topo) + 54px) 2vw 200px 2vw;background:var(--cor-painel);box-shadow:12px 0 40px rgba(0,0,0,.35)}
.painel.gradiente{background:linear-gradient(90deg,var(--cor-painel) 0%,var(--cor-painel) 80%,var(--cor-painel-0) 100%);box-shadow:none}
.painel.vidro{background:var(--cor-painel-55);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:none}
.titulo{font-weight:900;line-height:.95;text-transform:uppercase;word-break:break-word;font-family:var(--fonte-titulo);font-size:var(--tam-titulo);color:var(--cor-titulo);text-shadow:0 2px 12px rgba(0,0,0,.25)}
.subtitulo{font-family:var(--fonte-letreiro);font-size:1.4vw;margin-top:.7vw;line-height:1.3}
.preco-row{display:flex;gap:1.2vw;align-items:baseline;margin-top:.9vw;flex-wrap:wrap}
.antigo{font-size:1.5vw;text-decoration:line-through;font-family:var(--fonte-letreiro);color:var(--cor-preco-antigo);opacity:.85}
.preco{font-weight:900;line-height:.9;font-family:var(--fonte-preco);font-size:var(--tam-preco);color:var(--cor-preco);text-shadow:0 2px 12px rgba(0,0,0,.3)}
.pagamento{font-size:1.15vw;font-weight:800;margin-top:.7vw;background:var(--cor-faixa);color:var(--cor-faixa-texto);display:inline-block;padding:.35vw .8vw;border-radius:999px;font-family:var(--fonte-letreiro);width:max-content;max-width:100%}

/* QR Code no canto inferior esquerdo, com o ícone da rede no centro; o letreiro começa depois dele */
.qr-box{position:absolute;left:12px;bottom:var(--base-b);z-index:30;background:#fff;padding:5px;border-radius:8px;line-height:0;box-shadow:0 4px 24px rgba(0,0,0,.6)}
.qr-img{position:relative;display:block;line-height:0}
.qr-box img{width:var(--qr-w);height:var(--qr-w);display:block;border-radius:3px}
.qr-icone{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:27%;aspect-ratio:1;background:#fff;border-radius:16%;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 6px rgba(0,0,0,.3)}
.qr-icone svg{width:82%;height:82%;display:block}
.qr-label{line-height:1.2;font:800 11px/1.2 var(--fonte-letreiro);color:#111;text-align:center;padding-top:4px;white-space:nowrap;max-width:var(--qr-w);overflow:hidden;text-overflow:ellipsis}
/* QR nas quatro quinas da tela, escolhido na seção 5 do painel (padrão: inferior esquerdo).
   Nas quinas de cima o código fica logo abaixo do cabeçalho. */
.raiz.qr-id .qr-box{left:auto;right:12px}
.raiz.qr-se .qr-box{left:12px;bottom:auto;top:calc(var(--tam-topo) + 44px)}
.raiz.qr-sd .qr-box{left:auto;right:12px;bottom:auto;top:calc(var(--tam-topo) + 44px)}
/* O letreiro desvia do código em qualquer quina: na de baixo à direita, a janela termina
   antes dele; com o código em uma quina de cima, a janela ocupa a faixa inteira. */
.raiz.qr-id .faixa-janela{margin-left:12px;margin-right:var(--faixa-pad)}
.raiz.qr-se .faixa-janela,.raiz.qr-sd .faixa-janela{margin-left:12px;margin-right:12px}

.selos{position:absolute;top:80px;right:14px;z-index:15;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;max-width:60%}
.selo{background:#FF0000;color:#fff;font-weight:900;font-size:12px;padding:5px 10px;border-radius:999px;font-family:var(--fonte-titulo);letter-spacing:.3px;box-shadow:0 2px 6px rgba(0,0,0,.4)}

.faixa{position:absolute;left:0;right:0;bottom:var(--base-b);z-index:11;height:var(--faixa-h);display:flex;align-items:center;background:var(--cor-faixa);box-shadow:0 -2px 12px rgba(0,0,0,.25)}
/* A janela do texto começa depois do QR Code: o letreiro some ali em vez de passar por trás do código */
.faixa-janela{flex:1;min-width:0;overflow:hidden;white-space:nowrap;margin-left:12px}
@media (orientation: landscape){.faixa-janela{margin-left:var(--faixa-pad)}}
.faixa-track{display:flex;white-space:nowrap;will-change:transform;animation:var(--anim-letreiro) var(--vel-letreiro) linear infinite}
.faixa-track span{font-weight:900;white-space:nowrap;padding-right:20px;font-family:var(--fonte-letreiro);font-size:var(--tam-letreiro);color:var(--cor-faixa-texto)}
.rodape{position:absolute;left:0;right:0;bottom:0;z-index:11;height:var(--rodape-h);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:var(--tam-rodape);padding:0 16px;text-align:center;white-space:nowrap;overflow:hidden;background:var(--cor-rodape);color:var(--cor-rodape-texto);font-family:var(--fonte-letreiro)}
.rodape span{overflow:hidden;text-overflow:ellipsis}
.progress{position:absolute;left:0;right:0;bottom:calc(var(--base-b) + var(--faixa-h));z-index:12;height:4px;background:rgba(255,255,255,.25)}
.progress i{display:block;height:100%;transition:width .1s linear;background:var(--cor-progresso)}

.play-btn{position:absolute;inset:0;z-index:40;background:rgba(0,0,0,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;cursor:pointer;border:0;width:100%;color:#fff;font:500 16px var(--fonte-letreiro)}
.play-btn b{font-size:3vw;background:#FFC98A;color:#000;padding:1vw 2vw;border-radius:999px;font-family:var(--fonte-titulo)}
.instalar-wrap{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(var(--base-b) + var(--faixa-h) + 10px);z-index:70;width:max-content;max-width:92vw}

/* MODO VERTICAL (em pé): a classe .vert na .raiz é colocada sozinha quando a TV está
   em pé, ou de propósito quando "vertical" é escolhido na seção 4 do painel.
   Tudo em coluna, vídeo em 16:9 no topo. */
.vert .tv{--tv-w:100vw;display:flex;flex-direction:column;--tam-topo:clamp(16px,4.6vw,34px);--tam-titulo:clamp(24px,8.6vw,64px);--tam-preco:clamp(28px,10vw,76px);--tam-letreiro:17px;--tam-rodape:13px}
/* ROTAÇÃO: classe .girar na .raiz. A caixa da TV é girada em 90° para usar uma tela
   deitada como totem em pé (ou o contrário). Dentro dela, "vh" passa a ser a largura da caixa. */
.girar .tv{position:absolute;top:50%;left:50%;width:100vh;height:100vw;transform:translate(-50%,-50%) rotate(90deg);--tv-w:100vh}
.girar.vert .tv{--tam-topo:clamp(16px,4.6vh,34px);--tam-titulo:clamp(24px,8.6vh,64px);--tam-preco:clamp(28px,10vh,76px)}
.vert .topo{position:relative;order:0;padding:12px 10px;flex-shrink:0}
.vert .video-bg{position:relative;inset:auto;order:1;width:100%;aspect-ratio:16/9;flex-shrink:0}
.vert .video-bg iframe{top:0;left:0;transform:none;width:100%;height:100%;min-width:0;min-height:0}
.vert .progress{position:relative;order:2;bottom:auto;flex-shrink:0}
.vert .painel{position:relative;inset:auto;order:3;width:100%;flex:1;min-height:0;padding:14px 16px var(--pad-b-ret);justify-content:center;box-shadow:none}
.vert .painel.gradiente,.vert .painel.vidro{background:var(--cor-painel);backdrop-filter:none;-webkit-backdrop-filter:none}
/* Sem a barra lateral, o vídeo ocupa o espaço inteiro até o letreiro */
.raiz.sem-painel.vert .video-bg{flex:1;aspect-ratio:auto}
.vert .subtitulo{font-size:clamp(13px,3.6vw,20px);margin-top:6px}
.girar .subtitulo{font-size:clamp(13px,3.6vh,20px)}
.vert .preco-row{gap:14px;margin-top:8px}
.vert .antigo{font-size:clamp(13px,3.6vw,22px)}
.girar .antigo{font-size:clamp(13px,3.6vh,22px)}
.vert .pagamento{font-size:clamp(12px,3.2vw,18px);padding:4px 10px;margin-top:8px}
.girar .pagamento{font-size:clamp(12px,3.2vh,18px)}
/* Em telas em pé, as quinas de baixo sobem para ficar acima do letreiro; a quina escolhida é respeitada */
.vert .qr-box{bottom:calc(var(--base-b) + var(--faixa-h) + 12px)}
.vert .selos{top:calc(var(--tam-topo) + var(--tv-w) * .5625 - 12px);right:12px;max-width:70%}
.vert .faixa{position:relative;order:4;bottom:auto;flex-shrink:0}
.vert .rodape{position:relative;order:5;flex-shrink:0}
.vert .play-btn b{font-size:20px;padding:12px 24px}
.vert .instalar-wrap{right:12px;left:auto;bottom:auto;top:calc(var(--tam-topo, 34px) + 34px)}

/* CELULAR DEITADO (altura baixa): tudo menor para caber */
@media (max-height: 520px) and (orientation: landscape){
  .tv{--qr-w:84px;--tam-topo:clamp(13px,4.2vh,22px);--tam-titulo:clamp(20px,9vh,46px);--tam-preco:clamp(22px,11vh,56px);--tam-letreiro:13px;--tam-rodape:11px}
  .topo{padding:6px}
  .painel{padding:calc(var(--tam-topo) + 28px) 12px 110px;width:40%}
  .preco-row{gap:12px;margin-top:6px}
  .antigo{font-size:12px}
  .subtitulo{font-size:12px;margin-top:4px}
  .pagamento{font-size:11px;margin-top:5px;padding:2px 8px}
  .selos{top:46px}
  .selo{font-size:10px;padding:3px 8px}
  .qr-label{display:none}
  .play-btn b{font-size:16px;padding:8px 16px}
}
${CSS_LED}
`

export default function Outdoor() {
  const [videos, setVideos] = useState([])
  const [cfg, setCfg] = useState(PADRAO)
  const [indice, setIndice] = useState(0)
  const [idxSlider, setIdxSlider] = useState(0)
  const [falhou, setFalhou] = useState(false)
  const [mostraPlay, setMostraPlay] = useState(false)
  const [progresso, setProgresso] = useState(0)
  const [copias, setCopias] = useState(4) // quantas vezes o texto do letreiro se repete para não dar "salto"
  const [paisagem, setPaisagem] = useState(true)
  const [camadas, setCamadas] = useState([])
  const videoRef = useRef(null)
  const ytPlayerRef = useRef(null)

  // A rotação precisa saber se a tela física está deitada ou em pé
  useEffect(() => {
    const atualizar = () => setPaisagem(window.innerWidth >= window.innerHeight)
    atualizar()
    window.addEventListener('resize', atualizar)
    window.addEventListener('orientationchange', atualizar)
    return () => {
      window.removeEventListener('resize', atualizar)
      window.removeEventListener('orientationchange', atualizar)
    }
  }, [])

  const carregar = useCallback(async () => {
    try {
      const [{ data: v }, { data: c }, { data: k, error: ek }] = await Promise.all([
        supabase.from('videos').select('*').order('ordem', { ascending: true }),
        supabase.from('config').select('*').eq('id', 1).single(),
        supabase.from('camadas').select('*').order('ordem', { ascending: true }),
      ])
      if (v) setVideos(v)
      if (c) setCfg((prev) => ({ ...prev, ...c }))
      // Se a tabela "camadas" ainda não existir (SQL não rodou), a TV segue no layout clássico
      if (!ek && k) setCamadas(k)
    } catch (err) {
      /* sem conexao: continua mostrando o que já estava na tela */
    }
  }, [])

  // A TV consulta o banco a cada 7 segundos: salvar no painel atualiza aqui sozinho
  useEffect(() => {
    carregar()
    const t = setInterval(carregar, 7000)
    return () => clearInterval(t)
  }, [carregar])

  const videosAtivos = useMemo(() => videos.filter((v) => v.ativo), [videos])
  // Modo camadas: quando ligado no painel (seção 10) e existir pelo menos uma
  // camada ativa, a TV inteira passa a mostrar o layout livre em vez do clássico.
  const usarCamadas = cfg.modo_camadas === true && camadas.some((c) => c && c.ativo !== false)
  // "Desativar o vídeo": com videos_ativo falso a TV não toca nenhum vídeo,
  // e mostra o painel de LED (se ligado) ou a propaganda.
  const passarVideos = cfg.videos_ativo !== false
  const videoAtual = passarVideos && videosAtivos.length ? videosAtivos[indice % videosAtivos.length] : null
  const usarPropaganda = cfg.usar_propaganda || !videoAtual
  // O painel de LED entra em cena quando não há vídeo tocando: seja porque os
  // vídeos foram desligados, seja porque a lista terminou ou veio vazia.
  const painelLEDAtivo = cfg.letreiro_led_ativo && !videoAtual
  const vInfo = useMemo(() => (videoAtual ? tipoVideo(videoAtual.video_url) : { tipo: 'nenhum' }), [videoAtual])

  const imagensSlider = useMemo(() => {
    const lista = Array.isArray(cfg.slider_imagens) ? cfg.slider_imagens.filter(Boolean) : []
    if (lista.length > 0) return lista
    if (cfg.propaganda_imagem_url) return [cfg.propaganda_imagem_url]
    return []
  }, [cfg.slider_imagens, cfg.propaganda_imagem_url])

  // Player do YouTube (para poder dar play mudo e ler o tempo do vídeo)
  useEffect(() => {
    if (vInfo.tipo !== 'youtube' || usarPropaganda) return
    const criarPlayer = () => {
      try {
        if (!window.YT || !window.YT.Player) return
        if (ytPlayerRef.current) {
          try { ytPlayerRef.current.destroy() } catch (e) { /* jogador antigo já foi embora */ }
        }
        ytPlayerRef.current = new window.YT.Player('yt-player', {
          events: {
            onReady: (e) => {
              e.target.mute()
              e.target.playVideo()
              try { e.target.setPlaybackQualityRange('hd2160', 'hd2160') } catch (err) { /* qualidade é só sugestão */ }
            },
            onStateChange: (e) => {
              if (window.YT?.PlayerState && e.data === window.YT.PlayerState.ENDED) setIndice((i) => i + 1)
            },
          },
        })
      } catch (e) {
        /* se a API não carregar, o iframe continua rodando sozinho (mute=1 e autoplay=1) */
      }
    }
    if (!window.YT) {
      const s = document.createElement('script')
      s.src = 'https://www.youtube.com/iframe_api'
      s.async = true
      document.body.appendChild(s)
      window.onYouTubeIframeAPIReady = criarPlayer
    } else {
      criarPlayer()
    }
    return () => {
      try {
        ytPlayerRef.current?.destroy()
        ytPlayerRef.current = null
      } catch (e) { /* idem */ }
    }
  }, [videoAtual?.id, indice, vInfo.tipo, usarPropaganda])

  // Propaganda em imagens: troca sozinha a cada X segundos
  useEffect(() => {
    if (!usarPropaganda || imagensSlider.length <= 1) return
    const intervalo = Math.max(2, numero(cfg.slider_intervalo, 4)) * 1000
    const t = setInterval(() => setIdxSlider((prev) => (prev + 1) % imagensSlider.length), intervalo)
    return () => clearInterval(t)
  }, [usarPropaganda, imagensSlider.length, cfg.slider_intervalo])

  useEffect(() => {
    setFalhou(false)
    setMostraPlay(false)
    setProgresso(0)
  }, [videoAtual?.id, indice])

  // Vídeo MP4: tenta dar play mudo; se o navegador bloquear, mostra o botão
  useEffect(() => {
    if (vInfo.tipo !== 'mp4' || usarPropaganda) return
    const v = videoRef.current
    if (!v) return
    v.muted = true
    v.setAttribute('muted', '')
    const p = v.play()
    if (p) p.then(() => setMostraPlay(false)).catch(() => setMostraPlay(true))
  }, [videoAtual?.id, indice, vInfo.tipo, usarPropaganda])

  // Vídeo que falhou: mostra a capa por 2,5 s e pula para o próximo
  useEffect(() => {
    if (!falhou) return
    const t = setTimeout(() => {
      setIndice((i) => i + 1)
      setFalhou(false)
    }, 2500)
    return () => clearTimeout(t)
  }, [falhou])

  // Barra de progresso do YouTube (lida a cada 100 ms); ao acabar, próximo vídeo
  useEffect(() => {
    if (!videoAtual || usarPropaganda || vInfo.tipo !== 'youtube') return
    const t = setInterval(() => {
      try {
        const p = ytPlayerRef.current
        if (p && p.getDuration && p.getCurrentTime) {
          const dur = p.getDuration() || 0
          const cur = p.getCurrentTime() || 0
          if (dur > 0) {
            setProgresso(Math.min(100, (cur / dur) * 100))
            if (dur - cur < 0.5 && dur > 1) setIndice((i) => i + 1)
          }
        }
      } catch (e) {
        /* jogador ainda não pronto */
      }
    }, 100)
    // Transmissão ao vivo nunca "acaba": troca depois de 2 horas
    const fallback = setTimeout(() => setIndice((i) => i + 1), 7200 * 1000)
    return () => {
      clearInterval(t)
      clearTimeout(fallback)
    }
  }, [videoAtual?.id, indice, usarPropaganda, vInfo.tipo])

  const destravar = () => {
    setMostraPlay(false)
    const v = videoRef.current
    if (v) {
      v.muted = true
      v.play().catch(() => {})
    }
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {})
  }

  // ---------- o que aparece na tela ----------
  const corPainel = cor(cfg.cor_painel_esquerdo, PADRAO.cor_painel_esquerdo)
  const mostrarPainel = cfg.mostrar_painel_esquerdo !== false
  const mostrarQR = cfg.mostrar_qr !== false
  const mostrarRodape = cfg.mostrar_rodape !== false
  const painelEstilo = ['solido', 'gradiente', 'vidro'].includes(cfg.painel_estilo) ? cfg.painel_estilo : 'gradiente'

  // Rotação do outdoor (seção 4 do painel): "auto" segue a TV; "horizontal" e "vertical"
  // forçam o formato, girando a imagem em 90° quando a tela física está no outro sentido
  // (é assim que uma TV deitada vira um totem em pé, estilo ponto de ônibus).
  const orientacao = ['auto', 'horizontal', 'vertical'].includes(cfg.letreiro_led_orientacao) ? cfg.letreiro_led_orientacao : 'auto'
  const modoVert = orientacao === 'vertical' ? true : orientacao === 'horizontal' ? false : !paisagem
  const girar = orientacao === 'vertical' ? paisagem : orientacao === 'horizontal' ? !paisagem : false

  // Canto da tela onde o QR Code fica (seção 5 do painel)
  const posicaoQR = ['inferior_esquerdo', 'inferior_direito', 'superior_esquerdo', 'superior_direito'].includes(cfg.qr_posicao) ? cfg.qr_posicao : 'inferior_esquerdo'
  const classeQR = posicaoQR === 'inferior_direito' ? ' qr-id' : posicaoQR === 'superior_esquerdo' ? ' qr-se' : posicaoQR === 'superior_direito' ? ' qr-sd' : ''

  const tamTopo = numero(cfg.tamanho_topo, 28) * 1.35
  const tamTitulo = numero(cfg.tamanho_titulo, 68)
  const tamLetreiro = numero(cfg.tamanho_letreiro, 20) * 1.35
  const tamPreco = numero(cfg.tamanho_preco, 84)
  const tamRodape = numero(cfg.tamanho_rodape, 14)
  const velocidadeLetreiro = limita(numero(cfg.velocidade_letreiro, 18), 5, 60)
  const rodapeAltura = Math.round(limita(numero(cfg.rodape_altura, 38), 28, 80))
  const faixaAltura = Math.max(54, Math.round(tamLetreiro * 1.6))
  const qrTam = Math.round(limita(numero(cfg.qr_tamanho, 130), 80, 220))
  const baseB = mostrarRodape ? rodapeAltura : 0

  const textoRodape = (cfg.rodape_texto || '').trim() || `Siga-nos: ${cfg.instagram_nome || ''} | Acesse nosso site!`
  const qrLabel = String(cfg.qr_label || '').trim()

  const selosAtual = videoAtual ? (videoAtual.selo || '').split(',').map((s) => s.trim()).filter(Boolean) : []
  const whatsLink = normalizaWhats(videoAtual?.whatsapp || cfg.whatsapp_loja, cfg.whatsapp_mensagem)
  const linkQR = cfg.qr_tipo === 'instagram' ? (cfg.instagram_url || '') : cfg.qr_tipo === 'link' ? (cfg.qr_link || '') : whatsLink
  const tituloExibir = usarPropaganda ? cfg.propaganda_titulo : videoAtual?.titulo
  const textoLetreiro = (usarPropaganda ? cfg.propaganda_letreiro || cfg.ticker_texto : cfg.ticker_texto) || ''
  const corFaixaFundo = cor(cfg.cor_letreiro_fundo || cfg.cor_faixa_oferta_fundo, '#FFC98A')
  const corFaixaTexto = cor(cfg.cor_letreiro_texto || cfg.cor_faixa_oferta_texto, '#0A1E3C')

  // Uma cópia do texto precisa ser mais larga que a tela, senão o letreiro dá um salto no fim
  useEffect(() => {
    const calcular = () => {
      const larguraCopiada = textoLetreiro.length * tamLetreiro * 0.62 + 80
      setCopias(limita(Math.ceil((window.innerWidth * 1.1) / larguraCopiada), 2, 24))
    }
    calcular()
    window.addEventListener('resize', calcular)
    return () => window.removeEventListener('resize', calcular)
  }, [textoLetreiro, tamLetreiro])
  const trechoLetreiro = `${textoLetreiro}   •   `

  const variaveis = {
    '--cor-topo': cor(cfg.cor_topo_fundo, '#FFC98A'),
    '--cor-topo-texto': cor(cfg.cor_topo_texto, '#0A1E3C'),
    '--cor-painel': corPainel,
    '--cor-painel-55': hexRgba(corPainel, 0.55),
    '--cor-painel-0': hexRgba(corPainel, 0),
    '--cor-titulo': cor(cfg.cor_titulo, '#FFC98A'),
    '--cor-preco': cor(cfg.cor_preco, '#FFC98A'),
    '--cor-preco-antigo': cor(cfg.cor_preco_antigo, '#FFFFFF'),
    '--cor-faixa': corFaixaFundo,
    '--cor-faixa-texto': corFaixaTexto,
    '--cor-rodape': cor(cfg.cor_rodape_fundo, '#0A1E3C'),
    '--cor-rodape-texto': cor(cfg.cor_rodape_texto, '#FFFFFF'),
    '--cor-progresso': cor(cfg.cor_barra_progresso, '#FFC98A'),
    '--fonte-topo': fonte(cfg.fonte_topo, 'Anton'),
    '--fonte-titulo': fonte(cfg.fonte_titulo, 'Anton'),
    '--fonte-letreiro': fonte(cfg.fonte_letreiro, 'Inter'),
    '--fonte-preco': fonte(cfg.fonte_preco, 'Anton'),
    '--tam-topo': `${tamTopo}px`,
    '--tam-titulo': `${tamTitulo}px`,
    '--tam-preco': `${tamPreco}px`,
    '--tam-letreiro': `${tamLetreiro}px`,
    '--tam-rodape': `${tamRodape}px`,
    '--rodape-h': `${rodapeAltura}px`,
    '--faixa-h': `${faixaAltura}px`,
    '--base-b': `${baseB}px`,
    '--qr-w': `${qrTam}px`,
    '--anim-letreiro': cfg.direcao_letreiro === 'direita' ? 'marq-rev' : 'marq',
    '--vel-letreiro': `${velocidadeLetreiro}s`,
  }

  return (
    <>
      <PWAMeta />
      <style>{css}</style>
      <div className={`raiz${mostrarQR ? '' : ' sem-qr'}${mostrarPainel ? '' : ' sem-painel'}${modoVert ? ' vert' : ''}${girar ? ' girar' : ''}${classeQR}`} style={variaveis}>
        <div className="tv" onClick={destravar}>
          {usarCamadas ? (
            <TelaCamadas camadas={camadas} videos={videosAtivos} cfg={cfg} />
          ) : (
          <>
          <div className="video-bg">
            {videoAtual && !falhou && vInfo.tipo === 'youtube' && (
              <iframe id="yt-player" key={`${videoAtual.id}-${indice}`} src={vInfo.embed} allow="autoplay; encrypted-media" title="video" />
            )}
            {videoAtual && !falhou && vInfo.tipo === 'mp4' && (
              <video
                ref={videoRef}
                key={`${videoAtual.id}-${indice}`}
                src={vInfo.src}
                autoPlay
                muted
                playsInline
                preload="auto"
                disablePictureInPicture
                controlsList="nodownload nofullscreen noplaybackrate noremoteplayback"
                onEnded={() => setIndice((i) => i + 1)}
                onError={() => setFalhou(true)}
                onTimeUpdate={(e) => {
                  const v = e.currentTarget
                  if (v.duration) setProgresso(Math.min(100, (v.currentTime / v.duration) * 100))
                }}
              />
            )}
            {videoAtual && falhou && (
              <img
                className="bgimg"
                src={thumb(videoAtual.video_url)}
                alt=""
                onError={(e) => {
                  // nem todo vídeo tem capa em alta; cai para a capa padrão
                  const id = ytId(videoAtual.video_url)
                  if (id && !e.currentTarget.src.includes('mqdefault')) e.currentTarget.src = `https://i.ytimg.com/vi/${id}/mqdefault.jpg`
                }}
              />
            )}
            {!videoAtual && imagensSlider.length > 0 && <img key={idxSlider} className="slider-img" src={imagensSlider[idxSlider]} alt="" />}
          </div>

          <div className="topo"><span>{cfg.topo_texto}</span></div>

          {mostrarPainel && (
            <div className={`painel ${painelEstilo}`}>
              <div>
                {cfg.mostrar_titulo && <div className="titulo">{tituloExibir}</div>}
                {usarPropaganda ? (
                  <div className="subtitulo">{cfg.propaganda_subtitulo}</div>
                ) : videoAtual ? (
                  <>
                    <div className="preco-row">
                      {videoAtual.preco_antigo && <span className="antigo">{videoAtual.preco_antigo}</span>}
                      {videoAtual.preco_novo && <span className="preco">{videoAtual.preco_novo}</span>}
                    </div>
                    {videoAtual.pagamento && <div className="pagamento">{videoAtual.pagamento}</div>}
                  </>
                ) : null}
              </div>
            </div>
          )}

          {mostrarQR && linkQR && (
            <div className="qr-box">
              <span className="qr-img">
                <img src={qrUrl(linkQR, cfg)} alt="QR Code" />
                <span className="qr-icone">{IconeDoQR(cfg.qr_tipo)}</span>
              </span>
              {qrLabel && <div className="qr-label">{qrLabel}</div>}
            </div>
          )}
          {selosAtual.length > 0 && !usarPropaganda && (
            <div className="selos">{selosAtual.map((s, i) => <div key={i} className="selo">{s}</div>)}</div>
          )}

          <div className="faixa">
            <div className="faixa-janela">
              <div className="faixa-track">
                <span>{Array(copias).fill(trechoLetreiro).join('')}</span>
                <span>{Array(copias).fill(trechoLetreiro).join('')}</span>
              </div>
            </div>
          </div>
          {/* a barrinha de progresso só aparece enquanto um vídeo está de fato tocando */}
          {videoAtual && !usarPropaganda && !falhou && (
            <div className="progress"><i style={{ width: `${progresso}%` }} /></div>
          )}
          {mostrarRodape && <div className="rodape"><span>{textoRodape}</span></div>}

          {mostraPlay && videoAtual && (
            <button type="button" className="play-btn" onClick={destravar}>
              <b>CLIQUE PARA DAR PLAY</b>
              <small>Só 1 vez</small>
            </button>
          )}

          {/* Letreiro de LED em tela cheia: aparece quando não há vídeo para passar */}
          {painelLEDAtivo && <PainelLED cfg={cfg} />}
          </>
          )}
        </div>

        <InstallButton flutuante />
      </div>
    </>
  )
}
