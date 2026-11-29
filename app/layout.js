export const metadata = {
  title: "Negret's Painel",
  manifest: '/manifest.webmanifest',
  themeColor: '#FFD700',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover',
  appleWebApp: { capable: true, title: "Negret's Painel", statusBarStyle: 'black-translucent' }
}
export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <head><link rel="manifest" href="/manifest.webmanifest" /><meta name="theme-color" content="#FFD700" /><link rel="apple-touch-icon" href="/icon-192.png" /></head>
      <body>{children}<script dangerouslySetInnerHTML={{ __html: `if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js')}` }} /></body>
    </html>
  )
}
