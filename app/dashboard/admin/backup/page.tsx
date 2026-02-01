"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Loader2, Download, Upload, Database, FileText, Users, BookOpen, AlertTriangle, CheckCircle } from "lucide-react"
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
import { useToast } from "@/hooks/use-toast"

interface BackupInfo {
  filename: string
  filepath: string
  size: number
  createdAt: string
  modifiedAt: string
  timestamp?: string
  version?: string
  recordCounts?: {
    users: number
    classes: number
    documents: number
    assignments: number
    submissions: number
    notifications: number
    comments: number
    ratings: number
  }
}

export default function BackupPage() {
  const [backups, setBackups] = useState<BackupInfo[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreatingBackup, setIsCreatingBackup] = useState(false)
  const [isRestoring, setIsRestoring] = useState<string | null>(null)
  const { toast } = useToast()

  const fetchBackups = async () => {
    try {
      const res = await fetch("/api/protected/admin/backups", { credentials: "include" })
      if (res.ok) {
        const data = await res.json()
        setBackups(data.backups)
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách sao lưu:", err)
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách sao lưu",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchBackups()
  }, [])

  const handleCreateBackup = async () => {
    setIsCreatingBackup(true)
    try {
      const res = await fetch("/api/protected/admin/backup", {
        method: "POST",
        credentials: "include"
      })

      if (res.ok) {
        const data = await res.json()
        toast({
          title: "✅ Sao lưu thành công",
          description: `Đã tạo file sao lưu: ${data.filename}`,
        })
        fetchBackups() // Refresh danh sách
      } else {
        const error = await res.json()
        toast({
          title: "Lỗi",
          description: error.error || "Không thể tạo sao lưu",
          variant: "destructive",
        })
      }
    } catch (err) {
      console.error("Lỗi khi tạo sao lưu:", err)
      toast({
        title: "Lỗi",
        description: "Lỗi kết nối khi tạo sao lưu",
        variant: "destructive",
      })
    } finally {
      setIsCreatingBackup(false)
    }
  }

  const handleRestoreBackup = async (filename: string) => {
    setIsRestoring(filename)
    try {
      const res = await fetch("/api/protected/admin/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename }),
        credentials: "include"
      })

      if (res.ok) {
        const data = await res.json()
        toast({
          title: "✅ Khôi phục thành công",
          description: "Dữ liệu đã được khôi phục từ file sao lưu",
        })
        // Có thể refresh trang hoặc redirect về dashboard
        setTimeout(() => {
          window.location.reload()
        }, 2000)
      } else {
        const error = await res.json()
        toast({
          title: "Lỗi",
          description: error.error || "Không thể khôi phục dữ liệu",
          variant: "destructive",
        })
      }
    } catch (err) {
      console.error("Lỗi khi khôi phục:", err)
      toast({
        title: "Lỗi",
        description: "Lỗi kết nối khi khôi phục dữ liệu",
        variant: "destructive",
      })
    } finally {
      setIsRestoring(null)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('vi-VN')
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Sao lưu & Khôi phục dữ liệu</h1>
        <p className="text-muted-foreground">
          Quản lý sao lưu và khôi phục dữ liệu hệ thống
        </p>
      </div>

      {/* Tạo sao lưu */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Tạo sao lưu mới
          </CardTitle>
          <CardDescription>
            Tạo file sao lưu chứa tất cả dữ liệu hiện tại của hệ thống
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={handleCreateBackup}
            disabled={isCreatingBackup}
            className="w-full sm:w-auto"
          >
            {isCreatingBackup ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Đang tạo sao lưu...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Tạo sao lưu ngay
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Danh sách sao lưu */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Danh sách sao lưu
          </CardTitle>
          <CardDescription>
            Các file sao lưu đã tạo ({backups.length} file)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {backups.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Chưa có file sao lưu nào
            </div>
          ) : (
            <div className="space-y-4">
              {backups.map((backup) => (
                <div
                  key={backup.filename}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-medium">{backup.filename}</h3>
                      <Badge variant="outline">
                        v{backup.version || "1.0"}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>Tạo lúc: {formatDate(backup.createdAt)}</p>
                      <p>Kích thước: {formatFileSize(backup.size)}</p>
                      {backup.recordCounts && (
                        <div className="flex gap-4 mt-2">
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {backup.recordCounts.users} users
                          </span>
                          <span className="flex items-center gap-1">
                            <BookOpen className="h-3 w-3" />
                            {backup.recordCounts.classes} classes
                          </span>
                          <span className="flex items-center gap-1">
                            <FileText className="h-3 w-3" />
                            {backup.recordCounts.documents} docs
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                    >
                      <a href={backup.filepath} download>
                        <Download className="h-4 w-4" />
                      </a>
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isRestoring === backup.filename}
                        >
                          {isRestoring === backup.filename ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Upload className="h-4 w-4" />
                          )}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle className="flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-destructive" />
                            Xác nhận khôi phục
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            Bạn có chắc muốn khôi phục dữ liệu từ file <strong>{backup.filename}</strong>?
                            <br />
                            <br />
                            <strong>Cảnh báo:</strong> Hành động này sẽ thay thế toàn bộ dữ liệu hiện tại bằng dữ liệu trong file sao lưu.
                            Dữ liệu hiện tại sẽ bị mất và không thể khôi phục.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Hủy</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive hover:bg-destructive/90"
                            onClick={() => handleRestoreBackup(backup.filename)}
                          >
                            Khôi phục dữ liệu
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
