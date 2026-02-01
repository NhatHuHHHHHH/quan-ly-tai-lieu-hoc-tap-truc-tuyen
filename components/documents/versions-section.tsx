"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { History, RotateCcw, FileText, Clock } from "lucide-react"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import type { PhienBanTaiLieu } from "@/lib/types"

interface VersionsSectionProps {
  documentId: string
}

export function VersionsSection({ documentId }: VersionsSectionProps) {
  const [versions, setVersions] = useState<PhienBanTaiLieu[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRestoring, setIsRestoring] = useState<string | null>(null)

  useEffect(() => {
    fetchVersions()
  }, [documentId])

  const fetchVersions = async () => {
    try {
      const response = await fetch(`/api/protected/documents/${documentId}/versions`, {
        credentials: "include"
      })

      if (response.ok) {
        const data = await response.json()
        setVersions(data.versions)
      }
    } catch (error) {
      console.error("Error fetching versions:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleRestoreVersion = async (phienBanId: string) => {
    setIsRestoring(phienBanId)
    try {
      const response = await fetch(`/api/protected/documents/${documentId}/versions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify({ phienBanId })
      })

      if (response.ok) {
        alert("Khôi phục phiên bản thành công!")
        window.location.reload() // Refresh để cập nhật dữ liệu
      } else {
        const error = await response.json()
        alert(error.error || "Khôi phục thất bại")
      }
    } catch (error) {
      console.error("Error restoring version:", error)
      alert("Lỗi kết nối khi khôi phục phiên bản")
    } finally {
      setIsRestoring(null)
    }
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Lịch sử phiên bản
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4 text-muted-foreground">
            Đang tải...
          </div>
        </CardContent>
      </Card>
    )
  }

  if (versions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Lịch sử phiên bản
          </CardTitle>
          <CardDescription>
            Tài liệu này chưa có phiên bản nào được lưu
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Chưa có phiên bản nào</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5" />
          Lịch sử phiên bản ({versions.length})
        </CardTitle>
        <CardDescription>
          Các phiên bản cũ của tài liệu được lưu tự động khi cập nhật
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {versions.map((version) => (
            <div
              key={version.phienBanId}
              className="flex items-start justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-start space-x-3 flex-1">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs">
                    {version.nguoiCapNhat.hoTen
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="outline" className="text-xs">
                      Phiên bản {version.phienBan}
                    </Badge>
                    <div className="flex items-center text-xs text-muted-foreground">
                      <Clock className="h-3 w-3 mr-1" />
                      {new Date(version.ngayCapNhat).toLocaleString("vi-VN")}
                    </div>
                  </div>
                  <h4 className="font-medium text-sm truncate">{version.tieuDe}</h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    Cập nhật bởi {version.nguoiCapNhat.hoTen} ({version.nguoiCapNhat.vaiTro})
                  </p>
                  {version.moTa && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {version.moTa}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="secondary" className="text-xs">
                      {version.loaiFile.toUpperCase()}
                    </Badge>
                    {version.chuongMuc && (
                      <Badge variant="outline" className="text-xs">
                        {version.chuongMuc}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                >
                  <a
                    href={version.duongDan}
                    download={version.tenFile || version.duongDan.split('/').pop()}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Tải xuống
                  </a>
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isRestoring === version.phienBanId}
                    >
                      <RotateCcw className="h-3 w-3 mr-1" />
                      {isRestoring === version.phienBanId ? "Đang khôi phục..." : "Khôi phục"}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Khôi phục phiên bản</AlertDialogTitle>
                      <AlertDialogDescription>
                        Bạn có chắc muốn khôi phục tài liệu về phiên bản {version.phienBan}?
                        Phiên bản hiện tại sẽ được lưu vào lịch sử.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Huỷ</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleRestoreVersion(version.phienBanId)}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        Khôi phục
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
