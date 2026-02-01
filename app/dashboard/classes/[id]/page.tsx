"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { DocumentCard } from "@/components/documents/document-card"
import { UploadDocumentDialog } from "@/components/documents/upload-document-dialog"
import { AssignmentCard } from "@/components/assignments/assignment-card"
import { CreateAssignmentDialog } from "@/components/assignments/create-assignment-dialog"
import { Loader2, Users, Calendar, Settings, FileText, AlignLeft as Assignment, Trash2, Trophy, Medal, Award, Trophy as TrophyIcon, BarChart3, TrendingUp } from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts"
import type { LopHoc, AuthUser, TaiLieu, BaiTap } from "@/lib/types"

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

interface Student {
  userId: string
  hoTen: string
  email: string
  anhDaiDien?: string
}

interface TopStudent {
  studentId: string
  studentName: string
  totalScore: number
  totalAssignments: number
  avgScore: number
}

export default function ClassDetailPage() {
  const params = useParams()
  const [classData, setClassData] = useState<LopHoc | null>(null)
  const [students, setStudents] = useState<Student[]>([])
  const [documents, setDocuments] = useState<TaiLieu[]>([])
  const [assignments, setAssignments] = useState<BaiTap[]>([])
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [topStudents, setTopStudents] = useState<TopStudent[]>([])
  const [studentGrade, setStudentGrade] = useState<TopStudent | null>(null)
  const [unsubmittedData, setUnsubmittedData] = useState<any[]>([])

  // Calculate permissions


  const fetchClassData = async () => {
    try {
      const [classResponse, userResponse] = await Promise.all([
        fetch(`/api/protected/classes/${params.id}`, { credentials: "include" }),
        fetch("/api/auth/me", { credentials: "include" }),
      ])

      if (classResponse.ok && userResponse.ok) {
        const classData = await classResponse.json()
        const userData = await userResponse.json()

        setClassData(classData.class)
        setStudents(classData.students)
        setUser(userData.user)
      }
    } catch (error) {
      console.error("Error fetching class data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchDocuments = async () => {
    try {
      const response = await fetch(`/api/protected/documents?lopId=${params.id}`, { credentials: "include" })
      if (response.ok) {
        const data = await response.json()
        setDocuments(data.documents)
      }
    } catch (error) {
      console.error("Error fetching documents:", error)
    }
  }

  const fetchAssignments = async () => {
    try {
      const response = await fetch(`/api/protected/assignments?lopId=${params.id}`, { credentials: "include" })
      if (response.ok) {
        const data = await response.json()
        setAssignments(data.assignments)
      }
    } catch (error) {
      console.error("Error fetching assignments:", error)
    }
  }

  const fetchGrades = async () => {
    try {
      const response = await fetch(`/api/protected/classes/${params.id}/grades`, { credentials: "include" })
      if (response.ok) {
        const data = await response.json()
        setTopStudents(data.topStudents)
        setStudentGrade(data.studentGrade)
      }
    } catch (error) {
      console.error("Error fetching grades:", error)
    }
  }

  const fetchUnsubmittedData = async () => {
    try {
      const response = await fetch(`/api/protected/classes/${params.id}/unsubmitted`, { credentials: "include" })
      if (response.ok) {
        const data = await response.json()
        setUnsubmittedData(data.unsubmittedData)
      }
    } catch (error) {
      console.error("Error fetching unsubmitted data:", error)
    }
  }

  useEffect(() => {
    if (params.id) {
      fetchClassData()
      fetchDocuments()
      fetchAssignments()
      fetchGrades()
    }
  }, [params.id])

  useEffect(() => {
    if (params.id) {
      fetchClassData()
      fetchDocuments()
      fetchAssignments()
      fetchGrades()
    }
  }, [params.id])

  useEffect(() => {
    if (user && classData && params.id) {
      const teacherCheck = user.vaiTro === "Giáo viên" && classData.giaoVien.userId === user.userId
      const adminCheck = user.vaiTro === "Admin"
      if (teacherCheck || adminCheck) {
        fetchUnsubmittedData()
      }
    }
  }, [user, classData, params.id])

  const handleDocumentUploaded = () => {
    fetchDocuments()
  }

  const handleAssignmentCreated = () => {
    fetchAssignments()
  }

  const handleDeleteClass = async () => {
    if (!classData) return
    try {
      const res = await fetch(`/api/protected/classes/${classData.lopId}`, {
        method: "DELETE",
        credentials: "include",
      })
      if (res.ok) {
        alert("Xoá lớp học thành công")
        window.location.href = "/dashboard/classes"
      } else {
        const err = await res.json()
        alert(err.error || "Xoá thất bại")
      }
    } catch (error) {
      alert("Lỗi kết nối khi xoá lớp học")
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!classData) {
    return (
      <div className="text-center py-12">
        <div className="text-muted-foreground">Không tìm thấy lớp học</div>
      </div>
    )
  }

  const teacherCheck = user?.vaiTro === "Giáo viên" && classData?.giaoVien.userId === user.userId
  const adminCheck = user?.vaiTro === "Admin"

  return (
    <div className="space-y-6">
      {/* Class Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="flex items-center space-x-3">
            <h1 className="text-3xl font-bold text-foreground">{classData.tenLop}</h1>
            <Badge variant="secondary">{classData.maLop}</Badge>
          </div>
          <p className="text-muted-foreground">{classData.moTa || "Không có mô tả"}</p>
          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
            <div className="flex items-center space-x-1">
              <Calendar className="h-4 w-4" />
              <span>Tạo ngày {new Date(classData.ngayTao).toLocaleDateString("vi-VN")}</span>
            </div>
            <div className="flex items-center space-x-1">
              <Users className="h-4 w-4" />
              <span>{students.length} sinh viên</span>
            </div>
          </div>
        </div>
        {teacherCheck && (
          <div className="flex space-x-2">
            <Button variant="outline">
              <Settings className="h-4 w-4 mr-2" />
              Cài đặt
            </Button>

            {/* Nút Xoá với AlertDialog đẹp */}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Xoá lớp
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Bạn có chắc muốn xoá lớp học này?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Hành động này không thể hoàn tác. Lớp học và tất cả dữ liệu liên quan sẽ bị xoá vĩnh viễn.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Hủy</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-red-600 hover:bg-red-700"
                    onClick={handleDeleteClass}
                  >
                    Xoá
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>

      {/* Class Content */}
      <Tabs defaultValue="info" className="space-y-4">
        <TabsList>
          <TabsTrigger value="info">Thông tin</TabsTrigger>
          <TabsTrigger value="documents">Tài liệu</TabsTrigger>
          <TabsTrigger value="assignments">Bài tập</TabsTrigger>
      {teacherCheck && <TabsTrigger value="students">Sinh viên</TabsTrigger>}
      {teacherCheck && <TabsTrigger value="grades">Bảng điểm</TabsTrigger>}
      {teacherCheck && <TabsTrigger value="statistics">Thống kê</TabsTrigger>}
        </TabsList>

        <TabsContent value="info" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Thông tin giáo viên</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-3">
                  <Avatar>
                    <AvatarFallback className="bg-primary/10 text-primary border border-primary/20">
                      {classData.giaoVien.hoTen
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{classData.giaoVien.hoTen}</p>
                    <p className="text-sm text-muted-foreground">Giáo viên</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Thống kê lớp học</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Số sinh viên</span>
                  <span className="font-medium">{students.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Tài liệu</span>
                  <span className="font-medium">{documents.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Bài tập</span>
                  <span className="font-medium">{assignments.length}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="documents" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Tài liệu lớp học</h3>
              <p className="text-sm text-muted-foreground">Quản lý tài liệu học tập cho lớp</p>
            </div>
            {teacherCheck && (
              <UploadDocumentDialog lopId={classData.lopId} onDocumentUploaded={handleDocumentUploaded} />
            )}
          </div>

          {documents.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <div className="text-muted-foreground mb-4">Chưa có tài liệu nào</div>
              {teacherCheck && (
                <UploadDocumentDialog lopId={classData.lopId} onDocumentUploaded={handleDocumentUploaded} />
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {documents.map((document) => (
                <DocumentCard key={document.taiLieuId} document={document} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="assignments" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Bài tập lớp học</h3>
              <p className="text-sm text-muted-foreground">Quản lý bài tập và theo dõi tiến độ</p>
            </div>
            {teacherCheck && (
              <CreateAssignmentDialog lopId={classData.lopId} onAssignmentCreated={handleAssignmentCreated} />
            )}
          </div>

          {assignments.length === 0 ? (
            <div className="text-center py-12">
              <Assignment className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <div className="text-muted-foreground mb-4">Chưa có bài tập nào</div>
              {teacherCheck && (
                <CreateAssignmentDialog lopId={classData.lopId} onAssignmentCreated={handleAssignmentCreated} />
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {assignments.map((assignment) => (
                <AssignmentCard key={assignment.baiTapId} assignment={assignment} userRole={user?.vaiTro || ""} />
              ))}
            </div>
          )}
        </TabsContent>

        {teacherCheck && (
          <TabsContent value="students" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Danh sách sinh viên ({students.length})</CardTitle>
                <CardDescription>Quản lý sinh viên trong lớp học</CardDescription>
              </CardHeader>
              <CardContent>
                {students.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">Chưa có sinh viên nào tham gia</div>
                ) : (
                  <div className="space-y-4">
{students.map((student) => (
  <div key={student.userId} className="flex items-center justify-between p-3 border rounded-lg">
    <div className="flex items-center space-x-3">
      <Avatar>
        <AvatarFallback className="bg-primary/10 text-primary border border-primary/20">
          {student.hoTen
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div>
        <p className="font-medium">{student.hoTen}</p>
        <p className="text-sm text-muted-foreground">{student.email}</p>
      </div>
    </div>
    <div className="flex items-center space-x-2">
      <Badge variant="outline">Sinh viên</Badge>

      {user?.userId === student.userId && (
        <Button
          variant="destructive"
          size="sm"
          onClick={async () => {
            if (!classData) return
            if (!confirm("Bạn có chắc muốn rời lớp này?")) return
            try {
              const res = await fetch("/api/protected/classes/leave", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ classId: classData.lopId }),
              })
              if (res.ok) {
                alert("Bạn đã rời lớp thành công")
                // Cập nhật lại danh sách sinh viên
                const updatedClassRes = await fetch(`/api/protected/classes/${classData.lopId}`, { credentials: "include" })
                if (updatedClassRes.ok) {
                  const updatedData = await updatedClassRes.json()
                  setStudents(updatedData.students)
                }
              } else {
                const err = await res.json()
                alert(err.error || "Rời lớp thất bại")
              }
            } catch (error) {
              alert("Lỗi kết nối khi rời lớp")
            }
          }}
        >
          Rời đi
        </Button>
      )}

      {teacherCheck && user?.userId !== student.userId && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm">
              Kick
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Kick sinh viên ra khỏi lớp</AlertDialogTitle>
              <AlertDialogDescription>
                Bạn có chắc muốn kick {student.hoTen} ra khỏi lớp học này? Sinh viên sẽ không thể truy cập vào lớp học nữa.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Hủy</AlertDialogCancel>
              <AlertDialogAction
                className="bg-red-600 hover:bg-red-700"
                onClick={async () => {
                  if (!classData) return
                  try {
                    const res = await fetch("/api/protected/classes/kick", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ classId: classData.lopId, userId: student.userId }),
                    })
                    if (res.ok) {
                      alert("Đã kick sinh viên thành công")
                      // Cập nhật lại danh sách sinh viên
                      const updatedClassRes = await fetch(`/api/protected/classes/${classData.lopId}`, { credentials: "include" })
                      if (updatedClassRes.ok) {
                        const updatedData = await updatedClassRes.json()
                        setStudents(updatedData.students)
                      }
                    } else {
                      const err = await res.json()
                      alert(err.error || "Kick sinh viên thất bại")
                    }
                  } catch (error) {
                    alert("Lỗi kết nối khi kick sinh viên")
                  }
                }}
              >
                Kick
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  </div>
))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {teacherCheck && (
          <TabsContent value="grades" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5" />
                  Bảng điểm lớp học
                </CardTitle>
                <CardDescription>Sinh viên có điểm trung bình cao nhất (cập nhật liên tục)</CardDescription>
              </CardHeader>
              <CardContent>
                {topStudents.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Chưa có bài tập nào được chấm điểm
                  </div>
                ) : (
                  <div className="space-y-4">
                    {topStudents.map((student, index) => {
                      const getRankIcon = (rank: number) => {
                        switch (rank) {
                          case 0:
                            return <TrophyIcon className="h-6 w-6 text-yellow-500" />
                          case 1:
                            return <Medal className="h-6 w-6 text-gray-400" />
                          case 2:
                            return <Award className="h-6 w-6 text-amber-600" />
                          default:
                            return (
                              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold">
                                {rank + 1}
                              </div>
                            )
                        }
                      }

                      const getRankBg = (rank: number) => {
                        switch (rank) {
                          case 0:
                            return "bg-gradient-to-r from-yellow-50 to-yellow-100 border-yellow-200"
                          case 1:
                            return "bg-gradient-to-r from-gray-50 to-gray-100 border-gray-200"
                          case 2:
                            return "bg-gradient-to-r from-amber-50 to-amber-100 border-amber-200"
                          default:
                            return "bg-muted/50"
                        }
                      }

                      return (
                        <div key={student.studentId} className={`flex items-center justify-between p-4 rounded-lg border ${getRankBg(index)}`}>
                          <div className="flex items-center space-x-4">
                            {getRankIcon(index)}
                            <div>
                              <p className="font-medium">{student.studentName}</p>
                              <p className="text-sm text-muted-foreground">
                                {student.totalAssignments} bài tập đã nộp
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-2xl font-bold text-primary">{student.avgScore}</p>
                            <p className="text-sm text-muted-foreground">Điểm trung bình</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {teacherCheck && (
          <TabsContent value="statistics" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Điểm trung bình sinh viên
                  </CardTitle>
                  <CardDescription>
                    Biểu đồ điểm trung bình của tất cả sinh viên trong lớp
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {topStudents.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      Chưa có dữ liệu điểm số
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={topStudents}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis
                          dataKey="studentName"
                          angle={-45}
                          textAnchor="end"
                          height={80}
                          fontSize={12}
                        />
                        <YAxis domain={[0, 10]} />
                        <Tooltip
                          formatter={(value: number) => [value.toFixed(2), 'Điểm trung bình']}
                          labelFormatter={(label) => `Sinh viên: ${label}`}
                        />
                        <Bar dataKey="avgScore" fill="#8884d8" />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Thống kê tổng quan
                  </CardTitle>
                  <CardDescription>
                    Các chỉ số quan trọng về kết quả học tập
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Tổng số sinh viên</span>
                    <span className="text-sm text-muted-foreground">{students.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Sinh viên có điểm</span>
                    <span className="text-sm text-muted-foreground">{topStudents.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Điểm trung bình lớp</span>
                    <span className="text-sm text-muted-foreground">
                      {topStudents.length > 0
                        ? (topStudents.reduce((sum, s) => sum + s.avgScore, 0) / topStudents.length).toFixed(2)
                        : '0.00'
                      }
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Điểm cao nhất</span>
                    <span className="text-sm text-muted-foreground">
                      {topStudents.length > 0 ? topStudents[0].avgScore.toFixed(2) : '0.00'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Điểm thấp nhất</span>
                    <span className="text-sm text-muted-foreground">
                      {topStudents.length > 0 ? topStudents[topStudents.length - 1].avgScore.toFixed(2) : '0.00'}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Sinh viên chưa nộp bài
                </CardTitle>
                <CardDescription>
                  Danh sách sinh viên chưa nộp bài tập sắp đến hạn
                </CardDescription>
              </CardHeader>
              <CardContent>
                {unsubmittedData.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Tất cả sinh viên đã nộp bài hoặc chưa có bài tập nào
                  </div>
                ) : (
                  <div className="space-y-4">
                    {unsubmittedData.map((item) => (
                      <div key={item.baiTapId} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-medium">{item.tieuDe}</h4>
                          <Badge variant="destructive">
                            {item.unsubmittedCount} sinh viên chưa nộp
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">
                          Hạn nộp: {new Date(item.hanNop).toLocaleString('vi-VN')}
                        </p>
                        <div className="space-y-2">
                          {item.unsubmittedStudents.map((student: any) => (
                            <div key={student.userId} className="flex items-center justify-between bg-muted/50 p-2 rounded">
                              <span className="text-sm">{student.hoTen}</span>
                              <span className="text-xs text-muted-foreground">{student.email}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Chi tiết điểm số sinh viên</CardTitle>
                <CardDescription>
                  Bảng thống kê chi tiết điểm số của từng sinh viên
                </CardDescription>
              </CardHeader>
              <CardContent>
                {topStudents.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Chưa có bài tập nào được chấm điểm
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left p-2 font-medium">Sinh viên</th>
                          <th className="text-center p-2 font-medium">Bài tập đã nộp</th>
                          <th className="text-center p-2 font-medium">Tổng điểm</th>
                          <th className="text-center p-2 font-medium">Điểm trung bình</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topStudents.map((student) => (
                          <tr key={student.studentId} className="border-b hover:bg-muted/50">
                            <td className="p-2">{student.studentName}</td>
                            <td className="text-center p-2">{student.totalAssignments}</td>
                            <td className="text-center p-2">{student.totalScore.toFixed(2)}</td>
                            <td className="text-center p-2 font-medium">{student.avgScore.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
