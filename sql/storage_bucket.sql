-- =====================================================================
--  ConnectMedia – buckets no Supabase Storage
--  1) "videos": para o upload de arquivos de vídeo (MP4) pelo painel.
--     Links do YouTube e vídeos por link não dependem disto.
--  2) "imagens": para as imagens do painel de LED (slider de fotos).
--  Rode UMA vez no SQL Editor. Pode rodar de novo.
-- =====================================================================

-- Bucket público: qualquer pessoa com o link assiste ao vídeo
insert into storage.buckets (id, name, public)
values ('videos', 'videos', true)
on conflict (id) do nothing;

-- Bucket público das imagens do painel de LED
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
