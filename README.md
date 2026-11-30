# ConnectMedia – telas de TV e painel de personalização (versão moderna, PWA)

Este pacote substitui os dois arquivos que você mandou (`app/admin/page.jsx` e `app/outdoor/page.jsx`)
por versões refeitas, e acrescenta o que faltava para o site funcionar como aplicativo instalável (PWA).
Não é um projeto Next.js novo: é para **copiar por cima** do seu projeto atual, mantendo as pastas.

---

## 1. O que mudou

| Pedido | O que foi feito |
| --- | --- |
| **Melhorias e modernização** | Duas telas refeitas: painel admin com menu lateral de atalhos, prévia em tempo real fiel à TV, aviso de "alterações não salvas", confirmação antes de sair, ordem dos vídeos com ↑/↓, pausar/retomar cada vídeo e envio de arquivo MP4 arrastando. |
| **Paletas de cores profissionais** | 10 paletas prontas, com nome e cores combinadas (barra lateral, cabeçalho, letreiro, rodapé e QR Code). Um clique aplica tudo na prévia; "Salvar" manda para a TV. Nenhuma paleta repetida, todas com contraste mínimo de 6,5:1. |
| **Paleta personalizada** | "Salvar as cores atuais como paleta" guarda a sua combinação no navegador (localStorage) e ela passa a aparecer junto das outras, com botão de apagar. |
| **Editar barra do rodapé** | Seção 5: mostrar/ocultar, texto, altura da barra (28–80 px), tamanho da letra (10–30 px), cor do fundo e da letra, com uma prévia do texto no tamanho real. |
| **Editar QR Code** | Seção 4: para onde aponta (WhatsApp da loja, Instagram ou outro link), tamanho (80–220 px), cor do código, cor do fundo e legenda embaixo. Avisa se o contraste ficou baixo demais para a câmera ler. |
| **PWA instalável** | `manifest.webmanifest`, service worker, ícones e botão "Instalar app" (com passo a passo no iPhone/iPad). Na TV instalada o site abre em janela própria, sem barra de endereço (em tela cheia nos navegadores que aceitam), e as páginas ficam guardadas para o app abrir mesmo sem internet. |
| **Responsivo** | A TV se adapta a TV 16:9, totem vertical (9:16), celular em pé e celular deitado. O painel admin tem menu em gaveta no celular, prévia logo abaixo do título e campos em coluna única. |

Outras correções que apareceram nos testes: a faixa do cabeçalho estava sendo coberta pela barra lateral
(a primeira letra do nome da loja sumia); o texto do letreiro passava por trás do QR Code; e no celular os
botões de ação dos vídeos saíam pela lateral.

---

## 2. Arquivos do pacote

```
connectmedia-pwa/
├─ app/
│  ├─ admin/page.jsx          painel de personalização (substitui o seu)
│  └─ outdoor/page.jsx        tela da TV (substitui a sua)
├─ components/
│  ├─ InstallButton.jsx       botão "Instalar app" (usado pelas duas páginas)
│  └─ PWAMeta.jsx             coloca o manifest no <head> e registra o service worker
├─ lib/pwa.js                 hook useInstallPrompt (controla a instalação)
├─ public/
│  ├─ manifest.webmanifest    dados do aplicativo (nome, ícones, tela inicial)
│  ├─ sw.js                   service worker (funciona offline)
│  └─ icons/                  ícones 192, 512, maskable e apple-touch-icon
├─ sql/
│  ├─ migracao_config.sql     cria as colunas novas no Supabase (obrigatório)
│  └─ storage_bucket.sql      bucket "videos" para envio de MP4 (só se usar upload)
└─ README.md
```

Os dois `page.jsx` continuam usando `import { supabase } from '../../lib/supabase'`, como no seu projeto.
O arquivo `lib/supabase` **não** está neste pacote: é o seu, com a URL e a chave do projeto.

---

## 3. Instalação

### 3.1 Copiar os arquivos

1. Antes de tudo, guarde uma cópia dos seus `app/admin/page.jsx` e `app/outdoor/page.jsx` atuais.
2. Copie as pastas `app/`, `components/`, `lib/` e `public/` para a raiz do seu projeto Next.js (onde ficam
   `package.json` e a pasta `app/`). Os outros arquivos do projeto não são apagados; só os dois `page.jsx`
   são substituídos. Se o Windows perguntar se quer substituir, confirme.
3. Confira se `lib/pwa.js` ficou em `lib/pwa.js` e os ícones em `public/icons/`.
4. As duas páginas já incluem `<PWAMeta />`, então o PWA funciona sem mexer em `app/layout.jsx`.
   Se quiser o PWA também em outras páginas do site, acrescente `<PWAMeta />` uma vez em `app/layout.jsx`
   (o componente não duplica as tags).

### 3.2 Banco de dados (Supabase) — obrigatório

Sem esta etapa o painel abre, mas o "Salvar" reclama que a coluna não existe.

1. Abra o projeto no Supabase → **SQL Editor** → **New query**.
2. Abra `sql/migracao_config.sql`, copie tudo e cole no editor → **Run**.
3. Se for enviar arquivos de vídeo (MP4) pelo painel, faça o mesmo com `sql/storage_bucket.sql`.
4. Recarregue o painel (`/admin`) no navegador: ele só passa a enviar os campos novos depois de ler as
   colunas novas do banco.

Os dois arquivos podem ser rodados de novo sem problema: cada linha só cria a coluna (ou a política)
se ela ainda não existir. Nada é apagado.

Se o painel for aberto antes da migração, ele continua funcionando com os campos antigos e mostra os campos
novos assim que a coluna existir no banco.

### 3.3 Tornar o app instalável (PWA)

**Precisa de HTTPS** (ou `localhost` durante o desenvolvimento). O Chrome só registra o service worker em
contexto seguro; sem HTTPS o site funciona, mas sem o modo offline e sem o botão de instalar.

No Chrome, o app aparece como instalável quando o manifesto tem nome, ícones, endereço inicial e modo de
exibição (é o que este pacote já tem). A instalação pelo botão da página e a busca por atualizações também
dependem do service worker incluído aqui (fonte: Chrome for Developers,
<https://developer.chrome.com/blog/update-install-criteria>).

| Onde | Como instalar |
| --- | --- |
| **Android (Chrome)** | Abra o site → menu ⋮ → **Instalar app** / **Adicionar à tela inicial**, ou toque no botão verde **Instalar app** que aparece na tela. |
| **Windows / Mac (Chrome ou Edge)** | Abra o site → ícone de instalação na barra de endereço → **Instalar**. O app abre em janela própria, sem abas. |
| **iPhone / iPad (Safari)** | Toque no botão **Instalar app** e siga o passo a passo: **Compartilhar** → **Adicionar à Tela de Início** → **Adicionar**. |
| **TV / monitor da loja** | Num computador ou mini PC ligado à TV: instale pelo Chrome/Edge e abra o ícone do app (ele abre em tela cheia). Em Smart TVs a instalação de PWA depende do navegador da TV; se não aparecer a opção, abra `https://seusite/outdoor` no navegador da TV e deixe em tela cheia. |

Depois de instalado, o botão "Instalar app" desaparece sozinho. Na TV (horizontal, 16:9) ele fica no
canto inferior direito e pode ser fechado com o ✕; na tela em pé (celular, totem 9:16) fica no canto
superior direito.

**Atualizações:** o service worker guarda as páginas para o app abrir sem internet. A cada abertura a TV
busca a página na rede primeiro, então uma versão nova do site aparece assim que for publicada; os arquivos
estáticos (scripts, ícones) chegam na abertura seguinte. Para forçar a atualização em todas as TVs,
mude a constante `VERSAO` no início de `public/sw.js` (por exemplo, de `connectmedia-v1` para `connectmedia-v2`).

**O que depende de internet:** as páginas do site abrem sem conexão, mas o conteúdo vem da rede — a
configuração e os vídeos do Supabase, o vídeo do YouTube, as letras (Google Fonts) e a imagem do QR Code
(gerada pelo serviço `api.qrserver.com`). Se a TV perder a conexão, continua mostrando o que já estava na
tela; se for aberta sem internet, mostra os textos padrão que estão dentro do código (nome da loja,
letreiro e propaganda), sem vídeos e sem o QR Code.

---

## 4. Painel admin (`/admin`)

As seções, na ordem da página (o menu lateral pula direto para cada uma):

1. **Vídeos da TV** – link do YouTube (com capa), título e preços; vídeo por link (MP4); área para arrastar
   um arquivo de vídeo; lista dos vídeos com título, link, preços, condição de pagamento, selos e WhatsApp.
   Cada vídeo tem **Salvar**, **Na TV / Pausado**, **Subir**, **Descer** e **Apagar**.
2. **Barra lateral** – ligar/desligar a faixa esquerda da TV, mostrar ou não o título, estilo
   (**Sólida**, **Gradiente** ou **Vidro** — vidro deixa o vídeo aparecendo por trás, desfocado), cor, cores
   do título e dos preços e fontes.
3. **Letreiro** – texto, velocidade (de 5 = rápida a 40 = lenta), **direção** (anda para a esquerda ou para
   a direita), cor da letra e do fundo, fonte e uma prévia do texto com as cores escolhidas. O tamanho da
   letra fica na seção 8.
4. **QR Code** – destino (WhatsApp da loja / Instagram / outro link), mensagem pronta do WhatsApp, texto
   embaixo do código, tamanho, cor do código e do fundo. O aviso de contraste aparece quando a diferença
   entre as duas cores fica abaixo de 4,5:1.
5. **Barra do rodapé** – mostrar/ocultar, texto, altura, tamanho da letra, cores e prévia no tamanho real.
   Se o texto ficar vazio, aparece "Siga-nos: @instagram | Acesse nosso site!".
6. **Ícones e redes sociais** – mostrar/ocultar os ícones de WhatsApp e Instagram, número e @ do Instagram,
   link do perfil.
7. **Paletas de cores** – as 10 paletas prontas + as suas salvas + cada cor da TV em um seletor com atalhos.
8. **Textos e tamanhos** – texto do cabeçalho, textos da propaganda (quando não há vídeo) e tamanhos das letras.

A **prévia** à direita (16:9 ou 9:16) é a TV montada no tamanho real e reduzida: o que aparece nela é o que
aparece na TV. Mudou um campo, a prévia muda na hora; o que está na TV só muda depois de **Salvar Alterações**
(a TV consulta o banco a cada 7 segundos). A barra fixa embaixo mostra "● Alterações não salvas" quando algo
ainda não foi gravado, e a página pede confirmação antes de fechar com mudanças pendentes.

**Paletas prontas:** Marinho & Pêssego, Preto & Dourado, Grafite & Ciano, Vermelho & Branco, Verde & Creme,
Vinho & Rosa, Roxo & Lilás, Marinho & Laranja, Petróleo & Areia, Cinza & Branco.

---

## 5. Campos novos no banco

Todos criados por `sql/migracao_config.sql`. A tabela `config` guarda uma única linha (`id = 1`), como antes.

| Grupo | Colunas |
| --- | --- |
| Barra lateral | `mostrar_painel_esquerdo` (true), `mostrar_titulo` (true), `painel_estilo` ('gradiente': solido, gradiente ou vidro) |
| Letreiro | `direcao_letreiro` ('esquerda'), `velocidade_letreiro` (18), `ticker_texto`, `cor_letreiro_fundo`, `cor_letreiro_texto`, `tamanho_letreiro` (20), `fonte_letreiro` |
| QR Code | `mostrar_qr` (true), `qr_tipo` ('whatsapp', 'instagram' ou 'link'), `qr_link`, `qr_label`, `qr_cor`, `qr_fundo`, `qr_tamanho` (130), `whatsapp_loja`, `whatsapp_mensagem`, `instagram_url`, `instagram_nome` |
| Rodapé | `mostrar_rodape` (true), `rodape_texto`, `rodape_altura` (38), `tamanho_rodape` (14), `cor_rodape_fundo`, `cor_rodape_texto` |
| Ícones | `mostrar_icones` (true) |
| Cabeçalho e textos | `topo_texto`, `propaganda_titulo`, `propaganda_subtitulo`, `propaganda_letreiro`, `propaganda_imagem_url`, `usar_propaganda` (false), `slider_imagens`, `slider_intervalo` (4), `fonte_topo`, `fonte_titulo`, `fonte_letreiro`, `fonte_preco`, `tamanho_topo` (28), `tamanho_titulo` (68), `tamanho_preco` (84) |
| Cores | `cor_painel_esquerdo`, `cor_titulo`, `cor_preco`, `cor_preco_antigo`, `cor_topo_fundo`, `cor_topo_texto`, `cor_barra_progresso`, `cor_faixa_oferta_fundo` e `cor_faixa_oferta_texto` (nomes antigos das cores do letreiro, mantidos como reserva) |
| Tabela `videos` | `titulo`, `video_url`, `youtube_url`, `youtube_id`, `preco_antigo`, `preco_novo`, `pagamento`, `selo`, `whatsapp`, `ativo`, `ordem` |

Ao salvar, o painel manda só as colunas que o banco já tem, mais as desta migração. Se alguma coluna da
migração ainda não tiver sido criada, o painel avisa qual é e manda rodar o `sql/migracao_config.sql`.

---

## 6. Mudanças de comportamento na TV

- **Título do cabeçalho** agora fica acima da barra lateral (antes a barra cobria o começo do nome).
- **Letreiro** tem cor de fundo e de letra próprias (`cor_letreiro_fundo`, `cor_letreiro_texto`), não
  dependem mais da cor do cabeçalho. O texto começa depois do QR Code, em vez de passar por trás dele.
- **Direção do letreiro** pode ser para a esquerda ou para a direita.
- **Barra lateral** pode ser desligada (o vídeo ocupa a tela inteira) e ganhou o estilo "Vidro".
- **QR Code** aceita três destinos, cores, tamanho e legenda. Os ícones de WhatsApp e Instagram podem ser
  ocultados.
- **Rodapé** é editável em texto, altura, letra e cores, e pode ser ocultado.
- **Tela em pé** (celular, totem 9:16): tudo passa para coluna — cabeçalho, vídeo em 16:9, barra lateral
  com QR Code à direita, letreiro e rodapé.
- **Celular deitado** (altura até 520 px): letras, QR Code e barra lateral diminuem para caber.
- A barrinha de progresso do vídeo só aparece enquanto um vídeo está tocando. Ao acabar, a TV passa para
  o próximo da lista; um vídeo que não carrega mostra a capa por 2,5 s e é pulado.
- Se o navegador bloquear o vídeo automático (MP4), aparece o botão **CLIQUE PARA DAR PLAY**. Um toque em
  qualquer lugar da TV também pede tela cheia.
- **Atenção, dados fixos no código:** enquanto o banco não responde, a TV usa os textos e o telefone que
  estão em `app/outdoor/page.jsx` (loja "NEGRET'S ASSISTÊNCIA CELL", WhatsApp 31982517147, Instagram
  `@negrets.celulares`). O QR Code também cai nesse número se o campo "WhatsApp da loja" ficar vazio.
  Se este pacote for usado em outra loja, troque esses valores.

---

## 7. Segurança (importante)

- O painel `/admin` **não tem login**: qualquer pessoa com o endereço consegue alterar as telas. O nome
  mostrado no topo do painel continua fixo no código (`Carlos Mendes`, em `app/admin/page.jsx`), como antes.
  Para proteger, limite o acesso à rota `/admin` (middleware do Next.js, Supabase Auth ou bloqueio por IP).
- O bucket `videos` é público (quem tiver o link assiste) e o envio está liberado para quem tiver a chave
  pública do projeto, porque o painel não tem login. Se proteger o painel, troque a política
  "videos - upload" por uma com `authenticated`.

---

## 8. Como foi verificado

- Sintaxe e lint (ESLint com o plugin do React: `no-undef`, variáveis não usadas em JSX): 0 erros nos 6 arquivos.
- As duas páginas foram empacotadas de verdade com React e renderizadas em navegador headless, com um
  cliente Supabase simulado, sem rolagem horizontal, sem texto coberto e sem erros de JavaScript:
  - TV: 1280×720 (padrão, com a barra no estilo "Vidro" e com a barra desligada), 720×1280, 390×844 e 740×360.
  - Painel: 1366×768, 1024×700, 1024×600, 820×1180 e 390×844.
- Interações testadas no painel: aplicar paleta, salvar, desfazer, prévia 9:16, desligar o rodapé, abrir e
  fechar o menu do celular.
- Contraste das 10 paletas e dos QR Codes calculado pela fórmula WCAG: o menor valor foi 6,5:1 nas letras
  das paletas e 7,2:1 nos QR Codes.
- Ícones PWA gerados e conferidos (192, 512, maskable e apple-touch).

**Não foi testado aqui** (não há Supabase nem deploy neste ambiente): o `next build` no seu projeto,
o save real no banco, o upload de arquivo para o Storage, a instalação em dispositivos reais e o vídeo do
YouTube ao vivo. Se algo não funcionar no seu ambiente, a mensagem de erro aparece no topo do painel.
