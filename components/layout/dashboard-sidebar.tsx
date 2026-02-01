"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  BookOpen,
  FileText,
  AlignLeft as Assignment,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  Home,
  UserCheck,
  HardDrive,
  Activity,
  Database,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { AuthUser } from "@/lib/types"

interface DashboardSidebarProps {
  user: AuthUser
}

const navigation = [
  { name: "Trang chủ", href: "/dashboard", icon: Home, roles: ["Sinh viên", "Giáo viên"] },
  { name: "Bảng điều khiển", href: "/dashboard/admin", icon: Home, roles: ["Admin"] },
  { name: "Lớp học", href: "/dashboard/classes", icon: BookOpen },
  { name: "Tài liệu", href: "/dashboard/documents", icon: FileText },
  { name: "Bài tập", href: "/dashboard/assignments", icon: Assignment },
  { name: "Thông báo", href: "/dashboard/notifications", icon: Bell, roles: ["Sinh viên", "Giáo viên"] },
]

const adminNavigation = [
  { name: "Quản lý người dùng", href: "/dashboard/admin/users", icon: UserCheck },
  { name: "Nhật ký hoạt động", href: "/dashboard/admin/activity-logs", icon: Activity },
  { name: "Quản lý tài nguyên", href: "/dashboard/admin/resources", icon: HardDrive },
  { name: "Sao lưu dữ liệu", href: "/dashboard/admin/backup", icon: Database }
]

const teacherNavigation = [
  { name: "Nhắc nhở deadline", href: "/dashboard/admin/deadline-reminders", icon: Bell },
  { name: "Nhật ký hoạt động", href: "/dashboard/admin/activity-logs", icon: Activity }
]

export function DashboardSidebar({ user }: DashboardSidebarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const pathname = usePathname()
  const router = useRouter()

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" })
      router.push("/login")
      router.refresh()
    } catch (error) {
      console.error("Logout error:", error)
    }
  }

  const filteredNavigation = navigation.filter(item =>
    !item.roles || item.roles.includes(user.vaiTro)
  )

  const allNavigation = user.vaiTro === "Admin"
    ? [...filteredNavigation, ...adminNavigation]
    : user.vaiTro === "Giáo viên"
    ? [...filteredNavigation, ...teacherNavigation]
    : filteredNavigation

  return (
    <>
      {/* Mobile menu button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <Button variant="outline" size="icon" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          {isMobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </Button>
      </div>

      {/* Sidebar */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 bg-card border-r border-border transform transition-transform duration-200 ease-in-out lg:translate-x-0",
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-6 border-b border-border">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => router.push("/dashboard/profile")}>
              <Avatar>
                <AvatarFallback className="bg-primary/10 text-primary border border-primary/20">
                  {user.hoTen
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{user.hoTen}</p>
                <p className="text-xs text-muted-foreground">{user.vaiTro}</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            {allNavigation.map((item) => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent",
                  )}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.name}</span>
                </Link>
              )
            })}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-border space-y-2">
            <Link
              href="/dashboard/profile"
              className="flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <Settings className="h-4 w-4" />
              <span>Cài đặt</span>
            </Link>
            <Button
              variant="ghost"
              className="w-full justify-start text-muted-foreground hover:text-foreground"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 mr-3" />
              Đăng xuất
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </>
  )
}
