-- =====================================================================
--  ConnectMedia – COMANDO COMPLETO DO SUPABASE
--  Cria de uma vez tudo o que o painel e a TV precisam, seja num
--  projeto novo (do zero) ou por cima de um projeto que já rodava:
--
--    1. Tabelas "config" e "videos"
--    2. Todas as colunas da configuração (incluindo o canto do QR Code)
--    3. Todas as colunas dos vídeos
--    4. A linha 1 da configuração (a TV e o painel leem essa linha)
--    5. Acesso do painel e da TV (RLS: ler, salvar, inserir, apagar)
--    6. Buckets do Storage "videos" (MP4) e "imagens" (painel de LED)
--       com as regras de leitura pública e de upload
--
--  Como usar: Supabase → SQL Editor → New query → cole tudo → Run.
--  Pode rodar de novo sem medo: nada é recriado nem apagado se já
--  existir, e os seus dados atuais continuam lá.
-- =====================================================================

-- ---------- 1. TABELAS ----------
-- A configuração é uma única linha (id = 1); os vídeos têm numeração automática.
create table if not exists public.config (
  id integer primary key
);

create table if not exists public.videos (
  id bigint generated always as identity primary key
);

-- ---------- 2. COLUNAS DA CONFIGURAÇÃO (padrões iguais aos do painel) ----------

-- barra lateral
alter table public.config add column if not exists mostrar_painel_esquerdo boolean default true;
alter table public.config add column if not exists mostrar_titulo boolean default true;
alter table public.config add column if not exists painel_estilo text default 'gradiente'; -- solido | gradiente | vidro

-- letreiro
alter table public.config add column if not exists direcao_letreiro text default 'esquerda'; -- esquerda | direita
alter table public.config add column if not exists velocidade_letreiro integer default 18;
alter table public.config add column if not exists ticker_texto text default '';
alter table public.config add column if not exists cor_letreiro_fundo text default '#FFC98A';
alter table public.config add column if not exists cor_letreiro_texto text default '#0A1E3C';

-- QR Code
alter table public.config add column if not exists mostrar_qr boolean default true;
alter table public.config add column if not exists qr_tipo text default 'whatsapp'; -- whatsapp | instagram | link
alter table public.config add column if not exists qr_link text default '';
alter table public.config add column if not exists qr_label text default '';
alter table public.config add column if not exists qr_posicao text default 'inferior_esquerdo'; -- canto da tela: inferior_esquerdo | inferior_direito | superior_esquerdo | superior_direito
alter table public.config add column if not exists qr_cor text default '#0A1E3C';
alter table public.config add column if not exists qr_fundo text default '#FFFFFF';
alter table public.config add column if not exists qr_tamanho integer default 130;
alter table public.config add column if not exists whatsapp_loja text default '';
alter table public.config add column if not exists whatsapp_mensagem text default '';
alter table public.config add column if not exists instagram_url text default '';
alter table public.config add column if not exists instagram_nome text default '';

-- barra do rodapé
alter table public.config add column if not exists mostrar_rodape boolean default true;
alter table public.config add column if not exists rodape_texto text default '';
alter table public.config add column if not exists rodape_altura integer default 38;
alter table public.config add column if not exists tamanho_rodape integer default 14;
alter table public.config add column if not exists cor_rodape_fundo text default '#0A1E3C';
alter table public.config add column if not exists cor_rodape_texto text default '#FFFFFF';
alter table public.config add column if not exists mostrar_icones boolean default true;

-- cabeçalho, textos e fontes
alter table public.config add column if not exists topo_texto text default '';
alter table public.config add column if not exists propaganda_titulo text default '';
alter table public.config add column if not exists propaganda_subtitulo text default '';
alter table public.config add column if not exists propaganda_letreiro text default '';
alter table public.config add column if not exists propaganda_imagem_url text default '';
alter table public.config add column if not exists usar_propaganda boolean default false;
alter table public.config add column if not exists slider_imagens jsonb default '[]'::jsonb;
alter table public.config add column if not exists slider_intervalo integer default 4;
alter table public.config add column if not exists fonte_topo text default 'Anton';
alter table public.config add column if not exists fonte_titulo text default 'Anton';
alter table public.config add column if not exists fonte_letreiro text default 'Inter';
alter table public.config add column if not exists fonte_preco text default 'Anton';
alter table public.config add column if not exists tamanho_topo integer default 28;
alter table public.config add column if not exists tamanho_titulo integer default 68;
alter table public.config add column if not exists tamanho_letreiro integer default 20;
alter table public.config add column if not exists tamanho_preco integer default 84;

-- cores
alter table public.config add column if not exists cor_painel_esquerdo text default '#0A1E3C';
alter table public.config add column if not exists cor_titulo text default '#FFC98A';
alter table public.config add column if not exists cor_preco text default '#FFC98A';
alter table public.config add column if not exists cor_preco_antigo text default '#FFFFFF';
alter table public.config add column if not exists cor_topo_fundo text default '#FFC98A';
alter table public.config add column if not exists cor_topo_texto text default '#0A1E3C';
alter table public.config add column if not exists cor_faixa_oferta_fundo text default '#FFC98A';
alter table public.config add column if not exists cor_faixa_oferta_texto text default '#0A1E3C';
alter table public.config add column if not exists cor_barra_progresso text default '#FFC98A';

-- painel de LED (letreiro em tela cheia quando não há vídeo)
-- "videos_ativo" falso desliga os vídeos da TV; "letreiro_led_ativo" ligado faz a TV
-- inteira virar um letreiro de LED nesse momento.
alter table public.config add column if not exists videos_ativo boolean default true;
alter table public.config add column if not exists letreiro_led_ativo boolean default false;
alter table public.config add column if not exists letreiro_led_texto text default 'AUMENTE SUAS VENDAS';
alter table public.config add column if not exists letreiro_led_texto2 text default '';
alter table public.config add column if not exists letreiro_led_modelo text default 'pontos';            -- pontos | neon | classico | contorno | bloco
alter table public.config add column if not exists letreiro_led_animacao text default 'rolar_esquerda'; -- rolar_esquerda | rolar_direita | piscar | estatico
alter table public.config add column if not exists letreiro_led_piscar boolean default false;           -- pisca junto com o rolar/parado
alter table public.config add column if not exists letreiro_led_velocidade integer default 10;          -- segundos para atravessar a tela
alter table public.config add column if not exists letreiro_led_cor_fundo text default '#04071C';
alter table public.config add column if not exists letreiro_led_cor_texto text default '#FFFFFF';
alter table public.config add column if not exists letreiro_led_cor_acento text default '#2A46FF';      -- brilho, borda de pontos e sombra
alter table public.config add column if not exists letreiro_led_tamanho integer default 90;             -- px da letra principal

-- painel de LED v2: formatos com imagem, rotação e fonte
-- layout: tela_cheia | ponto_onibus (imagens em cima, letreiro embaixo)
--         | faixa (imagens na tela toda, letreiro na faixa de baixo)
--         | sobre_imagem (letreiro por cima da imagem)
alter table public.config add column if not exists letreiro_led_layout text default 'tela_cheia';
-- rotação do outdoor: auto (segue a TV) | horizontal | vertical (totem em pé, gira 90°)
alter table public.config add column if not exists letreiro_led_orientacao text default 'auto';
alter table public.config add column if not exists letreiro_led_fonte text default 'Anton';
alter table public.config add column if not exists letreiro_led_gradiente boolean default false;
alter table public.config add column if not exists letreiro_led_cor_fundo2 text default '#0B1034';      -- segunda cor do gradiente
-- imagens que passam no painel (slider) e como elas aparecem
alter table public.config add column if not exists letreiro_led_imagens jsonb default '[]'::jsonb;
alter table public.config add column if not exists letreiro_led_imagem_intervalo integer default 6;     -- segundos por imagem
alter table public.config add column if not exists letreiro_led_imagem_ajuste text default 'cobrir';    -- cobrir | conter

-- ---------- 3. COLUNAS DOS VÍDEOS ----------
alter table public.videos add column if not exists titulo text default '';
alter table public.videos add column if not exists video_url text default '';
alter table public.videos add column if not exists youtube_url text default '';
alter table public.videos add column if not exists youtube_id text default '';
alter table public.videos add column if not exists preco_antigo text default '';
alter table public.videos add column if not exists preco_novo text default '';
alter table public.videos add column if not exists pagamento text default ''; -- ex.: 10x sem juros
alter table public.videos add column if not exists selo text default '';      -- ex.: NOVO, ÚLTIMAS UNIDADES
alter table public.videos add column if not exists whatsapp text default '';  -- WhatsApp só deste anúncio
alter table public.videos add column if not exists ativo boolean default true;
alter table public.videos add column if not exists ordem integer default 0;

-- ---------- 4. LINHA 1 DA CONFIGURAÇÃO ----------
-- A TV e o painel leem e salvam sempre a linha id = 1.
insert into public.config (id) values (1) on conflict (id) do nothing;

-- ---------- 5. ACESSO DO PAINEL E DA TV (RLS) ----------
-- O painel não tem login: quem tem o endereço do site lê a configuração e os
-- vídeos, e o painel salva, insere e apaga. Igual ao comportamento dos buckets.
alter table public.config enable row level security;
alter table public.videos enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'config' and policyname = 'config - leitura publica'
  ) then
    create policy "config - leitura publica" on public.config
      for select using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'config' and policyname = 'config - salvar'
  ) then
    create policy "config - salvar" on public.config
      for update using (true) with check (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'videos' and policyname = 'videos - leitura publica'
  ) then
    create policy "videos - leitura publica" on public.videos
      for select using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'videos' and policyname = 'videos - inserir'
  ) then
    create policy "videos - inserir" on public.videos
      for insert with check (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'videos' and policyname = 'videos - editar'
  ) then
    create policy "videos - editar" on public.videos
      for update using (true) with check (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'videos' and policyname = 'videos - apagar'
  ) then
    create policy "videos - apagar" on public.videos
      for delete using (true);
  end if;
end $$;

-- ---------- 6. STORAGE: BUCKETS E REGRAS DE UPLOAD ----------
-- Bucket público: qualquer pessoa com o link assiste ao vídeo.
insert into storage.buckets (id, name, public)
values ('videos', 'videos', true)
on conflict (id) do nothing;

-- Bucket público das imagens do painel de LED.
insert into storage.buckets (id, name, public)
values ('imagens', 'imagens', true)
on conflict (id) do nothing;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'videos - leitura publica'
  ) then
    create policy "videos - leitura publica" on storage.objects
      for select using (bucket_id = 'videos');
  end if;

  -- IMPORTANTE: o painel de administração ainda não tem login, então este upload
  -- fica liberado para quem tiver a chave pública (anon) do projeto.
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'videos - upload'
  ) then
    create policy "videos - upload" on storage.objects
      for insert with check (bucket_id = 'videos');
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'imagens - leitura publica'
  ) then
    create policy "imagens - leitura publica" on storage.objects
      for select using (bucket_id = 'imagens');
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'imagens - upload'
  ) then
    create policy "imagens - upload" on storage.objects
      for insert with check (bucket_id = 'imagens');
  end if;
end $$;
