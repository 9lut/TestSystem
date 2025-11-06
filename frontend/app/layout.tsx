import './globals.css'

export const metadata = {
  title: 'ระบบแจ้งปัญหา',
  description: 'Issue Tracking System',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="th">
      <body className="antialiased">{children}</body>
    </html>
  )
}
