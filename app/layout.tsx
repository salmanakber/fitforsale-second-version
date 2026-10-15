import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'Fit4sale',
  description: 'Built by Salman akber',
  generator: 'Hindara tech LTD',
  icons: {
    icon: [
      {
        url: 'https://static.wixstatic.com/media/1e62fc_f1c82ba099ea4969ba74031c70a9628a~mv2.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: 'https://static.wixstatic.com/media/1e62fc_f1c82ba099ea4969ba74031c70a9628a~mv2.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: 'https://static.wixstatic.com/media/1e62fc_f1c82ba099ea4969ba74031c70a9628a~mv2.png',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`font-sans antialiased`}>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
