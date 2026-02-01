import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Calendar, Clock, User, FileText } from "lucide-react"
import type { BaiTap } from "@/lib/types"

interface AssignmentCardProps {
  assignment: BaiTap
  userRole: string
}

export function AssignmentCard({ assignment, userRole }: AssignmentCardProps) {
  const now = new Date()
  const dueDate = new Date(assignment.hanNop)
  const isOverdue = now > dueDate
  const isNearDue = !isOverdue && dueDate.getTime() - now.getTime() < 24 * 60 * 60 * 1000 // Less than 24 hours

  const getStatusBadge = () => {
    if (isOverdue) {
      return <Badge variant="destructive">Quá hạn</Badge>
    }
    if (isNearDue) {
      return (
        <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
          Sắp hết hạn
        </Badge>
      )
    }
    return <Badge variant="outline">Đang mở</Badge>
  }

  const formatDueDate = (date: Date) => {
    return date.toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  return (
    <Link href={`/dashboard/assignments/${assignment.baiTapId}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3 flex-1">
              <div className="p-2 bg-secondary/10 rounded-lg">
                <FileText className="h-5 w-5 text-secondary" />
              </div>
              <div className="flex-1 min-w-0">
                <CardTitle className="text-lg line-clamp-2">{assignment.tieuDe}</CardTitle>
                <CardDescription className="line-clamp-2">{assignment.noiDung}</CardDescription>
              </div>
            </div>
            {getStatusBadge()}
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <div className="flex items-center space-x-1">
                <User className="h-4 w-4" />
                <span>{assignment.giaoVien.hoTen}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Calendar className="h-4 w-4" />
                <span>{new Date(assignment.ngayTao).toLocaleDateString("vi-VN")}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t">
              <div className="flex items-center space-x-1 text-sm">
                <Clock className="h-4 w-4" />
                <span
                  className={isOverdue ? "text-destructive" : isNearDue ? "text-yellow-600" : "text-muted-foreground"}
                >
                  Hạn nộp: {formatDueDate(dueDate)}
                </span>
              </div>
              {assignment.tepDinhKem && assignment.tepDinhKem.length > 0 && (
                <Badge variant="outline" className="text-xs">
                  {assignment.tepDinhKem.length} tệp đính kèm
                </Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
