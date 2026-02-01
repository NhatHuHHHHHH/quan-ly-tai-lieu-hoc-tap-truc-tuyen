"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import { UserPlus, Loader2 } from "lucide-react"

interface JoinClassDialogProps {
  onClassJoined: () => void
}

export function JoinClassDialog({ onClassJoined }: JoinClassDialogProps) {
  const [open, setOpen] = useState(false)
  const [maLop, setMaLop] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const response = await fetch("/api/protected/classes/join", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ maLop }),
      })

      const data = await response.json()

      if (response.ok) {
        setOpen(false)
        setMaLop("")
        onClassJoined()
      } else {
        setError(data.error || "Tham gia lớp học thất bại")
      }
    } catch (error) {
      setError("Lỗi kết nối. Vui lòng thử lại.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <UserPlus className="h-4 w-4 mr-2" />
          Tham gia lớp
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Tham gia lớp học</DialogTitle>
          <DialogDescription>Nhập mã lớp để tham gia lớp học</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="grid gap-2">
              <Label htmlFor="maLop">Mã lớp</Label>
              <Input
                id="maLop"
                value={maLop}
                onChange={(e) => setMaLop(e.target.value)}
                placeholder="Nhập mã lớp (ví dụ: WEB2025)"
                required
                disabled={isLoading}
              />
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
                  Đang tham gia...
                </>
              ) : (
                "Tham gia"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
