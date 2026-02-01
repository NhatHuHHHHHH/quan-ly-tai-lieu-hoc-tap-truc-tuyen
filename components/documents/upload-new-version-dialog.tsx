"use client"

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
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Upload, FileText, X } from "lucide-react"
import type { TaiLieu } from "@/lib/types"

interface UploadNewVersionDialogProps {
  document: TaiLieu | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (data: { file: File; tieuDe?: string; moTa?: string }) => Promise<void>
}

export function UploadNewVersionDialog({
  document,
  open,
  onOpenChange,
  onSave
}: UploadNewVersionDialogProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [formData, setFormData] = useState({
    tieuDe: "",
    moTa: ""
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Validate file type
      const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
      if (!allowedTypes.includes(file.type)) {
        alert("Chỉ chấp nhận file PDF hoặc Word (.doc, .docx)")
        return
      }

      // Validate file size (max 50MB)
      if (file.size > 50 * 1024 * 1024) {
        alert("File không được vượt quá 50MB")
        return
      }

      setSelectedFile(file)
    }
  }

  const removeFile = () => {
    setSelectedFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFile) {
      alert("Vui lòng chọn file để tải lên")
      return
    }

    setIsSubmitting(true)

    try {
      await onSave({
        file: selectedFile,
        tieuDe: formData.tieuDe || undefined,
        moTa: formData.moTa || undefined
      })
      onOpenChange(false)
      // Reset form
      setSelectedFile(null)
      setFormData({ tieuDe: "", moTa: "" })
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    } catch (error) {
      console.error("Error uploading new version:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const getFileTypeColor = (fileType: string) => {
    switch (fileType.toLowerCase()) {
      case "pdf":
        return "bg-red-100 text-red-800"
      case "docx":
      case "doc":
        return "bg-blue-100 text-blue-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Tải lên bản mới</DialogTitle>
          <DialogDescription>
            Tải lên phiên bản mới của tài liệu. Phiên bản hiện tại sẽ được lưu vào lịch sử.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            {/* File Upload Section */}
            <div className="space-y-2">
              <Label>File tài liệu mới *</Label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                {!selectedFile ? (
                  <div className="text-center">
                    <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <div className="space-y-2">
                      <p className="text-sm text-gray-600">
                        Kéo thả file vào đây hoặc{" "}
                        <label
                          htmlFor="fileInput"
                          className="text-primary hover:underline font-medium cursor-pointer inline-flex items-center gap-1"
                        >
                          <FileText className="h-4 w-4" />
                          chọn file
                        </label>
                      </p>
                      <p className="text-xs text-gray-500">
                        Hỗ trợ: PDF, DOC, DOCX (tối đa 50MB)
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-8 w-8 text-primary" />
                      <div>
                        <p className="font-medium text-sm">{selectedFile.name}</p>
                        <div className="flex items-center space-x-2 mt-1">
                          <Badge className={getFileTypeColor(selectedFile.type.split('/')[1])}>
                            {selectedFile.type.split('/')[1].toUpperCase()}
                          </Badge>
                          <span className="text-xs text-gray-500">
                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                          </span>
                        </div>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={removeFile}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}
                <input
                  id="fileInput"
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleFileSelect}
                  className="hidden"
                  aria-label="Chọn file tài liệu mới"
                  title="Chọn file tài liệu mới"
                />
              </div>
            </div>

            {/* Optional Metadata Updates */}
            <div className="space-y-4 p-4 bg-blue-50 rounded-lg">
              <h4 className="font-medium text-sm text-blue-900">Cập nhật thông tin (tùy chọn)</h4>
              <p className="text-xs text-blue-700">
                Nếu không nhập, sẽ giữ nguyên thông tin từ phiên bản hiện tại
              </p>

              <div className="space-y-2">
                <Label htmlFor="tieuDe">Tiêu đề mới</Label>
                <Input
                  id="tieuDe"
                  value={formData.tieuDe}
                  onChange={(e) => setFormData(prev => ({ ...prev, tieuDe: e.target.value }))}
                  placeholder={document?.tieuDe || "Nhập tiêu đề mới"}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="moTa">Mô tả mới</Label>
                <Textarea
                  id="moTa"
                  value={formData.moTa}
                  onChange={(e) => setFormData(prev => ({ ...prev, moTa: e.target.value }))}
                  placeholder={document?.moTa || "Mô tả về tài liệu mới"}
                  rows={3}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting || !selectedFile}>
              {isSubmitting ? "Đang tải lên..." : "Tải lên bản mới"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
