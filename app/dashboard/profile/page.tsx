"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/components/ui/use-toast"
import { useAuth } from "@/lib/auth"
import type { NguoiDung, LopHoc } from "@/lib/types"
import { Loader2, User, Shield, GraduationCap, Calendar, Key, BookOpen, Upload, Eye, EyeOff } from "lucide-react"

export default function ProfilePage() {
  const router = useRouter()
  const { toast } = useToast()
  const { token } = useAuth()

  const [user, setUser] = useState<NguoiDung | null>(null)
  const [classes, setClasses] = useState<LopHoc[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Form states
  const [personalForm, setPersonalForm] = useState({
    hoTen: "",
    email: "",
  })

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  })

  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)

  useEffect(() => {
    fetchUserData()
  }, [])

  const fetchUserData = async () => {
    setIsLoading(true)
    try {
      const res = await fetch("/api/auth/me", { credentials: "include" })
      if (res.ok) {
        const data = await res.json()
        const userData = data.user as NguoiDung
        setUser(userData)
        setPersonalForm({
          hoTen: userData.hoTen || "",
          email: userData.email || "",
        })
        setAvatarPreview(userData.anhDaiDien || null)

        // Fetch classes if user has lopIds
        if (userData.lopIds && userData.lopIds.length > 0) {
          await fetchClasses(userData.lopIds)
        }
      }
    } catch (err) {
      console.error("Lỗi khi tải dữ liệu người dùng:", err)
      toast({
        variant: "destructive",
        title: "Lỗi",
        description: "Không thể tải thông tin tài khoản.",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const fetchClasses = async (lopIds: string[]) => {
    try {
      const res = await fetch(`/api/protected/classes?ids=${lopIds.join(",")}`, { credentials: "include" })
      if (res.ok) {
        const data = await res.json()
        setClasses(data.classes || [])
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách lớp:", err)
    }
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setAvatarFile(file)
      const reader = new FileReader()
      reader.onload = () => setAvatarPreview(reader.result as string)
      reader.readAsDataURL(file)
    }
  }

  const handlePersonalUpdate = async () => {
    if (!token || !user) return

    setIsUpdating(true)
    try {
      let avatarUrl = user.anhDaiDien

      // Upload avatar if changed
      if (avatarFile) {
        const formData = new FormData()
        formData.append("avatar", avatarFile)
        const uploadRes = await fetch("/api/protected/user/upload-avatar", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        })
        if (uploadRes.ok) {
          const uploadData = await uploadRes.json()
          avatarUrl = uploadData.avatarUrl
        } else {
          throw new Error("Upload avatar thất bại")
        }
      }

      const res = await fetch("/api/protected/user/update", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          hoTen: personalForm.hoTen,
          email: personalForm.email,
          anhDaiDien: avatarUrl,
        }),
      })

      if (res.ok) {
        toast({
          title: "Cập nhật thành công",
          description: "Thông tin cá nhân đã được cập nhật.",
        })
        await fetchUserData()
        setAvatarFile(null)
      } else {
        throw new Error("Cập nhật thất bại")
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Lỗi",
        description: err instanceof Error ? err.message : "Không thể cập nhật thông tin.",
      })
    } finally {
      setIsUpdating(false)
    }
  }

  const handlePasswordChange = async () => {
    if (!token) return

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast({
        variant: "destructive",
        title: "Lỗi",
        description: "Mật khẩu xác nhận không khớp.",
      })
      return
    }

    setIsUpdating(true)
    try {
      const res = await fetch("/api/protected/user/change-password", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      })

      if (res.ok) {
        toast({
          title: "Thành công",
          description: "Mật khẩu đã được thay đổi.",
        })
        setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" })
      } else {
        const errorData = await res.json()
        throw new Error(errorData.message || "Thay đổi mật khẩu thất bại")
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Lỗi",
        description: err instanceof Error ? err.message : "Không thể thay đổi mật khẩu.",
      })
    } finally {
      setIsUpdating(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (!token) return

    if (!confirm("Bạn có chắc chắn muốn xóa tài khoản của mình? Hành động này không thể hoàn tác.")) {
      return
    }
    setIsDeleting(true)
    try {
      const res = await fetch("/api/protected/user/delete", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        toast({
          title: "Tài khoản đã bị xóa",
          description: "Tài khoản của bạn đã được xóa thành công.",
        })
        router.push("/login")
      } else {
        throw new Error("Xóa tài khoản thất bại")
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Lỗi",
        description: err instanceof Error ? err.message : "Không thể xóa tài khoản.",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "Admin": return <Shield className="h-4 w-4" />
      case "Giáo viên": return <User className="h-4 w-4" />
      case "Sinh viên": return <GraduationCap className="h-4 w-4" />
      default: return <User className="h-4 w-4" />
    }
  }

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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Đang tải thông tin tài khoản...</span>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Không thể tải thông tin tài khoản.</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Thông tin tài khoản</h1>
          <p className="text-muted-foreground mt-2">
            Quản lý thông tin cá nhân, bảo mật và các lớp học của bạn.
          </p>
        </div>
      </div>

      <Tabs defaultValue="personal" className="space-y-6">
        <TabsList className={`grid w-full ${user.vaiTro === "Sinh viên" ? "grid-cols-3" : "grid-cols-2"}`}>
          <TabsTrigger value="personal">Thông tin cá nhân</TabsTrigger>
          <TabsTrigger value="security">Bảo mật</TabsTrigger>
          {user.vaiTro === "Sinh viên" && <TabsTrigger value="classes">Lớp học</TabsTrigger>}
        </TabsList>

        <TabsContent value="personal" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Thông tin cá nhân
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center space-x-6">
                <div className="relative">
                  <Avatar className="w-24 h-24">
                    <AvatarImage src={avatarPreview || user.anhDaiDien} />
                    <AvatarFallback className="bg-primary/10 text-primary border border-primary/20 text-2xl font-bold">
                      {user.hoTen
                        ? user.hoTen
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()
                        : "?"}
                    </AvatarFallback>
                  </Avatar>
                  <label htmlFor="avatar-upload" className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-1 cursor-pointer hover:bg-primary/90">
                    <Upload className="h-4 w-4" />
                  </label>
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                    aria-label="Upload avatar"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Nhấp vào biểu tượng upload để thay đổi ảnh đại diện</p>
                  <p className="text-xs text-muted-foreground">Định dạng: JPG, PNG. Kích thước tối đa: 5MB</p>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="hoTen">Họ và tên</Label>
                  <Input
                    id="hoTen"
                    value={personalForm.hoTen}
                    onChange={(e) => setPersonalForm({ ...personalForm, hoTen: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={personalForm.email}
                    onChange={(e) => setPersonalForm({ ...personalForm, email: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Vai trò</Label>
                  <div className="flex items-center gap-2">
                    {getRoleIcon(user.vaiTro)}
                    {getRoleBadge(user.vaiTro)}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Ngày tạo tài khoản</Label>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    {new Date(user.ngayTao).toLocaleDateString('vi-VN')}
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button onClick={handlePersonalUpdate} disabled={isUpdating}>
                  {isUpdating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Lưu thay đổi
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" />
                Thay đổi mật khẩu
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Mật khẩu hiện tại</Label>
                <div className="relative">
                  <Input
                    id="currentPassword"
                    type={showPassword ? "text" : "password"}
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPassword">Mật khẩu mới</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Xác nhận mật khẩu mới</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                />
              </div>
              <div className="flex justify-end">
                <Button onClick={handlePasswordChange} disabled={isUpdating}>
                  {isUpdating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Thay đổi mật khẩu
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="classes" className="space-y-6">
          {user.vaiTro === "Sinh viên" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Lớp học của bạn
                </CardTitle>
              </CardHeader>
              <CardContent>
                {classes.length > 0 ? (
                  <div className="space-y-4">
                    {classes.map((lop) => (
                      <div key={lop.lopId} className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <h3 className="font-medium">{lop.tenLop}</h3>
                          <p className="text-sm text-muted-foreground">{lop.moTa}</p>
                          <p className="text-xs text-muted-foreground">Mã lớp: {lop.maLop}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">{lop.giaoVien.hoTen}</p>
                          <p className="text-xs text-muted-foreground">Giáo viên</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">Bạn chưa tham gia lớp học nào.</p>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="text-destructive">Vùng nguy hiểm</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Khi xóa tài khoản, tất cả dữ liệu của bạn sẽ bị xóa vĩnh viễn và không thể khôi phục.
          </p>
          <Button variant="destructive" onClick={handleDeleteAccount} disabled={isDeleting}>
            {isDeleting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Xóa tài khoản
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
