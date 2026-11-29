import Link from 'next/link'
export default function Home(){
  return (
    <div style={{minHeight:'100vh', background:'#000', color:'#fff', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:20, fontFamily:'Arial'}}>
      <h1 style={{color:'#FFD700', fontSize:48}}>NEGRET'S</h1>
      <p>Escolha onde entrar:</p>
      <Link href="/outdoor" style={{background:'#FFD700', color:'#000', padding:'14px 30px', borderRadius:10, fontWeight:'bold', textDecoration:'none'}}>📺 ABRIR OUTDOOR - TV DA LOJA</Link>
      <Link href="/painel" style={{background:'#fff', color:'#000', padding:'14px 30px', borderRadius:10, fontWeight:'bold', textDecoration:'none'}}>⚙️ ABRIR PAINEL - DONO</Link>
    </div>
  )
}
