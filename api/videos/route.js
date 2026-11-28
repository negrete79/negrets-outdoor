import { getDb } from '../../../lib/db'
export async function GET(){
  const sql = getDb()
  const videos = await sql`SELECT * FROM videos WHERE ativo = true ORDER BY ordem ASC`
  return Response.json(videos)
}
export async function POST(req){
  const sql = getDb()
  const body = await req.json()
  await sql`INSERT INTO videos (titulo, preco_antigo, preco_novo, video_url, loja, ativo, ordem) VALUES (${body.titulo}, ${body.preco_antigo}, ${body.preco_novo}, ${body.video_url}, ${body.loja}, true, ${body.ordem})`
  return Response.json({ok:true})
}
