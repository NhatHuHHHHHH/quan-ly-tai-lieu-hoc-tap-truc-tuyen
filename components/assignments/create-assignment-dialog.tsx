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
  DialogTrigger,
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Plus, Loader2, X, File } from "lucide-react"

interface CreateAssignmentDialogProps {
  lopId: string
  onAssignmentCreated: () => void
}

export function CreateAssignmentDialog({ lopId, onAssignmentCreated }: CreateAssignmentDialogProps) {
  const [open, setOpen] = useState(false)
  const [tieuDe, setTieuDe] = useState("")
  const [noiDung, setNoiDung] = useState("")
  const [hanNop, setHanNop] = useState("")
  const [tepDinhKem, setTepDinhKem] = useState<string[]>([]) // chỉ lưu link ngoài
  const [newAttachment, setNewAttachment] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]) // lưu file thực tế
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileIconClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files)
      setSelectedFiles(filesArray)
      setNewAttachment("") // không đẩy tên file vào link
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const formData = new FormData()
      formData.append("tieuDe", tieuDe)
      formData.append("noiDung", noiDung)
      formData.append("lopId", lopId)
      formData.append("hanNop", hanNop)

      if (tepDinhKem.length > 0) {
        formData.append("tepDinhKem", JSON.stringify(tepDinhKem))
      }

      selectedFiles.forEach((file) => {
        formData.append("files", file)
      })

      const response = await fetch("/api/protected/assignments", {
        method: "POST",
        body: formData,
      })

      const data = await response.json()

      if (response.ok) {
        setOpen(false)
        resetForm()
        onAssignmentCreated()
      } else {
        setError(data.error || "Tạo bài tập thất bại")
      }
    } catch (error) {
      setError("Lỗi kết nối. Vui lòng thử lại.")
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setTieuDe("")
    setNoiDung("")
    setHanNop("")
    setTepDinhKem([])
    setNewAttachment("")
    setError("")
    setSelectedFiles([])
  }

  const addAttachment = () => {
    if (newAttachment.trim() && !tepDinhKem.includes(newAttachment.trim())) {
      setTepDinhKem([...tepDinhKem, newAttachment.trim()])
      setNewAttachment("")
    }
  }

  const removeAttachment = (attachmentToRemove: string) => {
    setTepDinhKem(tepDinhKem.filter((attachment) => attachment !== attachmentToRemove))
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault()
      addAttachment()
    }
  }

  const getDefaultDueDate = () => {
    const date = new Date()
    date.setDate(date.getDate() + 7)
    return date.toISOString().slice(0, 16)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Tạo bài tập
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Tạo bài tập mới</DialogTitle>
          <DialogDescription>Tạo bài tập cho lớp học</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="grid gap-2">
              <Label htmlFor="tieuDe">Tiêu đề bài tập *</Label>
              <Input
                id="tieuDe"
                value={tieuDe}
                onChange={(e) => setTieuDe(e.target.value)}
                placeholder="Nhập tiêu đề bài tập"
                required
                disabled={isLoading}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="noiDung">Nội dung bài tập *</Label>
              <Textarea
                id="noiDung"
                value={noiDung}
                onChange={(e) => setNoiDung(e.target.value)}
                placeholder="Mô tả chi tiết yêu cầu bài tập"
                required
                disabled={isLoading}
                rows={4}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="hanNop">Hạn nộp *</Label>
              <Input
                id="hanNop"
                type="datetime-local"
                value={hanNop || getDefaultDueDate()}
                onChange={(e) => setHanNop(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="attachments">Tệp đính kèm</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="attachments"
                  value={selectedFiles.length > 0 ? selectedFiles.map(f => f.name).join(", ") : newAttachment}
                  onChange={(e) => setNewAttachment(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Nhập URL link ngoài hoặc chọn file"
                  disabled={isLoading}
                  className="flex-1"
                />
                <button
                  type="button"
                  onClick={handleFileIconClick}
                  className="p-2 rounded border border-gray-300 hover:bg-gray-100"
                  title="Chọn tệp từ máy tính"
                >
                  <File className="h-5 w-5" />
                </button>
              </div>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                onChange={handleFileChange}
                multiple
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
              />
            </div>

            {tepDinhKem.length > 0 && (
              <div className="space-y-2 mt-2">
                {tepDinhKem.map((attachment, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                    <span className="text-sm truncate">{attachment}</span>
                    <X
                      className="h-4 w-4 cursor-pointer text-muted-foreground hover:text-foreground"
                      onClick={() => removeAttachment(attachment)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isLoading}>
              Hủy
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang tạo...
                </>
              ) : (
                "Tạo bài tập"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
