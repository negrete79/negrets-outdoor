-- =====================================================================
--  ConnectMedia – bucket de vídeos no Supabase Storage
--  Só é preciso para o upload de arquivos (MP4) pelo painel.
--  Links do YouTube e vídeos por link não dependem disto.
--  Rode UMA vez no SQL Editor. Pode rodar de novo.
-- =====================================================================

-- Bucket público: qualquer pessoa com o link assiste ao vídeo
insert into storage.buckets (id, name, public)
values ('videos', 'videos', true)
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
end $$;
