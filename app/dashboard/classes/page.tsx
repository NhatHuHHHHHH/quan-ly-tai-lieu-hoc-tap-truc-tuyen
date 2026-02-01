"use client"

import { useEffect, useState } from "react"
import { ClassCard } from "@/components/classes/class-card"
import { CreateClassDialog } from "@/components/classes/create-class-dialog"
import { JoinClassDialog } from "@/components/classes/join-class-dialog"
import { Input } from "@/components/ui/input"
import { Loader2, Search } from "lucide-react"
import type { LopHoc, AuthUser } from "@/lib/types"

export default function ClassesPage() {
  const [classes, setClasses] = useState<LopHoc[]>([])
  const [filteredClasses, setFilteredClasses] = useState<LopHoc[]>([])
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

  const fetchClasses = async () => {
    try {
      const response = await fetch("/api/protected/classes")
      if (response.ok) {
        const data = await response.json()
        setClasses(data.classes)
        setFilteredClasses(data.classes)
      }
    } catch (error) {
      console.error("Error fetching classes:", error)
    }
  }

  const fetchUser = async () => {
    try {
      const response = await fetch("/api/auth/me")
      if (response.ok) {
        const data = await response.json()
        setUser(data.user)
      }
    } catch (error) {
      console.error("Error fetching user:", error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchUser()
    fetchClasses()
  }, [])

  useEffect(() => {
    if (searchTerm) {
      const filtered = classes.filter(
        (cls) =>
          cls.tenLop.toLowerCase().includes(searchTerm.toLowerCase()) ||
          cls.maLop.toLowerCase().includes(searchTerm.toLowerCase()) ||
          cls.giaoVien.hoTen.toLowerCase().includes(searchTerm.toLowerCase()),
      )
      setFilteredClasses(filtered)
    } else {
      setFilteredClasses(classes)
    }
  }, [searchTerm, classes])

  const handleClassCreated = () => {
    fetchClasses()
  }

  const handleClassJoined = () => {
    fetchClasses()
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Lớp học của tôi</h1>
          <p className="text-muted-foreground">Quản lý và tham gia các lớp học</p>
        </div>
        <div className="flex space-x-2">
          {user?.vaiTro === "Sinh viên" && <JoinClassDialog onClassJoined={handleClassJoined} />}
          {user?.vaiTro === "Giáo viên" && <CreateClassDialog onClassCreated={handleClassCreated} />}
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Tìm kiếm lớp học..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {filteredClasses.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-muted-foreground mb-4">
            {searchTerm ? "Không tìm thấy lớp học nào" : "Chưa có lớp học nào"}
          </div>
          {!searchTerm && user?.vaiTro === "Giáo viên" && <CreateClassDialog onClassCreated={handleClassCreated} />}
          {!searchTerm && user?.vaiTro === "Sinh viên" && <JoinClassDialog onClassJoined={handleClassJoined} />}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClasses.map((classData) => (
            <ClassCard key={classData.lopId} classData={classData} userRole={user?.vaiTro || ""} />
          ))}
        </div>
      )}
    </div>
  )
}
