"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BookOpen, FileText, AlignLeft as Assignment, Bell } from "lucide-react"
import type { LopHoc } from "@/lib/types"

export default function DashboardPage() {
  const [classCount, setClassCount] = useState(0)
  const [docCount, setDocCount] = useState(0)
  const [upcomingAssignmentsCount, setUpcomingAssignmentsCount] = useState(0)
  const [notificationCount, setNotificationCount] = useState(0)
  const [classes, setClasses] = useState<LopHoc[]>([])
  const [documents, setDocuments] = useState<any[]>([])

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Lấy danh sách lớp học
        const resClasses = await fetch("/api/protected/classes", {
          credentials: "include", // 👈 gửi kèm cookie auth-token
        })
        if (resClasses.ok) {
          const data = await resClasses.json()
          setClasses(data.classes || [])
          setClassCount(data.classes?.length || 0)
        }

        // Lấy danh sách tài liệu
        const resDocs = await fetch("/api/protected/documents", {
          credentials: "include",
        })
        if (resDocs.ok) {
          const data = await resDocs.json()
          setDocuments(data.documents || [])
          setDocCount(data.documents?.length || 0)
        }

        // Lấy danh sách bài tập sắp hết hạn
        const resAssignments = await fetch("/api/protected/assignments", {
          credentials: "include",
        })
        if (resAssignments.ok) {
          const data = await resAssignments.json()
          const assignments = data.assignments || []
          const now = new Date()
          const upcomingAssignments = assignments.filter((assignment: any) => {
            const dueDate = new Date(assignment.hanNop)
            const timeDiff = dueDate.getTime() - now.getTime()
            const daysDiff = timeDiff / (1000 * 3600 * 24)
            return daysDiff <= 1 && daysDiff > 0 // Sắp hết hạn trong 1 ngày
          })
          setUpcomingAssignmentsCount(upcomingAssignments.length)
        }

        // Lấy thông báo chưa đọc
        const resNoti = await fetch("/api/protected/notifications?unreadOnly=true", {
          credentials: "include",
        })
        if (resNoti.ok) {
          const data = await resNoti.json()
          setNotificationCount(data.unreadCount || 0)
        }
      } catch (err) {
        console.error("Lỗi khi load dữ liệu dashboard:", err)
      }
    }

    fetchData()
  }, [])

  // Tính số lượng tài liệu cho mỗi lớp
  const getDocumentCountByClass = (lopId: string) => {
    return documents.filter(doc => doc.lopId === lopId).length
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Trang chủ</h1>
        <p className="text-muted-foreground">
          Chào mừng bạn đến với hệ thống quản lý tài liệu học tập
        </p>
      </div>

      {/* Thống kê */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Lớp học</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{classCount}</div>
            <p className="text-xs text-muted-foreground">Lớp đang tham gia</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tài liệu</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{docCount}</div>
            <p className="text-xs text-muted-foreground">Tài liệu có sẵn</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Bài tập</CardTitle>
            <Assignment className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{upcomingAssignmentsCount}</div>
            <p className="text-xs text-muted-foreground">Bài tập sắp hết hạn</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Thông báo</CardTitle>
            <Bell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{notificationCount}</div>
            <p className="text-xs text-muted-foreground">Thông báo mới</p>
          </CardContent>
        </Card>
      </div>

      {/* Thống kê tài liệu theo lớp học */}
      {classes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Thống kê tài liệu</CardTitle>
            <CardDescription>Số lượng tài liệu trong mỗi lớp học</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {classes.map((lop, index) => {
                const docCount = getDocumentCountByClass(lop.lopId)
                return (
                  <div key={`${lop.lopId}-${index}`} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium text-foreground">{lop.tenLop}</h3>
                        <p className="text-sm text-muted-foreground">Mã lớp: {lop.maLop}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-primary">{docCount}</div>
                        <p className="text-xs text-muted-foreground">tài liệu</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}


    </div>
  )
}
