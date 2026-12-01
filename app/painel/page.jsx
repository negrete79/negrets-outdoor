'use client'
import { useEffect, useState, useRef, useCallback, useId, cloneElement, isValidElement } from 'react'
import { supabase } from '../../lib/supabase'
import PWAMeta from '../../components/PWAMeta'
import InstallButton from '../../components/InstallButton'
import PainelLED, { CSS_LED } from '../../components/PainelLED'

// Bucket do Supabase Storage onde os vídeos enviados por upload ficam guardados
const BUCKET = 'videos'
const CHAVE_PALETAS = 'connectmedia_paletas' // paletas salvas pelo usuário (localStorage)
const FOTO_PREVIA = 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=800&q=80'

const REGEX_YT = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
const REGEX_HEXA = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

// Colunas criadas pelo arquivo sql/migracao_config.sql
const COLUNAS_NOVAS = [
  'mostrar_painel_esquerdo', 'mostrar_titulo', 'painel_estilo', 'direcao_letreiro',
  'mostrar_qr', 'qr_cor', 'qr_fundo', 'qr_link', 'qr_label', 'qr_posicao',
  'mostrar_icones', 'mostrar_rodape', 'rodape_texto', 'rodape_altura', 'tamanho_rodape',
  'videos_ativo', 'letreiro_led_ativo', 'letreiro_led_texto', 'letreiro_led_texto2',
  'letreiro_led_modelo', 'letreiro_led_animacao', 'letreiro_led_piscar', 'letreiro_led_velocidade',
  'letreiro_led_cor_fundo', 'letreiro_led_cor_texto', 'letreiro_led_cor_acento', 'letreiro_led_tamanho',
  'letreiro_led_layout', 'letreiro_led_orientacao', 'letreiro_led_fonte', 'letreiro_led_gradiente',
  'letreiro_led_cor_fundo2', 'letreiro_led_imagens', 'letreiro_led_imagem_intervalo', 'letreiro_led_imagem_ajuste',
  'modo_camadas', 'modo_camadas_fundo',
]

// Bucket onde as imagens do painel de LED ficam guardadas (criado pelo sql/storage_bucket.sql)
const BUCKET_IMAGENS = 'imagens'

// Na tela da TV, a letra do cabeçalho e do letreiro é multiplicada por isto.
// Aqui no painel os controles mostram o tamanho real em pixels.
const ESCALA = 1.35

// Cores que uma paleta define (usado para salvar a paleta personalizada)
const CAMPOS_PALETA = [
  'cor_painel_esquerdo', 'cor_titulo', 'cor_preco', 'cor_preco_antigo',
  'cor_topo_fundo', 'cor_topo_texto', 'cor_letreiro_fundo', 'cor_letreiro_texto',
  'cor_rodape_fundo', 'cor_rodape_texto', 'cor_barra_progresso',
]

const FONTES = ['Anton', 'Archivo Black', 'Alfa Slab One', 'Bangers', 'Barlow Condensed', 'Bebas Neue', 'Fredoka', 'Inter', 'Lilita One', 'Luckiest Guy', 'Montserrat', 'Oswald', 'Poppins', 'Righteous', 'Roboto Condensed', 'Russo One', 'Titan One']

// Seções da página, na ordem: alimentam o menu fixo de âncoras do topo
const SECOES = [
  { id: 'videos', numero: '1', rotulo: 'Vídeos' },
  { id: 'lateral', numero: '2', rotulo: 'Barra lateral' },
  { id: 'letreiro', numero: '3', rotulo: 'Letreiro' },
  { id: 'led', numero: '4', rotulo: 'Painel de LED' },
  { id: 'qr', numero: '5', rotulo: 'QR Code' },
  { id: 'rodape', numero: '6', rotulo: 'Rodapé' },
  { id: 'redes', numero: '7', rotulo: 'WhatsApp e Instagram' },
  { id: 'cores', numero: '8', rotulo: 'Paletas' },
  { id: 'textos', numero: '9', rotulo: 'Textos' },
  { id: 'camadas', numero: '10', rotulo: 'Camadas' },
]

// Paletas profissionais: cada uma define a cor do painel (escura) e o destaque (claro).
// O texto do cabeçalho e do letreiro usa a cor do painel sobre o destaque, e o rodapé o inverso.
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

// Modelos visuais do painel de LED (mesmos nomes aceitos pela TV)
const MODELOS_LED = [
  { id: 'pontos', rotulo: 'Pontos de LED' },
  { id: 'neon', rotulo: 'Neon' },
  { id: 'classico', rotulo: 'Clássico' },
  { id: 'contorno', rotulo: 'Contorno' },
  { id: 'bloco', rotulo: 'Bloco' },
  { id: 'matriz', rotulo: 'Matriz de pontos' },
  { id: 'plasma', rotulo: 'Plasma' },
  { id: 'cromo', rotulo: 'Cromo' },
  { id: 'sombra3d', rotulo: '3D' },
  { id: 'onibus', rotulo: 'Ônibus' },
]

// Animações do painel de LED
const ANIMACOES_LED = [
  { id: 'rolar_esquerda', rotulo: '← Rolar' },
  { id: 'rolar_direita', rotulo: 'Rolar →' },
  { id: 'piscar', rotulo: 'Piscar' },
  { id: 'estatico', rotulo: 'Parado' },
]

// Layouts do painel de LED: como o letreiro e as imagens dividem a tela
const LAYOUTS_LED = [
  { id: 'tela_cheia', rotulo: 'Tela cheia', dica: 'Só o letreiro, ocupando a TV inteira.' },
  { id: 'ponto_onibus', rotulo: 'Ponto de ônibus', dica: 'Imagens em cima e faixa de letreiro embaixo, como nos painéis de parada.' },
  { id: 'faixa', rotulo: 'Imagens + faixa', dica: 'Imagens na tela toda com uma faixa de letreiro na parte de baixo.' },
  { id: 'sobre_imagem', rotulo: 'Letreiro sobre a imagem', dica: 'Letreiro grande no meio, por cima da imagem.' },
]

// Rotação do outdoor na TV
const ORIENTACOES_LED = [
  { id: 'auto', rotulo: 'Automática', dica: 'Segue a TV: deitada em tela deitada, em pé em tela vertical.' },
  { id: 'horizontal', rotulo: 'Horizontal', dica: 'Sempre deitada. Se a TV estiver em pé, a imagem gira 90°.' },
  { id: 'vertical', rotulo: 'Vertical (totem)', dica: 'Sempre em pé, estilo ponto de ônibus. Se a TV estiver deitada, a imagem gira 90°.' },
]

// Como a imagem preenche a área do painel
const AJUSTES_IMG_LED = [
  { id: 'cobrir', rotulo: 'Preencher (corta)' },
  { id: 'conter', rotulo: 'Mostrar inteira (barras)' },
]

// ---------- modo camadas (seção 10: mídia indoor com tela livre) ----------
// Cada camada é um bloco posicionado na tela (x, y, largura, altura em % da tela)
// que pode ser empilhado sobre os outros. A ordem define quem fica na frente.
const TIPOS_CAMADA = [
  { tipo: 'anuncios', rotulo: '📺 Anúncios', nome: 'Anúncios', dica: 'Passa os vídeos da seção 1 com título e preços por cima.' },
  { tipo: 'video', rotulo: '🎬 Vídeo único', nome: 'Vídeo', dica: 'Um vídeo sozinho repetindo: MP4, Drive ou YouTube.' },
  { tipo: 'imagem', rotulo: '🖼️ Imagens', nome: 'Imagens', dica: 'Uma imagem ou várias passando como slides.' },
  { tipo: 'texto', rotulo: '📝 Texto', nome: 'Texto', dica: 'Aviso, mensagem, horário de funcionamento.' },
  { tipo: 'letreiro', rotulo: '💡 Letreiro', nome: 'Letreiro', dica: 'Faixa com texto rolando de um lado para o outro.' },
  { tipo: 'clima', rotulo: '⛅ Clima', nome: 'Clima', dica: 'Temperatura agora, sensação e previsão dos próximos dias.' },
  { tipo: 'relogio', rotulo: '⏰ Relógio', nome: 'Relógio', dica: 'Hora e data por extenso, sempre em ponto.' },
  { tipo: 'qr', rotulo: '🔳 QR Code', nome: 'QR Code', dica: 'Código para o cliente escanear (WhatsApp, Instagram ou link).' },
  { tipo: 'site', rotulo: '🌐 Site', nome: 'Site', dica: 'Abre um site dentro da camada (alguns sites não deixam).' },
]

// Valores que uma camada nova começa, por tipo
const GEO_CAMADA = {
  anuncios: [0, 0, 100, 100], video: [0, 0, 100, 100], imagem: [0, 0, 100, 100],
  texto: [4, 4, 40, 22], letreiro: [0, 88, 100, 12], clima: [2, 80, 46, 18],
  relogio: [78, 2, 20, 12], qr: [3, 82, 15, 15], site: [0, 0, 100, 100],
}

const CONTEUDO_PADRAO_CAMADA = {
  anuncios: { duracao: 20, mostrar_info: true, mostrar_titulo: true, tamanho_titulo: 34, tamanho_preco: 34, fonte: 'Anton' },
  video: { video_url: '' },
  imagem: { imagens: [], ajuste: 'cobrir', intervalo: 6 },
  texto: { texto: '', cor: '#FFFFFF', tamanho: 28, fonte: 'Inter', alinhamento: 'esquerda', negrito: true },
  letreiro: { texto: '', cor: '#FFFFFF', fundo: 'transparente', tamanho: 26, fonte: 'Inter', velocidade: 18, direcao: 'esquerda' },
  clima: { cidade: '', lat: '', lon: '', dias: 5, mostrar_sensacao: true, mostrar_cidade: true, cor: '#FFFFFF', tamanho: 30, fonte: 'Inter' },
  relogio: { formato24: true, mostrar_data: true, cor: '#FFFFFF', tamanho: 44, fonte: 'Inter', alinhamento: 'centro' },
  qr: { tipo: 'whatsapp', whatsapp: '', mensagem: '', instagram: '', link: '', label: '', cor: '#0A1E3C', fundo_qr: '#FFFFFF', cor_label: '#FFFFFF', tamanho_label: 16, fonte: 'Inter' },
  site: { url: '' },
}

// Emoji de cada tipo, usado nos blocos do quadro e nas fichas
const EMOJI_TIPO = { anuncios: '📺', video: '🎬', imagem: '🖼️', texto: '📝', letreiro: '💡', clima: '⛅', relogio: '⏰', qr: '🔳', site: '🌐' }

// Modelos prontos: um toque monta a tela inteira (depois dá para arrastar tudo).
// geo = [x, y, largura, altura] em % da tela; cada camada entra com ordem 10, 20, 30…
const MODELOS_CAMADA = [
  {
    id: 'classico', icone: '📺', nome: 'Anúncios + Letreiro',
    descricao: 'Os anúncios da seção 1 em cima e uma faixa de ofertas rolando embaixo — o clássico.',
    camadas: [
      { nome: 'Anúncios', tipo: 'anuncios', geo: [0, 0, 100, 78], conteudo: { duracao: 20, mostrar_info: true, mostrar_titulo: true, tamanho_titulo: 34, tamanho_preco: 34, fonte: 'Anton' } },
      { nome: 'Letreiro', tipo: 'letreiro', geo: [0, 78, 100, 22], fundo: '#0A1E3C', conteudo: { texto: 'SUAS OFERTAS AQUI', cor: '#FFC98A', fundo: '#0A1E3C', tamanho: 32, fonte: 'Inter', velocidade: 18, direcao: 'esquerda' } },
    ],
  },
  {
    id: 'vitrine', icone: '🌤️', nome: 'Anúncios + Clima + Relógio',
    descricao: 'Anúncios em cima; embaixo, o clima da sua cidade do lado do relógio.',
    camadas: [
      { nome: 'Anúncios', tipo: 'anuncios', geo: [0, 0, 100, 76], conteudo: { duracao: 20, mostrar_info: true, mostrar_titulo: true, tamanho_titulo: 34, tamanho_preco: 34, fonte: 'Anton' } },
      { nome: 'Clima', tipo: 'clima', geo: [0, 76, 68, 24], fundo: '#0A1E3C', conteudo: { cidade: 'Belo Horizonte', lat: '-19.9167', lon: '-43.9345', dias: 5, cor: '#FFFFFF', tamanho: 24, fonte: 'Inter', mostrar_sensacao: true, mostrar_cidade: true } },
      { nome: 'Relógio', tipo: 'relogio', geo: [68, 76, 32, 24], conteudo: { formato24: true, mostrar_data: true, cor: '#FFFFFF', tamanho: 38, fonte: 'Inter', alinhamento: 'centro' } },
    ],
  },
  {
    id: 'video_letreiro', icone: '🎬', nome: 'Vídeo em tela cheia + Letreiro',
    descricao: 'Um vídeo só ocupando a TV inteira e a faixa de texto embaixo.',
    camadas: [
      { nome: 'Vídeo', tipo: 'video', geo: [0, 0, 100, 80], conteudo: { video_url: '' } },
      { nome: 'Letreiro', tipo: 'letreiro', geo: [0, 80, 100, 20], fundo: '#0A1E3C', conteudo: { texto: 'SUAS OFERTAS AQUI', cor: '#FFC98A', fundo: '#0A1E3C', tamanho: 30, fonte: 'Inter', velocidade: 18, direcao: 'esquerda' } },
    ],
  },
  {
    id: 'ponto_onibus', icone: '🚌', nome: 'Imagens + Letreiro (ponto de ônibus)',
    descricao: 'Imagens passando em cima e um letreiro grosso na faixa de baixo, estilo painel de parada.',
    camadas: [
      { nome: 'Imagens', tipo: 'imagem', geo: [0, 0, 100, 75], conteudo: { imagens: [], ajuste: 'cobrir', intervalo: 6 } },
      { nome: 'Letreiro', tipo: 'letreiro', geo: [0, 75, 100, 25], fundo: '#04071C', conteudo: { texto: 'AUMENTE SUAS VENDAS', cor: '#FFFFFF', fundo: '#04071C', tamanho: 40, fonte: 'Anton', velocidade: 12, direcao: 'esquerda' } },
    ],
  },
  {
    id: 'completo', icone: '🏬', nome: 'Completo: Anúncios + Clima + Relógio + QR',
    descricao: 'Tela dividida: anúncios em cima e, embaixo, clima, relógio e QR Code do WhatsApp.',
    camadas: [
      { nome: 'Anúncios', tipo: 'anuncios', geo: [0, 0, 100, 74], conteudo: { duracao: 20, mostrar_info: true, mostrar_titulo: true, tamanho_titulo: 34, tamanho_preco: 34, fonte: 'Anton' } },
      { nome: 'Clima', tipo: 'clima', geo: [0, 74, 56, 26], fundo: '#0A1E3C', conteudo: { cidade: 'Belo Horizonte', lat: '-19.9167', lon: '-43.9345', dias: 5, cor: '#FFFFFF', tamanho: 22, fonte: 'Inter', mostrar_sensacao: true, mostrar_cidade: true } },
      { nome: 'Relógio', tipo: 'relogio', geo: [56, 74, 26, 26], conteudo: { formato24: true, mostrar_data: true, cor: '#FFFFFF', tamanho: 34, fonte: 'Inter', alinhamento: 'centro' } },
      { nome: 'QR Code', tipo: 'qr', geo: [82, 74, 18, 26], fundo: '#FFFFFF', conteudo: { tipo: 'whatsapp', whatsapp: '', mensagem: 'Olá! Vim pela TV', instagram: '', link: '', label: '', cor: '#0A1E3C', fundo_qr: '#FFFFFF', cor_label: '#0A1E3C', tamanho_label: 14, fonte: 'Inter' } },
    ],
  },
  {
    id: 'livre', icone: '⬜', nome: 'Tela livre (começa vazia)',
    descricao: 'Apaga tudo e começa do zero: adicione camada por camada e arraste para onde quiser.',
    camadas: [],
  },
]

// Atalhos rápidos de cidades; para outras, a seção 10 busca pelo nome no Open-Meteo.
const CIDADES_RAPIDAS = [
  { name: 'São Paulo', admin1: 'São Paulo', country_code: 'BR', latitude: -23.5505, longitude: -46.6333 },
  { name: 'Rio de Janeiro', admin1: 'Rio de Janeiro', country_code: 'BR', latitude: -22.9068, longitude: -43.1729 },
  { name: 'Belo Horizonte', admin1: 'Minas Gerais', country_code: 'BR', latitude: -19.9167, longitude: -43.9345 },
  { name: 'Curitiba', admin1: 'Paraná', country_code: 'BR', latitude: -25.4284, longitude: -49.2733 },
  { name: 'Porto Alegre', admin1: 'Rio Grande do Sul', country_code: 'BR', latitude: -30.0328, longitude: -51.2306 },
  { name: 'Goiânia', admin1: 'Goiás', country_code: 'BR', latitude: -16.6869, longitude: -49.2648 },
]

// Quinas da tela onde o QR Code pode ficar (seção 5)
const CANTOS_QR = [
  { id: 'inferior_esquerdo', rotulo: '↙ Baixo, esquerda', dica: 'Quina de baixo, do lado esquerdo — como é hoje.' },
  { id: 'inferior_direito', rotulo: '↘ Baixo, direita', dica: 'Quina de baixo, do lado direito.' },
  { id: 'superior_esquerdo', rotulo: '↖ Cima, esquerda', dica: 'Quina de cima, logo abaixo do cabeçalho.' },
  { id: 'superior_direito', rotulo: '↗ Cima, direita', dica: 'Quina de cima, do lado direito. Se usar selos no vídeo, os selos ficam na mesma região.' },
]

// Combinações de cores prontas do painel de LED (a primeira é a da foto da placa azul)
const CORES_LED = [
  { nome: 'Azul placa', fundo: '#050A26', texto: '#FFFFFF', acento: '#2A46FF' },
  { nome: 'Vermelho', fundo: '#160404', texto: '#FFFFFF', acento: '#FF1E1E' },
  { nome: 'Verde', fundo: '#03140A', texto: '#FFFFFF', acento: '#00E676' },
  { nome: 'Âmbar ônibus', fundo: '#140B00', texto: '#FFC400', acento: '#FF9500' },
  { nome: 'Ciano', fundo: '#021418', texto: '#FFFFFF', acento: '#00E5FF' },
  { nome: 'Roxo', fundo: '#0E0524', texto: '#FFFFFF', acento: '#B14EFF' },
  { nome: 'Gelo', fundo: '#06080C', texto: '#FFFFFF', acento: '#CFE8FF' },
  { nome: 'Alto brilho', fundo: '#FFD600', texto: '#141414', acento: '#141414' },
  { nome: 'Laranja', fundo: '#1C0800', texto: '#FFFFFF', acento: '#FF6D00' },
  { nome: 'Rosa neon', fundo: '#12041A', texto: '#FFFFFF', acento: '#FF3DF2' },
  { nome: 'Verde limão', fundo: '#0A1400', texto: '#D6FF4B', acento: '#7CFF00' },
  { nome: 'Dourado', fundo: '#0D0900', texto: '#FFD700', acento: '#FFA000' },
  { nome: 'Branco puro', fundo: '#0A0A0A', texto: '#FFFFFF', acento: '#FFFFFF' },
  { nome: 'Magenta', fundo: '#16030F', texto: '#FFFFFF', acento: '#FF2E88' },
  { nome: 'Turquesa', fundo: '#001412', texto: '#FFFFFF', acento: '#00FFC2' },
  { nome: 'Cobalto', fundo: '#00091E', texto: '#9EC6FF', acento: '#1E6FFF' },
]

const PADRAO = {
  topo_texto: '', ticker_texto: '', propaganda_titulo: '', propaganda_subtitulo: '',
  whatsapp_loja: '', whatsapp_mensagem: '', instagram_url: '', instagram_nome: '',
  qr_tipo: 'whatsapp', qr_link: '', qr_label: '', qr_posicao: 'inferior_esquerdo', qr_cor: '#0A1E3C', qr_fundo: '#FFFFFF', qr_tamanho: 130, mostrar_qr: true,
  mostrar_icones: true, mostrar_rodape: true, rodape_texto: '', rodape_altura: 38, tamanho_rodape: 14,
  mostrar_painel_esquerdo: true, mostrar_titulo: true, painel_estilo: 'gradiente', direcao_letreiro: 'esquerda',
  velocidade_letreiro: 18, slider_imagens: [],
  fonte_topo: 'Anton', fonte_titulo: 'Anton', fonte_letreiro: 'Inter', fonte_preco: 'Anton',
  tamanho_topo: 28, tamanho_titulo: 68, tamanho_letreiro: 20, tamanho_preco: 84,
  cor_topo_fundo: '#FFC98A', cor_topo_texto: '#0A1E3C', cor_titulo: '#FFC98A', cor_preco: '#FFC98A', cor_preco_antigo: '#FFFFFF',
  cor_painel_esquerdo: '#0A1E3C', cor_letreiro_fundo: '#FFC98A', cor_letreiro_texto: '#0A1E3C',
  cor_faixa_oferta_fundo: '#FFC98A', cor_faixa_oferta_texto: '#0A1E3C',
  cor_rodape_fundo: '#0A1E3C', cor_rodape_texto: '#FFFFFF', cor_barra_progresso: '#FFC98A',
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

const ytId = (url) => ((url || '').match(REGEX_YT) || [])[1] || ''
const thumb = (url) => (ytId(url) ? `https://i.ytimg.com/vi/${ytId(url)}/mqdefault.jpg` : '')
const cor = (v, padrao) => (REGEX_HEXA.test(v || '') ? v : padrao)
const soHex = (v) => cor(v, '#000000').slice(1)
// Número salvo no banco (pode vir como texto ou vazio); sem valor válido, usa o padrão
const numero = (v, padrao) => (v == null || v === '' || !Number.isFinite(Number(v)) ? padrao : Number(v))
const limita = (v, min, max) => Math.min(max, Math.max(min, v))

// Escala da prévia: mede a largura do cartão e devolve quantos pixels vale 1 px da TV
// montada em 1280 (paisagem) ou 720 (retrato). Assim a prévia acompanha qualquer largura.
// "ativo" muda quando a página termina de carregar, para medir de novo com o cartão já na tela.
function useEscalaPrevia(ref, base, ativo) {
  const [escala, setEscala] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const medir = () => setEscala(el.clientWidth ? el.clientWidth / base : 0)
    medir()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', medir)
      return () => window.removeEventListener('resize', medir)
    }
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    return () => observador.disconnect()
  }, [ref, base, ativo])
  return escala
}

// Contraste WCAG entre duas cores (1:1 igual ... 21:1 preto sobre branco)
function contraste(a, b) {
  const lum = (hex) => {
    const n = parseInt(soHex(hex), 16)
    const canal = (v) => {
      const c = v / 255
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * canal((n >> 16) & 255) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255)
  }
  const l1 = lum(a)
  const l2 = lum(b)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

function hexRgba(hex, alpha) {
  const n = parseInt(soHex(hex), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`
}

const fonte = (nome, padrao) => `"${(nome || padrao).replace(/["\\]/g, '')}", Impact, sans-serif`

function lerPaletasSalvas() {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE_PALETAS) || '[]')
    return Array.isArray(lista) ? lista : []
  } catch (e) {
    return []
  }
}

// ---------- ícones (os mesmos da tela da TV) ----------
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
        <radialGradient id="igGradPainel" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect width="48" height="48" rx="10" fill="url(#igGradPainel)" />
      <rect x="11" y="11" width="26" height="26" rx="7" fill="none" stroke="#FFF" strokeWidth="2.8" />
      <circle cx="24" cy="24" r="6.2" fill="none" stroke="#FFF" strokeWidth="2.8" />
      <circle cx="32.2" cy="15.8" r="1.7" fill="#FFF" />
    </svg>
  )
}

// Ícone genérico de link (aparece no centro do QR Code quando o destino é outro site)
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

// ---------- pedaços de interface ----------
function Secao({ id, numero, titulo, descricao, children }) {
  return (
    <section id={id} className="secao">
      <h3 className="secao-titulo">{numero && <span className="secao-num">{numero}</span>}{titulo}</h3>
      {descricao && <p className="secao-desc">{descricao}</p>}
      {children}
    </section>
  )
}

// Envelope de campo de formulário. Quando o filho é um único input/select/textarea,
// o rótulo fica ligado a ele (clicar no nome foca o campo, e o leitor de tela anuncia o nome).
// Quando o filho é um grupo de botões, a caixa vira um grupo com nome.
const EH_CAMPO = (filho) => isValidElement(filho) && ['input', 'select', 'textarea'].includes(filho.type)

function Campo({ label, dica, children }) {
  const id = useId()
  const unico = EH_CAMPO(children)
  const alvo = unico ? cloneElement(children, { id: children.props.id || id }) : children
  return (
    <div className="campo" role={unico ? undefined : 'group'} aria-labelledby={unico ? undefined : `${id}-rotulo`}>
      <label className="campo-label" htmlFor={unico ? alvo.props.id : undefined} id={unico ? undefined : `${id}-rotulo`}>{label}</label>
      {alvo}
      {dica && <small className="campo-dica">{dica}</small>}
    </div>
  )
}

// Interruptor liga/desliga
function Alternar({ ativo, aoMudar, titulo, descricao }) {
  return (
    <div className="toggle-box">
      <div><b>{titulo}</b>{descricao && <small>{descricao}</small>}</div>
      <button type="button" role="switch" aria-checked={ativo} aria-label={titulo} className={`switch${ativo ? ' on' : ''}`} onClick={() => aoMudar(!ativo)}><span className="bola" /></button>
    </div>
  )
}

// Seletor de cor com atalhos
function SeletorCor({ label, valor, padrao, aoMudar, atalhos }) {
  const id = useId()
  return (
    <div className="campo">
      <label className="campo-label" htmlFor={id}>{label}</label>
      <div className="cor-row">
        <input id={id} type="color" value={cor(valor, padrao)} onChange={(e) => aoMudar(e.target.value)} />
        <code>{cor(valor, padrao)}</code>
      </div>
      {atalhos && atalhos.length > 0 && (
        <div className="cor-presets">
          {atalhos.map((c) => (
            <button key={c} type="button" style={{ background: c }} title={c} aria-label={`Usar ${c}`} onClick={() => aoMudar(c)} />
          ))}
        </div>
      )}
    </div>
  )
}

// Controle deslizante com o valor na ponta
function Faixa({ label, min, max, passo = 1, valor, padrao, aoMudar, sufixo = '', textoMin, textoMax }) {
  const id = useId()
  const v = valor == null || valor === '' ? padrao : Number(valor)
  return (
    <div className="campo">
      <label className="campo-label" htmlFor={id} style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span>{label}</span>
        <span style={{ color: 'var(--azul)', fontVariantNumeric: 'tabular-nums' }}>{v}{sufixo}</span>
      </label>
      <input id={id} type="range" className="slider" min={min} max={max} step={passo} value={Number.isFinite(v) ? v : padrao} onChange={(e) => aoMudar(Number(e.target.value))} />
      {(textoMin || textoMax) && <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#77808f', marginTop: 4 }}><span>{textoMin}</span><span>{textoMax}</span></div>}
    </div>
  )
}

// Cartão de paleta: três faixas com as cores e o nome
function CartaoPaleta({ nome, tag, cores, aoEscolher, aoApagar }) {
  return (
    <button type="button" className="paleta" onClick={aoEscolher} title={`Aplicar ${nome}`}>
      <span className="faixa">{cores.map((c) => <i key={c} style={{ background: c }} />)}</span>
      <b>{nome}</b>
      {tag && <small>{tag}</small>}
      {aoApagar && <span className="apagar" role="button" title="Apagar paleta" onClick={(e) => { e.stopPropagation(); aoApagar() }}>✕</span>}
    </button>
  )
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Anton&family=Archivo+Black&family=Archivo:wght@700;800;900&family=Alfa+Slab+One&family=Bangers&family=Barlow+Condensed:wght@700;800&family=Bebas+Neue&family=Fredoka:wght@600;700&family=Inter:wght@400;500;600;700;800;900&family=Lilita+One&family=Luckiest+Guy&family=Montserrat:wght@700;800;900&family=Oswald:wght@600;700&family=Poppins:wght@700;800;900&family=Righteous&family=Roboto+Condensed:wght@700&family=Russo+One&family=Titan+One&display=swap');
:root{--fundo:#0e1014;--card:#181a20;--caixa:#101216;--borda:#272b33;--texto:#f1f3f6;--suave:#9aa2b0;--azul:#7cc4ff;--verde:#25D366;--verm:#ff6b6b;--ambar:#FFC98A;--raio:14px}
*{box-sizing:border-box} body{margin:0}
.app{min-height:100vh;background:var(--fundo);font-family:Inter,system-ui,-apple-system,sans-serif;color:var(--texto);font-size:14px;line-height:1.45}
.logo{font-size:19px;font-weight:900;padding:6px;display:flex;align-items:center;gap:2px} .logo b{color:var(--azul);font-size:26px}
/* Menu fixo com âncoras: fica preso no topo enquanto a página rola, com um atalho para cada seção */
.cabecalho{position:sticky;top:0;z-index:50;background:rgba(11,12,16,.97);backdrop-filter:blur(8px);border-bottom:1px solid #1a1d24}
.menu-fixo{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px 8px}
.menu-fixo .logo{margin:0;padding:0}
.ancoras{display:flex;gap:6px;overflow-x:auto;padding:0 12px 9px;scrollbar-width:none}
.ancoras::-webkit-scrollbar{display:none}
.ancoras a{flex-shrink:0;padding:7px 13px;border-radius:999px;background:#181a20;border:1px solid #2b3039;color:#c8cfda;font:700 12.5px Inter,sans-serif;text-decoration:none;white-space:nowrap;cursor:pointer}
.ancoras a.ativo{background:var(--azul);color:#000;border-color:var(--azul)}

.main{min-width:0;padding:18px 18px 96px;display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:16px;align-items:start}
.topo{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.topo h1{margin:0;font-size:22px} .topo .user{font-size:14px;color:#c8cfda;display:flex;gap:12px;align-items:center}
.col{background:var(--card);border-radius:var(--raio);padding:16px;display:flex;flex-direction:column;gap:12px;min-width:0}
.secao{background:var(--caixa);border:1px solid var(--borda);border-radius:var(--raio);padding:16px;scroll-margin-top:104px}
.secao-titulo{margin:0 0 4px;font-size:17px;display:flex;align-items:center;gap:10px}
.secao-num{background:var(--azul);color:#000;font-weight:900;font-size:13px;width:26px;height:26px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
.secao-desc{margin:0 0 14px;color:var(--suave);font-size:13px;line-height:1.45}
.campo{display:block;margin-bottom:12px;min-width:0} .campo:last-child{margin-bottom:0}
.campo-label{font-size:13px;color:#c9d0da;display:block;margin-bottom:6px;font-weight:600}
.campo-dica{display:block;color:var(--suave);font-size:12px;margin-top:5px}
.input,input[type=text],input[type=number],select{width:100%;padding:11px 12px;background:#0b0c10;border:1px solid #2b3039;color:var(--texto);border-radius:10px;font-size:14px;font-family:inherit;outline:none;transition:border-color .15s}
.input:focus,input:focus,select:focus{border-color:var(--azul)}
input[type=range].slider{width:100%;accent-color:var(--azul);padding:0;border:0;background:transparent}
.linha{display:grid;grid-template-columns:1fr 1fr;gap:14px} .linha-3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px}
.botao{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:11px 16px;border:0;border-radius:10px;font:700 14px Inter,sans-serif;cursor:pointer;text-decoration:none;color:#000;background:var(--azul);white-space:nowrap}
.botao:disabled{opacity:.55;cursor:not-allowed}
.botao.escuro{background:#2b3039;color:#eee} .botao.vermelho{background:#FF0000;color:#fff} .botao.cheio{width:100%}
.ajuda{font-size:12px;color:var(--suave);line-height:1.45}
.aviso{padding:10px 12px;border-radius:10px;font-size:13px;line-height:1.45;margin-bottom:12px}
.aviso.ambar{background:rgba(255,201,138,.12);color:var(--ambar);border:1px solid rgba(255,201,138,.35)}
.aviso.erro{background:rgba(255,107,107,.12);color:var(--verm);border:1px solid rgba(255,107,107,.4)}
.aviso.ok{background:rgba(37,211,102,.12);color:var(--verde);border:1px solid rgba(37,211,102,.4)}

.yt-box{background:#0b0c10;border:1px solid #2b3039;border-radius:12px;padding:14px} .yt-box>b{font-size:15px;display:block} .yt-box>small{color:var(--suave);display:block;margin:3px 0 12px}
.yt-previa{display:flex;gap:10px;align-items:center;margin-bottom:10px} .yt-previa img{width:110px;height:62px;border-radius:6px;object-fit:cover}
.vitem{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-top:1px solid #22262d}
.vitem:first-of-type{border-top:0}
.vthumb{width:96px;height:54px;object-fit:cover;border-radius:8px;background:#0b0c10;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:20px}
.vitem .info{flex:1;min-width:0} .vitem .info>small{color:var(--suave);font-size:11px;display:block;margin-bottom:6px}
.vitem .mini{width:100%;margin-top:6px;padding:8px 10px;font-size:13px}
.vitem .precos{display:flex;gap:6px;margin-top:6px}
.vitem .acoes{display:flex;flex-direction:column;gap:6px;align-items:flex-end}
.vitem .acoes button{background:transparent;border:1px solid #2b3039;color:#c8cfda;border-radius:8px;padding:6px 10px;font:700 12px Inter,sans-serif;cursor:pointer;white-space:nowrap}
.vitem .acoes button.ativa{border-color:var(--verde);color:var(--verde)}
.vitem .acoes button.perigo:hover{border-color:var(--verm);color:var(--verm)}
.vitem .acoes button:disabled{opacity:.35;cursor:default;border-color:#2b3039;color:#c8cfda}
.drop{border:2px dashed #2f6fa8;border-radius:12px;padding:22px;text-align:center;color:var(--azul);font-size:14px;cursor:pointer;transition:.15s;background:#0b0c10}
.drop.sobre,.drop:hover{border-color:var(--azul);background:rgba(124,196,255,.06)}

.toggle-box{background:#0b0c10;border:1px solid #2b3039;border-radius:12px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}
.toggle-box b{font-size:14px;display:block} .toggle-box small{color:var(--suave);display:block;margin-top:2px}
.switch{position:relative;width:54px;height:30px;flex-shrink:0;cursor:pointer;border:0;border-radius:99px;background:#343943;padding:0;transition:background .2s}
.switch.on{background:var(--verde)} .switch .bola{position:absolute;top:3px;left:3px;width:24px;height:24px;background:#fff;border-radius:50%;transition:left .2s} .switch.on .bola{left:27px}

.cor-row{display:flex;gap:10px;align-items:center} .cor-row input[type=color]{width:46px;height:36px;padding:2px;background:#0b0c10;border:1px solid #2b3039;border-radius:8px;cursor:pointer;flex-shrink:0} .cor-row code{font:600 13px ui-monospace,Menlo,monospace;color:#c8cfda}
.cor-presets{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;align-items:center}
.cor-presets button{width:26px;height:26px;border-radius:50%;border:2px solid rgba(255,255,255,.25);cursor:pointer;padding:0} .cor-presets button:hover{border-color:#fff}
.paletas{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:10px}
.paleta{cursor:pointer;border:1px solid #2b3039;border-radius:12px;padding:8px;text-align:left;background:#0b0c10;color:#eee;font:inherit;position:relative}
.paleta:hover{border-color:var(--azul)}
.paleta .faixa{height:44px;border-radius:8px;overflow:hidden;display:flex;margin-bottom:8px}
.paleta .faixa i{flex:1}
.paleta b{display:block;font-size:12px;line-height:1.3;padding:0 2px} .paleta small{display:block;color:var(--suave);font-size:11px;padding:0 2px}
.paleta .apagar{position:absolute;top:4px;right:4px;width:20px;height:20px;border-radius:50%;border:0;background:rgba(0,0,0,.65);color:#fff;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .15s}
.paleta:hover .apagar,.paleta .apagar:focus{opacity:1}
.dir{display:flex;gap:4px} .dir button{flex:1;padding:9px 4px;background:#2b3039;color:#c8cfda;border:0;border-radius:8px;font:700 12px Inter,sans-serif;cursor:pointer} .dir button.ativo{background:var(--azul);color:#000}
.letreiro-previa{margin-top:12px;padding:10px 12px;border-radius:8px;font-weight:800;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

.preview{background:var(--card);border-radius:var(--raio);padding:14px;position:sticky;top:18px}
.preview-topo{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px} .preview h3{margin:0;font-size:15px}
.seg{display:flex;background:#0b0c10;border:1px solid #2b3039;border-radius:8px;padding:2px}
.seg button{border:0;background:transparent;color:#c8cfda;font:700 12px Inter,sans-serif;padding:5px 10px;border-radius:6px;cursor:pointer} .seg button.ativo{background:var(--azul);color:#000}
/* Prévia: a TV é montada no tamanho real (1280x720, ou 720x1280 na vertical) e reduzida com
   scale(), usando as mesmas medidas e cores da tela. O que se vê aqui é o que aparece na TV. */
.outdoor{position:relative;width:100%;aspect-ratio:16/9;border-radius:10px;overflow:hidden;background:#000}
.outdoor.vert{aspect-ratio:9/16;width:min(220px,100%);margin:0 auto}
.stage{position:absolute;top:0;left:0;width:1280px;height:720px;transform-origin:top left;overflow:hidden;background:#000;color:#fff;font-family:var(--fonte-letreiro);--od-vw:12.8px;--faixa-pad:calc(var(--qr-w) + 24px);--pad-b-ret:calc(var(--qr-w) + 24px)}
.stage.sem-qr{--faixa-pad:12px;--pad-b-ret:20px}
.stage.vert{width:720px;height:1280px;display:flex;flex-direction:column;--od-vw:7.2px;--tam-topo:33.12px;--tam-titulo:61.92px;--tam-preco:72px;--tam-letreiro:17px;--tam-rodape:13px;--faixa-pad:12px}
.od-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.od-topo{position:absolute;top:0;left:0;right:0;z-index:13;display:flex;align-items:center;justify-content:center;padding:16px;text-align:center;line-height:1;font-weight:900;font-family:var(--fonte-topo);font-size:var(--tam-topo);background:var(--cor-topo);color:var(--cor-topo-texto)}
.od-painel{position:absolute;left:0;top:0;bottom:0;z-index:10;width:36%;display:flex;flex-direction:column;justify-content:flex-start;padding:calc(var(--tam-topo) + 54px) calc(2 * var(--od-vw)) 200px;background:var(--cor-painel);box-shadow:12px 0 40px rgba(0,0,0,.35)}
.od-painel.gradiente{background:linear-gradient(90deg,var(--cor-painel) 0%,var(--cor-painel) 80%,var(--cor-painel-0) 100%);box-shadow:none}
.od-painel.vidro{background:var(--cor-painel-55);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:none}
.od-titulo{font-weight:900;line-height:.95;text-transform:uppercase;word-break:break-word;font-family:var(--fonte-titulo);font-size:var(--tam-titulo);color:var(--cor-titulo);text-shadow:0 2px 12px rgba(0,0,0,.25)}
.od-subtitulo{font-family:var(--fonte-letreiro);font-size:calc(1.4 * var(--od-vw));margin-top:calc(.7 * var(--od-vw));line-height:1.3}
.od-preco-row{display:flex;gap:calc(1.2 * var(--od-vw));align-items:baseline;margin-top:calc(.9 * var(--od-vw));flex-wrap:wrap}
.od-antigo{font-size:calc(1.5 * var(--od-vw));text-decoration:line-through;font-family:var(--fonte-letreiro);color:var(--cor-preco-antigo);opacity:.85}
.od-preco{font-weight:900;line-height:.9;font-family:var(--fonte-preco);font-size:var(--tam-preco);color:var(--cor-preco);text-shadow:0 2px 12px rgba(0,0,0,.3)}
.od-pag{font-size:calc(1.15 * var(--od-vw));font-weight:800;margin-top:calc(.7 * var(--od-vw));background:var(--cor-faixa);color:var(--cor-faixa-texto);display:inline-block;padding:calc(.35 * var(--od-vw)) calc(.8 * var(--od-vw));border-radius:999px;font-family:var(--fonte-letreiro);width:max-content;max-width:100%}
.od-qr{position:absolute;left:12px;bottom:var(--base-b);z-index:30;background:#fff;padding:5px;border-radius:8px;line-height:0;box-shadow:0 4px 24px rgba(0,0,0,.6)}
.od-qr img{width:var(--qr-w);height:var(--qr-w);display:block;border-radius:3px}
.od-qr small{display:block;line-height:1.2;font:800 11px/1.2 var(--fonte-letreiro);color:#111;text-align:center;padding-top:4px;white-space:nowrap;max-width:var(--qr-w);overflow:hidden;text-overflow:ellipsis}
.od-qr-img{position:relative;display:block;line-height:0}
/* Ícone da rede (WhatsApp/Instagram) no centro do código, com fundo branco para não atrapalhar a leitura */
.od-qr-icone{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:27%;aspect-ratio:1;background:#fff;border-radius:16%;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 6px rgba(0,0,0,.3)}
.od-qr-icone svg{width:82%;height:82%;display:block}
.od-selos{position:absolute;top:80px;right:14px;z-index:15;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;max-width:60%}
.od-selo{background:#FF0000;color:#fff;font-weight:900;font-size:12px;padding:5px 10px;border-radius:999px;font-family:var(--fonte-titulo);letter-spacing:.3px;box-shadow:0 2px 6px rgba(0,0,0,.4)}
.od-faixa{position:absolute;left:0;right:0;bottom:var(--base-b);z-index:11;height:var(--faixa-h);display:flex;align-items:center;background:var(--cor-faixa);box-shadow:0 -2px 12px rgba(0,0,0,.25)}
.od-janela{flex:1;min-width:0;overflow:hidden;white-space:nowrap;margin-left:var(--faixa-pad)}
.od-track{display:flex;white-space:nowrap;will-change:transform;animation:var(--od-anim) var(--od-vel) linear infinite}
.od-track span{font-weight:900;white-space:nowrap;padding-right:20px;font-family:var(--fonte-letreiro);font-size:var(--tam-letreiro);color:var(--cor-faixa-texto)}
.od-rodape{position:absolute;left:0;right:0;bottom:0;z-index:11;height:var(--rodape-h);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:var(--tam-rodape);padding:0 16px;text-align:center;white-space:nowrap;overflow:hidden;background:var(--cor-rodape);color:var(--cor-rodape-texto);font-family:var(--fonte-letreiro)}
.od-rodape span{overflow:hidden;text-overflow:ellipsis}
.od-progress{position:absolute;left:0;right:0;bottom:calc(var(--base-b) + var(--faixa-h));z-index:12;height:4px;background:rgba(255,255,255,.25)}
.od-progress i{display:block;height:100%;width:38%;background:var(--cor-progresso)}
/* prévia 9:16 (celular e totem vertical): as mesmas regras da TV em pé */
.stage.vert .od-video{position:relative;inset:auto;order:1;width:100%;height:auto;aspect-ratio:16/9;flex-shrink:0}
.stage.vert .od-progress{position:relative;order:2;bottom:auto;flex-shrink:0}
.stage.vert .od-topo{position:relative;order:0;padding:12px 10px;flex-shrink:0}
.stage.vert .od-painel{position:relative;inset:auto;order:3;width:100%;flex:1;min-height:0;padding:14px 16px var(--pad-b-ret);justify-content:center;box-shadow:none}
.stage.vert .od-painel.gradiente,.stage.vert .od-painel.vidro{background:var(--cor-painel);backdrop-filter:none;-webkit-backdrop-filter:none}
.stage.vert.sem-painel .od-video{flex:1;aspect-ratio:auto}
.stage.vert .od-preco-row{gap:14px;margin-top:8px}
.stage.vert .od-antigo{font-size:22px}
.stage.vert .od-pag{font-size:18px;padding:4px 10px;margin-top:8px}
.stage.vert .od-subtitulo{font-size:20px;margin-top:6px}
/* QR nas quatro quinas (seção 5). Nas de cima, logo abaixo do cabeçalho. */
.stage.qr-id .od-qr{left:auto;right:12px}
.stage.qr-se .od-qr{left:12px;bottom:auto;top:calc(var(--tam-topo) + 44px)}
.stage.qr-sd .od-qr{left:auto;right:12px;bottom:auto;top:calc(var(--tam-topo) + 44px)}
/* O letreiro desvia do código em qualquer quina (igual à TV) */
.stage.qr-id .od-janela{margin-left:12px;margin-right:var(--faixa-pad)}
.stage.qr-se .od-janela,.stage.qr-sd .od-janela{margin-left:12px;margin-right:12px}
/* Em pé, as quinas de baixo sobem para ficar acima do letreiro */
.stage.vert .od-qr{bottom:calc(var(--base-b) + var(--faixa-h) + 12px)}
.stage.vert .od-selos{top:calc(var(--tam-topo) + 24px + 56.25 * var(--od-vw) - 12px);right:12px;max-width:70%}
.stage.vert .od-faixa{position:relative;order:4;bottom:auto;flex-shrink:0}
.stage.vert .od-rodape{position:relative;order:5;flex-shrink:0}
@keyframes od-marq{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes od-marq-rev{from{transform:translateX(-50%)}to{transform:translateX(0)}}
.preview p{font-size:12px;color:var(--suave);margin:12px 0 0;line-height:1.45}
.barra-botoes{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.bottom-bar{position:fixed;bottom:0;left:0;right:0;background:rgba(11,12,16,.94);backdrop-filter:blur(8px);padding:12px 18px;display:flex;justify-content:flex-end;align-items:center;gap:10px;row-gap:8px;flex-wrap:wrap;border-top:1px solid #1a1d24;z-index:20}
.nao-salvo{font-size:13px;color:var(--ambar);display:flex;align-items:center;gap:6px;margin-right:auto}
.msg{position:fixed;top:16px;left:50%;transform:translateX(-50%);padding:12px 18px;border-radius:10px;font-weight:700;z-index:99;max-width:min(92vw,560px);box-shadow:0 8px 30px rgba(0,0,0,.45);font-size:14px;line-height:1.4}
.msg.ok{background:#d4edda;color:#0f2d16} .msg.erro{background:#ffe3e3;color:#5a1212}
.carregando{padding:40px;text-align:center;background:var(--fundo);color:#eee;min-height:100vh}
@media (max-width: 1100px){.main{grid-template-columns:minmax(0,1fr) 340px}}
@media (max-width: 900px){
  .main{grid-template-columns:minmax(0,1fr);padding:14px 12px 96px}
  /* no celular a prévia vem logo abaixo do título, antes do formulário */
  .main .topo{order:-2}
  .preview{position:static;order:-1}
  .bottom-bar{padding:10px 12px}
  .linha,.linha-3{grid-template-columns:1fr}
  .vitem{flex-wrap:wrap} .vitem .acoes{flex-direction:row;flex-wrap:wrap;width:100%;justify-content:flex-end}
}
@media (max-width: 480px){
  .topo h1{font-size:18px} .topo .user{font-size:12px}
  .nao-salvo{font-size:11px} .bottom-bar .botao{padding:10px 12px;font-size:13px}
}
${CSS_LED}
/* Caixinha de teste do painel de LED, dentro da seção 4 */
.led-caixa{position:relative;height:240px;border-radius:12px;overflow:hidden;border:1px solid #2b3039;background:#000}
.cores-led{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
.cores-led button{border:1px solid #2b3039;border-radius:10px;padding:10px 8px;text-align:center;cursor:pointer;background:var(--led-fundo, #000)}
.cores-led button:hover{border-color:var(--azul)}
.cores-led button b{display:block;font:900 16px 'Anton',Impact,sans-serif;text-transform:uppercase;letter-spacing:.03em}
.cores-led button small{display:block;margin-top:3px;font-size:10px;color:#9aa2b0}
/* imagens do painel de LED */
.led-imagens{background:#0b0c10;border:1px solid #2b3039;border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
.led-imagens>b{font-size:14px}
.led-imagens>small{color:var(--suave);font-size:12px;line-height:1.45}
.led-imagens-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
.led-img-item{position:relative;border:1px solid #2b3039;border-radius:10px;overflow:hidden;background:#000;aspect-ratio:16/10}
.led-img-item img{width:100%;height:100%;object-fit:cover;display:block}
.led-img-acoes{position:absolute;top:4px;right:4px;display:flex;gap:4px}
.led-img-acoes button{width:26px;height:26px;border:0;border-radius:7px;background:rgba(0,0,0,.72);color:#fff;font:700 13px/1 Inter,sans-serif;cursor:pointer;padding:0}
.led-img-acoes button:disabled{opacity:.35;cursor:default}
.led-img-acoes button.perigo:hover{background:#B3001B}
/* ---------- modo camadas (seção 10) ---------- */
.cm-lista{display:flex;flex-direction:column;gap:8px}
.cm-item{display:flex;align-items:center;gap:10px;background:#0b0c10;border:1px solid #2b3039;border-radius:12px;padding:10px 12px}
.cm-item.oculto{opacity:.45}
.cm-item.sel{border-color:#FFC98A}
.cm-item b{font-size:14px}
.cm-item small{display:block;color:var(--suave);font-size:11px;margin-top:2px}
.cm-item-corpo{display:flex;align-items:center;gap:10px;flex:1;min-width:0;flex-wrap:wrap;background:none;border:0;padding:0;color:inherit;text-align:left;cursor:pointer;font:inherit}
.cm-item-txt{flex:1;min-width:130px}
.cm-badge{font:700 10px/1 Inter,sans-serif;letter-spacing:.04em;text-transform:uppercase;background:#1d2230;color:#9ec6ff;border-radius:999px;padding:4px 9px;white-space:nowrap}
.cm-coords{color:var(--suave);font-size:11px;margin-left:auto;text-align:right;line-height:1.35;white-space:nowrap}
.cm-acoes{display:flex;gap:4px}
.cm-acoes button{width:34px;height:34px;border:1px solid #2b3039;border-radius:8px;background:#141821;color:#fff;font-size:13px;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center}
.cm-acoes button:hover{border-color:var(--azul)}
.cm-acoes button.perigo:hover{background:#B3001B;border-color:#B3001B}
.cm-tipos{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}
.cm-tipos button{border:1px solid #2b3039;border-radius:12px;background:#141821;color:#fff;padding:12px 10px;text-align:left;cursor:pointer;font:700 13px Inter,sans-serif}
.cm-tipos button small{display:block;margin-top:4px;font-weight:500;font-size:11px;color:var(--suave);line-height:1.35}
.cm-tipos button:hover{border-color:var(--azul)}
/* modelos prontos da seção 10 */
.cm-modelos{background:#0b0c10;border:1px solid #2b3039;border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:10px;margin-top:10px}
.cm-modelos>b{font-size:14px}
.cm-modelos>small{color:var(--suave);font-size:12px;line-height:1.45}
.cm-modelos-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.cm-modelos-grid button{border:1px solid #2b3039;border-radius:12px;background:#141821;color:#fff;padding:12px 10px;text-align:left;cursor:pointer;font:700 13px Inter,sans-serif}
.cm-modelos-grid button .ico{font-size:20px;line-height:1;display:block;margin-bottom:4px}
.cm-modelos-grid button small{display:block;margin-top:4px;font-weight:500;font-size:11px;color:var(--suave);line-height:1.35}
.cm-modelos-grid button:hover{border-color:var(--azul)}
.cm-modelos-grid button:disabled{opacity:.55;cursor:wait}
/* quadro de montagem: apertar e segurar para arrastar; alça laranja para o tamanho */
.cm-editor{display:flex;flex-direction:column;gap:8px;margin-top:10px}
.cm-editor-topo{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.cm-editor-topo .cm-coords{margin-left:auto}
.cm-grade{display:flex;align-items:center;gap:6px;font:600 12px Inter,sans-serif;color:#cfd6e2;cursor:pointer}
.cm-canvas{position:relative;aspect-ratio:16/9;background:#000;border:1px solid #2b3039;border-radius:12px;overflow:hidden;touch-action:pan-y}
.cm-canvas.vert{aspect-ratio:9/16;width:100%;max-width:calc(min(60vh,520px) * 9 / 16);margin:0 auto}
.cm-bloco{position:absolute;border:1.5px dashed rgba(255,255,255,.45);background:rgba(90,130,255,.16);color:#cfe0ff;font:700 11px Inter,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:4px;overflow:hidden;border-radius:6px;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;box-sizing:border-box}
.cm-bloco-nome{pointer-events:none;font-size:12px;font-weight:800;line-height:1.25;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cm-bloco-geo{pointer-events:none;font-size:9px;opacity:.85;margin-top:2px;white-space:nowrap;display:none}
.cm-bloco.sel{border-style:solid;border-color:#FFC98A;background:rgba(255,201,138,.2);color:#FFC98A;box-shadow:0 0 0 2px rgba(255,201,138,.4);overflow:visible}
.cm-bloco.sel .cm-bloco-geo{display:block}
.cm-bloco.off{opacity:.4}
.cm-bloco.rascunho{border-color:#FFC98A;background:rgba(255,201,138,.14);color:#FFC98A;cursor:default;pointer-events:none}
.cm-alca{position:absolute;right:-8px;bottom:-8px;width:36px;height:36px;min-width:36px;min-height:36px;display:flex;align-items:center;justify-content:center;background:#FFC98A;color:#0A1E3C;border-radius:12px;font-size:17px;font-weight:900;cursor:nwse-resize;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 2px 10px rgba(0,0,0,.5)}
.cm-canvas-vazio{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#6b7687;font:600 13px Inter,sans-serif;text-align:center;padding:16px;line-height:1.5}
.cm-selecao{display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:#0b0c10;border:1px solid #2b3039;border-radius:12px;padding:8px 10px}
.cm-selecao>b{font-size:13px;margin-right:4px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cm-selecao button{min-height:36px;border:1px solid #2b3039;border-radius:9px;background:#141821;color:#fff;font-size:13px;cursor:pointer;padding:6px 10px}
.cm-selecao button:hover{border-color:var(--azul)}
.cm-selecao button.perigo:hover{background:#B3001B;border-color:#B3001B}
.cm-dica{font-size:12px;color:var(--suave);line-height:1.5;margin:0}
.cm-form{background:#0b0c10;border:1px solid #2b3039;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px}
.cm-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.cm-grid label{font:600 11px Inter,sans-serif;color:var(--suave);display:flex;flex-direction:column;gap:4px}
.cm-grid input{width:100%}
.cm-fina{border:1px solid #2b3039;border-radius:10px;background:#10131a;padding:8px 12px}
.cm-fina summary{cursor:pointer;font:700 12px Inter,sans-serif;color:#9ec6ff}
.cm-fina[open]{padding-bottom:12px}
.cm-fina .campo-dica{margin-top:6px}
.cm-linha2{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.cm-ops{display:flex;gap:6px;flex-wrap:wrap}
.cm-ops button{border:1px solid #2b3039;border-radius:999px;background:#141821;color:#cfd6e2;font:600 12px Inter,sans-serif;padding:5px 12px;cursor:pointer}
.cm-ops button.ativo{border-color:var(--azul);color:#9ec6ff}
.cm-busca-res{display:flex;flex-direction:column;gap:4px}
.cm-busca-res button{text-align:left;border:1px solid #2b3039;border-radius:8px;background:#141821;color:#fff;padding:6px 10px;cursor:pointer;font:600 12px Inter,sans-serif}
.cm-busca-res button:hover{border-color:var(--azul)}
.cm-aviso-tabela{background:#2a0a12;border:1px solid #B3001B;color:#ffc9d1;border-radius:12px;padding:10px 14px;font-size:13px;line-height:1.45}
@media (max-width: 700px){
  .cm-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .cm-item{flex-wrap:wrap}
  .cm-item .cm-coords{display:none}
  .cm-modelos-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .cm-bloco-nome{font-size:11px}
}
`

export default function Admin() {
  const [cfg, setCfg] = useState(null)
  const [videos, setVideos] = useState([])
  const [salvando, setSalvando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [msg, setMsg] = useState(null)
  const [alterado, setAlterado] = useState(false)
  const [secaoAtiva, setSecaoAtiva] = useState('videos')
  const [previaVert, setPreviaVert] = useState(false)
  const [arrastando, setArrastando] = useState(false)
  const [arrastandoImg, setArrastandoImg] = useState(false)
  const [enviandoImg, setEnviandoImg] = useState(false)
  const [minhasPaletas, setMinhasPaletas] = useState([])
  const [nomePaleta, setNomePaleta] = useState('')
  const [ytLink, setYtLink] = useState('')
  const [ytTitulo, setYtTitulo] = useState('')
  const [ytPrecoNovo, setYtPrecoNovo] = useState('')
  const [ytPrecoAntigo, setYtPrecoAntigo] = useState('')
  // ---------- modo camadas (seção 10) ----------
  const [camadas, setCamadas] = useState([])
  const [camadaEdit, setCamadaEdit] = useState(null) // camada sendo criada ou editada
  const [escolhendoTipo, setEscolhendoTipo] = useState(false)
  const [buscaCidadeTxt, setBuscaCidadeTxt] = useState('')
  const [buscaCidadeRes, setBuscaCidadeRes] = useState([])
  const [buscandoCidade, setBuscandoCidade] = useState(false)
  const [camadasOk, setCamadasOk] = useState(true) // false quando a tabela ainda não existe no banco
  const [camadaSel, setCamadaSel] = useState(null) // id da camada selecionada no quadro
  const [grade, setGrade] = useState(true) // encaixar na grade de 1% enquanto arrasta
  const [editorVert, setEditorVert] = useState(false) // quadro de montagem em 9:16
  const [aplicandoModelo, setAplicandoModelo] = useState('') // id do modelo sendo montado
  const arrasto = useRef(null) // estado do arrasto atual (apertar e segurar)
  const refEditor = useRef(null) // quadro de montagem, para medir o tamanho
  const colunasBanco = useRef(new Set())
  const colunasVideos = useRef(new Set())
  const timerMsg = useRef(null)
  const inputArquivo = useRef(null)
  const inputImagens = useRef(null)

  // ---------- avisos ----------
  const avisa = useCallback((texto, tipo = 'ok', duracao = 4000) => {
    clearTimeout(timerMsg.current)
    setMsg({ texto, tipo })
    timerMsg.current = setTimeout(() => setMsg(null), duracao)
  }, [])

  // ---------- carregar ----------
  const carregarVideos = useCallback(async () => {
    const { data: v } = await supabase.from('videos').select('*').order('ordem', { ascending: true })
    if (v) {
      colunasVideos.current = new Set(Object.keys(v[0] || {}))
      setVideos(v)
    }
  }, [])

  const carregarConfig = useCallback(async () => {
    const { data: c } = await supabase.from('config').select('*').eq('id', 1).single()
    if (c) {
      colunasBanco.current = new Set(Object.keys(c))
      setCfg({ ...PADRAO, ...c, mostrar_painel_esquerdo: c.mostrar_painel_esquerdo ?? true })
    }
  }, [])

  const carregar = useCallback(async () => {
    await Promise.all([carregarConfig(), carregarVideos()])
  }, [carregarConfig, carregarVideos])

  useEffect(() => {
    carregar()
    setMinhasPaletas(lerPaletasSalvas())
  }, [carregar])

  // Avisa antes de fechar a página com alterações sem salvar
  useEffect(() => {
    if (!alterado) return
    const aoSair = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', aoSair)
    return () => window.removeEventListener('beforeunload', aoSair)
  }, [alterado])

  // Marca no menu fixo a seção visível conforme a página rola
  useEffect(() => {
    const medir = () => {
      let atual = SECOES[0].id
      SECOES.forEach((s) => {
        const el = document.getElementById(s.id)
        if (el && el.getBoundingClientRect().top <= 130) atual = s.id
      })
      setSecaoAtiva(atual)
    }
    medir()
    window.addEventListener('scroll', medir, { passive: true })
    window.addEventListener('resize', medir)
    return () => {
      window.removeEventListener('scroll', medir)
      window.removeEventListener('resize', medir)
    }
  }, [])

  // ---------- edição da configuração ----------
  const definir = (chave, valor) => {
    setCfg((c) => ({ ...c, [chave]: valor }))
    setAlterado(true)
  }
  // Vários campos de uma vez (usado pelas paletas)
  const definirVarios = (valores) => {
    setCfg((c) => ({ ...c, ...valores }))
    setAlterado(true)
  }

  const salvar = async () => {
    setSalvando(true)
    // Manda só o que o banco conhece, mais as colunas novas da migração.
    // O "id" nunca vai: o Postgres não aceita atualizar a coluna de identidade.
    const dados = {}
    Object.entries(cfg).forEach(([chave, valor]) => {
      if (chave === 'id') return
      if (colunasBanco.current.has(chave) || COLUNAS_NOVAS.includes(chave)) dados[chave] = valor
    })
    const { error } = await supabase.from('config').update(dados).eq('id', 1)
    setSalvando(false)
    if (error) {
      const coluna = error.message.match(/'([a-z_]+)' column/)
      avisa(coluna
        ? `A coluna "${coluna[1]}" ainda não existe no banco. Rode o arquivo sql/migracao_config.sql no Supabase (instruções no README) e salve de novo.`
        : 'Erro: ' + error.message, 'erro', 9000)
      return
    }
    setAlterado(false)
    avisa('✅ Salvo! A TV atualiza em até 7 segundos.')
  }

  const reverter = async () => {
    if (alterado && !confirm('Descartar as alterações não salvas e voltar ao que está salvo?')) return
    await carregar()
    setAlterado(false)
    avisa('Alterações descartadas.')
  }

  // ---------- paletas ----------
  const aplicarPaleta = (p) => {
    definirVarios({
      cor_painel_esquerdo: p.painel,
      cor_titulo: p.destaque,
      cor_preco: p.destaque,
      cor_preco_antigo: '#FFFFFF',
      cor_topo_fundo: p.destaque,
      cor_topo_texto: p.painel,
      cor_letreiro_fundo: p.destaque,
      cor_letreiro_texto: p.painel,
      cor_faixa_oferta_fundo: p.destaque,
      cor_faixa_oferta_texto: p.painel,
      cor_rodape_fundo: p.painel,
      cor_rodape_texto: p.destaque,
      cor_barra_progresso: p.destaque,
      qr_cor: p.painel,
      qr_fundo: '#FFFFFF',
    })
    avisa(`Paleta "${p.nome}" aplicada na prévia. Clique em Salvar para mandar para a TV.`)
  }

  const salvarPaletaAtual = () => {
    const nome = nomePaleta.trim()
    if (!nome) return avisa('Dê um nome para a paleta antes de salvar.', 'erro')
    const cores = Object.fromEntries(CAMPOS_PALETA.map((k) => [k, cfg[k]]))
    const nova = { id: Date.now(), nome, cores }
    const atualizadas = [...minhasPaletas, nova]
    setMinhasPaletas(atualizadas)
    localStorage.setItem(CHAVE_PALETAS, JSON.stringify(atualizadas))
    setNomePaleta('')
    avisa(`Paleta "${nome}" salva. Ela fica guardada neste navegador.`)
  }

  const apagarPaleta = (id) => {
    const atualizadas = minhasPaletas.filter((p) => p.id !== id)
    setMinhasPaletas(atualizadas)
    localStorage.setItem(CHAVE_PALETAS, JSON.stringify(atualizadas))
  }

  // ---------- vídeos ----------
  const editarVideo = (id, patch) => setVideos((vs) => vs.map((x) => (x.id === id ? { ...x, ...patch } : x)))

  const inserirVideo = async (dados) => {
    const { error } = await supabase.from('videos').insert([{ ativo: true, ordem: videos.length, ...dados }])
    if (error) {
      avisa('Erro: ' + error.message, 'erro', 7000)
      return false
    }
    carregarVideos()
    return true
  }

  const adicionarYoutube = async () => {
    if (!ytLink.trim()) return avisa('Cole o link do YouTube primeiro.', 'erro')
    const id = ytId(ytLink)
    if (!id) return avisa('Esse link não é do YouTube.', 'erro')
    const ok = await inserirVideo({
      titulo: ytTitulo.trim() || 'VÍDEO DO YOUTUBE',
      video_url: ytLink.trim(),
      youtube_url: ytLink.trim(),
      youtube_id: id,
      preco_antigo: ytPrecoAntigo,
      preco_novo: ytPrecoNovo,
    })
    if (!ok) return
    setYtLink(''); setYtTitulo(''); setYtPrecoNovo(''); setYtPrecoAntigo('')
    avisa('✅ Vídeo do YouTube adicionado!')
  }

  const adicionarMp4 = async () => {
    const url = prompt('Cole o link do vídeo MP4')
    if (!url) return
    const ok = await inserirVideo({ titulo: 'NOVO VÍDEO', video_url: url.trim() })
    if (ok) avisa('✅ Vídeo adicionado!')
  }

  // Upload de arquivo para o Supabase Storage
  const enviarArquivo = async (file) => {
    if (!file) return
    if (!/\.(mp4|webm|mov|ogv)$/i.test(file.name)) return avisa('Só arquivos de vídeo (MP4, WebM, MOV, OGV).', 'erro')
    setEnviando(true)
    const nome = `${Date.now()}-${file.name.replace(/[^\w.-]+/g, '_')}`
    const { error: erroUpload } = await supabase.storage.from(BUCKET).upload(nome, file, { cacheControl: '3600', upsert: false })
    if (erroUpload) {
      setEnviando(false)
      return avisa(`Erro no upload: ${erroUpload.message}. Se for "Bucket not found", crie o bucket com o arquivo sql/storage_bucket.sql.`, 'erro', 9000)
    }
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(nome)
    const ok = await inserirVideo({ titulo: file.name.replace(/\.[^.]+$/, '').toUpperCase(), video_url: data.publicUrl })
    setEnviando(false)
    if (ok) avisa('✅ Vídeo enviado!')
  }

  // ---------- imagens do painel de LED ----------
  const enviarImagensLed = async (files) => {
    const lista = Array.from(files || []).filter((f) => /^image\//.test(f.type))
    if (!lista.length) return avisa('Selecione arquivos de imagem (JPG, PNG, WebP ou GIF).', 'erro')
    setEnviandoImg(true)
    const urls = []
    for (const arquivo of lista) {
      const nome = `led-${Date.now()}-${arquivo.name.replace(/[^\w.-]+/g, '_')}`
      const { error } = await supabase.storage.from(BUCKET_IMAGENS).upload(nome, arquivo, { cacheControl: '3600', upsert: false })
      if (error) {
        setEnviandoImg(false)
        return avisa(`Erro no upload: ${error.message}. Se for "Bucket not found", rode o sql/storage_bucket.sql atualizado (ele cria também o bucket "imagens").`, 'erro', 9000)
      }
      urls.push(supabase.storage.from(BUCKET_IMAGENS).getPublicUrl(nome).data.publicUrl)
    }
    setEnviandoImg(false)
    definir('letreiro_led_imagens', [...(cfg.letreiro_led_imagens || []), ...urls])
    avisa(urls.length > 1 ? `✅ ${urls.length} imagens enviadas! Clique em Salvar para mandar para a TV.` : '✅ Imagem enviada! Clique em Salvar para mandar para a TV.')
  }

  const adicionarImagemUrl = () => {
    const url = prompt('Cole o link da imagem (JPG, PNG ou WebP)')
    if (!url || !url.trim()) return
    definir('letreiro_led_imagens', [...(cfg.letreiro_led_imagens || []), url.trim()])
  }

  // ---------- camadas (seção 10): CRUD direto na tabela "camadas" ----------
  const carregarCamadas = useCallback(async () => {
    const { data, error } = await supabase.from('camadas').select('*').order('ordem', { ascending: true })
    if (!error && data) setCamadas(data)
    setCamadasOk(!error)
    return !error
  }, [])

  useEffect(() => { carregarCamadas() }, [carregarCamadas])

  const novaCamada = (tipo) => {
    const geo = GEO_CAMADA[tipo] || [0, 0, 100, 100]
    const maiorOrdem = camadas.length ? Math.max(...camadas.map((c) => Number(c.ordem) || 0)) : 0
    setCamadaEdit({
      id: null, tipo,
      nome: (TIPOS_CAMADA.find((t) => t.tipo === tipo) || {}).nome || 'Camada',
      ativo: true, ordem: maiorOrdem + 10,
      x: geo[0], y: geo[1], largura: geo[2], altura: geo[3],
      fundo: 'transparente', opacidade: 100, raio: 0, espacamento: 0,
      conteudo: { ...(CONTEUDO_PADRAO_CAMADA[tipo] || {}) },
    })
    setEscolhendoTipo(false)
  }

  const definirCamada = (chave, valor) => setCamadaEdit((c) => ({ ...c, [chave]: valor }))
  const definirConteudo = (chave, valor) => setCamadaEdit((c) => ({ ...c, conteudo: { ...(c.conteudo || {}), [chave]: valor } }))

  const salvarCamada = async () => {
    if (!camadaEdit) return
    const dados = {
      nome: (camadaEdit.nome || 'Camada').trim() || 'Camada',
      tipo: camadaEdit.tipo,
      ativo: camadaEdit.ativo !== false,
      ordem: Math.round(Number(camadaEdit.ordem) || 0),
      x: Number(camadaEdit.x) || 0, y: Number(camadaEdit.y) || 0,
      largura: Number(camadaEdit.largura) || 100, altura: Number(camadaEdit.altura) || 100,
      fundo: camadaEdit.fundo || 'transparente',
      opacidade: Math.round(Number(camadaEdit.opacidade ?? 100)),
      raio: Math.round(Number(camadaEdit.raio) || 0),
      espacamento: Math.round(Number(camadaEdit.espacamento) || 0),
      conteudo: camadaEdit.conteudo || {},
    }
    const { error } = camadaEdit.id
      ? await supabase.from('camadas').update(dados).eq('id', camadaEdit.id)
      : await supabase.from('camadas').insert([dados])
    if (error) return avisa('Erro ao salvar a camada: ' + error.message + '. Se a tabela não existir, rode o sql/supabase_completo.sql.', 'erro', 9000)
    setCamadaEdit(null)
    await carregarCamadas()
    avisa('✅ Camada salva! A TV atualiza em até 7 segundos.')
  }

  const apagarCamada = async (id) => {
    if (!confirm('Apagar esta camada da tela?')) return
    const { error } = await supabase.from('camadas').delete().eq('id', id)
    if (error) return avisa('Erro ao apagar: ' + error.message, 'erro', 9000)
    await carregarCamadas()
    avisa('Camada apagada.')
  }

  const alternarCamada = async (c) => {
    const { error } = await supabase.from('camadas').update({ ativo: c.ativo === false }).eq('id', c.id)
    if (error) return avisa('Erro: ' + error.message, 'erro', 9000)
    await carregarCamadas()
  }

  // Sobe/desce na ordem de sobreposição (a "ordem" funciona como z-index na TV)
  const moverCamada = async (c, dir) => {
    const idx = camadas.findIndex((x) => x.id === c.id)
    const viz = camadas[idx + dir]
    if (!viz) return
    const a = Math.round(Number(c.ordem) || 0)
    const b = Math.round(Number(viz.ordem) || 0)
    const nova = dir > 0 ? (b <= a ? b + 1 : b) : (b >= a ? b - 1 : b)
    const { error } = await supabase.from('camadas').update({ ordem: nova }).eq('id', c.id)
    if (error) return avisa('Erro: ' + error.message, 'erro', 9000)
    await carregarCamadas()
  }

  const camadaSelObj = camadas.find((x) => x.id === camadaSel) || null

  // Tocar numa camada (no quadro ou na ficha) seleciona e abre o editor dela
  const selecionarCamada = (c) => {
    setCamadaSel(c.id)
    setCamadaEdit({ ...c, conteudo: { ...(CONTEUDO_PADRAO_CAMADA[c.tipo] || {}), ...(c.conteudo || {}) } })
    setEscolhendoTipo(false)
  }

  // ---------- quadro de montagem: apertar e segurar para arrastar ----------
  // Arredonda conforme a grade: ligada, encaixa em 1% da tela; desligada, em 0,1%.
  const arredGeo = (v) => (grade ? Math.round(v) : Math.round(v * 10) / 10)

  const inicioArrasto = (e, c, modo) => {
    if (e.button !== undefined && e.button !== 0) return
    const quadro = refEditor.current
    if (!quadro) return
    e.preventDefault()
    e.stopPropagation()
    const r = quadro.getBoundingClientRect()
    arrasto.current = {
      id: c.id, modo,
      x0: e.clientX, y0: e.clientY,
      larguraPx: r.width || 1, alturaPx: r.height || 1,
      geo0: { x: Number(c.x) || 0, y: Number(c.y) || 0, largura: Number(c.largura) || 100, altura: Number(c.altura) || 100 },
      geo: null, moveu: false,
    }
    selecionarCamada(c)
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch (err) { /* sem captura: o arrasto segue do mesmo jeito */ }
  }

  const duranteArrasto = (e) => {
    const a = arrasto.current
    if (!a) return
    const dx = ((e.clientX - a.x0) / a.larguraPx) * 100
    const dy = ((e.clientY - a.y0) / a.alturaPx) * 100
    if (!a.moveu && Math.abs(e.clientX - a.x0) + Math.abs(e.clientY - a.y0) > 5) a.moveu = true
    if (!a.moveu) return
    const geo = a.modo === 'redim'
      ? { x: a.geo0.x, y: a.geo0.y, largura: limita(arredGeo(a.geo0.largura + dx), 2, 160), altura: limita(arredGeo(a.geo0.altura + dy), 2, 160) }
      : { x: limita(arredGeo(a.geo0.x + dx), -30, 99), y: limita(arredGeo(a.geo0.y + dy), -30, 99), largura: a.geo0.largura, altura: a.geo0.altura }
    a.geo = geo
    setCamadas((lista) => lista.map((c) => (c.id === a.id ? { ...c, ...geo } : c)))
    setCamadaEdit((ce) => (ce && ce.id === a.id ? { ...ce, ...geo } : ce))
  }

  // Ao soltar o dedo/mouse, a posição nova já vai para o banco e a TV atualiza
  const fimArrasto = async () => {
    const a = arrasto.current
    arrasto.current = null
    if (!a || !a.moveu || !a.geo) return
    const { error } = await supabase.from('camadas').update(a.geo).eq('id', a.id)
    if (error) {
      avisa('Erro ao salvar a posição: ' + error.message, 'erro', 6000)
      await carregarCamadas()
    } else {
      avisa('📍 Posição salva — a TV atualiza em até 7 segundos.', 'ok', 2200)
    }
  }

  // Monta um modelo pronto: apaga as camadas de agora e insere as do modelo
  const aplicarModelo = async (m) => {
    const n = camadas.length
    if (n > 0 && !confirm(`O modelo "${m.nome}" monta a tela inteira: as ${n} camada(s) de agora serão apagadas e substituídas. Continuar?`)) return
    setAplicandoModelo(m.id)
    let erro = null
    if (n > 0) {
      const rDel = await supabase.from('camadas').delete().gt('id', 0)
      if (rDel.error) erro = rDel.error
    }
    const defs = (m.camadas || []).map((d, i) => ({
      nome: d.nome, tipo: d.tipo, ativo: true, ordem: (i + 1) * 10,
      x: d.geo[0], y: d.geo[1], largura: d.geo[2], altura: d.geo[3],
      fundo: d.fundo || 'transparente', opacidade: 100, raio: 0, espacamento: 0,
      conteudo: { ...(d.conteudo || {}) },
    }))
    if (!erro && defs.length > 0) {
      const rIns = await supabase.from('camadas').insert(defs)
      if (rIns.error) erro = rIns.error
    }
    setAplicandoModelo('')
    setCamadaEdit(null)
    setCamadaSel(null)
    if (erro) return avisa('Erro ao montar o modelo: ' + erro.message + '. Se a tabela não existir, rode o sql/supabase_completo.sql.', 'erro', 9000)
    await carregarCamadas()
    avisa(`✅ Modelo "${m.nome}" montado! Toque numa camada para ajustar os detalhes (texto, clima, links…).`, 'ok', 6000)
  }

  // Upload de imagens direto para a camada (bucket "imagens")
  const enviarImagemCamada = async (files) => {
    const lista = Array.from(files || []).filter((f) => /^image\//.test(f.type))
    if (!lista.length) return avisa('Selecione arquivos de imagem (JPG, PNG, WebP ou GIF).', 'erro')
    setEnviandoImg(true)
    const urls = [...((camadaEdit?.conteudo?.imagens) || [])]
    for (const arquivo of lista) {
      const nome = `cam-${Date.now()}-${arquivo.name.replace(/[^\w.-]+/g, '_')}`
      const { error } = await supabase.storage.from(BUCKET_IMAGENS).upload(nome, arquivo, { cacheControl: '3600', upsert: false })
      if (error) {
        setEnviandoImg(false)
        return avisa(`Erro no upload: ${error.message}. Se for "Bucket not found", rode o sql/supabase_completo.sql no Supabase.`, 'erro', 9000)
      }
      urls.push(supabase.storage.from(BUCKET_IMAGENS).getPublicUrl(nome).data.publicUrl)
    }
    setEnviandoImg(false)
    definirConteudo('imagens', urls)
    avisa('✅ Imagem enviada! Clique em Salvar camada.')
  }

  // Upload de vídeo direto para a camada (bucket "videos")
  const enviarVideoCamada = async (file) => {
    if (!file) return
    if (!/\.(mp4|webm|mov|ogv)$/i.test(file.name)) return avisa('Só arquivos de vídeo (MP4, WebM, MOV, OGV).', 'erro')
    setEnviando(true)
    const nome = `cam-${Date.now()}-${file.name.replace(/[^\w.-]+/g, '_')}`
    const { error } = await supabase.storage.from(BUCKET).upload(nome, file, { cacheControl: '3600', upsert: false })
    if (error) {
      setEnviando(false)
      return avisa(`Erro no upload: ${error.message}. Se for "Bucket not found", rode o sql/supabase_completo.sql no Supabase.`, 'erro', 9000)
    }
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(nome)
    setEnviando(false)
    definirConteudo('video_url', data.publicUrl)
    avisa('✅ Vídeo enviado! Clique em Salvar camada.')
  }

  // Busca de cidade para a camada de clima (serviço aberto do Open-Meteo, sem chave)
  const buscarCidades = async () => {
    const q = buscaCidadeTxt.trim()
    if (!q) return
    setBuscandoCidade(true)
    setBuscaCidadeRes([])
    try {
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=pt&format=json`)
      const j = await r.json()
      setBuscaCidadeRes(Array.isArray(j.results) ? j.results : [])
    } catch (e) {
      avisa('Não foi possível buscar a cidade agora (sem internet?). Tente de novo ou digite a latitude/longitude à mão.', 'erro', 8000)
    }
    setBuscandoCidade(false)
  }

  const escolherCidade = (cid) => {
    definirConteudo('cidade', `${cid.name}${cid.admin1 ? ', ' + cid.admin1 : ''}`)
    definirConteudo('lat', String(cid.latitude))
    definirConteudo('lon', String(cid.longitude))
    setBuscaCidadeRes([])
    setBuscaCidadeTxt('')
  }

  const moverImagemLed = (i, delta) => {
    const lista = [...(cfg.letreiro_led_imagens || [])]
    const alvo = i + delta
    if (alvo < 0 || alvo >= lista.length) return
    ;[lista[i], lista[alvo]] = [lista[alvo], lista[i]]
    definir('letreiro_led_imagens', lista)
  }

  const removerImagemLed = (i) => {
    definir('letreiro_led_imagens', (cfg.letreiro_led_imagens || []).filter((_, idx) => idx !== i))
  }

  // Arrastar e soltar imagens na caixa do painel de LED
  const aoSoltarImagens = (e) => {
    e.preventDefault()
    setArrastandoImg(false)
    if (e.dataTransfer.files?.length) enviarImagensLed(e.dataTransfer.files)
  }

  const salvarVideo = async (v, extra = {}) => {
    const dados = {}
    // O "id" fica de fora: não se atualiza a coluna de identidade do Postgres
    Object.entries({ ...v, ...extra }).forEach(([chave, valor]) => {
      if (chave === 'id') return
      if (colunasVideos.current.has(chave)) dados[chave] = valor
    })
    // Link do YouTube trocado no campo: atualiza também o id guardado
    const id = ytId(dados.video_url)
    if (id) {
      if (colunasVideos.current.has('youtube_id')) dados.youtube_id = id
      if (colunasVideos.current.has('youtube_url')) dados.youtube_url = dados.video_url
    }
    const { error } = await supabase.from('videos').update(dados).eq('id', v.id)
    if (error) return avisa('Erro: ' + error.message, 'erro', 7000)
    carregarVideos()
    avisa('✅ Vídeo salvo!')
  }

  const moverVideo = async (i, delta) => {
    const alvo = i + delta
    if (alvo < 0 || alvo >= videos.length) return
    const lista = [...videos]
    ;[lista[i], lista[alvo]] = [lista[alvo], lista[i]]
    // Renumera a ordem de todos: funciona mesmo se o banco tiver números repetidos
    await Promise.all(lista.map((v, idx) => (v.ordem === idx ? null : supabase.from('videos').update({ ordem: idx }).eq('id', v.id))))
    carregarVideos()
  }

  const apagarVideo = async (v) => {
    if (!confirm(`Deletar "${v.titulo || 'este vídeo'}"?`)) return
    await supabase.from('videos').delete().eq('id', v.id)
    carregarVideos()
    avisa('Vídeo deletado.')
  }

  // Arrastar e soltar: arquivo de vídeo ou link do YouTube
  const aoSoltar = (e) => {
    e.preventDefault()
    setArrastando(false)
    const link = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain')
    if (!e.dataTransfer.files?.length && ytId(link)) {
      inserirVideo({ titulo: 'VÍDEO DO YOUTUBE', video_url: link.trim(), youtube_url: link.trim(), youtube_id: ytId(link) })
        .then((ok) => { if (ok) avisa('✅ Vídeo do YouTube adicionado!') })
      return
    }
    enviarArquivo(e.dataTransfer.files?.[0])
  }

  // precisa ficar antes do retorno de "carregando" (hooks não podem ser condicionais)
  const refPrevia = useRef(null)
  const escalaPrevia = useEscalaPrevia(refPrevia, previaVert ? 720 : 1280, !!cfg)

  if (!cfg) return <div className="carregando">Carregando…</div>

  // ---------- valores usados na prévia ----------
  const mostrarPainel = cfg.mostrar_painel_esquerdo !== false
  const mostrarQR = cfg.mostrar_qr !== false
  const mostrarRodape = cfg.mostrar_rodape !== false
  const painelEstilo = ['solido', 'gradiente', 'vidro'].includes(cfg.painel_estilo) ? cfg.painel_estilo : 'gradiente'
  const rodapeAltura = Math.round(limita(numero(cfg.rodape_altura, 38), 28, 80))
  const tamanhoRodape = numero(cfg.tamanho_rodape, 14)
  const qrTamanho = Math.round(limita(numero(cfg.qr_tamanho, 130), 80, 220))
  const velocidadeLetreiro = limita(numero(cfg.velocidade_letreiro, 18), 5, 60)
  const direcaoLetreiro = cfg.direcao_letreiro === 'direita' ? 'direita' : 'esquerda'
  const textoTicker = cfg.ticker_texto || 'Texto do letreiro'
  const textoRodape = (cfg.rodape_texto || '').trim() || `Siga-nos: ${cfg.instagram_nome || ''} | Acesse nosso site!`
  const linkQR = cfg.qr_tipo === 'instagram' ? cfg.instagram_url : cfg.qr_tipo === 'link' ? cfg.qr_link : (cfg.whatsapp_loja ? `https://wa.me/55${(cfg.whatsapp_loja || '').replace(/\D/g, '')}` : '')
  const contrasteQR = contraste(cfg.qr_cor, cfg.qr_fundo)
  const classeQRPrevia = ['inferior_direito', 'superior_esquerdo', 'superior_direito'].includes(cfg.qr_posicao)
    ? ` qr-${{ inferior_direito: 'id', superior_esquerdo: 'se', superior_direito: 'sd' }[cfg.qr_posicao]}`
    : ''
  const temColuna = (nome) => colunasVideos.current.has(nome)
  const veiculoLabel = (v) => (ytId(v.video_url) ? 'YouTube' : v.video_url?.includes('drive.google.com') ? 'Google Drive' : 'MP4')
  const corPainel = cor(cfg.cor_painel_esquerdo, '#0A1E3C')
  const corFaixa = cor(cfg.cor_letreiro_fundo, '#FFC98A')
  const videoExemplo = videos.find((v) => v.ativo) || videos[0]
  // A prévia mostra o painel de LED nas mesmas condições da TV: ligado e sem vídeo
  // (vídeos desligados ou lista vazia).
  const ledPrevia = cfg.letreiro_led_ativo && (cfg.videos_ativo === false || !videoExemplo)

  // ---------- medidas da prévia: as mesmas contas da tela da TV, no tamanho real ----------
  // A prévia é montada em 1280x720 (ou 720x1280 na vertical) e reduzida com scale().
  const tamTopo = numero(cfg.tamanho_topo, 28) * ESCALA
  const tamLetreiro = numero(cfg.tamanho_letreiro, 20) * ESCALA
  const faixaAltura = Math.max(54, Math.round(tamLetreiro * 1.6))
  const baseB = mostrarRodape ? rodapeAltura : 0
  const temQR = mostrarQR && !!linkQR
  const selosPrevia = videoExemplo ? (videoExemplo.selo || '').split(',').map((s) => s.trim()).filter(Boolean) : []
  // o texto do letreiro é repetido até passar da largura da tela, senão o rolê dá um salto no fim
  const copiasLetreiro = Math.max(2, Math.ceil((1280 * 1.1) / (textoTicker.length * tamLetreiro * 0.62 + 80)))
  const trechoLetreiro = `${textoTicker}   •   `.repeat(copiasLetreiro)
  const variaveisPrevia = {
    '--cor-topo': cor(cfg.cor_topo_fundo, '#FFC98A'),
    '--cor-topo-texto': cor(cfg.cor_topo_texto, '#0A1E3C'),
    '--cor-painel': corPainel,
    '--cor-painel-55': hexRgba(corPainel, 0.55),
    '--cor-painel-0': hexRgba(corPainel, 0),
    '--cor-titulo': cor(cfg.cor_titulo, '#FFC98A'),
    '--cor-preco': cor(cfg.cor_preco, '#FFC98A'),
    '--cor-preco-antigo': cor(cfg.cor_preco_antigo, '#FFFFFF'),
    '--cor-faixa': corFaixa,
    '--cor-faixa-texto': cor(cfg.cor_letreiro_texto, '#0A1E3C'),
    '--cor-rodape': cor(cfg.cor_rodape_fundo, '#0A1E3C'),
    '--cor-rodape-texto': cor(cfg.cor_rodape_texto, '#FFFFFF'),
    '--cor-progresso': cor(cfg.cor_barra_progresso, '#FFC98A'),
    '--fonte-topo': fonte(cfg.fonte_topo, 'Anton'),
    '--fonte-titulo': fonte(cfg.fonte_titulo, 'Anton'),
    '--fonte-letreiro': fonte(cfg.fonte_letreiro, 'Inter'),
    '--fonte-preco': fonte(cfg.fonte_preco, 'Anton'),
    '--tam-topo': `${tamTopo}px`,
    '--tam-titulo': `${numero(cfg.tamanho_titulo, 68)}px`,
    '--tam-preco': `${numero(cfg.tamanho_preco, 84)}px`,
    '--tam-letreiro': `${tamLetreiro}px`,
    '--tam-rodape': `${tamanhoRodape}px`,
    '--rodape-h': `${rodapeAltura}px`,
    '--faixa-h': `${faixaAltura}px`,
    '--base-b': `${baseB}px`,
    '--qr-w': `${qrTamanho}px`,
    '--od-anim': direcaoLetreiro === 'direita' ? 'od-marq-rev' : 'od-marq',
    '--od-vel': `${velocidadeLetreiro}s`,
  }

  return (
    <div className="app">
      <style>{css}</style>
      <PWAMeta />
      {msg && <div className={`msg ${msg.tipo}`} role="status">{msg.texto}</div>}

      <div className="cabecalho">
        <header className="menu-fixo">
          <div className="logo"><b>C</b> ConnectMedia</div>
          <InstallButton />
        </header>
        <nav className="ancoras" aria-label="Ir para uma seção da página">
          {SECOES.map((s) => (
            <a key={s.id} href={`#${s.id}`} className={secaoAtiva === s.id ? 'ativo' : ''}>{s.numero}. {s.rotulo}</a>
          ))}
        </nav>
      </div>

      <div className="main">
        <div className="topo">
          <h1>Personalização e Conteúdo de Tela</h1>
          <div className="user"><span>👤 Carlos Mendes</span><span>🔔</span></div>
        </div>

        <div className="col">
          <Secao id="videos" numero="1" titulo="Vídeos da TV" descricao="Adicione links do YouTube ou envie arquivos de vídeo. O título e os preços aparecem na barra lateral, um vídeo de cada vez, na ordem da lista.">
            <Alternar
              ativo={cfg.videos_ativo !== false}
              aoMudar={(v) => definir('videos_ativo', v)}
              titulo={cfg.videos_ativo !== false ? 'Vídeos passando na TV' : 'Vídeos desligados'}
              descricao={cfg.videos_ativo !== false ? 'A lista de vídeos toca um após o outro, na ordem.' : 'A TV não toca vídeo: mostra o painel de LED (seção 4) ou a propaganda.'}
            />
            <div className="yt-box">
              <b>▶ Adicionar vídeo do YouTube</b>
              <small>Cole o link, o título e o preço. Aceita link normal, Shorts e youtu.be</small>
              <Campo label="🔗 Link do YouTube">
                <input value={ytLink} onChange={(e) => setYtLink(e.target.value)} placeholder="https://www.youtube.com/watch?v=... ou https://youtu.be/..." />
              </Campo>
              {ytId(ytLink) && (
                <div className="yt-previa">
                  <img src={thumb(ytLink)} alt="Capa do vídeo" />
                  <span style={{ color: 'var(--verde)', fontSize: 13 }}>✅ Vídeo encontrado!</span>
                </div>
              )}
              <Campo label="Título do vídeo">
                <input value={ytTitulo} onChange={(e) => setYtTitulo(e.target.value)} placeholder="Ex: iPhone 14 Pro - Oferta" />
              </Campo>
              <div className="linha">
                <Campo label="Preço antigo"><input value={ytPrecoAntigo} onChange={(e) => setYtPrecoAntigo(e.target.value)} placeholder="R$ 3.499" /></Campo>
                <Campo label="Preço novo"><input value={ytPrecoNovo} onChange={(e) => setYtPrecoNovo(e.target.value)} placeholder="R$ 1.999" /></Campo>
              </div>
              <button type="button" className="botao vermelho cheio" onClick={adicionarYoutube}>▶ ADICIONAR VÍDEO DO YOUTUBE</button>
            </div>

            <div className="barra-botoes">
              <button type="button" className="botao" onClick={adicionarMp4}>+ Vídeo por link (MP4)</button>
            </div>
            <div
              className={`drop${arrastando ? ' sobre' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => inputArquivo.current?.click()}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputArquivo.current?.click() }}
              onDragOver={(e) => { e.preventDefault(); setArrastando(true) }}
              onDragLeave={() => setArrastando(false)}
              onDrop={aoSoltar}
            >
              {enviando ? 'Enviando o vídeo… aguarde' : 'Arraste um vídeo ou um link do YouTube aqui, ou clique para escolher o arquivo'}
            </div>
            <input
              ref={inputArquivo}
              type="file"
              accept="video/*"
              hidden
              onChange={(e) => { enviarArquivo(e.target.files?.[0]); e.target.value = '' }}
            />

            {videos.map((v, i) => (
              <div key={v.id} className="vitem">
                {thumb(v.video_url) ? <img className="vthumb" src={thumb(v.video_url)} alt="" /> : <div className="vthumb">▶</div>}
                <div className="info">
                  <small>#{i + 1} • {veiculoLabel(v)} • {v.ativo ? 'Na TV' : 'Pausado'}</small>
                  <input className="mini" value={v.titulo || ''} onChange={(e) => editarVideo(v.id, { titulo: e.target.value })} placeholder="Título que aparece na TV" />
                  <input className="mini" value={v.video_url || ''} onChange={(e) => editarVideo(v.id, { video_url: e.target.value })} placeholder="Link do YouTube ou do arquivo de vídeo" />
                  <div className="precos">
                    <input className="mini" value={v.preco_antigo || ''} onChange={(e) => editarVideo(v.id, { preco_antigo: e.target.value })} placeholder="Preço antigo" />
                    <input className="mini" value={v.preco_novo || ''} onChange={(e) => editarVideo(v.id, { preco_novo: e.target.value })} placeholder="Preço novo" />
                  </div>
                  {temColuna('pagamento') && <input className="mini" value={v.pagamento || ''} onChange={(e) => editarVideo(v.id, { pagamento: e.target.value })} placeholder="Condição de pagamento (ex.: 10x sem juros)" />}
                  {temColuna('selo') && <input className="mini" value={v.selo || ''} onChange={(e) => editarVideo(v.id, { selo: e.target.value })} placeholder="Selos separados por vírgula (ex.: NOVO, ÚLTIMAS UNIDADES)" />}
                  {temColuna('whatsapp') && <input className="mini" value={v.whatsapp || ''} onChange={(e) => editarVideo(v.id, { whatsapp: e.target.value })} placeholder="WhatsApp deste anúncio (opcional)" />}
                </div>
                <div className="acoes">
                  <button type="button" onClick={() => salvarVideo(v)}>💾 Salvar</button>
                  <button type="button" className={v.ativo ? 'ativa' : ''} onClick={() => salvarVideo(v, { ativo: !v.ativo })}>{v.ativo ? '▶ Na TV' : '⏸ Pausado'}</button>
                  <button type="button" disabled={i === 0} onClick={() => moverVideo(i, -1)} aria-label="Subir">↑ Subir</button>
                  <button type="button" disabled={i === videos.length - 1} onClick={() => moverVideo(i, 1)} aria-label="Descer">↓ Descer</button>
                  <button type="button" className="perigo" onClick={() => apagarVideo(v)}>🗑 Apagar</button>
                </div>
              </div>
            ))}
          </Secao>

          <Secao id="lateral" numero="2" titulo="Barra lateral da TV" descricao="É a faixa do lado esquerdo onde ficam o título e o preço do vídeo.">
            <Alternar
              ativo={mostrarPainel}
              aoMudar={(v) => definir('mostrar_painel_esquerdo', v)}
              titulo={mostrarPainel ? 'Barra lateral ligada' : 'Barra lateral desligada'}
              descricao={mostrarPainel ? 'Aparecem o título e o preço do lado esquerdo.' : 'Some tudo e o vídeo ocupa a tela inteira.'}
            />
            {mostrarPainel && (
              <>
                <Alternar ativo={cfg.mostrar_titulo !== false} aoMudar={(v) => definir('mostrar_titulo', v)} titulo="Mostrar o título" descricao="Título do vídeo ou da propaganda acima do preço." />
                <div className="linha">
                  <Campo label="Estilo da barra">
                    <div className="dir">
                      {['solido', 'gradiente', 'vidro'].map((e) => (
                        <button key={e} type="button" className={painelEstilo === e ? 'ativo' : ''} onClick={() => definir('painel_estilo', e)}>
                          {e === 'solido' ? 'Sólida' : e === 'gradiente' ? 'Gradiente' : 'Vidro'}
                        </button>
                      ))}
                    </div>
                  </Campo>
                  <SeletorCor label="Cor da barra" valor={cfg.cor_painel_esquerdo} padrao="#0A1E3C" aoMudar={(v) => definir('cor_painel_esquerdo', v)} atalhos={['#0A1E3C', '#141414', '#1B1F24', '#4A0E2E', '#0B3D2E', '#2D1B69']} />
                </div>
                <div className="linha">
                  <SeletorCor label="Cor do título" valor={cfg.cor_titulo} padrao="#FFC98A" aoMudar={(v) => definir('cor_titulo', v)} atalhos={['#FFC98A', '#FFFFFF', '#FFD700', '#00C2FF', '#25D366', '#FF6B6B']} />
                  <SeletorCor label="Cor do preço" valor={cfg.cor_preco} padrao="#FFC98A" aoMudar={(v) => definir('cor_preco', v)} atalhos={['#FFC98A', '#FFFFFF', '#FFD700', '#00C2FF', '#25D366', '#FF6B6B']} />
                </div>
                <div className="linha">
                  <SeletorCor label="Cor do preço antigo" valor={cfg.cor_preco_antigo} padrao="#FFFFFF" aoMudar={(v) => definir('cor_preco_antigo', v)} atalhos={['#FFFFFF', '#F2F2F2', '#FFC98A']} />
                  <Campo label="Fonte do preço">
                    <select value={cfg.fonte_preco || 'Anton'} onChange={(e) => definir('fonte_preco', e.target.value)}>
                      {FONTES.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </Campo>
                </div>
              </>
            )}
          </Secao>

          <Secao id="letreiro" numero="3" titulo="Letreiro de promoção" descricao="O texto que passa na faixa, embaixo do vídeo. Na velocidade, quanto maior o número, mais lento o texto: é o tempo, em segundos, para ele atravessar a tela.">
            <Campo label="Texto do letreiro">
              <input value={cfg.ticker_texto || ''} onChange={(e) => definir('ticker_texto', e.target.value)} placeholder="TROCA DE TELA R$ 99 - Apple - Samsung" />
            </Campo>
            <div className="linha">
              <Faixa
                label="Velocidade"
                min={5} max={40} valor={cfg.velocidade_letreiro} padrao={18}
                aoMudar={(v) => definir('velocidade_letreiro', v)}
                textoMin="Rápida" textoMax="Lenta"
              />
              <Campo label="Direção">
                <div className="dir">
                  <button type="button" className={direcaoLetreiro === 'esquerda' ? 'ativo' : ''} onClick={() => definir('direcao_letreiro', 'esquerda')}>← Anda p/ esquerda</button>
                  <button type="button" className={direcaoLetreiro === 'direita' ? 'ativo' : ''} onClick={() => definir('direcao_letreiro', 'direita')}>Anda p/ direita →</button>
                </div>
              </Campo>
            </div>
            <div className="linha">
              <SeletorCor label="Cor da LETRA do letreiro" valor={cfg.cor_letreiro_texto} padrao="#0A1E3C" aoMudar={(v) => definir('cor_letreiro_texto', v)} atalhos={['#0A1E3C', '#FFFFFF', '#000000', '#FF0000', '#FFC98A', '#25D366', '#FFD700', '#00C2FF']} />
              <SeletorCor label="Cor do FUNDO do letreiro" valor={cfg.cor_letreiro_fundo} padrao="#FFC98A" aoMudar={(v) => definir('cor_letreiro_fundo', v)} atalhos={['#FFC98A', '#FFFFFF', '#000000', '#B3001B', '#0A1E3C', '#25D366', '#FFD700', '#00C2FF']} />
            </div>
            <Campo label="Fonte do letreiro e do rodapé">
              <select value={cfg.fonte_letreiro || 'Inter'} onChange={(e) => definir('fonte_letreiro', e.target.value)}>
                {FONTES.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </Campo>
            <div className="letreiro-previa" style={{ background: corFaixa, color: cor(cfg.cor_letreiro_texto, '#0A1E3C'), fontFamily: fonte(cfg.fonte_letreiro, 'Inter') }}>
              Prévia: {textoTicker}
            </div>
          </Secao>

          <Secao id="led" numero="4" titulo="Painel de LED (sem vídeo)" descricao="Quando não houver vídeo tocando, a TV inteira vira um letreiro luminoso — sozinho, com imagens passando em cima (estilo ponto de ônibus) ou por cima de uma foto. Você escolhe o formato, a rotação da tela, o modelo visual, as cores e a fonte. Para usar só o letreiro, desligue os vídeos na seção 1; deixado ligado, o painel também entra quando a lista de vídeos acabar.">
            <Alternar
              ativo={cfg.letreiro_led_ativo}
              aoMudar={(v) => definir('letreiro_led_ativo', v)}
              titulo={cfg.letreiro_led_ativo ? 'Painel de LED ligado' : 'Painel de LED desligado'}
              descricao={cfg.letreiro_led_ativo ? 'Sem vídeo na TV, o letreiro ocupa a tela toda.' : 'Sem vídeo, a TV mostra a propaganda comum.'}
            />
            {cfg.letreiro_led_ativo && (
              <>
                <Campo label="Linha principal">
                  <input value={cfg.letreiro_led_texto || ''} onChange={(e) => definir('letreiro_led_texto', e.target.value)} placeholder="AUMENTE SUAS VENDAS" />
                </Campo>
                <Campo label="Segunda linha (opcional)" dica="Fica menor, embaixo da principal.">
                  <input value={cfg.letreiro_led_texto2 || ''} onChange={(e) => definir('letreiro_led_texto2', e.target.value)} placeholder="ENTRE 15% E 30%" />
                </Campo>

                <Campo label="Formato do painel" dica={(LAYOUTS_LED.find((l) => l.id === (cfg.letreiro_led_layout || 'tela_cheia')) || LAYOUTS_LED[0]).dica}>
                  <div className="dir" style={{ flexWrap: 'wrap' }}>
                    {LAYOUTS_LED.map((l) => (
                      <button key={l.id} type="button" className={(cfg.letreiro_led_layout || 'tela_cheia') === l.id ? 'ativo' : ''} onClick={() => definir('letreiro_led_layout', l.id)}>{l.rotulo}</button>
                    ))}
                  </div>
                </Campo>

                {cfg.letreiro_led_layout !== 'tela_cheia' && (
                  <div className="led-imagens">
                    <b>🖼️ Imagens do painel</b>
                    <small>As imagens passam sozinhas, uma depois da outra, como um slide. Envie do aparelho ou cole um link.</small>
                    <div
                      className={`drop${arrastandoImg ? ' sobre' : ''}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => inputImagens.current?.click()}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputImagens.current?.click() }}
                      onDragOver={(e) => { e.preventDefault(); setArrastandoImg(true) }}
                      onDragLeave={() => setArrastandoImg(false)}
                      onDrop={aoSoltarImagens}
                    >
                      {enviandoImg ? 'Enviando as imagens… aguarde' : 'Arraste imagens aqui ou clique para escolher (JPG, PNG, WebP ou GIF)'}
                    </div>
                    <input
                      ref={inputImagens}
                      type="file"
                      accept="image/*"
                      multiple
                      hidden
                      onChange={(e) => { enviarImagensLed(e.target.files); e.target.value = '' }}
                    />
                    <button type="button" className="botao escuro" onClick={adicionarImagemUrl}>🔗 Adicionar por link</button>
                    {(cfg.letreiro_led_imagens || []).length > 0 && (
                      <div className="led-imagens-grid">
                        {(cfg.letreiro_led_imagens || []).map((url, i) => (
                          <div key={`${i}-${url}`} className="led-img-item">
                            <img src={url} alt={`Imagem ${i + 1} do painel`} />
                            <div className="led-img-acoes">
                              <button type="button" disabled={i === 0} title="Mover para antes" onClick={() => moverImagemLed(i, -1)}>↑</button>
                              <button type="button" disabled={i === cfg.letreiro_led_imagens.length - 1} title="Mover para depois" onClick={() => moverImagemLed(i, 1)}>↓</button>
                              <button type="button" className="perigo" title="Remover" onClick={() => removerImagemLed(i)}>✕</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="linha">
                      <Faixa
                        label="Tempo de cada imagem"
                        min={2} max={60} valor={cfg.letreiro_led_imagem_intervalo} padrao={6}
                        aoMudar={(v) => definir('letreiro_led_imagem_intervalo', v)}
                        sufixo=" s"
                      />
                      <Campo label="Enquadramento da imagem">
                        <div className="dir">
                          {AJUSTES_IMG_LED.map((a) => (
                            <button key={a.id} type="button" className={(cfg.letreiro_led_imagem_ajuste || 'cobrir') === a.id ? 'ativo' : ''} onClick={() => definir('letreiro_led_imagem_ajuste', a.id)}>{a.rotulo}</button>
                          ))}
                        </div>
                      </Campo>
                    </div>
                    <small className="ajuda">Sem imagem na lista, a TV mostra só o letreiro, ocupando a tela inteira.</small>
                  </div>
                )}

                <Campo label="Rotação do outdoor na TV" dica={(ORIENTACOES_LED.find((o) => o.id === (cfg.letreiro_led_orientacao || 'auto')) || ORIENTACOES_LED[0]).dica}>
                  <div className="dir">
                    {ORIENTACOES_LED.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        className={(cfg.letreiro_led_orientacao || 'auto') === o.id ? 'ativo' : ''}
                        onClick={() => {
                          definir('letreiro_led_orientacao', o.id)
                          if (o.id === 'vertical') setPreviaVert(true)
                          if (o.id === 'horizontal') setPreviaVert(false)
                        }}
                      >
                        {o.rotulo}
                      </button>
                    ))}
                  </div>
                </Campo>

                <Campo label="Modelo do painel">
                  <div className="dir" style={{ flexWrap: 'wrap' }}>
                    {MODELOS_LED.map((m) => (
                      <button key={m.id} type="button" className={cfg.letreiro_led_modelo === m.id ? 'ativo' : ''} onClick={() => definir('letreiro_led_modelo', m.id)}>{m.rotulo}</button>
                    ))}
                  </div>
                </Campo>
                <div className="linha">
                  <Campo label="Animação">
                    <div className="dir" style={{ flexWrap: 'wrap' }}>
                      {ANIMACOES_LED.map((a) => (
                        <button key={a.id} type="button" className={cfg.letreiro_led_animacao === a.id ? 'ativo' : ''} onClick={() => definir('letreiro_led_animacao', a.id)}>{a.rotulo}</button>
                      ))}
                    </div>
                  </Campo>
                  <Campo label="Fonte do letreiro">
                    <select value={cfg.letreiro_led_fonte || 'Anton'} onChange={(e) => definir('letreiro_led_fonte', e.target.value)}>
                      {FONTES.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </Campo>
                </div>
                {cfg.letreiro_led_animacao !== 'piscar' && (
                  <Alternar
                    ativo={cfg.letreiro_led_piscar === true}
                    aoMudar={(v) => definir('letreiro_led_piscar', v)}
                    titulo="Piscar junto"
                    descricao="O texto pisca enquanto rola ou fica parado."
                  />
                )}
                <div className="linha">
                  <Faixa
                    label="Velocidade"
                    min={3} max={40} valor={cfg.letreiro_led_velocidade} padrao={10}
                    aoMudar={(v) => definir('letreiro_led_velocidade', v)}
                    textoMin="Rápida" textoMax="Lenta"
                  />
                  <Faixa label="Tamanho da letra" min={30} max={180} valor={cfg.letreiro_led_tamanho} padrao={90} aoMudar={(v) => definir('letreiro_led_tamanho', v)} sufixo=" px" />
                </div>
                <Alternar
                  ativo={cfg.letreiro_led_gradiente === true}
                  aoMudar={(v) => definir('letreiro_led_gradiente', v)}
                  titulo="Fundo com gradiente"
                  descricao="Mistura a cor do fundo com a segunda cor, na diagonal."
                />
                <div className="linha-3">
                  <SeletorCor label="Cor do fundo" valor={cfg.letreiro_led_cor_fundo} padrao="#04071C" aoMudar={(v) => definir('letreiro_led_cor_fundo', v)} />
                  {cfg.letreiro_led_gradiente === true ? (
                    <SeletorCor label="Segunda cor do fundo" valor={cfg.letreiro_led_cor_fundo2} padrao="#0B1034" aoMudar={(v) => definir('letreiro_led_cor_fundo2', v)} />
                  ) : (
                    <SeletorCor label="Cor da letra" valor={cfg.letreiro_led_cor_texto} padrao="#FFFFFF" aoMudar={(v) => definir('letreiro_led_cor_texto', v)} />
                  )}
                  <SeletorCor label="Cor do brilho" valor={cfg.letreiro_led_cor_acento} padrao="#2A46FF" aoMudar={(v) => definir('letreiro_led_cor_acento', v)} />
                </div>
                {cfg.letreiro_led_gradiente === true && (
                  <SeletorCor label="Cor da letra" valor={cfg.letreiro_led_cor_texto} padrao="#FFFFFF" aoMudar={(v) => definir('letreiro_led_cor_texto', v)} />
                )}
                <Campo label="Cores prontas" dica="Toque em uma para aplicar as três cores de uma vez.">
                  <div className="cores-led">
                    {CORES_LED.map((c) => (
                      <button
                        key={c.nome}
                        type="button"
                        style={{ '--led-fundo': c.fundo }}
                        onClick={() => definirVarios({ letreiro_led_cor_fundo: c.fundo, letreiro_led_cor_texto: c.texto, letreiro_led_cor_acento: c.acento })}
                      >
                        <b style={{ color: c.texto }}>Aa</b>
                        <small>{c.nome}</small>
                      </button>
                    ))}
                  </div>
                </Campo>
                <div className="led-caixa">
                  <PainelLED cfg={cfg} demo />
                </div>
                <small className="ajuda">Prévia ao vivo do painel — na TV ele ocupa a tela inteira no formato escolhido acima.</small>
              </>
            )}
          </Secao>

          <Secao id="qr" numero="5" titulo="QR Code" descricao="O código que o cliente aponta a câmera do celular. Escolha para onde ele aponta e como ele fica.">
            <Alternar
              ativo={mostrarQR}
              aoMudar={(v) => definir('mostrar_qr', v)}
              titulo={mostrarQR ? 'QR Code visível' : 'QR Code escondido'}
              descricao={mostrarQR ? 'Aparece no canto inferior esquerdo da TV.' : 'Não aparece na TV.'}
            />
            {mostrarQR && (
              <>
                <div className="linha">
                  <Campo label="Para onde o QR Code aponta" dica="O ícone da rede escolhida aparece no centro do código.">
                    <select value={cfg.qr_tipo || 'whatsapp'} onChange={(e) => definir('qr_tipo', e.target.value)}>
                      <option value="whatsapp">💬 WhatsApp da loja</option>
                      <option value="instagram">📸 Instagram</option>
                      <option value="link">🔗 Outro link</option>
                    </select>
                  </Campo>
                  <Campo label="Canto da tela" dica={(CANTOS_QR.find((c) => c.id === (cfg.qr_posicao || 'inferior_esquerdo')) || CANTOS_QR[0]).dica}>
                    <div className="dir">
                      {CANTOS_QR.map((c) => (
                        <button key={c.id} type="button" className={(cfg.qr_posicao || 'inferior_esquerdo') === c.id ? 'ativo' : ''} onClick={() => definir('qr_posicao', c.id)}>{c.rotulo}</button>
                      ))}
                    </div>
                  </Campo>
                  {cfg.qr_tipo === 'link' && (
                    <Campo label="Link"><input value={cfg.qr_link || ''} onChange={(e) => definir('qr_link', e.target.value)} placeholder="https://www.sualoja.com/promocao" /></Campo>
                  )}
                  {cfg.qr_tipo === 'instagram' && (
                    <Campo label="Link do Instagram"><input value={cfg.instagram_url || ''} onChange={(e) => definir('instagram_url', e.target.value)} placeholder="https://instagram.com/sualoja" /></Campo>
                  )}
                  {cfg.qr_tipo === 'whatsapp' && (
                    <Campo label="Número do WhatsApp"><input value={cfg.whatsapp_loja || ''} onChange={(e) => definir('whatsapp_loja', e.target.value)} placeholder="31999999999" /></Campo>
                  )}
                </div>
                {cfg.qr_tipo === 'whatsapp' && (
                  <Campo label="Mensagem pronta do WhatsApp">
                    <input value={cfg.whatsapp_mensagem || ''} onChange={(e) => definir('whatsapp_mensagem', e.target.value)} placeholder="Olá! Vim pela TV" />
                  </Campo>
                )}
                <div className="linha">
                  <Faixa label="Tamanho" min={80} max={220} valor={cfg.qr_tamanho} padrao={130} aoMudar={(v) => definir('qr_tamanho', v)} sufixo=" px" />
                  <Campo label="Texto embaixo do QR Code" dica="Até uns 18 caracteres, para caber na largura do código.">
                    <input value={cfg.qr_label || ''} onChange={(e) => definir('qr_label', e.target.value)} placeholder="Ex.: Chame no WhatsApp" />
                  </Campo>
                </div>
                <div className="linha">
                  <SeletorCor label="Cor do código" valor={cfg.qr_cor} padrao="#000000" aoMudar={(v) => definir('qr_cor', v)} atalhos={['#000000', '#0A1E3C', '#B3001B', '#0B3D2E', '#2D1B69']} />
                  <SeletorCor label="Cor do fundo" valor={cfg.qr_fundo} padrao="#FFFFFF" aoMudar={(v) => definir('qr_fundo', v)} atalhos={['#FFFFFF', '#FFF3E0', '#FDECEA', '#E8F5E9', '#E3F2FD']} />
                </div>
                {contrasteQR < 4.5 ? (
                  <div className="aviso ambar">Atenção: o contraste entre o código e o fundo está baixo ({contrasteQR.toFixed(1).replace('.', ',')}:1). O celular pode demorar para ler. Prefira um código escuro sobre um fundo claro.</div>
                ) : (
                  <div className="aviso ok">Contraste de {contrasteQR.toFixed(1).replace('.', ',')}:1 entre o código e o fundo — leitura fácil.</div>
                )}
              </>
            )}
          </Secao>

          <Secao id="rodape" numero="6" titulo="Barra do rodapé" descricao="A faixa fina na parte de baixo da TV, embaixo do letreiro.">
            <Alternar
              ativo={mostrarRodape}
              aoMudar={(v) => definir('mostrar_rodape', v)}
              titulo={mostrarRodape ? 'Rodapé visível' : 'Rodapé escondido'}
              descricao={mostrarRodape ? 'Aparece com o texto abaixo.' : 'Some, e o letreiro desce até a borda da tela.'}
            />
            {mostrarRodape && (
              <>
                <Campo label="Texto do rodapé" dica="Se deixar vazio, aparece: Siga-nos: @instagram | Acesse nosso site!">
                  <input value={cfg.rodape_texto || ''} onChange={(e) => definir('rodape_texto', e.target.value)} placeholder="Siga-nos: @sualoja | Acesse nosso site!" />
                </Campo>
                <div className="linha">
                  <Faixa label="Altura da barra" min={28} max={80} valor={cfg.rodape_altura} padrao={38} aoMudar={(v) => definir('rodape_altura', v)} sufixo=" px" />
                  <Faixa label="Tamanho da letra" min={10} max={30} valor={cfg.tamanho_rodape} padrao={14} aoMudar={(v) => definir('tamanho_rodape', v)} sufixo=" px" />
                </div>
                <div className="linha">
                  <SeletorCor label="Cor do fundo" valor={cfg.cor_rodape_fundo} padrao="#0A1E3C" aoMudar={(v) => definir('cor_rodape_fundo', v)} atalhos={['#0A1E3C', '#141414', '#FFFFFF', '#B3001B', '#0B3D2E', '#FFC98A']} />
                  <SeletorCor label="Cor da letra" valor={cfg.cor_rodape_texto} padrao="#FFFFFF" aoMudar={(v) => definir('cor_rodape_texto', v)} atalhos={['#FFFFFF', '#F2F2F2', '#FFC98A', '#7cc4ff', '#25D366', '#0A1E3C']} />
                </div>
                <div
                  className="letreiro-previa"
                  style={{
                    background: cor(cfg.cor_rodape_fundo, '#0A1E3C'),
                    color: cor(cfg.cor_rodape_texto, '#FFFFFF'),
                    fontFamily: fonte(cfg.fonte_letreiro, 'Inter'),
                    fontSize: `${tamanhoRodape}px`,
                    height: `${rodapeAltura}px`,
                    lineHeight: `${rodapeAltura}px`,
                  }}
                >
                  {textoRodape}
                </div>
              </>
            )}
          </Secao>

          <Secao id="redes" numero="7" titulo="WhatsApp e Instagram" descricao="O número e o @ usados no QR Code e no texto do rodapé. O ícone da rede escolhida aparece dentro do QR Code: WhatsApp quando o destino é WhatsApp, Instagram quando o destino é Instagram.">
            <div className="linha">
              <Campo label="WhatsApp da loja"><input value={cfg.whatsapp_loja || ''} onChange={(e) => definir('whatsapp_loja', e.target.value)} placeholder="31999999999" /></Campo>
              <Campo label="Instagram @"><input value={cfg.instagram_nome || ''} onChange={(e) => definir('instagram_nome', e.target.value)} placeholder="@sualoja" /></Campo>
            </div>
            <Campo label="Link do Instagram"><input value={cfg.instagram_url || ''} onChange={(e) => definir('instagram_url', e.target.value)} placeholder="https://instagram.com/sualoja" /></Campo>
          </Secao>

          <Secao id="cores" numero="8" titulo="Paletas de cores" descricao="Toque em uma paleta para aplicar todas as cores da TV de uma vez: barra lateral, cabeçalho, letreiro, rodapé e QR Code. Depois ajuste cada cor na sua seção, se quiser.">
            <div className="paletas">
              {PALETAS.map((p) => (
                <CartaoPaleta key={p.nome} nome={p.nome} tag={p.tag} cores={[p.painel, p.destaque, '#FFFFFF']} aoEscolher={() => aplicarPaleta(p)} />
              ))}
              {minhasPaletas.map((p) => (
                <CartaoPaleta
                  key={p.id}
                  nome={p.nome}
                  tag="Minha paleta"
                  cores={[p.cores.cor_painel_esquerdo, p.cores.cor_titulo, p.cores.cor_topo_fundo]}
                  aoEscolher={() => { definirVarios(p.cores); avisa(`Paleta "${p.nome}" aplicada na prévia. Clique em Salvar para mandar para a TV.`) }}
                  aoApagar={() => apagarPaleta(p.id)}
                />
              ))}
            </div>
            <div className="linha" style={{ alignItems: 'end' }}>
              <Campo label="Salvar as cores atuais como paleta" dica="Fica guardada neste navegador.">
                <input value={nomePaleta} onChange={(e) => setNomePaleta(e.target.value)} placeholder="Ex.: Natal da loja" onKeyDown={(e) => { if (e.key === 'Enter') salvarPaletaAtual() }} />
              </Campo>
              <button type="button" className="botao" onClick={salvarPaletaAtual}>＋ Salvar paleta</button>
            </div>
            <div className="linha-3">
              <SeletorCor label="Cabeçalho: fundo" valor={cfg.cor_topo_fundo} padrao="#FFC98A" aoMudar={(v) => definir('cor_topo_fundo', v)} />
              <SeletorCor label="Cabeçalho: letra" valor={cfg.cor_topo_texto} padrao="#0A1E3C" aoMudar={(v) => definir('cor_topo_texto', v)} />
              <SeletorCor label="Barra de progresso" valor={cfg.cor_barra_progresso} padrao="#FFC98A" aoMudar={(v) => definir('cor_barra_progresso', v)} />
            </div>
          </Secao>

          <Secao id="textos" numero="9" titulo="Textos e tamanhos" descricao="Cabeçalho do topo, textos da propaganda e tamanho das letras. O título e o preço de cada vídeo são editados na lista de vídeos.">
            <div className="linha">
              <Campo label="Texto do cabeçalho (topo)">
                <input value={cfg.topo_texto || ''} onChange={(e) => definir('topo_texto', e.target.value)} placeholder="Nome da loja" />
              </Campo>
              <Campo label="Fonte do cabeçalho">
                <select value={cfg.fonte_topo || 'Anton'} onChange={(e) => definir('fonte_topo', e.target.value)}>
                  {FONTES.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </Campo>
            </div>
            <div className="linha">
              <Faixa
                label="Tamanho do cabeçalho" min={20} max={70}
                valor={Math.round((Number(cfg.tamanho_topo) || 28) * ESCALA)} padrao={38}
                aoMudar={(px) => definir('tamanho_topo', Math.round(px / ESCALA))} sufixo=" px"
              />
              <Faixa
                label="Tamanho da letra do letreiro" min={14} max={46}
                valor={Math.round((Number(cfg.tamanho_letreiro) || 20) * ESCALA)} padrao={27}
                aoMudar={(px) => definir('tamanho_letreiro', Math.round(px / ESCALA))} sufixo=" px"
              />
            </div>
            <div className="linha">
              <Faixa label="Tamanho do título" min={36} max={120} valor={cfg.tamanho_titulo} padrao={68} aoMudar={(v) => definir('tamanho_titulo', v)} sufixo=" px" />
              <Faixa label="Tamanho do preço" min={40} max={150} valor={cfg.tamanho_preco} padrao={84} aoMudar={(v) => definir('tamanho_preco', v)} sufixo=" px" />
            </div>
            <Campo label="Fonte do título">
              <select value={cfg.fonte_titulo || 'Anton'} onChange={(e) => definir('fonte_titulo', e.target.value)}>
                {FONTES.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </Campo>
            <div className="linha">
              <Campo label="Título da propaganda (quando não há vídeo)">
                <input value={cfg.propaganda_titulo || ''} onChange={(e) => definir('propaganda_titulo', e.target.value)} placeholder="GRANDES OFERTAS" />
              </Campo>
              <Campo label="Subtítulo da propaganda">
                <input value={cfg.propaganda_subtitulo || ''} onChange={(e) => definir('propaganda_subtitulo', e.target.value)} placeholder="Só hoje na loja" />
              </Campo>
            </div>
          </Secao>

          <Secao id="camadas" numero="10" titulo="Camadas da tela (mídia indoor)" descricao="Monte a TV como um painel livre: escolha um modelo pronto com um toque e depois arraste cada bloco com o dedo — aperte e segure a camada no quadro e leve para onde quiser; pela alça laranja da quina você aumenta ou diminui. Cada camada é um bloco (anúncios, vídeo, imagens, texto, letreiro, clima, relógio, QR Code ou site) e a ordem define quem fica na frente. Ligue o modo camadas para a TV mostrar este layout em vez do clássico das seções 2 a 9.">
            {!camadasOk && (
              <div className="cm-aviso-tabela">
                A tabela <b>camadas</b> ainda não existe no Supabase. Rode o arquivo <b>sql/supabase_completo.sql</b> (ou <b>sql/migracao_camadas.sql</b>) no SQL Editor e recarregue esta página.
              </div>
            )}
            <Alternar
              ativo={cfg.modo_camadas === true}
              aoMudar={(v) => definir('modo_camadas', v)}
              titulo="Usar modo camadas na TV"
              descricao="A TV passa a mostrar as camadas daqui em vez do layout clássico (vídeo + barra lateral + letreiro). Desligue para voltar ao clássico — as camadas continuam salvas, nada é apagado."
            />
            {cfg.modo_camadas === true && (
              <div className="linha">
                <Campo label="Fundo da tela (atrás de todas as camadas)">
                  <div className="cm-linha2">
                    <input type="color" value={cor(cfg.modo_camadas_fundo, '#000000')} onChange={(e) => definir('modo_camadas_fundo', e.target.value)} />
                    <span className="cm-coords">{cfg.modo_camadas_fundo || '#000000'}</span>
                  </div>
                </Campo>
              </div>
            )}

            <div className="cm-modelos">
              <b>🧩 Modelos prontos — um toque monta a tela</b>
              <small>Comece por um modelo e depois arraste as camadas do jeito que quiser. Se já existirem camadas, o modelo substitui tudo (com confirmação).</small>
              <div className="cm-modelos-grid">
                {MODELOS_CAMADA.map((m) => (
                  <button key={m.id} type="button" disabled={aplicandoModelo === m.id} onClick={() => aplicarModelo(m)}>
                    <span className="ico">{m.icone}</span>
                    {m.nome}
                    <small>{aplicandoModelo === m.id ? 'Montando…' : m.descricao}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="cm-linha2">
              <button type="button" className="botao" onClick={() => { setEscolhendoTipo((v) => !v); setCamadaEdit(null) }}>＋ Nova camada</button>
              {camadas.length > 0 && <span className="cm-coords">{camadas.length} camada(s) · a lista de cima fica na frente</span>}
            </div>

            {escolhendoTipo && (
              <div className="cm-tipos">
                {TIPOS_CAMADA.map((t) => (
                  <button key={t.tipo} type="button" onClick={() => novaCamada(t.tipo)}>
                    {t.rotulo}
                    <small>{t.dica}</small>
                  </button>
                ))}
              </div>
            )}

            <div className="cm-editor">
              <div className="cm-editor-topo">
                <span className="seg" role="group" aria-label="Formato do quadro de montagem">
                  <button type="button" className={!editorVert ? 'ativo' : ''} onClick={() => setEditorVert(false)}>TV deitada 16:9</button>
                  <button type="button" className={editorVert ? 'ativo' : ''} onClick={() => setEditorVert(true)}>TV em pé 9:16</button>
                </span>
                <label className="cm-grade">
                  <input type="checkbox" checked={grade} onChange={(e) => setGrade(e.target.checked)} />
                  Encaixar na grade
                </label>
                {camadaSelObj && (
                  <span className="cm-coords">
                    x {Math.round(Number(camadaSelObj.x) || 0)}% · y {Math.round(Number(camadaSelObj.y) || 0)}% · {Math.round(Number(camadaSelObj.largura) || 0)}% × {Math.round(Number(camadaSelObj.altura) || 0)}%
                  </span>
                )}
              </div>
              <div
                ref={refEditor}
                className={`cm-canvas${editorVert ? ' vert' : ''}`}
                style={{ background: cor(cfg.modo_camadas_fundo, '#000000') }}
                onPointerDown={(e) => { if (e.target === e.currentTarget) setCamadaSel(null) }}
              >
                {camadas.map((c) => {
                  const sel = camadaSel === c.id
                  return (
                    <div
                      key={c.id}
                      className={`cm-bloco${sel ? ' sel' : ''}${c.ativo === false ? ' off' : ''}`}
                      style={{
                        left: `${Number(c.x) || 0}%`, top: `${Number(c.y) || 0}%`,
                        width: `${Number(c.largura) || 100}%`, height: `${Number(c.altura) || 100}%`,
                        zIndex: sel ? 9000 : (Number(c.ordem) || 0),
                      }}
                      onPointerDown={(e) => inicioArrasto(e, c, 'mover')}
                      onPointerMove={duranteArrasto}
                      onPointerUp={fimArrasto}
                      onPointerCancel={fimArrasto}
                    >
                      <span className="cm-bloco-nome">{EMOJI_TIPO[c.tipo] || '▪'} {c.nome}</span>
                      <span className="cm-bloco-geo">x {Math.round(Number(c.x) || 0)}% · y {Math.round(Number(c.y) || 0)}% · {Math.round(Number(c.largura) || 0)}% × {Math.round(Number(c.altura) || 0)}%</span>
                      {sel && (
                        <span
                          className="cm-alca"
                          title="Puxe pela quina para mudar o tamanho"
                          onPointerDown={(e) => inicioArrasto(e, c, 'redim')}
                          onPointerMove={duranteArrasto}
                          onPointerUp={fimArrasto}
                          onPointerCancel={fimArrasto}
                        >⤢</span>
                      )}
                    </div>
                  )
                })}
                {camadaEdit && !camadaEdit.id && (
                  <div
                    className="cm-bloco rascunho"
                    style={{
                      left: `${Number(camadaEdit.x) || 0}%`, top: `${Number(camadaEdit.y) || 0}%`,
                      width: `${Number(camadaEdit.largura) || 100}%`, height: `${Number(camadaEdit.altura) || 100}%`,
                      zIndex: 9000,
                    }}
                  >
                    <span className="cm-bloco-nome">✚ {camadaEdit.nome || 'Nova camada'}</span>
                    <span className="cm-bloco-geo">salve lá embaixo para fixar na TV</span>
                  </div>
                )}
                {camadas.length === 0 && !camadaEdit && (
                  <div className="cm-canvas-vazio">Nenhuma camada ainda.<br />Monte um modelo acima ou toque em ＋ Nova camada.</div>
                )}
              </div>
              {camadaSelObj && (
                <div className="cm-selecao">
                  <b>{EMOJI_TIPO[camadaSelObj.tipo] || '▪'} {camadaSelObj.nome}</b>
                  <button type="button" title="Trazer para frente" onClick={() => moverCamada(camadaSelObj, 1)}>⬆ Frente</button>
                  <button type="button" title="Enviar para trás" onClick={() => moverCamada(camadaSelObj, -1)}>⬇ Trás</button>
                  <button type="button" title={camadaSelObj.ativo === false ? 'Ligar na TV' : 'Desligar na TV'} onClick={() => alternarCamada(camadaSelObj)}>{camadaSelObj.ativo === false ? '🙈' : '👁️'}</button>
                  <button type="button" title="Editar o conteúdo desta camada" onClick={() => selecionarCamada(camadaSelObj)}>✏️ Editar</button>
                  <button type="button" className="perigo" title="Apagar" onClick={async () => { await apagarCamada(camadaSelObj.id); setCamadaSel(null) }}>🗑️ Apagar</button>
                </div>
              )}
              <p className="cm-dica">👉 <b>Aperte e segure</b> a camada e arraste para o lugar que quiser. Para mudar o tamanho, puxe a <b>alça laranja ⤢</b> da quina. Solte e salva sozinho — a TV atualiza em até 7 segundos. Toque numa camada para editar o conteúdo dela aqui embaixo.</p>
            </div>

            <div className="cm-lista">
              {camadas.map((c, i) => (
                <div key={c.id} className={`cm-item${c.ativo === false ? ' oculto' : ''}${camadaSel === c.id ? ' sel' : ''}`}>
                  <button type="button" className="cm-item-corpo" onClick={() => selecionarCamada(c)}>
                    <span className="cm-badge">{EMOJI_TIPO[c.tipo] || '▪'} {(TIPOS_CAMADA.find((t) => t.tipo === c.tipo) || {}).nome || c.tipo}</span>
                    <div className="cm-item-txt">
                      <b>{c.nome}</b>
                      <small>{c.ativo === false ? 'desligada — não aparece na TV' : `${i + 1} de ${camadas.length} · de trás p/ frente`}</small>
                    </div>
                    <span className="cm-coords">x {Math.round(Number(c.x) || 0)}% · y {Math.round(Number(c.y) || 0)}%<br />{Math.round(Number(c.largura) || 0)}% × {Math.round(Number(c.altura) || 0)}%</span>
                  </button>
                  <div className="cm-acoes">
                    <button type="button" title="Subir — fica na frente" onClick={() => moverCamada(c, 1)}>▲</button>
                    <button type="button" title="Descer — fica atrás" onClick={() => moverCamada(c, -1)}>▼</button>
                    <button type="button" title={c.ativo === false ? 'Ligar na TV' : 'Desligar na TV'} onClick={() => alternarCamada(c)}>{c.ativo === false ? '🙈' : '👁️'}</button>
                    <button type="button" title="Editar" onClick={() => selecionarCamada(c)}>✏️</button>
                    <button type="button" className="perigo" title="Apagar" onClick={() => apagarCamada(c.id)}>🗑️</button>
                  </div>
                </div>
              ))}
            </div>

            {camadaEdit && (
              <div className="cm-form">
                <div className="linha">
                  <Campo label="Nome da camada (só para você se guiar)">
                    <input value={camadaEdit.nome || ''} onChange={(e) => definirCamada('nome', e.target.value)} />
                  </Campo>
                  <Campo label="Tipo">
                    <input value={(TIPOS_CAMADA.find((t) => t.tipo === camadaEdit.tipo) || {}).rotulo || camadaEdit.tipo} disabled />
                  </Campo>
                </div>

                <details className="cm-fina">
                  <summary>📐 Ajuste fino de posição e tamanho (ou arraste no quadro)</summary>
                  <div className="cm-grid">
                    <label>Posição X (%)<input type="number" value={camadaEdit.x ?? 0} onChange={(e) => definirCamada('x', e.target.value)} /></label>
                    <label>Posição Y (%)<input type="number" value={camadaEdit.y ?? 0} onChange={(e) => definirCamada('y', e.target.value)} /></label>
                    <label>Largura (%)<input type="number" value={camadaEdit.largura ?? 100} onChange={(e) => definirCamada('largura', e.target.value)} /></label>
                    <label>Altura (%)<input type="number" value={camadaEdit.altura ?? 100} onChange={(e) => definirCamada('altura', e.target.value)} /></label>
                  </div>
                  <small className="campo-dica">X e Y são a quina de cima à esquerda do bloco, em % da tela. Em camada nova, a posição só fixa depois de tocar em "Salvar camada".</small>
                </details>

                <div className="linha">
                  <Campo label="Fundo da camada">
                    <div className="cm-linha2">
                      <input type="color" value={camadaEdit.fundo && camadaEdit.fundo !== 'transparente' ? camadaEdit.fundo : '#000000'} onChange={(e) => definirCamada('fundo', e.target.value)} />
                      <button type="button" className="botao escuro" onClick={() => definirCamada('fundo', 'transparente')}>Transparente</button>
                    </div>
                  </Campo>
                  <Faixa label="Opacidade" min={0} max={100} valor={camadaEdit.opacidade} padrao={100} aoMudar={(v) => definirCamada('opacidade', v)} sufixo=" %" />
                </div>
                <div className="linha">
                  <Faixa label="Bordas arredondadas" min={0} max={60} valor={camadaEdit.raio} padrao={0} aoMudar={(v) => definirCamada('raio', v)} sufixo=" px" />
                  <Faixa label="Espaçamento interno" min={0} max={80} valor={camadaEdit.espacamento} padrao={0} aoMudar={(v) => definirCamada('espacamento', v)} sufixo=" px" />
                </div>

                {/* ---------- campos de cada tipo ---------- */}
                {camadaEdit.tipo === 'anuncios' && (
                  <>
                    <div className="linha">
                      <Faixa label="Segundos por anúncio" min={5} max={120} valor={camadaEdit.conteudo.duracao} padrao={20} aoMudar={(v) => definirConteudo('duracao', v)} sufixo=" s" />
                      <Campo label="Fonte do título e do preço">
                        <select value={camadaEdit.conteudo.fonte || 'Anton'} onChange={(e) => definirConteudo('fonte', e.target.value)}>
                          {FONTES.map((f) => <option key={f} value={f}>{f}</option>)}
                        </select>
                      </Campo>
                    </div>
                    <div className="linha">
                      <Faixa label="Tamanho do título" min={14} max={90} valor={camadaEdit.conteudo.tamanho_titulo} padrao={34} aoMudar={(v) => definirConteudo('tamanho_titulo', v)} sufixo=" px" />
                      <Faixa label="Tamanho do preço" min={14} max={110} valor={camadaEdit.conteudo.tamanho_preco} padrao={34} aoMudar={(v) => definirConteudo('tamanho_preco', v)} sufixo=" px" />
                    </div>
                    <Alternar ativo={camadaEdit.conteudo.mostrar_info !== false} aoMudar={(v) => definirConteudo('mostrar_info', v)} titulo="Mostrar título, preços e pagamento" descricao="Esconde a tarja de baixo para deixar só o vídeo." />
                    <Alternar ativo={camadaEdit.conteudo.mostrar_titulo !== false} aoMudar={(v) => definirConteudo('mostrar_titulo', v)} titulo="Mostrar o título" descricao="Com a tarja ligada, esconde só a primeira linha." />
                  </>
                )}

                {camadaEdit.tipo === 'video' && (
                  <>
                    <Campo label="Link do vídeo (YouTube, Google Drive ou MP4)">
                      <input value={camadaEdit.conteudo.video_url || ''} onChange={(e) => definirConteudo('video_url', e.target.value)} placeholder="https://…" />
                    </Campo>
                    <div className="cm-linha2">
                      <label className="botao escuro" style={{ cursor: 'pointer' }}>
                        {enviando ? 'Enviando…' : '⬆️ Enviar arquivo MP4'}
                        <input type="file" accept="video/*" hidden onChange={(e) => { enviarVideoCamada(e.target.files?.[0]); e.target.value = '' }} />
                      </label>
                      <small className="cm-coords">O arquivo vai para o bucket "videos" do Supabase</small>
                    </div>
                  </>
                )}

                {camadaEdit.tipo === 'imagem' && (
                  <>
                    <div className="cm-linha2">
                      <label className="botao escuro" style={{ cursor: 'pointer' }}>
                        {enviandoImg ? 'Enviando…' : '⬆️ Enviar imagens'}
                        <input type="file" accept="image/*" multiple hidden onChange={(e) => { enviarImagemCamada(e.target.files); e.target.value = '' }} />
                      </label>
                      <button type="button" className="botao escuro" onClick={() => { const u = prompt('Cole o link da imagem'); if (u && u.trim()) definirConteudo('imagens', [...(camadaEdit.conteudo.imagens || []), u.trim()]) }}>＋ Por link</button>
                      <small className="cm-coords">Com mais de uma imagem, viram slides</small>
                    </div>
                    <div className="led-imagens-grid">
                      {(camadaEdit.conteudo.imagens || []).map((u, i) => (
                        <div key={i} className="led-img-item">
                          <img src={u} alt="" />
                          <div className="led-img-acoes">
                            <button type="button" title="Remover" onClick={() => definirConteudo('imagens', camadaEdit.conteudo.imagens.filter((_, j) => j !== i))}>✕</button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="linha">
                      <Campo label="Como a imagem preenche a camada">
                        <select value={camadaEdit.conteudo.ajuste || 'cobrir'} onChange={(e) => definirConteudo('ajuste', e.target.value)}>
                          <option value="cobrir">Preencher (corta as sobras)</option>
                          <option value="conter">Mostrar inteira (barras)</option>
                        </select>
                      </Campo>
                      <Faixa label="Segundos por imagem" min={2} max={60} valor={camadaEdit.conteudo.intervalo} padrao={6} aoMudar={(v) => definirConteudo('intervalo', v)} sufixo=" s" />
                    </div>
                  </>
                )}

                {camadaEdit.tipo === 'texto' && (
                  <>
                    <Campo label="Texto (aceita várias linhas)">
                      <textarea rows={4} value={camadaEdit.conteudo.texto || ''} onChange={(e) => definirConteudo('texto', e.target.value)} placeholder="AVISO: hoje fecha às 18h" />
                    </Campo>
                    <div className="linha">
                      <Campo label="Cor do texto">
                        <input type="color" value={cor(camadaEdit.conteudo.cor, '#FFFFFF')} onChange={(e) => definirConteudo('cor', e.target.value)} />
                      </Campo>
                      <Campo label="Fonte">
                        <select value={camadaEdit.conteudo.fonte || 'Inter'} onChange={(e) => definirConteudo('fonte', e.target.value)}>
                          {FONTES.map((f) => <option key={f} value={f}>{f}</option>)}
                        </select>
                      </Campo>
                      <Faixa label="Tamanho" min={10} max={200} valor={camadaEdit.conteudo.tamanho} padrao={28} aoMudar={(v) => definirConteudo('tamanho', v)} sufixo=" px" />
                    </div>
                    <div className="cm-linha2">
                      <span className="cm-ops">
                        {['esquerda', 'centro', 'direita'].map((a) => (
                          <button key={a} type="button" className={(camadaEdit.conteudo.alinhamento || 'esquerda') === a ? 'ativo' : ''} onClick={() => definirConteudo('alinhamento', a)}>{a}</button>
                        ))}
                      </span>
                      <span className="cm-ops">
                        <button type="button" className={camadaEdit.conteudo.negrito !== false ? 'ativo' : ''} onClick={() => definirConteudo('negrito', camadaEdit.conteudo.negrito === false)}>Negrito</button>
                      </span>
                    </div>
                  </>
                )}

                {camadaEdit.tipo === 'letreiro' && (
                  <>
                    <Campo label="Texto que vai rolar">
                      <input value={camadaEdit.conteudo.texto || ''} onChange={(e) => definirConteudo('texto', e.target.value)} placeholder="OFERTAS DO DIA • LEVE 3 PAGUE 2" />
                    </Campo>
                    <div className="linha">
                      <Campo label="Cor do texto">
                        <input type="color" value={cor(camadaEdit.conteudo.cor, '#FFFFFF')} onChange={(e) => definirConteudo('cor', e.target.value)} />
                      </Campo>
                      <Campo label="Fundo da faixa">
                        <div className="cm-linha2">
                          <input type="color" value={camadaEdit.conteudo.fundo && camadaEdit.conteudo.fundo !== 'transparente' ? camadaEdit.conteudo.fundo : '#0A1E3C'} onChange={(e) => definirConteudo('fundo', e.target.value)} />
                          <button type="button" className="botao escuro" onClick={() => definirConteudo('fundo', 'transparente')}>Sem fundo</button>
                        </div>
                      </Campo>
                      <Campo label="Fonte">
                        <select value={camadaEdit.conteudo.fonte || 'Inter'} onChange={(e) => definirConteudo('fonte', e.target.value)}>
                          {FONTES.map((f) => <option key={f} value={f}>{f}</option>)}
                        </select>
                      </Campo>
                    </div>
                    <div className="linha">
                      <Faixa label="Tamanho da letra" min={10} max={120} valor={camadaEdit.conteudo.tamanho} padrao={26} aoMudar={(v) => definirConteudo('tamanho', v)} sufixo=" px" />
                      <Faixa label="Velocidade" min={5} max={60} valor={camadaEdit.conteudo.velocidade} padrao={18} aoMudar={(v) => definirConteudo('velocidade', v)} sufixo=" s para atravessar" />
                      <Campo label="Direção">
                        <select value={camadaEdit.conteudo.direcao || 'esquerda'} onChange={(e) => definirConteudo('direcao', e.target.value)}>
                          <option value="esquerda">Para a esquerda</option>
                          <option value="direita">Para a direita</option>
                        </select>
                      </Campo>
                    </div>
                  </>
                )}

                {camadaEdit.tipo === 'clima' && (
                  <>
                    <div className="linha">
                      <Campo label="Buscar cidade">
                        <div className="cm-linha2">
                          <input value={buscaCidadeTxt} onChange={(e) => setBuscaCidadeTxt(e.target.value)} placeholder="Digite o nome da cidade" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); buscarCidades() } }} />
                          <button type="button" className="botao escuro" onClick={buscarCidades}>{buscandoCidade ? 'Buscando…' : '🔍 Buscar'}</button>
                        </div>
                      </Campo>
                    </div>
                    <div className="cm-linha2">
                      {CIDADES_RAPIDAS.map((cid) => (
                        <button key={cid.name} type="button" className="botao escuro" onClick={() => escolherCidade(cid)}>{cid.name}</button>
                      ))}
                    </div>
                    {buscaCidadeRes.length > 0 && (
                      <div className="cm-busca-res">
                        {buscaCidadeRes.map((cid, i) => (
                          <button key={i} type="button" onClick={() => escolherCidade(cid)}>
                            {cid.name}{cid.admin1 ? `, ${cid.admin1}` : ''} — {cid.country_code} ({cid.latitude.toFixed(2)}, {cid.longitude.toFixed(2)})
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="linha">
                      <Campo label="Cidade (aparece na tela)">
                        <input value={camadaEdit.conteudo.cidade || ''} onChange={(e) => definirConteudo('cidade', e.target.value)} />
                      </Campo>
                      <Campo label="Latitude">
                        <input value={camadaEdit.conteudo.lat || ''} onChange={(e) => definirConteudo('lat', e.target.value)} placeholder="-23.55" />
                      </Campo>
                      <Campo label="Longitude">
                        <input value={camadaEdit.conteudo.lon || ''} onChange={(e) => definirConteudo('lon', e.target.value)} placeholder="-46.63" />
                      </Campo>
                    </div>
                    <div className="linha">
                      <Faixa label="Dias de previsão" min={1} max={7} valor={camadaEdit.conteudo.dias} padrao={5} aoMudar={(v) => definirConteudo('dias', v)} sufixo=" dias (1 = só agora)" />
                      <Campo label="Cor do texto">
                        <input type="color" value={cor(camadaEdit.conteudo.cor, '#FFFFFF')} onChange={(e) => definirConteudo('cor', e.target.value)} />
                      </Campo>
                      <Campo label="Fonte">
                        <select value={camadaEdit.conteudo.fonte || 'Inter'} onChange={(e) => definirConteudo('fonte', e.target.value)}>
                          {FONTES.map((f) => <option key={f} value={f}>{f}</option>)}
                        </select>
                      </Campo>
                      <Faixa label="Tamanho base" min={16} max={110} valor={camadaEdit.conteudo.tamanho} padrao={30} aoMudar={(v) => definirConteudo('tamanho', v)} sufixo=" px" />
                    </div>
                    <Alternar ativo={camadaEdit.conteudo.mostrar_sensacao !== false} aoMudar={(v) => definirConteudo('mostrar_sensacao', v)} titulo="Mostrar a sensação térmica" descricao="Aparece embaixo da temperatura (Sensação 27°)." />
                    <Alternar ativo={camadaEdit.conteudo.mostrar_cidade !== false} aoMudar={(v) => definirConteudo('mostrar_cidade', v)} titulo="Mostrar o nome da cidade" />
                  </>
                )}

                {camadaEdit.tipo === 'relogio' && (
                  <>
                    <div className="linha">
                      <Campo label="Cor">
                        <input type="color" value={cor(camadaEdit.conteudo.cor, '#FFFFFF')} onChange={(e) => definirConteudo('cor', e.target.value)} />
                      </Campo>
                      <Campo label="Fonte">
                        <select value={camadaEdit.conteudo.fonte || 'Inter'} onChange={(e) => definirConteudo('fonte', e.target.value)}>
                          {FONTES.map((f) => <option key={f} value={f}>{f}</option>)}
                        </select>
                      </Campo>
                      <Faixa label="Tamanho da hora" min={16} max={220} valor={camadaEdit.conteudo.tamanho} padrao={44} aoMudar={(v) => definirConteudo('tamanho', v)} sufixo=" px" />
                      <Campo label="Alinhamento">
                        <select value={camadaEdit.conteudo.alinhamento || 'centro'} onChange={(e) => definirConteudo('alinhamento', e.target.value)}>
                          <option value="esquerda">Esquerda</option>
                          <option value="centro">Centro</option>
                          <option value="direita">Direita</option>
                        </select>
                      </Campo>
                    </div>
                    <Alternar ativo={camadaEdit.conteudo.formato24 !== false} aoMudar={(v) => definirConteudo('formato24', v)} titulo="Formato 24 horas" descricao="Desligue para mostrar de manhã/tarde (12 h)." />
                    <Alternar ativo={camadaEdit.conteudo.mostrar_data !== false} aoMudar={(v) => definirConteudo('mostrar_data', v)} titulo="Mostrar a data por extenso" />
                  </>
                )}

                {camadaEdit.tipo === 'qr' && (
                  <>
                    <div className="linha">
                      <Campo label="Para onde o código aponta">
                        <select value={camadaEdit.conteudo.tipo || 'whatsapp'} onChange={(e) => definirConteudo('tipo', e.target.value)}>
                          <option value="whatsapp">WhatsApp</option>
                          <option value="instagram">Instagram</option>
                          <option value="link">Outro link</option>
                        </select>
                      </Campo>
                      {camadaEdit.conteudo.tipo === 'whatsapp' && (
                        <>
                          <Campo label="Número do WhatsApp">
                            <input value={camadaEdit.conteudo.whatsapp || ''} onChange={(e) => definirConteudo('whatsapp', e.target.value)} placeholder="31 98251-7147" />
                          </Campo>
                          <Campo label="Mensagem pronta">
                            <input value={camadaEdit.conteudo.mensagem || ''} onChange={(e) => definirConteudo('mensagem', e.target.value)} placeholder="Olá! Vim pela TV" />
                          </Campo>
                        </>
                      )}
                      {camadaEdit.conteudo.tipo === 'instagram' && (
                        <Campo label="Endereço do Instagram">
                          <input value={camadaEdit.conteudo.instagram || ''} onChange={(e) => definirConteudo('instagram', e.target.value)} placeholder="https://instagram.com/…" />
                        </Campo>
                      )}
                      {camadaEdit.conteudo.tipo === 'link' && (
                        <Campo label="Endereço do link">
                          <input value={camadaEdit.conteudo.link || ''} onChange={(e) => definirConteudo('link', e.target.value)} placeholder="https://…" />
                        </Campo>
                      )}
                    </div>
                    <div className="linha">
                      <Campo label="Legenda embaixo do código">
                        <input value={camadaEdit.conteudo.label || ''} onChange={(e) => definirConteudo('label', e.target.value)} placeholder="Escaneie e fale com a gente" />
                      </Campo>
                      <Campo label="Cor do código">
                        <input type="color" value={cor(camadaEdit.conteudo.cor, '#0A1E3C')} onChange={(e) => definirConteudo('cor', e.target.value)} />
                      </Campo>
                      <Campo label="Fundo do código">
                        <input type="color" value={cor(camadaEdit.conteudo.fundo_qr, '#FFFFFF')} onChange={(e) => definirConteudo('fundo_qr', e.target.value)} />
                      </Campo>
                    </div>
                    <div className="linha">
                      <Faixa label="Tamanho da legenda" min={10} max={60} valor={camadaEdit.conteudo.tamanho_label} padrao={16} aoMudar={(v) => definirConteudo('tamanho_label', v)} sufixo=" px" />
                      <Campo label="Cor da legenda">
                        <input type="color" value={cor(camadaEdit.conteudo.cor_label, '#FFFFFF')} onChange={(e) => definirConteudo('cor_label', e.target.value)} />
                      </Campo>
                    </div>
                  </>
                )}

                {camadaEdit.tipo === 'site' && (
                  <>
                    <Campo label="Endereço do site">
                      <input value={camadaEdit.conteudo.url || ''} onChange={(e) => definirConteudo('url', e.target.value)} placeholder="https://…" />
                    </Campo>
                    <p>Alguns sites (Google, YouTube, bancos) não deixam ser abertos dentro de outra página — teste sempre. Funciona bem com painéis e dashboards próprios.</p>
                  </>
                )}

                <div className="cm-linha2">
                  <button type="button" className="botao" onClick={salvarCamada}>💾 Salvar camada</button>
                  <button type="button" className="botao escuro" onClick={() => setCamadaEdit(null)}>Cancelar</button>
                  {camadaEdit.id && <button type="button" className="botao escuro" onClick={() => apagarCamada(camadaEdit.id)}>🗑️ Apagar camada</button>}
                </div>
              </div>
            )}
          </Secao>
        </div>

        <div className="preview">
          <div className="preview-topo">
            <h3>Pré-visualização em tempo real</h3>
            <div className="seg" role="group" aria-label="Formato da prévia">
              <button type="button" className={!previaVert ? 'ativo' : ''} onClick={() => setPreviaVert(false)}>16:9</button>
              <button type="button" className={previaVert ? 'ativo' : ''} onClick={() => setPreviaVert(true)}>9:16</button>
            </div>
          </div>
          <div ref={refPrevia} className={`outdoor${previaVert ? ' vert' : ''}`}>
            <div
              className={`stage${previaVert ? ' vert' : ''}${temQR ? '' : ' sem-qr'}${mostrarPainel ? '' : ' sem-painel'}${classeQRPrevia}`}
              style={{ ...variaveisPrevia, transform: `scale(${escalaPrevia || 0.3})` }}
            >
              <img className="od-video" src={FOTO_PREVIA} alt="Espaço do vídeo" />
              <div className="od-topo"><span>{cfg.topo_texto || 'Texto do cabeçalho'}</span></div>

              {mostrarPainel && (
                <div className={`od-painel ${painelEstilo}`}>
                  <div>
                    {cfg.mostrar_titulo !== false && <div className="od-titulo">{videoExemplo?.titulo || cfg.propaganda_titulo || 'Título do vídeo'}</div>}
                    {!videoExemplo && cfg.propaganda_subtitulo && <div className="od-subtitulo">{cfg.propaganda_subtitulo}</div>}
                    {videoExemplo && (videoExemplo.preco_antigo || videoExemplo.preco_novo) && (
                      <div className="od-preco-row">
                        {videoExemplo.preco_antigo && <s className="od-antigo">{videoExemplo.preco_antigo}</s>}
                        {videoExemplo.preco_novo && <span className="od-preco">{videoExemplo.preco_novo}</span>}
                      </div>
                    )}
                    {videoExemplo?.pagamento && <span className="od-pag">{videoExemplo.pagamento}</span>}
                  </div>
                </div>
              )}

              {selosPrevia.length > 0 && (
                <div className="od-selos">{selosPrevia.map((s) => <span key={s} className="od-selo">{s}</span>)}</div>
              )}
              {temQR && (
                <div className="od-qr">
                  <span className="od-qr-img">
                    <img src={`https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=1&ecc=H&color=${soHex(cfg.qr_cor)}&bgcolor=${soHex(cfg.qr_fundo)}&data=${encodeURIComponent(linkQR)}`} alt="QR Code" />
                    <span className="od-qr-icone">{IconeDoQR(cfg.qr_tipo)}</span>
                  </span>
                  {cfg.qr_label && <small>{cfg.qr_label}</small>}
                </div>
              )}
              <div className="od-faixa">
                <div className="od-janela">
                  <div className="od-track"><span>{trechoLetreiro}</span><span>{trechoLetreiro}</span></div>
                </div>
              </div>
              {videoExemplo && <div className="od-progress"><i /></div>}
              {mostrarRodape && <div className="od-rodape"><span>{textoRodape}</span></div>}
              {ledPrevia && <PainelLED cfg={cfg} />}
            </div>
          </div>
          <p>Mudou aqui, já muda na prévia. Clicou em Salvar, aparece na TV em até 7 segundos. A prévia 9:16 mostra como fica em celular e totem vertical.</p>
        </div>
      </div>

      <div className="bottom-bar">
        {alterado && <span className="nao-salvo">● Alterações não salvas</span>}
        <button type="button" className="botao escuro" onClick={reverter}>Desfazer</button>
        <a className="botao escuro" href="/outdoor" target="_blank" rel="noopener">Abrir a TV</a>
        <button type="button" className="botao" onClick={salvar} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar Alterações'}</button>
      </div>
    </div>
  )
}
