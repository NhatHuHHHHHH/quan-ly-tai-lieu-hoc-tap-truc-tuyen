"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Send, RefreshCw, Clock, Users, FileText, Calendar } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { useRouter } from "next/navigation"

interface UpcomingAssignment {
  baiTapId: string
  tieuDe: string
  hanNop: string
  lopId: string
  tenLop: string
  giaoVien: {
    hoTen: string
  }
  sinhVienChuaNop: number
}

export default function DeadlineRemindersPage() {
  const [upcomingAssignments, setUpcomingAssignments] = useState<UpcomingAssignment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSendingReminders, setIsSendingReminders] = useState(false)
  const [userRole, setUserRole] = useState<string>("")
  const { toast } = useToast()

  const fetchUpcomingAssignments = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/protected/admin/upcoming-deadlines", { credentials: "include" })
      if (response.ok) {
        const data = await response.json()
        setUpcomingAssignments(data.assignments || [])
        setUserRole(data.userRole || "")
      }
    } catch (error) {
      console.error("Error fetching upcoming assignments:", error)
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
        fetchUpcomingAssignments() // Refresh data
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
    fetchUpcomingAssignments()
  }, [])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString("vi-VN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getTimeUntilDeadline = (deadline: string) => {
    const now = new Date()
    const deadlineDate = new Date(deadline)
    const diffMs = deadlineDate.getTime() - now.getTime()
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffHours / 24)

    if (diffHours < 0) return "Đã quá hạn"
    if (diffDays > 0) return `Còn ${diffDays} ngày`
    if (diffHours > 0) return `Còn ${diffHours} giờ`
    return "Sắp hết hạn"
  }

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
          <h1 className="text-3xl font-bold text-foreground">Nhắc nhở deadline</h1>
          <p className="text-muted-foreground">
            {userRole === "Giáo viên"
              ? "Quản lý và gửi thông báo nhắc nhở hạn nộp bài tập cho các lớp của bạn"
              : "Quản lý và gửi thông báo nhắc nhở hạn nộp bài tập"
            }
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={fetchUpcomingAssignments} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Làm mới
          </Button>
          <Button onClick={sendDeadlineReminders} disabled={isSendingReminders}>
            {isSendingReminders ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Send className="h-4 w-4 mr-2" />
            )}
            Gửi nhắc nhở cho tất cả
          </Button>
        </div>
      </div>

      {/* Thống kê nhanh */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Bài tập sắp hết hạn</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{upcomingAssignments.length}</div>
            <p className="text-xs text-muted-foreground">Trong 24 giờ tới</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sinh viên cần nhắc</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {upcomingAssignments.reduce((sum, assignment) => sum + assignment.sinhVienChuaNop, 0)}
            </div>
            <p className="text-xs text-muted-foreground">Chưa nộp bài</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Lớp học</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set(upcomingAssignments.map(a => a.lopId)).size}
            </div>
            <p className="text-xs text-muted-foreground">Có bài tập sắp hết hạn</p>
          </CardContent>
        </Card>
      </div>

      {/* Danh sách bài tập sắp hết hạn */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Bài tập sắp hết hạn (24 giờ tới)
          </CardTitle>
          <CardDescription>
            Danh sách các bài tập sẽ hết hạn trong vòng 24 giờ và cần gửi thông báo nhắc nhở
          </CardDescription>
        </CardHeader>
        <CardContent>
          {upcomingAssignments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Không có bài tập nào sắp hết hạn trong 24 giờ tới
            </div>
          ) : (
            <div className="space-y-4">
              {upcomingAssignments.map((assignment) => (
                <div
                  key={assignment.baiTapId}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-foreground">{assignment.tieuDe}</h3>
                      <Badge variant="outline">{assignment.tenLop}</Badge>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Users className="h-4 w-4" />
                        {assignment.sinhVienChuaNop} sinh viên chưa nộp
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {getTimeUntilDeadline(assignment.hanNop)}
                      </span>
                      <span>Hạn nộp: {formatDate(assignment.hanNop)}</span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={sendDeadlineReminders}
                    disabled={isSendingReminders}
                  >
                    {isSendingReminders ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4 mr-2" />
                    )}
                    Nhắc nhở
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
