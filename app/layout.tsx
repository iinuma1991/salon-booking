import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'サロン予約管理',
  description: 'HotPepper & LINE 予約一元管理',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  )
}
