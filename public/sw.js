/*
 * Service worker do ConnectMedia.
 *
 * Ele guarda o "casque" do site (páginas, scripts e ícones) para o app abrir mesmo
 * sem internet. Chamadas para fora do site (Supabase, YouTube, QR Code, imagens)
 * NUNCA são interceptadas: passam direto para a rede.
 *
 * Só mexa em VERSAO quando quiser forçar a atualização do cache em todas as TVs.
 */
const VERSAO = 'connectmedia-v1'
const CACHE_PAGINAS = `${VERSAO}-paginas`
const CACHE_ESTATICO = `${VERSAO}-estatico`

const CASQUE = ['/', '/admin', '/outdoor', '/manifest.webmanifest']

self.addEventListener('install', (event) => {
  const preparar = async () => {
    const cache = await caches.open(CACHE_PAGINAS)
    // Um item que falhar não pode impedir a instalação dos demais.
    await Promise.all(CASQUE.map((url) => cache.add(url).catch(() => null)))
    await self.skipWaiting()
  }
  event.waitUntil(preparar())
})

self.addEventListener('activate', (event) => {
  const limpar = async () => {
    const chaves = await caches.keys()
    await Promise.all(chaves.filter((k) => !k.startsWith(VERSAO)).map((k) => caches.delete(k)))
    await self.clients.claim()
  }
  event.waitUntil(limpar())
})

const mesmoSite = (url) => url.origin === self.location.origin
const ehEstatico = (url) =>
  url.pathname.startsWith('/_next/static/') ||
  url.pathname.startsWith('/icons/') ||
  url.pathname.endsWith('.webmanifest') ||
  url.pathname.endsWith('.woff2')

// Página aberta: tenta a rede primeiro; sem rede, devolve a última versão guardada.
async function redeDepoisCache(req) {
  const cache = await caches.open(CACHE_PAGINAS)
  try {
    const resposta = await fetch(req)
    if (resposta && resposta.ok) await cache.put(req, resposta.clone())
    return resposta
  } catch (erro) {
    const guardada = await cache.match(req)
    if (guardada) return guardada
    throw erro
  }
}

// Script/imagem/ícone: entrega o cache na hora e atualiza em segundo plano.
async function cacheDepoisRede(req) {
  const cache = await caches.open(CACHE_ESTATICO)
  const guardada = await cache.match(req)
  const rede = fetch(req)
    .then((resposta) => {
      if (resposta && resposta.ok) cache.put(req, resposta.clone())
      return resposta
    })
    .catch(() => null)
  return guardada || (await rede) || Response.error()
}

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)
  if (!mesmoSite(url)) return // Supabase, YouTube, QR Code, imagens externas
  if (url.pathname.startsWith('/api/')) return // rotas de API sempre na rede

  if (req.mode === 'navigate') {
    event.respondWith(redeDepoisCache(req))
    return
  }
  if (ehEstatico(url)) {
    event.respondWith(cacheDepoisRede(req))
  }
})
