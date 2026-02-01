"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import type { NopBai } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Download, Edit, Eye, FileText, Calendar, Clock, User, CheckCircle, AlertTriangle, Filter } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export default function SubmissionsPage() {
  const { id } = useParams<{ id: string }>()
  const [submissions, setSubmissions] = useState<NopBai[]>([])
  const [filteredSubmissions, setFilteredSubmissions] = useState<NopBai[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  // State cho modal chấm điểm
  const [grading, setGrading] = useState<{ nopBaiId: string; hoTen: string; diem?: number; nhanXet?: string } | null>(null)
  const [score, setScore] = useState<number | undefined>()
  const [comment, setComment] = useState("")

  // State cho bộ lọc
  const [statusFilter, setStatusFilter] = useState<string>("all")

  useEffect(() => {
    const fetchSubmissions = async () => {
      try {
        setLoading(true)
        const res = await fetch(`/api/protected/assignments/${id}/submissions`)
        if (!res.ok) {
          const data = await res.json()
          throw new Error(data.error || "Không thể tải danh sách nộp bài")
        }
        const data = await res.json()
        setSubmissions(data.submissions || [])
        setFilteredSubmissions(data.submissions || [])
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    if (id) fetchSubmissions()
  }, [id])

  // Effect để lọc submissions dựa trên statusFilter
  useEffect(() => {
    if (statusFilter === "all") {
      setFilteredSubmissions(submissions)
    } else {
      setFilteredSubmissions(submissions.filter(s => s.trangThai === statusFilter))
    }
  }, [submissions, statusFilter])

  const handleSubmitGrade = async () => {
    if (!grading) return
    try {
      const res = await fetch(
        `/api/protected/assignments/${id}/submissions/${grading.nopBaiId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ diem: score, nhanXet: comment }),
        }
      )
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Không thể chấm bài")
      }

      toast({
        title: "Thành công",
        description: "Chấm bài thành công",
      })

      setGrading(null)
      setScore(undefined)
      setComment("")

      // Reload submissions
      const updated = await fetch(`/api/protected/assignments/${id}/submissions`).then((r) =>
        r.json()
      )
      setSubmissions(updated.submissions || [])
    } catch (err: any) {
      toast({
        title: "Lỗi",
        description: err.message,
        variant: "destructive",
      })
    }
  }

  const openGradingDialog = (submission: NopBai) => {
    setGrading({
      nopBaiId: submission.nopBaiId,
      hoTen: submission.sinhVien.hoTen,
      diem: submission.diem,
      nhanXet: submission.nhanXet
    })
    setScore(submission.diem)
    setComment(submission.nhanXet || "")
  }

  const getStatusBadge = (trangThai: string, submission: NopBai) => {
    // Lấy thông tin bài tập từ API để biết hạn nộp
    // Giả sử submissions có thông tin bài tập hoặc cần fetch riêng
    // Hiện tại tạm thời dùng logic đơn giản
    switch (trangThai) {
      case "Đã chấm":
        return <Badge className="bg-green-100 text-green-800">Đã chấm</Badge>
      case "Nộp muộn":
        return <Badge variant="destructive">Nộp muộn</Badge>
      case "Chưa nộp":
        return <Badge variant="outline" className="text-orange-600 border-orange-600">Chưa nộp</Badge>
      default:
        return <Badge variant="secondary">Chưa chấm</Badge>
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Đang tải danh sách nộp bài...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="text-red-500 mb-2">Lỗi: {error}</div>
          <Button onClick={() => window.location.reload()}>Thử lại</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Danh sách nộp bài</h1>
          <p className="text-muted-foreground mt-1">
            Quản lý và chấm điểm bài nộp của sinh viên
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="px-3 py-1">
            {submissions.length} bài nộp
          </Badge>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <FileText className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Tổng số</p>
                <p className="text-2xl font-bold">{submissions.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <User className="h-5 w-5 text-orange-600" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Chưa nộp</p>
                <p className="text-2xl font-bold">
                  {submissions.filter(s => s.trangThai === "Chưa nộp").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-yellow-600" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Chưa chấm</p>
                <p className="text-2xl font-bold">
                  {submissions.filter(s => s.trangThai === "Chưa chấm").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Đã chấm</p>
                <p className="text-2xl font-bold">
                  {submissions.filter(s => s.trangThai === "Đã chấm").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Nộp muộn</p>
                <p className="text-2xl font-bold">
                  {submissions.filter(s => s.trangThai === "Nộp muộn").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter className="h-5 w-5" />
            <span>Bộ lọc</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4">
            <div className="space-y-2">
              <Label htmlFor="status-filter">Trạng thái</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Chọn trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="Chưa nộp">Chưa nộp</SelectItem>
                  <SelectItem value="Chưa chấm">Chưa chấm</SelectItem>
                  <SelectItem value="Đã chấm">Đã chấm</SelectItem>
                  <SelectItem value="Nộp muộn">Nộp muộn</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Badge variant="outline" className="px-3 py-1">
                {filteredSubmissions.length} kết quả
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Submissions Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Danh sách bài nộp</h2>
          <Badge variant="outline" className="px-3 py-1">
            {filteredSubmissions.length} bài nộp
          </Badge>
        </div>

        {filteredSubmissions.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-muted-foreground mb-2">
                {statusFilter === "all" ? "Chưa có bài nộp nào" : "Không có bài nộp phù hợp"}
              </h3>
              <p className="text-sm text-muted-foreground text-center">
                {statusFilter === "all"
                  ? "Các sinh viên sẽ xuất hiện ở đây khi họ nộp bài tập."
                  : "Thử thay đổi bộ lọc để xem các bài nộp khác."
                }
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSubmissions.map((submission) => (
              <Card key={submission.nopBaiId} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                        {submission.sinhVien.hoTen.split(' ').map(n => n[0]).join('').toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">{submission.sinhVien.hoTen}</h3>
                        <p className="text-sm text-muted-foreground">{submission.nopBaiId}</p>
                      </div>
                    </div>
                    {getStatusBadge(submission.trangThai, submission)}
                  </div>

                  <div className="space-y-3">
                    {submission.trangThai !== "Chưa nộp" && (
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>Nộp: {new Date(submission.ngayNop).toLocaleDateString("vi-VN")}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-medium">Điểm:</span>
                        {submission.diem !== undefined ? (
                          <span className="text-lg font-bold text-green-600">{submission.diem}/10</span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </div>
                    </div>

                    {submission.trangThai !== "Chưa nộp" && (
                      <div className="flex space-x-2 pt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          asChild
                        >
                          <a
                            href={submission.duongDanBaiNop}
                            download={submission.tenFile || submission.duongDanBaiNop.split('/').pop()}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Tải xuống
                          </a>
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          className="flex-1"
                          onClick={() => openGradingDialog(submission)}
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          {submission.trangThai === "Đã chấm" ? "Sửa điểm" : "Chấm điểm"}
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Grading Dialog */}
      <Dialog open={grading !== null} onOpenChange={(open) => !open && setGrading(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Edit className="h-5 w-5" />
              <span>Chấm điểm bài nộp</span>
            </DialogTitle>
            <DialogDescription>
              {grading?.hoTen} ({grading?.nopBaiId})
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="score">Điểm số (0-10)</Label>
              <Input
                id="score"
                type="number"
                min="0"
                max="10"
                step="0.1"
                value={score ?? ""}
                onChange={(e) => setScore(e.target.value ? Number(e.target.value) : undefined)}
                placeholder="Nhập điểm số"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="comment">Nhận xét</Label>
              <Textarea
                id="comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Nhập nhận xét cho bài nộp..."
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setGrading(null)}>
              Hủy
            </Button>
            <Button onClick={handleSubmitGrade} className="bg-primary hover:bg-primary/90">
              Lưu điểm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
