"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Bell, Check, CheckCheck, Eye, Loader2, Trash2 } from "lucide-react"
import Link from "next/link"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

interface Notification {
  _id: string
  thongBaoId: string
  tieuDe: string
  noiDung: string
  loai: string
  daDoc: boolean
  ngayGui: string
  lienKet?: string
}

interface NotificationResponse {
  notifications: Notification[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
  unreadCount: number
}

export default function NotificationsPage() {
  const [allNotifications, setAllNotifications] = useState<Notification[]>([])
  const [unreadNotifications, setUnreadNotifications] = useState<Notification[]>([])
  const [readNotifications, setReadNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("all")

  useEffect(() => {
    fetchNotifications()
  }, [])

  const fetchNotifications = async () => {
    setIsLoading(true)
    try {
      const [allResponse, unreadResponse, readResponse] = await Promise.all([
        fetch("/api/protected/notifications?limit=50", { credentials: "include" }),
        fetch("/api/protected/notifications?limit=50&unreadOnly=true", { credentials: "include" }),
        fetch("/api/protected/notifications?limit=50&readOnly=true", { credentials: "include" }),
      ])

      if (allResponse.ok && unreadResponse.ok && readResponse.ok) {
        const allData: NotificationResponse = await allResponse.json()
        const unreadData: NotificationResponse = await unreadResponse.json()
        const readData: NotificationResponse = await readResponse.json()

        setAllNotifications(allData.notifications)
        setUnreadNotifications(unreadData.notifications)
        setReadNotifications(readData.notifications)
        setUnreadCount(allData.unreadCount)
      }
    } catch (error) {
      console.error("Lỗi khi tải thông báo:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const markAsRead = async (notificationId: string, thongBaoId: string) => {
    try {
      const response = await fetch(`/api/protected/notifications/${notificationId}/read`, {
        method: "PATCH",
        credentials: "include",
      })
      if (response.ok) {
        // Update local state immediately for better UX
        setAllNotifications(prev =>
          prev.map(n => n._id === notificationId ? { ...n, daDoc: true } : n)
        )
        setUnreadNotifications(prev =>
          prev.filter(n => n._id !== notificationId)
        )
        setReadNotifications(prev => {
          const notification = allNotifications.find(n => n._id === notificationId)
          if (notification) {
            return [{ ...notification, daDoc: true }, ...prev]
          }
          return prev
        })
        setUnreadCount(prev => Math.max(0, prev - 1))
        // Also fetch from server to ensure consistency
        fetchNotifications()
      }
    } catch (error) {
      console.error("Lỗi khi đánh dấu đã đọc:", error)
    }
  }

  const deleteNotification = async (notificationId: string) => {
    try {
      const response = await fetch(`/api/protected/notifications/${notificationId}`, {
        method: "DELETE",
        credentials: "include",
      })
      if (response.ok) {
        // Update local state immediately for better UX
        setAllNotifications(prev =>
          prev.filter(n => n._id !== notificationId)
        )
        setUnreadNotifications(prev =>
          prev.filter(n => n._id !== notificationId)
        )
        setReadNotifications(prev =>
          prev.filter(n => n._id !== notificationId)
        )
        // Also fetch from server to ensure consistency
        fetchNotifications()
      } else {
        const err = await response.json()
        alert(err.error || "Xoá thất bại")
      }
    } catch {
      alert("Lỗi kết nối khi xoá thông báo")
    }
  }

  const markAllAsRead = async () => {
    try {
      const response = await fetch("/api/protected/notifications/mark-all-read", {
        method: "PATCH",
        credentials: "include",
      })
      if (response.ok) {
        // Update local state immediately for better UX
        setAllNotifications(prev =>
          prev.map(n => ({ ...n, daDoc: true }))
        )
        setUnreadNotifications([])
        setReadNotifications(prev => [
          ...allNotifications.map(n => ({ ...n, daDoc: true })),
          ...prev
        ])
        setUnreadCount(0)
        // Also fetch from server to ensure consistency
        fetchNotifications()
      }
    } catch (error) {
      console.error("Lỗi khi đánh dấu tất cả đã đọc:", error)
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "TAI_LIEU_MOI":
        return "📄"
      case "BAI_TAP_MOI":
        return "📝"
      case "DIEM_MOI":
        return "⭐"
      case "THONG_BAO_CHUNG":
        return "🔔"
      default:
        return "🔔"
    }
  }

  const getNotificationTypeText = (type: string) => {
    switch (type) {
      case "TAI_LIEU_MOI":
        return "Tài liệu mới"
      case "BAI_TAP_MOI":
        return "Bài tập mới"
      case "DIEM_MOI":
        return "Điểm mới"
      case "THONG_BAO_CHUNG":
        return "Thông báo chung"
      default:
        return "Thông báo"
    }
  }

  const renderNotificationList = (notifications: Notification[]) => {
    if (notifications.length === 0) {
      return (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Không có thông báo nào</p>
            </div>
          </CardContent>
        </Card>
      )
    }

    return (
      <div className="space-y-4">
        {notifications.map((notification) => (
          <Card
            key={notification._id}
            className={!notification.daDoc ? "border-cyan-200 bg-cyan-50/50" : ""}
          >
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="text-2xl flex-shrink-0">
                  {getNotificationIcon(notification.loai)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-gray-900">{notification.tieuDe}</h3>
                      {!notification.daDoc && <div className="w-2 h-2 bg-cyan-600 rounded-full" />}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {getNotificationTypeText(notification.loai)}
                      </Badge>
                      <Badge variant={notification.daDoc ? "secondary" : "default"} className="text-xs">
                        {notification.daDoc ? "Đã đọc" : "Chưa đọc"}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-gray-700 mb-3">{notification.noiDung}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">
                      {new Date(notification.ngayGui).toLocaleString("vi-VN")}
                    </span>
                    <div className="flex items-center gap-2">
                      {notification.lienKet && (
                        <Button variant="outline" size="sm" asChild>
                          <Link href={notification.lienKet}>
                            <Eye className="h-4 w-4 mr-2" />
                            Xem chi tiết
                          </Link>
                        </Button>
                      )}
                      {!notification.daDoc && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => markAsRead(notification._id, notification.thongBaoId)}
                        >
                          <Check className="h-4 w-4 mr-2" />
                          Đánh dấu đã đọc
                        </Button>
                      )}

                      {/* Nút xoá với AlertDialog */}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="destructive" size="sm">
                            <Trash2 className="h-4 w-4 mr-2" /> Xoá
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Xác nhận xoá</AlertDialogTitle>
                            <AlertDialogDescription>
                              Bạn có chắc muốn xoá thông báo này? Hành động này không thể hoàn tác.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Huỷ</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-red-600 hover:bg-red-700"
                        onClick={() => deleteNotification(notification._id)}
                      >
                        Xoá
                      </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Thông báo</h1>
          <p className="text-gray-600 mt-1">Quản lý và theo dõi các thông báo của bạn</p>
        </div>
        {unreadCount > 0 && (
          <Button onClick={markAllAsRead} className="bg-cyan-600 hover:bg-cyan-700">
            <CheckCheck className="h-4 w-4 mr-2" />
            Đánh dấu tất cả đã đọc ({unreadCount})
          </Button>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">Tất cả ({allNotifications.length})</TabsTrigger>
          <TabsTrigger value="unread">Chưa đọc ({unreadCount})</TabsTrigger>
          <TabsTrigger value="read">Đã đọc ({readNotifications.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-6">
          {renderNotificationList(allNotifications)}
        </TabsContent>

        <TabsContent value="unread" className="mt-6">
          {renderNotificationList(unreadNotifications)}
        </TabsContent>

        <TabsContent value="read" className="mt-6">
          {renderNotificationList(readNotifications)}
        </TabsContent>
      </Tabs>
    </div>
  )
}
