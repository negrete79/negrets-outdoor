'use client'

export default function Home() {
  return (
    <div style={{
      minHeight: '100vh',
      background: '#000',
      color: '#fff',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      textAlign: 'center',
      fontFamily: 'Arial, sans-serif'
    }}>
      <h1 style={{ color: '#FFD700', fontSize: '52px', fontWeight: 900, margin: 0, lineHeight: 1 }}>
        NEGRET'S
      </h1>
      <p style={{ marginTop: '40px', fontSize: '18px' }}>Escolha onde entrar:</p>

      {/* BOTÃO 1 - OUTDOOR - funciona com <a> normal */}
      <a
        href="/outdoor"
        style={{
          display: 'block',
          width: '100%',
          maxWidth: '360px',
          background: '#FFD700',
          color: '#000',
          fontWeight: 900,
          fontSize: '18px',
          padding: '18px 10px',
          borderRadius: '14px',
          textDecoration: 'none',
          marginTop: '20px'
        }}
      >
        📺 ABRIR OUTDOOR - TV DA LOJA
      </a>

      {/* BOTÃO 2 - PAINEL - CORRIGIDO: usa window.location pra forçar ir */}
      <button
        onClick={() => { window.location.href = '/painel' }}
        style={{
          width: '100%',
          maxWidth: '360px',
          background: '#fff',
          color: '#000',
          fontWeight: 900,
          fontSize: '18px',
          padding: '18px 10px',
          borderRadius: '14px',
          border: 'none',
          cursor: 'pointer',
          marginTop: '16px'
        }}
      >
        ⚙️ ABRIR PAINEL - DONO
      </button>

      <p style={{ marginTop: '30px', fontSize: '12px', color: '#888' }}>
        Se o botão não abrir, digite direto: /painel
      </p>
    </div>
  )
}
