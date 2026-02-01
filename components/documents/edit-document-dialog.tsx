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
import { Badge } from "@/components/ui/badge"
import { X, Tag } from "lucide-react"
import type { TaiLieu } from "@/lib/types"

interface EditDocumentDialogProps {
  document: TaiLieu | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (data: Partial<TaiLieu>) => Promise<void>
}

export function EditDocumentDialog({
  document,
  open,
  onOpenChange,
  onSave
}: EditDocumentDialogProps) {
  const [formData, setFormData] = useState({
    tieuDe: "",
    moTa: "",
    chuongMuc: "",
    the: [] as string[]
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [newTag, setNewTag] = useState("")

  useEffect(() => {
    if (document && open) {
      setFormData({
        tieuDe: document.tieuDe,
        moTa: document.moTa || "",
        chuongMuc: document.chuongMuc || "",
        the: document.the || []
      })
      setNewTag("")
    }
  }, [document, open])

  const addTag = () => {
    if (newTag.trim() && !formData.the.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        the: [...prev.the, newTag.trim()]
      }))
      setNewTag("")
    }
  }

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      the: prev.the.filter(tag => tag !== tagToRemove)
    }))
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault()
      addTag()
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      await onSave(formData)
      onOpenChange(false)
    } catch (error) {
      console.error("Error updating document:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Chỉnh sửa tài liệu</DialogTitle>
          <DialogDescription>
            Cập nhật thông tin tài liệu. Những thay đổi sẽ được lưu tự động.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tieuDe">Tiêu đề tài liệu *</Label>
              <Input
                id="tieuDe"
                value={formData.tieuDe}
                onChange={(e) => setFormData(prev => ({ ...prev, tieuDe: e.target.value }))}
                placeholder="Nhập tiêu đề tài liệu"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="moTa">Mô tả</Label>
              <Textarea
                id="moTa"
                value={formData.moTa}
                onChange={(e) => setFormData(prev => ({ ...prev, moTa: e.target.value }))}
                placeholder="Mô tả về tài liệu (không bắt buộc)"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="chuongMuc">Chương mục</Label>
              <Input
                id="chuongMuc"
                value={formData.chuongMuc}
                onChange={(e) => setFormData(prev => ({ ...prev, chuongMuc: e.target.value }))}
                placeholder="Ví dụ: Chương 1, Bài 2, v.v."
              />
            </div>

            <div className="space-y-2">
              <Label>Thẻ (Tags)</Label>
              <div className="flex gap-2">
                <Input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Nhập thẻ và nhấn Enter"
                  className="flex-1"
                />
                <Button type="button" onClick={addTag} variant="outline">
                  Thêm
                </Button>
              </div>

              {formData.the.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {formData.the.map((tag) => (
                    <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                      <Tag className="h-3 w-3" />
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="ml-1 hover:bg-destructive/20 rounded-full p-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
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
