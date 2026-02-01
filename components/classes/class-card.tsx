import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Users, Calendar } from "lucide-react"
import type { LopHoc } from "@/lib/types"

interface ClassCardProps {
  classData: LopHoc
  userRole: string
}

export function ClassCard({ classData, userRole }: ClassCardProps) {
  const isTeacher = userRole === "Giáo viên" && classData.giaoVien.userId
  const studentCount = classData.sinhVienIds.length

  return (
    <Link href={`/dashboard/classes/${classData.lopId}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <CardTitle className="text-lg">{classData.tenLop}</CardTitle>
              <CardDescription className="line-clamp-2">{classData.moTa || "Không có mô tả"}</CardDescription>
            </div>
            <Badge variant="secondary">{classData.maLop}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Avatar className="h-6 w-6">
                <AvatarFallback className="text-xs bg-primary/10 text-primary border border-primary/20">
                  {classData.giaoVien.hoTen
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm text-muted-foreground">{classData.giaoVien.hoTen}</span>
              {isTeacher && <Badge variant="outline">Giáo viên</Badge>}
            </div>

            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <div className="flex items-center space-x-1">
                <Users className="h-4 w-4" />
                <span>{studentCount} sinh viên</span>
              </div>
              <div className="flex items-center space-x-1">
                <Calendar className="h-4 w-4" />
                <span>{new Date(classData.ngayTao).toLocaleDateString("vi-VN")}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
