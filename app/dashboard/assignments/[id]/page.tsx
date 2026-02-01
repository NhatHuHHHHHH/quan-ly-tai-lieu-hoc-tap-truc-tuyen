"use client"

import type React from "react"
import { useEffect, useState, useRef } from "react"
import { useParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Calendar, Clock, FileText, Upload, Download, CheckCircle, Trash2, File, Edit } from "lucide-react"
import { CommentSection } from "@/components/interactions/comment-section"
import { EditAssignmentDialog } from "@/components/assignments/edit-assignment-dialog"
import type { BaiTap, LopHoc, AuthUser, NopBai } from "@/lib/types"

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

export default function AssignmentDetailPage() {
  const params = useParams()
  const [assignment, setAssignment] = useState<BaiTap | null>(null)
  const [classData, setClassData] = useState<LopHoc | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [userSubmission, setUserSubmission] = useState<NopBai | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submissionUrl, setSubmissionUrl] = useState("")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [editDialogOpen, setEditDialogOpen] = useState(false)

  useEffect(() => {
    const fetchAssignmentData = async () => {
      try {
        const [assignmentResponse, userResponse] = await Promise.all([
          fetch(`/api/protected/assignments/${params.id}`, { credentials: "include" }),
          fetch("/api/auth/me", { credentials: "include" }),
        ])

        if (assignmentResponse.ok && userResponse.ok) {
          const assignmentData = await assignmentResponse.json()
          const userData = await userResponse.json()

          setAssignment(assignmentData.assignment)
          setClassData(assignmentData.class)
          setUser(userData.user)
          setUserSubmission(assignmentData.userSubmission)
        }
      } catch (error) {
        console.error("Error fetching assignment data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    if (params.id) fetchAssignmentData()
  }, [params.id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!assignment) return

    // Kiểm tra thời hạn nộp
    const now = new Date()
    const dueDate = new Date(assignment.hanNop)
    if (now > dueDate) {
      setError("Bài tập đã hết hạn nộp")
      return
    }

    setIsSubmitting(true)
    setError("")
    setSuccess("")

    try {
      const formData = new FormData()
      if (selectedFile) {
        formData.append("file", selectedFile)
      } else {
        formData.append("duongDanBaiNop", submissionUrl)
      }

      const response = await fetch(`/api/protected/assignments/${params.id}/submissions`, {
        method: "POST",
        body: formData,
      })

      const data = await response.json()
      if (response.ok) {
        setSuccess("Nộp bài thành công!")
        setSubmissionUrl("")
        setSelectedFile(null)
        window.location.reload()
      } else {
        setError(data.error || "Nộp bài thất bại")
      }
    } catch {
      setError("Lỗi kết nối. Vui lòng thử lại.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateAssignment = async (data: Partial<BaiTap>) => {
    try {
      const response = await fetch(`/api/protected/assignments/${params.id}`, {
        method: "PUT",
        body: data as FormData,
        credentials: "include"
      })

      if (response.ok) {
        const updatedData = await response.json()
        setAssignment(updatedData.assignment)
        alert("Cập nhật bài tập thành công!")
      } else {
        const errorData = await response.json()
        alert(errorData.error || "Cập nhật thất bại")
      }
    } catch (error) {
      console.error("Error updating assignment:", error)
      alert("Lỗi kết nối khi cập nhật bài tập")
    }
  }

  const handleDeleteAssignment = async () => {
    if (!assignment) return
    try {
      const res = await fetch(`/api/protected/assignments/${assignment.baiTapId}`, {
        method: "DELETE",
        credentials: "include",
      })
      if (res.ok) {
        alert("Xoá bài tập thành công")
        window.location.href = `/dashboard/classes/${classData?.lopId}`
      } else {
        const err = await res.json()
        alert(err.error || "Xoá thất bại")
      }
    } catch {
      alert("Lỗi kết nối khi xoá bài tập")
    }
  }

  const handleDeleteSubmission = async () => {
    if (!userSubmission) return
    try {
      const response = await fetch(`/api/protected/submissions/${userSubmission.nopBaiId}`, {
        method: "DELETE",
      })
      if (response.ok) {
        setSuccess("Hủy nộp bài thành công!")
        setUserSubmission(null)
        window.location.reload()
      } else {
        const data = await response.json()
        setError(data.error || "Hủy nộp thất bại")
      }
    } catch {
      setError("Lỗi kết nối. Vui lòng thử lại.")
    }
  }

  const formatDueDate = (date: Date) =>
    date.toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })

  const getStatusBadge = () => {
    if (!assignment) return null
    const now = new Date()
    const dueDate = new Date(assignment.hanNop)
    const isOverdue = now > dueDate

    if (userSubmission) {
      if (userSubmission.trangThai === "Đã chấm") {
        return <Badge className="bg-green-100 text-green-800">Đã chấm điểm</Badge>
      }
      if (userSubmission.trangThai === "Nộp muộn") {
        return <Badge variant="destructive">Nộp muộn</Badge>
      }
      return <Badge className="bg-blue-100 text-blue-800">Đã nộp</Badge>
    }

    if (isOverdue) return <Badge variant="destructive">Hết hạn</Badge>
    const isNearDue = dueDate.getTime() - now.getTime() < 24 * 60 * 60 * 1000
    if (isNearDue) return <Badge className="bg-yellow-100 text-yellow-800">Sắp hết hạn</Badge>
    return <Badge variant="outline">Đang mở</Badge>
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!assignment || !classData) {
    return (
      <div className="text-center py-12">
        <div className="text-muted-foreground">Không tìm thấy bài tập</div>
      </div>
    )
  }

  const isTeacher = user?.vaiTro === "Giáo viên" && assignment.giaoVien.userId === user.userId
  const isAdmin = user?.vaiTro === "Admin"
  const isStudent = user?.vaiTro === "Sinh viên"
  const now = new Date()
  const dueDate = new Date(assignment.hanNop)
  const isOverdue = now > dueDate
  const canSubmit = isStudent && (!userSubmission || userSubmission.trangThai !== "Đã chấm") && !isOverdue
  const canEditAssignment = isTeacher // Chỉ giáo viên tạo bài tập mới có thể chỉnh sửa
  const canDeleteAssignment = isTeacher // Chỉ giáo viên tạo bài tập mới có thể xóa

  return (
    <div className="space-y-6">
      {/* Assignment Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-2 flex-1">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-secondary/10 rounded-lg">
              <FileText className="h-6 w-6 text-secondary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">{assignment.tieuDe}</h1>
              <div className="flex items-center space-x-2 mt-1">
                {getStatusBadge()}
                <Badge variant="outline">{classData.tenLop}</Badge>
              </div>
            </div>
          </div>
        </div>

        {canEditAssignment && (
          <div className="flex space-x-2">
            <Button variant="outline" onClick={() => setEditDialogOpen(true)}>
              <Edit className="h-4 w-4 mr-2" />
              Chỉnh sửa
            </Button>
            <Button variant="outline" asChild>
              <a href={`/dashboard/assignments/${assignment.baiTapId}/submissions`}>Xem bài nộp</a>
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 className="h-4 w-4 mr-2" /> Xoá
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Bạn có chắc muốn xoá bài tập này?</AlertDialogTitle>
                  <AlertDialogDescription>Hành động này không thể hoàn tác.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Huỷ</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-red-600 hover:bg-red-700"
                    onClick={handleDeleteAssignment}
                  >
                    Xoá
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Nội dung bài tập</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none">
                <p className="whitespace-pre-wrap">{assignment.noiDung}</p>
              </div>
            </CardContent>
          </Card>

          {assignment.tepDinhKem && assignment.tepDinhKem.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Tệp đính kèm</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {assignment.tepDinhKem.map((attachment, index) => {
                    const fileUrl =
                      attachment.startsWith("http") || attachment.startsWith("/uploads")
                        ? attachment
                        : `/uploads/${attachment}`

                    const fileName = attachment.split("/").pop() || attachment

                    return (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <span className="text-sm truncate">{fileName}</span>
                        <Button size="sm" variant="outline" asChild>
                          <a href={fileUrl} download={fileName} target="_blank" rel="noopener noreferrer">
                            <Download className="h-4 w-4 mr-2" />
                            Tải xuống
                          </a>
                        </Button>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Student Submission Form */}
          {canSubmit && (
            <Card>
              <CardHeader>
                <CardTitle>{userSubmission ? "Nộp lại bài" : "Nộp bài"}</CardTitle>
                <CardDescription>
                  {userSubmission
                    ? "Nộp lại bài tập của bạn trước hạn chót. Bài nộp cũ sẽ được thay thế."
                    : "Nộp bài tập của bạn trước hạn chót"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  {error && (
                    <Alert variant="destructive">
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}
                  {success && (
                    <Alert className="border-green-200 bg-green-50 text-green-800">
                      <AlertDescription>{success}</AlertDescription>
                    </Alert>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="submissionUrl">Đường dẫn bài nộp *</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="submissionUrl"
                        value={selectedFile ? selectedFile.name : submissionUrl}
                        onChange={(e) => setSubmissionUrl(e.target.value)}
                        placeholder="https://example.com/your-submission.pdf"
                        required={!selectedFile}
                        disabled={isSubmitting}
                        aria-label="Đường dẫn bài nộp"
                        title="Đường dẫn bài nộp"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="p-2 rounded border hover:bg-gray-100"
                        aria-label="Chọn file bài nộp"
                        title="Chọn file bài nộp"
                      >
                        <File className="h-5 w-5" />
                      </button>
                      <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files?.length) {
                            setSelectedFile(e.target.files[0])
                            setSubmissionUrl("")
                          }
                        }}
                        accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
                        aria-label="Chọn file bài nộp"
                        title="Chọn file bài nộp"
                      />
                    </div>
                  </div>

                  {/* Display selected file name */}
                  {selectedFile && (
                    <div className="space-y-2">
                      <Label>File đã chọn</Label>
                      <div className="flex items-center gap-3 p-3 border rounded-lg bg-muted/30">
                        <File className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{selectedFile.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Đang nộp...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-4 w-4" />
                        Nộp bài
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Current Submission Display */}
          {userSubmission && userSubmission.trangThai !== "Đã chấm" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Bài nộp hiện tại
                </CardTitle>
                <CardDescription>
                  Chi tiết bài nộp của bạn
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
                  <div className="flex items-center gap-3">
                    <File className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">
                        {userSubmission.tenFile || userSubmission.duongDanBaiNop.split('/').pop() || 'File đã nộp'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Nộp vào {new Date(userSubmission.ngayNop).toLocaleDateString("vi-VN")}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    asChild
                  >
                    <a
                      href={userSubmission.duongDanBaiNop.startsWith('http') || userSubmission.duongDanBaiNop.startsWith('/') ? userSubmission.duongDanBaiNop : `/uploads/${userSubmission.duongDanBaiNop}`}
                      download={userSubmission.tenFile || userSubmission.duongDanBaiNop.split('/').pop()}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Xem
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Overdue Assignment Notice */}
          {isOverdue && isStudent && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <Clock className="h-5 w-5" />
                  Bài tập đã hết hạn
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Bài tập này đã quá hạn nộp vào {formatDueDate(dueDate)}.
                  Bạn vẫn có thể xem chi tiết bài tập và các tệp đính kèm, nhưng không thể nộp bài nữa.
                </p>
              </CardContent>
            </Card>
          )}

          {/* Student's Submission Status */}
          {userSubmission && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <span>Bài nộp của bạn</span>
                  </div>
                  {userSubmission.trangThai !== "Đã chấm" && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">
                          <Trash2 className="h-4 w-4 mr-2" />
                          Hủy nộp
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Bạn có chắc muốn hủy nộp bài tập này?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Hành động này sẽ xóa bài nộp hiện tại và cho phép bạn nộp lại. Bạn sẽ không thể hoàn tác.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Không</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-red-600 hover:bg-red-700"
                            onClick={handleDeleteSubmission}
                          >
                            Có, hủy nộp
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm font-medium text-muted-foreground">Trạng thái</div>
                    <div className="mt-1">
                      <Badge
                        variant={
                          userSubmission.trangThai === "Đã chấm"
                            ? "default"
                            : userSubmission.trangThai === "Nộp muộn"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {userSubmission.trangThai}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-muted-foreground">Ngày nộp</div>
                    <div className="mt-1">
                      {new Date(userSubmission.ngayNop).toLocaleDateString("vi-VN")}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-sm font-medium text-muted-foreground">Bài nộp</div>
                  <div className="mt-1">
                    <div className="text-sm text-gray-600">
                      File đã được nộp thành công
                    </div>
                  </div>
                </div>

                {userSubmission.trangThai === "Đã chấm" && (
                  <>
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">Điểm</div>
                      <div className="mt-1 text-2xl font-bold text-primary">
                        {userSubmission.diem}/10
                      </div>
                    </div>
                    {userSubmission.nhanXet && (
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">Nhận xét</div>
                        <div className="mt-1 p-3 bg-muted rounded-lg">
                          <p className="whitespace-pre-wrap">{userSubmission.nhanXet}</p>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {/* Comment Section */}
          {isStudent && isOverdue ? (
            <Card>
              <CardHeader>
                <CardTitle>Thảo luận</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Phần thảo luận không khả dụng cho bài tập đã hết hạn.
                </p>
              </CardContent>
            </Card>
          ) : (
            <CommentSection baiTapId={assignment.baiTapId} />
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Thông tin bài tập</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm font-medium text-muted-foreground">Hạn nộp</div>
                <div className="mt-1 flex items-center space-x-2">
                  <Clock className="h-4 w-4" />
                  <span className={isOverdue ? "text-destructive" : ""}>
                    {formatDueDate(dueDate)}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-sm font-medium text-muted-foreground">Ngày tạo</div>
                <div className="mt-1 flex items-center space-x-2">
                  <Calendar className="h-4 w-4" />
                  <span>{new Date(assignment.ngayTao).toLocaleDateString("vi-VN")}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Giáo viên</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-3">
                <Avatar>
                  <AvatarFallback className="bg-primary/10 text-primary border border-primary/20">
                    {assignment.giaoVien.hoTen
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{assignment.giaoVien.hoTen}</p>
                  <p className="text-sm text-muted-foreground">Giáo viên</p>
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
                <div className="font-medium">{classData.tenLop}</div>
                <div className="text-sm text-muted-foreground">Mã lớp: {classData.maLop}</div>
                {classData.moTa && (
                  <div className="text-sm text-muted-foreground">{classData.moTa}</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Edit Assignment Dialog */}
      <EditAssignmentDialog
        assignment={assignment}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onSave={handleUpdateAssignment}
      />
    </div>
  )
}
