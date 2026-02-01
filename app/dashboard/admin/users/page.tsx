"use client"

import { useEffect, useState } from "react"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
  CardFooter,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Loader2, Trash2, Edit, UserPlus, Search, ChevronLeft, ChevronRight, Users, UserCheck, GraduationCap, Shield, BarChart3, RefreshCw } from "lucide-react"
import type { NguoiDung } from "@/lib/types"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog"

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

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

// Component Avatar đơn giản để hiển thị chữ cái đầu của tên
const Avatar = ({ name }: { name: string }) => (
  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-semibold text-primary border border-primary/20">
    {name?.charAt(0).toUpperCase() || "?"}
  </div>
)

export default function UsersPage() {
  const [users, setUsers] = useState<NguoiDung[]>([])
  const [stats, setStats] = useState<{ role: string; totalUsers: number }[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [openDialog, setOpenDialog] = useState(false)
  const [editUser, setEditUser] = useState<NguoiDung | null>(null)

  const [form, setForm] = useState({
    hoTen: "",
    email: "",
    matKhau: "",
    vaiTro: "Sinh viên",
  })

  // State cho tìm kiếm và phân trang
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const limit = 5 // Số lượng người dùng mỗi trang

  // Hàm fetch dữ liệu người dùng từ API
  const fetchUsers = async () => {
    setIsLoading(true)
    try {
      const res = await fetch("/api/protected/admin/users", { credentials: "include" })
      if (res.ok) {
        const data = await res.json()
        setUsers(data.users)
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách người dùng:", err)
    } finally {
      setIsLoading(false)
    }
  }

  // Hàm fetch thống kê từ API
  const fetchStats = async () => {
    try {
      const res = await fetch("/api/protected/admin/stats", { credentials: "include" })
      if (res.ok) {
        const data = await res.json()
        setStats(data.stats)
      }
    } catch (err) {
      console.error("Lỗi khi tải thống kê:", err)
    }
  }

  useEffect(() => {
    fetchUsers()
    fetchStats()
  }, [])

  // Hàm xử lý lưu (Thêm mới/Cập nhật)
  const handleSave = async () => {
    const url = "/api/protected/admin/users"
    const method = editUser ? "PUT" : "POST"
    const body = editUser
      ? { userId: editUser.userId, hoTen: form.hoTen, vaiTro: form.vaiTro }
      : form

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    })
    if (res.ok) {
      setOpenDialog(false)
      setEditUser(null)
      setForm({ hoTen: "", email: "", matKhau: "", vaiTro: "Sinh viên" })
      fetchUsers()
      fetchStats()
    } else {
      alert("Lưu thất bại")
    }
  }

  // Hàm xử lý xoá
  const handleDelete = async (userId: string) => {
    const res = await fetch(`/api/protected/admin/users?userId=${userId}`, {
      method: "DELETE",
      credentials: "include",
    })
    if (res.ok) {
      fetchUsers()
      fetchStats()
    } else {
      alert("Xoá thất bại")
    }
  }

  // Component Badge cho vai trò với màu sắc hiện đại
  const getRoleBadge = (role: string) => {
    const baseClasses = "font-semibold text-xs px-3 py-1.5 rounded-full border shadow-sm"
    switch (role) {
      case "Admin":
        return <Badge variant="outline" className={`${baseClasses} bg-gradient-to-r from-red-50 to-red-100 text-red-700 border-red-200 dark:from-red-950 dark:to-red-900 dark:text-red-300 dark:border-red-800`}>Admin</Badge>
      case "Giáo viên":
        return <Badge variant="outline" className={`${baseClasses} bg-gradient-to-r from-blue-50 to-blue-100 text-blue-700 border-blue-200 dark:from-blue-950 dark:to-blue-900 dark:text-blue-300 dark:border-blue-800`}>Giáo viên</Badge>
      case "Sinh viên":
        return <Badge variant="outline" className={`${baseClasses} bg-gradient-to-r from-green-50 to-green-100 text-green-700 border-green-200 dark:from-green-950 dark:to-green-900 dark:text-green-300 dark:border-green-800`}>Sinh viên</Badge>
      default:
        return <Badge variant="secondary" className={baseClasses}>{role}</Badge>
    }
  }

  // Lọc và phân trang
  const filteredUsers = users.filter(
    (u) =>
      u.hoTen.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  )
  const totalPages = Math.ceil(filteredUsers.length / limit) || 1
  const paginatedUsers = filteredUsers.slice((page - 1) * limit, page * limit)

  const goToPage = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage)
    }
  }

  // Tính toán thống kê
  const totalUsers = users.length
  const adminCount = users.filter(u => u.vaiTro === "Admin").length
  const teacherCount = users.filter(u => u.vaiTro === "Giáo viên").length
  const studentCount = users.filter(u => u.vaiTro === "Sinh viên").length

  // Màn hình loading
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Đang tải dữ liệu...</span>
      </div>
    )
  }

  // Giao diện chính
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Quản lý người dùng</h1>
          <p className="text-muted-foreground mt-2">
            Thêm mới, chỉnh sửa hoặc xoá thông tin người dùng trong hệ thống.
          </p>
        </div>
        <Button onClick={() => { fetchUsers(); fetchStats(); }} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Làm mới
        </Button>
      </div>

      {/* Thống kê */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-l-4 border-l-primary bg-gradient-to-br from-primary/5 to-primary/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tổng người dùng</CardTitle>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUsers}</div>
            <p className="text-xs text-muted-foreground">Người dùng đã đăng ký</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-500 bg-gradient-to-br from-red-50 to-red-100 dark:from-red-950 dark:to-red-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Admin</CardTitle>
            <Shield className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{adminCount}</div>
            <p className="text-xs text-muted-foreground">Quản trị viên</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-blue-500 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Giáo viên</CardTitle>
            <UserCheck className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{teacherCount}</div>
            <p className="text-xs text-muted-foreground">Giảng viên</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sinh viên</CardTitle>
            <GraduationCap className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{studentCount}</div>
            <p className="text-xs text-muted-foreground">Học sinh</p>
          </CardContent>
        </Card>
      </div>

      {/* Biểu đồ thống kê */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Thống kê người dùng theo vai trò
          </CardTitle>
          <CardDescription>
            Biểu đồ cột hiển thị số lượng người dùng theo từng vai trò trong hệ thống
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis
                  dataKey="role"
                  tick={{ fontSize: 12 }}
                  tickFormatter={(value) => {
                    switch (value) {
                      case "Admin": return "Admin"
                      case "Giáo viên": return "Giáo viên"
                      case "Sinh viên": return "Sinh viên"
                      default: return value
                    }
                  }}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value, name) => [value, "Số lượng"]}
                  labelFormatter={(label) => {
                    switch (label) {
                      case "Admin": return "Admin"
                      case "Giáo viên": return "Giáo viên"
                      case "Sinh viên": return "Sinh viên"
                      default: return label
                    }
                  }}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                    color: 'black'
                  }}
                  itemStyle={{ color: "black" }}
                />
                <Bar
                  dataKey="totalUsers"
                  fill="#ef4444"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="relative w-full sm:max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm theo tên hoặc email..."
                  className="pl-9"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                />
              </div>
              <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                <DialogTrigger asChild>
                  <Button
                    className="w-full sm:w-auto"
                    onClick={() => {
                      setEditUser(null)
                      setForm({ hoTen: "", email: "", matKhau: "", vaiTro: "Sinh viên" })
                    }}
                  >
                    <UserPlus className="h-4 w-4 mr-2" /> Thêm người dùng
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>{editUser ? "Chỉnh sửa thông tin" : "Thêm người dùng mới"}</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-2">
                    <div className="space-y-2">
                      <Label htmlFor="hoTen">Họ tên</Label>
                      <Input id="hoTen" value={form.hoTen} onChange={(e) => setForm({ ...form, hoTen: e.target.value })} />
                    </div>
                    {!editUser && (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="email">Email</Label>
                          <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="matKhau">Mật khẩu</Label>
                          <Input id="matKhau" type="password" value={form.matKhau} onChange={(e) => setForm({ ...form, matKhau: e.target.value })} />
                        </div>
                      </>
                    )}
                    <div className="space-y-2">
                      <Label>Vai trò</Label>
                      <Select value={form.vaiTro} onValueChange={(val) => setForm({ ...form, vaiTro: val })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Chọn vai trò" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Sinh viên">Sinh viên</SelectItem>
                          <SelectItem value="Giáo viên">Giáo viên</SelectItem>
                          <SelectItem value="Admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setOpenDialog(false)}>Huỷ</Button>
                    <Button onClick={handleSave}>{editUser ? "Lưu thay đổi" : "Thêm mới"}</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            <div className="border rounded-lg overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="w-[300px]">Người dùng</TableHead>
                    <TableHead>Vai trò</TableHead>
                    <TableHead className="text-right">Hành động</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedUsers.length > 0 ? paginatedUsers.map((u) => (
                    <TableRow key={u.userId} className="hover:bg-muted/30">
                      <TableCell>
                        <div className="flex items-center gap-4">
                          <Avatar name={u.hoTen} />
                          <div>
                            <div className="font-medium text-foreground">{u.hoTen}</div>
                            <div className="text-xs text-muted-foreground">{u.email}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{getRoleBadge(u.vaiTro)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setEditUser(u)
                              setForm({ hoTen: u.hoTen, email: u.email, matKhau: "", vaiTro: u.vaiTro })
                              setOpenDialog(true)
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Xác nhận xoá</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Bạn có chắc muốn xoá người dùng <strong>{u.hoTen}</strong>? Hành động này không thể hoàn tác.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Huỷ</AlertDialogCancel>
                                <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => handleDelete(u.userId)}>
                                  Xoá
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  )) : (
                    <TableRow>
                        <TableCell colSpan={3} className="h-24 text-center">
                            Không tìm thấy kết quả.
                        </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
          <CardFooter className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Hiển thị <strong>{paginatedUsers.length}</strong> trên tổng số <strong>{filteredUsers.length}</strong> người dùng
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page === 1} onClick={() => goToPage(page - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="outline" disabled={page === totalPages} onClick={() => goToPage(page + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardFooter>
        </Card>
    </div>
  )
}
