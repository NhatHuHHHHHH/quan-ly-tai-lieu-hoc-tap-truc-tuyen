"use client"

import { useState, useEffect } from "react"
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
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Upload, X } from "lucide-react"
import { format } from "date-fns"
import { vi } from "date-fns/locale"
import type { BaiTap } from "@/lib/types"

interface EditAssignmentDialogProps {
  assignment: BaiTap | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (data: Partial<BaiTap>) => Promise<void>
}

export function EditAssignmentDialog({
  assignment,
  open,
  onOpenChange,
  onSave
}: EditAssignmentDialogProps) {
  const [formData, setFormData] = useState({
    tieuDe: "",
    noiDung: "",
    hanNop: new Date(),
    tepDinhKem: [] as string[]
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])

  useEffect(() => {
    if (assignment && open) {
      setFormData({
        tieuDe: assignment.tieuDe,
        noiDung: assignment.noiDung,
        hanNop: new Date(assignment.hanNop),
        tepDinhKem: assignment.tepDinhKem || []
      })
      setSelectedFiles([])
    }
  }, [assignment, open])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files)
      setSelectedFiles(prev => [...prev, ...files])
    }
  }

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index))
  }

  const removeExistingFile = (fileUrl: string) => {
    setFormData(prev => ({
      ...prev,
      tepDinhKem: prev.tepDinhKem.filter(f => f !== fileUrl)
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const formDataToSend = new FormData()

      // Thêm dữ liệu text
      formDataToSend.append("tieuDe", formData.tieuDe)
      formDataToSend.append("noiDung", formData.noiDung)
      formDataToSend.append("hanNop", formData.hanNop.toISOString())

      // Thêm file đính kèm hiện tại
      formData.tepDinhKem.forEach(file => {
        formDataToSend.append("existingFiles", file)
      })

      // Thêm file mới
      selectedFiles.forEach(file => {
        formDataToSend.append("files", file)
      })

      await onSave(formDataToSend as any)
      onOpenChange(false)
    } catch (error) {
      console.error("Error updating assignment:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Chỉnh sửa bài tập</DialogTitle>
          <DialogDescription>
            Cập nhật thông tin bài tập. Những thay đổi sẽ được lưu tự động.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tieuDe">Tiêu đề bài tập *</Label>
              <Input
                id="tieuDe"
                value={formData.tieuDe}
                onChange={(e) => setFormData(prev => ({ ...prev, tieuDe: e.target.value }))}
                placeholder="Nhập tiêu đề bài tập"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="noiDung">Nội dung bài tập *</Label>
              <Textarea
                id="noiDung"
                value={formData.noiDung}
                onChange={(e) => setFormData(prev => ({ ...prev, noiDung: e.target.value }))}
                placeholder="Mô tả chi tiết yêu cầu của bài tập"
                rows={6}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Hạn nộp *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(formData.hanNop, "PPP", { locale: vi })}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={formData.hanNop}
                    onSelect={(date) => date && setFormData(prev => ({ ...prev, hanNop: date }))}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>Tệp đính kèm</Label>

              {/* File hiện tại */}
              {formData.tepDinhKem.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Tệp hiện tại:</Label>
                  {formData.tepDinhKem.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-2 border rounded">
                      <span className="text-sm truncate">{file.split('/').pop()}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeExistingFile(file)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {/* File mới */}
              {selectedFiles.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Tệp mới:</Label>
                  {selectedFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-2 border rounded">
                      <span className="text-sm truncate">{file.name}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <Input
                  type="file"
                  multiple
                  onChange={handleFileSelect}
                  className="hidden"
                  id="file-upload"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip,.rar"
                />
                <Label htmlFor="file-upload" className="cursor-pointer">
                  <Button type="button" variant="outline" size="sm" asChild>
                    <span>
                      <Upload className="h-4 w-4 mr-2" />
                      Thêm tệp
                    </span>
                  </Button>
                </Label>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
