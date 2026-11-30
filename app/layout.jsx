import PWAMeta from '../components/PWAMeta'

// Metadados estáticos: o <link rel="manifest"> sai no HTML de uma vez (não espera o
// JavaScript rodar), que é como o Chrome prefere para liberar a instalação do PWA.
// Se o seu projeto já tem um app/layout.jsx próprio, NÃO substitua por este:
// apenas acrescente <PWAMeta /> dentro do <body> e `manifest: '/manifest.webmanifest'`
// no metadata exportado.
export const metadata = {
  title: 'ConnectMedia – Tela de TV',
  description: 'Painel digital da ConnectMedia para TVs, totens e telas de loja.',
  manifest: '/manifest.webmanifest',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0A1E3C',
}

export default function Layout({ children }) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, background: '#000' }}>
        {children}
        <PWAMeta />
      </body>
    </html>
  )
}
