export const metadata = {
  title: "Negret's Painel",
  description: 'Painel da TV da loja Negret\'s',
  manifest: '/manifest.json',
  themeColor: '#FFD700',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: "Negret's" },
}
export const viewport = { themeColor: '#FFD700', width: 'device-width', initialScale: 1, maximumScale: 1 }
export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="apple-touch-icon" href="/icon-512.png" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body style={{margin:0}}>{children}</body>
    </html>
  )
}
