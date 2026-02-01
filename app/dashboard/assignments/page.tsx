"use client"

import { useEffect, useState } from "react"
import { AssignmentCard } from "@/components/assignments/assignment-card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, Search, Filter } from "lucide-react"
import type { BaiTap, AuthUser } from "@/lib/types"

export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState<BaiTap[]>([])
  const [filteredAssignments, setFilteredAssignments] = useState<BaiTap[]>([])
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")

  const fetchAssignments = async () => {
    try {
      const response = await fetch("/api/protected/assignments")
      if (response.ok) {
        const data = await response.json()
        setAssignments(data.assignments)
        setFilteredAssignments(data.assignments)
      }
    } catch (error) {
      console.error("Error fetching assignments:", error)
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
    fetchAssignments()
  }, [])

  useEffect(() => {
    let filtered = assignments

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(
        (assignment) =>
          assignment.tieuDe.toLowerCase().includes(searchTerm.toLowerCase()) ||
          assignment.noiDung.toLowerCase().includes(searchTerm.toLowerCase()) ||
          assignment.giaoVien.hoTen.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    // Filter by status
    if (statusFilter !== "all") {
      const now = new Date()
      filtered = filtered.filter((assignment) => {
        const dueDate = new Date(assignment.hanNop)
        const isOverdue = now > dueDate
        const isNearDue = !isOverdue && dueDate.getTime() - now.getTime() < 24 * 60 * 60 * 1000

        switch (statusFilter) {
          case "open":
            return !isOverdue
          case "overdue":
            return isOverdue
          case "near-due":
            return isNearDue
          default:
            return true
        }
      })
    }

    setFilteredAssignments(filtered)
  }, [searchTerm, statusFilter, assignments])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Bài tập</h1>
        <p className="text-muted-foreground">Quản lý và theo dõi bài tập</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Tìm kiếm bài tập..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex items-center space-x-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Lọc theo trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả</SelectItem>
              <SelectItem value="open">Đang mở</SelectItem>
              <SelectItem value="near-due">Sắp hết hạn</SelectItem>
              <SelectItem value="overdue">Quá hạn</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {filteredAssignments.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-muted-foreground mb-4">
            {searchTerm || statusFilter !== "all" ? "Không tìm thấy bài tập nào" : "Chưa có bài tập nào"}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAssignments.map((assignment) => (
            <AssignmentCard key={assignment.baiTapId} assignment={assignment} userRole={user?.vaiTro || ""} />
          ))}
        </div>
      )}
    </div>
  )
}
