"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Bell, Check, CheckCheck, Eye } from "lucide-react"
import { useAuth } from "@/lib/auth"
import Link from "next/link"

interface Notification {
  _id: string
  tieuDe: string
  noiDung: string
  loai: string
  trangThai: string
  thoiGianTao: string
  lienKet?: string
}

export function NotificationDropdown() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const { token } = useAuth()

  useEffect(() => {
    if (token) {
      fetchNotifications()
    }
  }, [token])

  const fetchNotifications = async () => {
    try {
      const response = await fetch("/api/protected/notifications?limit=5", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setNotifications(data.notifications)
        setUnreadCount(data.unreadCount)
      }
    } catch (error) {
      console.error("Lỗi khi tải thông báo:", error)
    }
  }

  const markAsRead = async (notificationId: string) => {
    try {
      const response = await fetch(`/api/protected/notifications/${notificationId}/read`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        fetchNotifications()
      }
    } catch (error) {
      console.error("Lỗi khi đánh dấu đã đọc:", error)
    }
  }

  const markAllAsRead = async () => {
    try {
      const response = await fetch("/api/protected/notifications/mark-all-read", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        fetchNotifications()
      }
    } catch (error) {
      console.error("Lỗi khi đánh dấu tất cả đã đọc:", error)
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "TaiLieuMoi":
        return "📄"
      case "BaiTapMoi":
        return "📝"
      case "NhanXet":
        return "💬"
      case "DanhGia":
        return "⭐"
      default:
        return "🔔"
    }
  }

  const getNotificationTypeText = (type: string) => {
    switch (type) {
      case "TaiLieuMoi":
        return "Tài liệu mới"
      case "BaiTapMoi":
        return "Bài tập mới"
      case "NhanXet":
        return "Nhận xét"
      case "DanhGia":
        return "Đánh giá"
      default:
        return "Thông báo"
    }
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Thông báo</span>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" onClick={markAllAsRead} className="h-6 px-2 text-xs">
              <CheckCheck className="h-3 w-3 mr-1" />
              Đánh dấu tất cả
            </Button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {notifications.length === 0 ? (
          <div className="p-4 text-center text-gray-500">Không có thông báo nào</div>
        ) : (
          <>
            {notifications.map((notification) => (
              <DropdownMenuItem key={notification._id} className="p-0" onSelect={(e) => e.preventDefault()}>
                <div className="w-full p-3 hover:bg-gray-50">
                  <div className="flex items-start gap-3">
                    <div className="text-lg">{getNotificationIcon(notification.loai)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-medium truncate">{notification.tieuDe}</p>
                        {notification.trangThai === "ChuaDoc" && (
                          <div className="w-2 h-2 bg-cyan-600 rounded-full ml-2 flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-gray-600 line-clamp-2 mb-2">{notification.noiDung}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500">
                          {new Date(notification.thoiGianTao).toLocaleDateString("vi-VN")}
                        </span>
                        <div className="flex items-center gap-1">
                          {notification.lienKet && (
                            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" asChild>
                              <Link href={notification.lienKet}>
                                <Eye className="h-3 w-3 mr-1" />
                                Xem
                              </Link>
                            </Button>
                          )}
                          {notification.trangThai === "ChuaDoc" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => markAsRead(notification._id)}
                              className="h-6 px-2 text-xs"
                            >
                              <Check className="h-3 w-3 mr-1" />
                              Đọc
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/dashboard/notifications" className="w-full text-center py-2">
                Xem tất cả thông báo
              </Link>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
