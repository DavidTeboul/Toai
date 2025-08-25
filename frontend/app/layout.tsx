import type { Metadata } from 'next'
import './globals.css'
import { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'v0 App',
  description: 'Created with v0',
  generator: 'v0.dev',
  manifest: '/manifest.webmanifest',
  themeColor: '#3f51b5',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" href="/favicon-32x32.png" />
        <meta name="theme-color" content="#3f51b5" />
      </head>
      <body>
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                navigator.serviceWorker.register('/service-worker.js')
                  .then(reg => console.log('[SW] registered', reg))
                  .catch(err => console.error('[SW] failed', err));
              }
            `,
          }}
        />
      </body>
    </html>
  )
}
