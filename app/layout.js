import './globals.css'

export const metadata = {
  title: "Negret's Painel",
  description: "Painel de controle da TV - Negret's Celulares",
  manifest: "/manifest.json",
  themeColor: "#FFD700",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Negret's",
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#FFD700" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Negret's" />
        <link rel="apple-touch-icon" href="https://cdn-icons-png.flaticon.com/512/5977/5977575.png" />
        <link rel="icon" href="https://cdn-icons-png.flaticon.com/512/5977/5977575.png" />
      </head>
      <body style={{ margin: 0, padding: 0, background: '#0f0f12' }}>
        {children}
      </body>
    </html>
  )
}
