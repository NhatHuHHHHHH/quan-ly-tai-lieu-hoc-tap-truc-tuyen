"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Users, BookOpen, FileText, AlignLeft as Assignment, Bell, Activity, HardDrive, Send, RefreshCw, BarChart3 } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalClasses: 0,
    totalDocuments: 0,
    totalAssignments: 0,
    unreadNotifications: 0,
    userRoles: { admin: 0, giaovien: 0, sinhvien: 0 }
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSendingReminders, setIsSendingReminders] = useState(false)
  const { toast } = useToast()

  const fetchStats = async () => {
    setIsLoading(true)
    try {
      // Fetch users count
      const usersRes = await fetch("/api/protected/admin/users", { credentials: "include" })
      const usersData = usersRes.ok ? await usersRes.json() : { users: [] }

      // Fetch classes count
      const classesRes = await fetch("/api/protected/classes", { credentials: "include" })
      const classesData = classesRes.ok ? await classesRes.json() : { classes: [] }

      // Fetch documents count
      const docsRes = await fetch("/api/protected/documents", { credentials: "include" })
      const docsData = docsRes.ok ? await docsRes.json() : { documents: [] }

      // Fetch assignments count
      const assignmentsRes = await fetch("/api/protected/assignments", { credentials: "include" })
      const assignmentsData = assignmentsRes.ok ? await assignmentsRes.json() : { assignments: [] }

      // Fetch unread notifications
      const notificationsRes = await fetch("/api/protected/notifications?unreadOnly=true", { credentials: "include" })
      const notificationsData = notificationsRes.ok ? await notificationsRes.json() : { unreadCount: 0 }

      // Calculate user roles
      const users = usersData.users || []
      const userRoles = {
        admin: users.filter((u: any) => u.vaiTro === 'Admin').length,
        giaovien: users.filter((u: any) => u.vaiTro === 'Giáo viên').length,
        sinhvien: users.filter((u: any) => u.vaiTro === 'Sinh viên').length,
      }

      setStats({
        totalUsers: usersData.users?.length || 0,
        totalClasses: classesData.classes?.length || 0,
        totalDocuments: docsData.documents?.length || 0,
        totalAssignments: assignmentsData.assignments?.length || 0,
        unreadNotifications: notificationsData.unreadCount || 0,
        userRoles,
      })
    } catch (error) {
      console.error("Error fetching stats:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const sendDeadlineReminders = async () => {
    setIsSendingReminders(true)
    try {
      const response = await fetch("/api/protected/notifications/deadline-reminders", {
        method: "POST",
        credentials: "include",
      })

      if (response.ok) {
        const data = await response.json()
        toast({
          title: "Gửi thông báo thành công",
          description: `Đã gửi ${data.totalNotifications} thông báo nhắc hạn nộp bài.`,
        })
        fetchStats() // Refresh stats
      } else {
        toast({
          variant: "destructive",
          title: "Lỗi",
          description: "Không thể gửi thông báo nhắc hạn.",
        })
      }
    } catch (error) {
      console.error("Error sending reminders:", error)
      toast({
        variant: "destructive",
        title: "Lỗi",
        description: "Có lỗi xảy ra khi gửi thông báo.",
      })
    } finally {
      setIsSendingReminders(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Bảng điều khiển Admin</h1>
          <p className="text-muted-foreground">
            Tổng quan hệ thống và quản lý các chức năng chính
          </p>
        </div>
        <Button onClick={fetchStats} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Làm mới
        </Button>
      </div>

      {/* Thống kê tổng quan */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Người dùng</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
            <p className="text-xs text-muted-foreground">Tổng số người dùng</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Lớp học</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalClasses}</div>
            <p className="text-xs text-muted-foreground">Lớp đang hoạt động</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tài liệu</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalDocuments}</div>
            <p className="text-xs text-muted-foreground">Tài liệu đã tải lên</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Bài tập</CardTitle>
            <Assignment className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalAssignments}</div>
            <p className="text-xs text-muted-foreground">Bài tập đã tạo</p>
          </CardContent>
        </Card>
      </div>

      {/* Thông báo và hành động nhanh */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Thông báo hệ thống
            </CardTitle>
            <CardDescription>
              Quản lý thông báo và nhắc nhở trong hệ thống
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <p className="font-medium">Thông báo chưa đọc</p>
                <p className="text-sm text-muted-foreground">
                  Có {stats.unreadNotifications} thông báo chưa được đọc
                </p>
              </div>
              <Badge variant={stats.unreadNotifications > 0 ? "destructive" : "secondary"}>
                {stats.unreadNotifications}
              </Badge>
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <p className="font-medium">Nhắc nhở hạn nộp bài</p>
                <p className="text-sm text-muted-foreground">
                  Gửi thông báo cho sinh viên về deadline sắp đến
                </p>
              </div>
              <Button
                onClick={sendDeadlineReminders}
                disabled={isSendingReminders}
                size="sm"
              >
                {isSendingReminders ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Gửi nhắc nhở
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Quản lý hệ thống
            </CardTitle>
            <CardDescription>
              Các công cụ quản lý và giám sát hệ thống
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button variant="outline" className="w-full justify-start" asChild>
              <a href="/dashboard/admin/users">
                <Users className="h-4 w-4 mr-2" />
                Quản lý người dùng
              </a>
            </Button>

            <Button variant="outline" className="w-full justify-start" asChild>
              <a href="/dashboard/admin/activity-logs">
                <Activity className="h-4 w-4 mr-2" />
                Nhật ký hoạt động
              </a>
            </Button>

            <Button variant="outline" className="w-full justify-start" asChild>
              <a href="/dashboard/admin/resources">
                <HardDrive className="h-4 w-4 mr-2" />
                Quản lý tài nguyên
              </a>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Thống kê người dùng theo vai trò */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Thống kê người dùng theo vai trò
          </CardTitle>
          <CardDescription>
            Biểu đồ cột hiển thị số lượng người dùng theo từng vai trò trong hệ thống
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={[
              { name: 'Admin', value: stats.userRoles.admin, fill: '#dc2626' },
              { name: 'Giáo viên', value: stats.userRoles.giaovien, fill: '#dc2626' },
              { name: 'Sinh viên', value: stats.userRoles.sinhvien, fill: '#dc2626' }
            ]}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="name"
                tick={{ fill: '#000000', fontSize: 12 }}
                axisLine={{ stroke: '#000000' }}
              />
              <YAxis
                tick={{ fill: '#000000', fontSize: 12 }}
                axisLine={{ stroke: '#000000' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #cccccc',
                  borderRadius: '4px'
                }}
                labelStyle={{ color: '#000000' }}
                itemStyle={{ color: '#000000' }}
                formatter={(value: any) => [value, 'Số lượng']}
                labelFormatter={(label) => `${label}`}
              />
              <Bar dataKey="value" fill="#dc2626" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
