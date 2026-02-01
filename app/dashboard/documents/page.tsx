"use client"

import { useEffect, useState } from "react"
import { DocumentCard } from "@/components/documents/document-card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, Search, Filter } from "lucide-react"
import type { TaiLieu, AuthUser } from "@/lib/types"

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<TaiLieu[]>([])
  const [filteredDocuments, setFilteredDocuments] = useState<TaiLieu[]>([])
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [fileTypeFilter, setFileTypeFilter] = useState("all")

  const fetchDocuments = async () => {
    try {
      const response = await fetch("/api/protected/documents")
      if (response.ok) {
        const data = await response.json()
        setDocuments(data.documents)
        setFilteredDocuments(data.documents)
      }
    } catch (error) {
      console.error("Error fetching documents:", error)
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
    fetchDocuments()
  }, [])

  useEffect(() => {
    let filtered = documents

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(
        (doc) =>
          doc.tieuDe.toLowerCase().includes(searchTerm.toLowerCase()) ||
          doc.moTa.toLowerCase().includes(searchTerm.toLowerCase()) ||
          doc.nguoiUpload.hoTen.toLowerCase().includes(searchTerm.toLowerCase()) ||
          doc.the.some((tag) => tag.toLowerCase().includes(searchTerm.toLowerCase())),
      )
    }

    // Filter by file type
    if (fileTypeFilter !== "all") {
      filtered = filtered.filter((doc) => doc.loaiFile.toLowerCase() === fileTypeFilter)
    }

    setFilteredDocuments(filtered)
  }, [searchTerm, fileTypeFilter, documents])

  // Get unique file types for filter
  const fileTypes = Array.from(new Set(documents.map((doc) => doc.loaiFile.toLowerCase())))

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
        <h1 className="text-3xl font-bold text-foreground">Tài liệu</h1>
        <p className="text-muted-foreground">Quản lý và truy cập tài liệu học tập</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Tìm kiếm tài liệu..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex items-center space-x-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={fileTypeFilter} onValueChange={setFileTypeFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Lọc theo loại file" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả loại file</SelectItem>
              {fileTypes.map((type) => (
                <SelectItem key={type} value={type}>
                  {type.toUpperCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {filteredDocuments.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-muted-foreground mb-4">
            {searchTerm || fileTypeFilter !== "all" ? "Không tìm thấy tài liệu nào" : "Chưa có tài liệu nào"}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDocuments.map((document) => (
            <DocumentCard key={document.taiLieuId} document={document} showClass={true} />
          ))}
        </div>
      )}
    </div>
  )
}
