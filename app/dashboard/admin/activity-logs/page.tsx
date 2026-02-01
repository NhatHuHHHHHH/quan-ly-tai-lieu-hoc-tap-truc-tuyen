"use client"

import { useEffect, useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Loader2, Activity, ChevronLeft, ChevronRight, RefreshCw, Filter } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { vi } from "date-fns/locale"

interface ActivityLog {
  logId: string
  userId: string
  action: string
  details: any
  timestamp: string
  user: {
    hoTen: string
    vaiTro: string
    anhDaiDien?: string
  }
}

interface Pagination {
  currentPage: number
  totalPages: number
  totalLogs: number
  hasNext: boolean
  hasPrev: boolean
}

const actionLabels: Record<string, { label: string, color: string }> = {
  "upload_document": { label: "Tải lên tài liệu", color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" },
  "create_class": { label: "Tạo lớp học", color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" },
  "join_class": { label: "Tham gia lớp", color: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200" },
  "submit_assignment": { label: "Nộp bài tập", color: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200" },
  "create_assignment": { label: "Tạo bài tập", color: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200" },
  "delete_class": { label: "Xóa lớp học", color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" },
  "delete_document": { label: "Xóa tài liệu", color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" }
}

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [filterAction, setFilterAction] = useState<string>("")

  const fetchLogs = async (page: number = 1) => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/protected/admin/activity-logs?page=${page}&limit=20`, {
        credentials: "include",
      })

      if (response.ok) {
        const data = await response.json()
        setLogs(data.logs)
        setPagination(data.pagination)
        setCurrentPage(page)
      } else {
        setError("Không thể tải nhật ký hoạt động")
      }
    } catch (err) {
      console.error("Error fetching activity logs:", err)
      setError("Lỗi khi tải dữ liệu")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchLogs()
  }, [])

  const handlePageChange = (page: number) => {
    fetchLogs(page)
  }

  const getActionInfo = (action: string) => {
    return actionLabels[action] || { label: action, color: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200" }
  }

  const formatDetails = (action: string, details: any) => {
    switch (action) {
      case "upload_document":
        return `Tài liệu: ${details.documentTitle || "Không xác định"}`
      case "create_class":
        return `Lớp: ${details.className || "Không xác định"}`
      case "join_class":
        return `Lớp: ${details.className || "Không xác định"}`
      case "submit_assignment":
        return `Bài tập: ${details.assignmentTitle || "Không xác định"}`
      case "create_assignment":
        return `Bài tập: ${details.assignmentTitle || "Không xác định"}`
      default:
        return ""
    }
  }

  const getFilteredLogs = () => {
    if (!filterAction) return logs
    return logs.filter(log => log.action === filterAction)
  }

  const getRoleBadge = (role: string) => {
    const baseClasses = "font-semibold text-xs px-2.5 py-1 rounded-full border"
    switch (role) {
      case "Admin":
        return <Badge variant="outline" className={`${baseClasses} bg-destructive/10 text-destructive border-destructive/20`}>Admin</Badge>
      case "Giáo viên":
        return <Badge variant="outline" className={`${baseClasses} bg-primary/10 text-primary border-primary/20`}>Giáo viên</Badge>
      case "Sinh viên":
        return <Badge variant="outline" className={`${baseClasses} bg-secondary/10 text-secondary border-secondary/20`}>Sinh viên</Badge>
      default:
        return <Badge variant="secondary" className={baseClasses}>{role}</Badge>
    }
  }

  // Filter logs by action
  const filteredLogs = filterAction ? logs.filter(log => log.action === filterAction) : logs

  if (isLoading && logs.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Đang tải nhật ký hoạt động...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600 dark:text-red-400">{error}</p>
        <Button onClick={() => fetchLogs(currentPage)} className="mt-4">
          <RefreshCw className="h-4 w-4 mr-2" />
          Thử lại
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Nhật ký hoạt động</h1>
          <p className="text-muted-foreground mt-2">
            Theo dõi các hoạt động của người dùng trong hệ thống
          </p>
        </div>
        <Button onClick={() => fetchLogs(currentPage)} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Làm mới
        </Button>
      </div>

      {/* Thống kê */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tổng hoạt động</CardTitle>
            <Activity className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pagination?.totalLogs || 0}</div>
            <p className="text-xs text-muted-foreground">Hoạt động đã ghi</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-secondary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Loại hoạt động</CardTitle>
            <Filter className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{new Set(logs.map(log => log.action)).size}</div>
            <p className="text-xs text-muted-foreground">Loại hành động khác nhau</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-accent">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Hiển thị</CardTitle>
            <Activity className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{filteredLogs.length}</div>
            <p className="text-xs text-muted-foreground">Hoạt động trên trang này</p>
          </CardContent>
        </Card>
      </div>

      {/* Bộ lọc */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Bộ lọc hoạt động
          </CardTitle>
          <CardDescription>
            Lọc nhật ký hoạt động theo loại hành động
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={filterAction === "" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterAction("")}
            >
              Tất cả
            </Button>
            {Object.entries(actionLabels)
              .map(([action, info]) => (
                <Button
                  key={action}
                  variant={filterAction === action ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterAction(action)}
                >
                  {info.label}
                </Button>
              ))}
          </div>
        </CardContent>
      </Card>

      {/* Danh sách hoạt động */}
      <Card>
        <CardHeader>
          <CardTitle>Danh sách hoạt động gần nhất</CardTitle>
          <CardDescription>
            Hiển thị {filteredLogs.length} hoạt động trên trang {currentPage}
            {filterAction && ` (đã lọc theo: ${getActionInfo(filterAction).label})`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredLogs.map((log) => {
              const actionInfo = getActionInfo(log.action)
              return (
                <div key={log.logId} className="flex items-start space-x-4 p-4 border rounded-lg hover:bg-muted/30 transition-colors">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary border border-primary/20">
                      {log.user.hoTen
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-medium text-foreground">
                        {log.user.hoTen}
                      </p>
                      {getRoleBadge(log.user.vaiTro)}
                    </div>
                    <div className="flex items-center gap-2 mb-2">
                      <Badge className={actionInfo.color}>
                        {actionInfo.label}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(log.timestamp), {
                          addSuffix: true,
                          locale: vi
                        })}
                      </span>
                    </div>
                    {formatDetails(log.action, log.details) && (
                      <p className="text-sm text-muted-foreground">
                        {formatDetails(log.action, log.details)}
                      </p>
                    )}
                  </div>
                </div>
              )
            })}
            {filteredLogs.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                {filterAction ? "Không có hoạt động nào phù hợp với bộ lọc." : "Chưa có hoạt động nào trong hệ thống"}
              </div>
            )}
          </div>
        </CardContent>

        {/* Phân trang */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t">
            <div className="text-sm text-muted-foreground">
              Trang {pagination.currentPage} / {pagination.totalPages}
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={!pagination.hasPrev}
                onClick={() => handlePageChange(currentPage - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
                Trước
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!pagination.hasNext}
                onClick={() => handlePageChange(currentPage + 1)}
              >
                Sau
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
