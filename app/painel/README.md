# NEGRET'S Outdoor TV

## Como subir na Vercel
1. Crie conta em supabase.com (grátis) > New Project
2. No Supabase, vá em SQL Editor > New Query, cole o SQL da tabela videos + comando e clique Run
3. Em Settings > API, copie Project URL e anon key
4. Crie conta em vercel.com > Add New > Project > Import do GitHub ou Upload dessa pasta
5. Em Vercel > Settings > Environment Variables, adicione:
   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_ANON_KEY
6. Deploy

## Links depois do deploy
- TV da loja: https://SEU-PROJETO.vercel.app/outdoor
  Abra no Google da TV, aperte F11 / tela cheia, deixe ligado
- Painel do dono: https://SEU-PROJETO.vercel.app/painel
  Login: admin / negrets123 (troque a senha em app/painel/page.js)

## Como funciona
O painel salva no Supabase. O outdoor busca a cada 10s. Por isso funciona de outra cidade, outro Wi-Fi.
