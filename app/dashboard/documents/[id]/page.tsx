"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Loader2, Download, FileText, BookOpen, Tag, Trash2, Edit } from "lucide-react"
import { CommentSection } from "@/components/interactions/comment-section"
import { RatingSection } from "@/components/interactions/rating-section"
import { RecommendationsSection } from "@/components/documents/recommendations-section"
import { EditDocumentDialog } from "@/components/documents/edit-document-dialog"
import { UploadNewVersionDialog } from "@/components/documents/upload-new-version-dialog"
import type { TaiLieu, LopHoc, AuthUser } from "@/lib/types"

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

interface Stats {
  luotXem: number
  luotTai: number
  soSaoTrungBinh: number | null
}

export default function DocumentDetailPage() {
  const params = useParams()
  const [document, setDocument] = useState<TaiLieu | null>(null)
  const [classData, setClassData] = useState<LopHoc | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)

  useEffect(() => {
    const fetchDocumentData = async () => {
      try {
        const [docResponse, userResponse] = await Promise.all([
          fetch(`/api/protected/documents/${params.id}`, { credentials: "include" }),
          fetch("/api/auth/me", { credentials: "include" }),
        ])

        if (docResponse.ok && userResponse.ok) {
          const docData = await docResponse.json()
          const userData = await userResponse.json()
          setDocument(docData.document)
          setClassData(docData.class)
          setStats(docData.stats)
          setUser(userData.user)

          // Kiểm tra xem user đã xem document này chưa
          const viewedKey = `viewed_${userData.user.userId}_${params.id}`
          const hasViewed = localStorage.getItem(viewedKey)

          if (!hasViewed) {
            // Tăng lượt xem sau khi load data thành công
            try {
              await fetch(`/api/protected/documents/${params.id}/view`, {
                method: "POST",
                credentials: "include"
              })
              // Đánh dấu đã xem
              localStorage.setItem(viewedKey, 'true')
              // Refresh stats sau khi tăng view
              const updatedStatsResponse = await fetch(`/api/protected/documents/${params.id}`, { credentials: "include" })
              if (updatedStatsResponse.ok) {
                const updatedData = await updatedStatsResponse.json()
                setStats(updatedData.stats)
              }
            } catch (error) {
              console.error("Error incrementing view count:", error)
            }
          }
        }
      } catch (error) {
        console.error("Error fetching document data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    if (params.id) {
      fetchDocumentData()
    }
  }, [params.id])

  // Hàm xoá tài liệu
  const handleDeleteDocument = async () => {
    if (!document) return
    try {
      const res = await fetch(`/api/protected/documents/${document.taiLieuId}`, {
        method: "DELETE",
        credentials: "include",
      })
      if (res.ok) {
        alert("Xoá tài liệu thành công")
        window.location.href = `/dashboard/classes/${classData?.lopId}`
      } else {
        const err = await res.json()
        alert(err.error || "Xoá thất bại")
      }
    } catch (error) {
      console.error("Error deleting document:", error)
      alert("Lỗi kết nối khi xoá tài liệu")
    }
  }

  const handleUpdateDocument = async (data: Partial<TaiLieu>) => {
    try {
      const response = await fetch(`/api/protected/documents/${params.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(data),
        credentials: "include"
      })

      if (response.ok) {
        const updatedData = await response.json()
        setDocument(updatedData.document)
        alert("Cập nhật tài liệu thành công!")
      } else {
        const errorData = await response.json()
        alert(errorData.error || "Cập nhật thất bại")
      }
    } catch (error) {
      console.error("Error updating document:", error)
      alert("Lỗi kết nối khi cập nhật tài liệu")
    }
  }

  const handleUploadNewVersion = async (data: { file: File; tieuDe?: string; moTa?: string }) => {
    try {
      const formData = new FormData()
      formData.append("file", data.file)
      if (data.tieuDe) formData.append("tieuDe", data.tieuDe)
      if (data.moTa) formData.append("moTa", data.moTa)

      const response = await fetch(`/api/protected/documents/${params.id}/upload-version`, {
        method: "POST",
        body: formData,
        credentials: "include"
      })

      if (response.ok) {
        const updatedData = await response.json()
        setDocument(updatedData.document)
        alert("Tải lên phiên bản mới thành công!")
      } else {
        const errorData = await response.json()
        alert(errorData.error || "Tải lên thất bại")
      }
    } catch (error) {
      console.error("Error uploading new version:", error)
      alert("Lỗi kết nối khi tải lên phiên bản mới")
    }
  }

  const handleDownload = async () => {
    if (!document) return

    try {
      // Gọi API để tăng lượt tải
      const downloadResponse = await fetch(`/api/protected/documents/${params.id}/download`, {
        method: "POST",
        credentials: "include"
      })

      if (downloadResponse.ok) {
        // Refresh stats sau khi tăng lượt tải
        const updatedStatsResponse = await fetch(`/api/protected/documents/${params.id}`, { credentials: "include" })
        if (updatedStatsResponse.ok) {
          const updatedData = await updatedStatsResponse.json()
          setStats(updatedData.stats)
        }

        // Tải file bằng cách fetch và tạo blob
        const fileUrl = document.duongDan.startsWith('/uploads/') ? document.duongDan : `/uploads/${document.duongDan}`
        const fileResponse = await fetch(fileUrl)
        if (fileResponse.ok) {
          const blob = await fileResponse.blob()
          const url = window.URL.createObjectURL(blob)
          const link = window.document.createElement('a')
          link.href = url
          link.download = document.tenFile || document.duongDan.split('/').pop() || ''
          window.document.body.appendChild(link)
          link.click()
          window.document.body.removeChild(link)
          window.URL.revokeObjectURL(url)
        } else {
          alert("Không thể tải file. File có thể không tồn tại.")
        }
      } else {
        const errorData = await downloadResponse.json()
        alert(errorData.error || "Lỗi khi tải xuống")
      }
    } catch (error) {
      console.error("Error downloading document:", error)
      alert("Lỗi kết nối khi tải xuống")
    }
  }

  const getFileTypeColor = (fileType: string) => {
    switch (fileType.toLowerCase()) {
      case "pdf":
        return "bg-red-100 text-red-800"
      case "docx":
      case "doc":
        return "bg-blue-100 text-blue-800"
      case "pptx":
      case "ppt":
        return "bg-orange-100 text-orange-800"
      case "xlsx":
      case "xls":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!document || !classData) {
    return (
      <div className="text-center py-12">
        <div className="text-muted-foreground">Không tìm thấy tài liệu</div>
      </div>
    )
  }

  const canEdit = user?.vaiTro !== "Admin" && user?.userId === document.nguoiUpload.userId
  const canDelete = user?.vaiTro !== "Admin" && user?.userId === document.nguoiUpload.userId

  return (
    <div className="space-y-6">
      {/* Document Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-2 flex-1">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-primary/10 rounded-lg">
              <FileText className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">{document.tieuDe}</h1>
              <div className="flex items-center space-x-2 mt-1">
                <Badge className={getFileTypeColor(document.loaiFile)}>{document.loaiFile.toUpperCase()}</Badge>
                {document.chuongMuc && <Badge variant="outline">{document.chuongMuc}</Badge>}
              </div>
            </div>
          </div>
          {document.moTa && <p className="text-muted-foreground text-lg">{document.moTa}</p>}
        </div>
        <div className="flex space-x-2">
          {canEdit && (
            <>
              <Button variant="outline" onClick={() => setEditDialogOpen(true)}>
                <Edit className="h-4 w-4 mr-2" />
                Chỉnh sửa
              </Button>
              <Button variant="outline" onClick={() => setUploadDialogOpen(true)}>
                <FileText className="h-4 w-4 mr-2" />
                Tải lên bản mới
              </Button>
            </>
          )}
          {canDelete && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 className="h-4 w-4 mr-2" /> Xoá
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Bạn có chắc muốn xoá tài liệu này?</AlertDialogTitle>
                  <AlertDialogDescription>Hành động này không thể hoàn tác.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Huỷ</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-red-600 hover:bg-red-700"
                    onClick={handleDeleteDocument}
                  >
                    Xoá
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Thông tin tài liệu</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Loại file</div>
                  <div className="mt-1">{document.loaiFile.toUpperCase()}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Ngày tải lên</div>
                  <div className="mt-1">{new Date(document.ngayUpload).toLocaleDateString("vi-VN")}</div>
                </div>
              </div>

              {document.chuongMuc && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Chương mục</div>
                  <div className="mt-1">{document.chuongMuc}</div>
                </div>
              )}

              {document.the && document.the.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-2">Thẻ</div>
                  <div className="flex flex-wrap gap-2">
                    {document.the.map((tag) => (
                      <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                        <Tag className="h-3 w-3" />
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Document Preview/Viewer */}
          <Card>
            <CardHeader>
              <CardTitle>Xem trước tài liệu</CardTitle>
              <CardDescription>Nhấn "Tải xuống" để xem toàn bộ tài liệu</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 bg-muted/50 rounded-lg">
                <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">Xem trước tài liệu không khả dụng</p>
                <Button onClick={handleDownload}>
                  <Download className="h-4 w-4 mr-2" />
                  Tải xuống
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Version History Button - Chỉ hiển thị cho giáo viên tạo tài liệu */}
          {user?.vaiTro === "Giáo viên" && user?.userId === document.nguoiUpload.userId && document.taiLieuId && (
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">Lịch sử phiên bản</h3>
                    <p className="text-sm text-muted-foreground">Xem và quản lý các phiên bản cũ của tài liệu</p>
                  </div>
                  <Button asChild>
                    <a href={`/dashboard/documents/${document.taiLieuId}/versions`}>
                      Xem lịch sử
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Rating Section */}
          {document.taiLieuId && <RatingSection taiLieuId={document.taiLieuId} onRatingUpdate={() => {
            // Refresh stats when rating is updated
            const fetchUpdatedStats = async () => {
              try {
                const updatedStatsResponse = await fetch(`/api/protected/documents/${params.id}`, { credentials: "include" })
                if (updatedStatsResponse.ok) {
                  const updatedData = await updatedStatsResponse.json()
                  setStats(updatedData.stats)
                }
              } catch (error) {
                console.error("Error refreshing stats:", error)
              }
            }
            fetchUpdatedStats()
          }} />}

          {/* Comment Section */}
          {document._id && <CommentSection taiLieuId={document._id.toString()} />}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Người tải lên</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-3">
                <Avatar>
                  <AvatarFallback className="bg-primary/10 text-primary border border-primary/20">
                    {document.nguoiUpload.hoTen
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{document.nguoiUpload.hoTen}</p>
                  <p className="text-sm text-muted-foreground">{document.nguoiUpload.vaiTro ?? "Giáo viên"}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Lớp học</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <BookOpen className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{classData.tenLop}</span>
                </div>
                <div className="text-sm text-muted-foreground">Mã lớp: {classData.maLop}</div>
                {classData.moTa && <div className="text-sm text-muted-foreground">{classData.moTa}</div>}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Thống kê</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Lượt xem</span>
                <span className="font-medium">{stats?.luotXem ?? 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Lượt tải</span>
                <span className="font-medium">{stats?.luotTai ?? 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Đánh giá</span>
                <span className="font-medium">
                  {stats?.soSaoTrungBinh ? stats.soSaoTrungBinh.toFixed(1) : "Chưa có"}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Recommendations Section */}
          {document.taiLieuId && <RecommendationsSection documentId={document.taiLieuId} />}
        </div>
      </div>

      {/* Edit Document Dialog */}
      <EditDocumentDialog
        document={document}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onSave={handleUpdateDocument}
      />

      {/* Upload New Version Dialog */}
      <UploadNewVersionDialog
        document={document}
        open={uploadDialogOpen}
        onOpenChange={setUploadDialogOpen}
        onSave={handleUploadNewVersion}
      />
    </div>
  )
}
