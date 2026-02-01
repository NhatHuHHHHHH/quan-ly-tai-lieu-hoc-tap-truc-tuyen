"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FileText, Tag, BookOpen, Star, Eye, ExternalLink } from "lucide-react"
import Link from "next/link"

interface RecommendedDocument {
  taiLieuId: string
  tieuDe: string
  moTa: string
  duongDan: string
  loaiFile: string
  chuongMuc: string
  tags: string[]
  ngayUpload: string
  luotXem: number
  soSaoTrungBinh: number
  relevanceScore: number
  lopInfo: {
    tenLop: string
    lopId: string
  }
}

interface RecommendationsSectionProps {
  documentId: string
}

export function RecommendationsSection({ documentId }: RecommendationsSectionProps) {
  const [recommendations, setRecommendations] = useState<RecommendedDocument[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchRecommendations = async () => {
      try {
        const res = await fetch(`/api/protected/documents/recommendations/${documentId}`, {
          credentials: "include"
        })

        if (res.ok) {
          const data = await res.json()
          setRecommendations(data.recommendations)
        }
      } catch (error) {
        console.error("Error fetching recommendations:", error)
      } finally {
        setIsLoading(false)
      }
    }

    if (documentId) {
      fetchRecommendations()
    }
  }, [documentId])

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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN')
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Tài liệu liên quan
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <div className="animate-pulse text-muted-foreground">Đang tải gợi ý...</div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (recommendations.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Tài liệu liên quan
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4 text-muted-foreground">
            Không có tài liệu liên quan
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Tài liệu liên quan
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {recommendations.map((doc) => (
          <div key={doc.taiLieuId} className="border rounded-lg p-4 hover:bg-accent/50 transition-colors">
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1 min-w-0">
                <Link
                  href={`/dashboard/documents/${doc.taiLieuId}`}
                  className="font-medium text-foreground hover:text-primary line-clamp-2"
                >
                  {doc.tieuDe}
                </Link>
                <div className="flex items-center gap-2 mt-1">
                  <Badge className={getFileTypeColor(doc.loaiFile)} variant="secondary">
                    {doc.loaiFile.toUpperCase()}
                  </Badge>
                  {doc.chuongMuc && (
                    <Badge variant="outline" className="text-xs">
                      {doc.chuongMuc}
                    </Badge>
                  )}
                </div>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link href={`/dashboard/documents/${doc.taiLieuId}`}>
                  <ExternalLink className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            {doc.moTa && (
              <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                {doc.moTa}
              </p>
            )}

            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
              <BookOpen className="h-3 w-3" />
              <span>{doc.lopInfo.tenLop}</span>
            </div>

            {doc.tags && doc.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-2">
                {doc.tags.slice(0, 3).map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs flex items-center gap-1">
                    <Tag className="h-2 w-2" />
                    {tag}
                  </Badge>
                ))}
                {doc.tags.length > 3 && (
                  <Badge variant="secondary" className="text-xs">
                    +{doc.tags.length - 3}
                  </Badge>
                )}
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <Eye className="h-3 w-3" />
                  {doc.luotXem || 0}
                </span>
                {doc.soSaoTrungBinh && (
                  <span className="flex items-center gap-1">
                    <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                    {doc.soSaoTrungBinh.toFixed(1)}
                  </span>
                )}
              </div>
              <span>{formatDate(doc.ngayUpload)}</span>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
