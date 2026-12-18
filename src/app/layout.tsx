import type { Metadata } from 'next'
import './globals.css'

const basePath = process.env.NEXT_PUBLIC_MORI_BASE_PATH || ''
const artwork = {
  '--mori-logo': `url("${basePath}/mori.svg")`,
  '--mori-valley': `url("${basePath}/valley.webp")`,
} as React.CSSProperties

export const metadata: Metadata = {
  title: 'Mori · 应用工作台',
  description: '用一句话创建可交互的小应用，随时预览和修改。',
  icons: { icon: `${basePath}/mori.svg` },
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body style={artwork}>{children}</body>
    </html>
  )
}
