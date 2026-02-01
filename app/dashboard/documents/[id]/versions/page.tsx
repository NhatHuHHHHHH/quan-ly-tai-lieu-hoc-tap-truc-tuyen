"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { History, RotateCcw, FileText, Clock, ArrowLeft, FileDiff } from "lucide-react"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import type { PhienBanTaiLieu, TaiLieu } from "@/lib/types"

export default function DocumentVersionsPage() {
  const params = useParams()
  const router = useRouter()
  const [versions, setVersions] = useState<PhienBanTaiLieu[]>([])
  const [document, setDocument] = useState<TaiLieu | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRestoring, setIsRestoring] = useState<string | null>(null)

  useEffect(() => {
    fetchData()
  }, [params.id])

  const fetchData = async () => {
    try {
      const [docResponse, versionsResponse] = await Promise.all([
        fetch(`/api/protected/documents/${params.id}`, { credentials: "include" }),
        fetch(`/api/protected/documents/${params.id}/versions`, { credentials: "include" })
      ])

      if (docResponse.ok && versionsResponse.ok) {
        const docData = await docResponse.json()
        const versionsData = await versionsResponse.json()
        setDocument(docData.document)
        setVersions(versionsData.versions)
      }
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleRestoreVersion = async (phienBanId: string) => {
    setIsRestoring(phienBanId)
    try {
      const response = await fetch(`/api/protected/documents/${params.id}/versions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify({ phienBanId })
      })

      if (response.ok) {
        alert("Khôi phục phiên bản thành công!")
        router.push(`/dashboard/documents/${params.id}`)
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
      <div className="space-y-6">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Quay lại
          </Button>
        </div>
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
      </div>
    )
  }

  if (!document) {
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Quay lại
          </Button>
        </div>
        <div className="text-center py-12">
          <div className="text-muted-foreground">Không tìm thấy tài liệu</div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Quay lại
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{document.tieuDe}</h1>
            <p className="text-muted-foreground">Lịch sử phiên bản ({versions.length})</p>
          </div>
        </div>
      </div>

      {/* Current Version */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <FileText className="h-5 w-5" />
            Phiên bản hiện tại
          </CardTitle>
          <CardDescription>
            Phiên bản đang được sử dụng
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Badge className="bg-primary">Phiên bản hiện tại</Badge>
              <div className="flex items-center text-sm text-muted-foreground">
                <Clock className="h-4 w-4 mr-1" />
                Cập nhật lần cuối: {new Date(document.ngayUpload).toLocaleString("vi-VN")}
              </div>
            </div>
            <Button asChild>
              <a href={document.duongDan} target="_blank" rel="noopener noreferrer">
                Xem tài liệu
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Versions List */}
      {versions.length === 0 ? (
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
      ) : (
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

                      {/* Hiển thị tóm tắt thay đổi */}
                      {version.tomTatThayDoi && (
                        <div className="flex items-center gap-2 mt-2">
                          <FileDiff className="h-3 w-3 text-blue-500" />
                          <span className="text-xs text-blue-600 font-medium">
                            {version.tomTatThayDoi}
                          </span>
                        </div>
                      )}

                      {/* Hiển thị danh sách thay đổi */}
                      {version.thayDoi && version.thayDoi.length > 0 && (
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">Thay đổi:</span>
                          <div className="flex flex-wrap gap-1">
                            {version.thayDoi.map((change, index) => (
                              <Badge key={index} variant="secondary" className="text-xs">
                                {change}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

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
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Xem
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
      )}
    </div>
  )
}
