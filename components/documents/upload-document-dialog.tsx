"use client"

import type React from "react"
import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Upload, Loader2, X, File } from "lucide-react"

interface UploadDocumentDialogProps {
  lopId: string
  onDocumentUploaded: () => void
}

export function UploadDocumentDialog({ lopId, onDocumentUploaded }: UploadDocumentDialogProps) {
  const [open, setOpen] = useState(false)
  const [tieuDe, setTieuDe] = useState("")
  const [moTa, setMoTa] = useState("")
  const [loaiFile, setLoaiFile] = useState("")
  const [chuongMuc, setChuongMuc] = useState("")
  const [the, setThe] = useState<string[]>([])
  const [newTag, setNewTag] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [duongDan, setDuongDan] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileIconClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0]
      setSelectedFile(file)
      setLoaiFile(file.name.split(".").pop()?.toLowerCase() || "")
      setDuongDan(file.name) // hiển thị tên file ở ô đường dẫn
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const formData = new FormData()
      formData.append("tieuDe", tieuDe)
      formData.append("moTa", moTa)
      formData.append("loaiFile", loaiFile)
      formData.append("lopId", lopId)
      formData.append("chuongMuc", chuongMuc)
      formData.append("the", JSON.stringify(the))

      if (selectedFile) {
        formData.append("file", selectedFile)
      } else if (duongDan) {
        formData.append("duongDan", duongDan)
      } else {
        setError("Vui lòng chọn file hoặc nhập đường dẫn file")
        setIsLoading(false)
        return
      }

      const response = await fetch("/api/protected/documents", {
        method: "POST",
        body: formData,
      })

      const data = await response.json()

      if (response.ok) {
        setOpen(false)
        resetForm()
        onDocumentUploaded()
      } else {
        setError(data.error || "Tải lên tài liệu thất bại")
      }
    } catch (error) {
      setError("Lỗi kết nối. Vui lòng thử lại.")
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setTieuDe("")
    setMoTa("")
    setDuongDan("")
    setLoaiFile("")
    setChuongMuc("")
    setThe([])
    setNewTag("")
    setError("")
    setSelectedFile(null)
  }

  const addTag = () => {
    if (newTag.trim() && !the.includes(newTag.trim())) {
      setThe([...the, newTag.trim()])
      setNewTag("")
    }
  }

  const removeTag = (tagToRemove: string) => {
    setThe(the.filter((tag) => tag !== tagToRemove))
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault()
      addTag()
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Upload className="h-4 w-4 mr-2" />
          Tải lên tài liệu
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Tải lên tài liệu mới</DialogTitle>
          <DialogDescription>Thêm tài liệu học tập cho lớp học</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Tiêu đề */}
            <div className="grid gap-2">
              <Label htmlFor="tieuDe">Tiêu đề tài liệu *</Label>
              <Input
                id="tieuDe"
                value={tieuDe}
                onChange={(e) => setTieuDe(e.target.value)}
                placeholder="Nhập tiêu đề tài liệu"
                required
                disabled={isLoading}
              />
            </div>

            {/* Đường dẫn file */}
            <div className="grid gap-2">
              <Label htmlFor="duongDan">Đường dẫn file</Label>
              <div className="relative">
                <Input
                  id="duongDan"
                  value={duongDan}
                  onChange={(e) => setDuongDan(e.target.value)}
                  placeholder="https://example.com/document.pdf"
                  disabled={isLoading || selectedFile !== null}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={handleFileIconClick}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-gray-700"
                  title="Chọn file từ máy tính"
                >
                  <File className="h-5 w-5" />
                </button>
              </div>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                onChange={handleFileChange}
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
              />
            </div>

            {/* Loại file */}
            <div className="grid gap-2">
              <Label htmlFor="loaiFile">Loại file</Label>
              <Input
                id="loaiFile"
                value={loaiFile}
                onChange={(e) => setLoaiFile(e.target.value)}
                placeholder="pdf, docx, pptx... (tự động từ URL hoặc file)"
                disabled={isLoading}
              />
            </div>

            {/* Chương mục */}
            <div className="grid gap-2">
              <Label htmlFor="chuongMuc">Chương mục</Label>
              <Input
                id="chuongMuc"
                value={chuongMuc}
                onChange={(e) => setChuongMuc(e.target.value)}
                placeholder="Chương 1: Giới thiệu"
                disabled={isLoading}
              />
            </div>

            {/* Mô tả */}
            <div className="grid gap-2">
              <Label htmlFor="moTa">Mô tả</Label>
              <Textarea
                id="moTa"
                value={moTa}
                onChange={(e) => setMoTa(e.target.value)}
                placeholder="Mô tả nội dung tài liệu"
                disabled={isLoading}
              />
            </div>

            {/* Tags */}
            <div className="grid gap-2">
              <Label htmlFor="tags">Thẻ (Tags)</Label>
              <div className="flex gap-2">
                <Input
                  id="tags"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Nhập thẻ và nhấn Enter"
                  disabled={isLoading}
                />
                <Button type="button" onClick={addTag} disabled={isLoading || !newTag.trim()}>
                  Thêm
                </Button>
              </div>
              {the.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {the.map((tag) => (
                    <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                      {tag}
                      <X className="h-3 w-3 cursor-pointer" onClick={() => removeTag(tag)} />
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isLoading}>
              Hủy
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang tải lên...
                </>
              ) : (
                "Tải lên"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
