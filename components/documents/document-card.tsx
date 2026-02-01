import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { FileText, Download, Calendar, User } from "lucide-react"
import type { TaiLieu } from "@/lib/types"

interface DocumentCardProps {
  document: TaiLieu
  showClass?: boolean
}

export function DocumentCard({ document, showClass = false }: DocumentCardProps) {
  const getFileIcon = (fileType: string) => {
    return <FileText className="h-5 w-5" />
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

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3 flex-1">
            <div className="p-2 bg-primary/10 rounded-lg">{getFileIcon(document.loaiFile)}</div>
            <div className="flex-1 min-w-0">
              <CardTitle className="text-lg line-clamp-2">{document.tieuDe}</CardTitle>
              <CardDescription className="line-clamp-2">{document.moTa || "Không có mô tả"}</CardDescription>
            </div>
          </div>
          <Badge className={getFileTypeColor(document.loaiFile)}>{document.loaiFile.toUpperCase()}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {document.chuongMuc && (
            <div className="text-sm text-muted-foreground">
              <span className="font-medium">Chương mục:</span> {document.chuongMuc}
            </div>
          )}

          {document.the && document.the.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {document.the.map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center space-x-1">
              <User className="h-4 w-4" />
              <span>{document.nguoiUpload.hoTen}</span>
            </div>
            <div className="flex items-center space-x-1">
              <Calendar className="h-4 w-4" />
              <span>{new Date(document.ngayUpload).toLocaleDateString("vi-VN")}</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <Link
              href={`/dashboard/documents/${document.taiLieuId}`}
              className="text-primary hover:underline text-sm font-medium"
            >
              Xem chi tiết
            </Link>
            <a
              href={document.duongDan}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1 text-primary hover:underline text-sm"
            >
              <Download className="h-4 w-4" />
              <span>Tải xuống</span>
            </a>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
