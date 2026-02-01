import type React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { AuthProvider } from "@/lib/auth" // Removed .tsx extension from import path
import { NotificationScheduler } from "@/lib/scheduler"
import "./globals.css"

const geistSans = Geist({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-sans",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-mono",
})

export const metadata: Metadata = {
  title: "Hệ thống Quản lý Tài liệu Học tập",
  description: "Nền tảng quản lý tài liệu học tập trực tuyến theo lớp học",
    generator: 'v0.app'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Khởi động scheduler khi ứng dụng bắt đầu
  if (typeof window === 'undefined') {
    // Chỉ chạy trên server
    NotificationScheduler.getInstance().start()
  }

  return (
    <html lang="vi" className={`${geistSans.variable} ${geistMono.variable} antialiased`} suppressHydrationWarning>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}
