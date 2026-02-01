"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { MessageCircle, Send, Trash2, Edit, Check, X } from "lucide-react"
import { useAuth } from "@/lib/auth"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

interface Comment {
  _id: string
  binhLuanId: string
  noiDung: string
  ngayTao: string
  nguoiBinhLuan: {
    userId: string
    hoTen: string
    vaiTro: string
  }
}

interface CommentSectionProps {
  taiLieuId?: string
  baiTapId?: string
}

export function CommentSection({ taiLieuId, baiTapId }: CommentSectionProps) {
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState("")
  const [loading, setLoading] = useState(false)
  const [editingComment, setEditingComment] = useState<string | null>(null)
  const [editContent, setEditContent] = useState("")
  const { user } = useAuth()

  useEffect(() => {
    fetchComments()
  }, [taiLieuId, baiTapId])

  const fetchComments = async () => {
    try {
      const params = new URLSearchParams()
      if (taiLieuId) params.append("taiLieuId", taiLieuId)
      if (baiTapId) params.append("baiTapId", baiTapId)

      const response = await fetch(`/api/protected/comments?${params}`)
      if (response.ok) {
        const data = await response.json()
        setComments(data)
      }
    } catch (error) {
      console.error("Lỗi khi tải bình luận:", error)
    }
  }

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return
    setLoading(true)
    try {
      const response = await fetch("/api/protected/comments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ noiDung: newComment, taiLieuId, baiTapId }),
      })
      if (response.ok) {
        setNewComment("")
        fetchComments()
      }
    } catch (error) {
      console.error("Lỗi khi gửi bình luận:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteComment = async (commentId: string) => {
    try {
      const response = await fetch(`/api/protected/comments/${commentId}`, {
        method: "DELETE",
      })
      if (response.ok) {
        fetchComments()
      }
    } catch (error) {
      console.error("Lỗi khi xóa bình luận:", error)
    }
  }

  const handleEditComment = (comment: Comment) => {
    // Kiểm tra thời gian (chỉ được sửa trong 10 phút)
    const now = new Date()
    const commentTime = new Date(comment.ngayTao)
    const diffInMinutes = (now.getTime() - commentTime.getTime()) / (1000 * 60)

    if (diffInMinutes > 10) {
      alert("Không thể sửa bình luận sau 10 phút")
      return
    }

    setEditingComment(comment._id)
    setEditContent(comment.noiDung)
  }

  const handleSaveEdit = async (commentId: string) => {
    if (!editContent.trim()) return

    try {
      const response = await fetch(`/api/protected/comments/${commentId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ noiDung: editContent }),
      })
      if (response.ok) {
        setEditingComment(null)
        setEditContent("")
        fetchComments()
      } else {
        const error = await response.json()
        alert(error.error || "Lỗi khi cập nhật bình luận")
      }
    } catch (error) {
      console.error("Lỗi khi cập nhật bình luận:", error)
    }
  }

  const handleCancelEdit = () => {
    setEditingComment(null)
    setEditContent("")
  }

  const getRoleColor = (role: string) => {
    switch (role) {
      case "Admin":
        return "text-red-600"
      case "Giáo viên":
        return "text-cyan-600"
      case "Sinh viên":
        return "text-green-600"
      default:
        return "text-gray-600"
    }
  }

  const canEditComment = (comment: Comment) => {
    if (!user || comment.nguoiBinhLuan.userId !== user.userId) return false

    // Kiểm tra thời gian (chỉ được sửa trong 10 phút)
    const now = new Date()
    const commentTime = new Date(comment.ngayTao)
    const diffInMinutes = (now.getTime() - commentTime.getTime()) / (1000 * 60)

    return diffInMinutes <= 10
  }

  const canDeleteComment = (comment: Comment) => {
    return user && comment.nguoiBinhLuan.userId === user.userId
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <MessageCircle className="h-5 w-5 text-cyan-600" />
        <h3 className="text-lg font-semibold">Bình luận ({comments.length})</h3>
      </div>

      {/* Add Comment */}
      {user && (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <Textarea
                placeholder="Viết bình luận của bạn..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="min-h-[100px]"
              />
              <div className="flex justify-end">
                <Button
                  onClick={handleSubmitComment}
                  disabled={!newComment.trim() || loading}
                  className="bg-cyan-600 hover:bg-cyan-700"
                >
                  <Send className="h-4 w-4 mr-2" />
                  {loading ? "Đang gửi..." : "Gửi bình luận"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Comments List */}
      <div className="space-y-4">
        {comments.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-gray-500">Chưa có bình luận nào</p>
            </CardContent>
          </Card>
        ) : (
          comments.map((comment) => (
            <Card key={comment._id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-primary/10 text-primary border border-primary/20">
                        {comment.nguoiBinhLuan.hoTen
                          .split(" ")
                          .map((n: string) => n[0])
                          .join("")
                          .toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{comment.nguoiBinhLuan.hoTen}</p>
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <span className={getRoleColor(comment.nguoiBinhLuan.vaiTro)}>
                          {comment.nguoiBinhLuan.vaiTro}
                        </span>
                        <span>•</span>
                        <span>{new Date(comment.ngayTao).toLocaleString("vi-VN")}</span>
                      </div>
                    </div>
                  </div>

                  {/* Action buttons */}
                  {user && (canEditComment(comment) || canDeleteComment(comment)) && (
                    <div className="flex items-center gap-1">
                      {canEditComment(comment) && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEditComment(comment)}
                          className="h-8 w-8 p-0"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      )}
                      {canDeleteComment(comment) && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
                              <AlertDialogDescription>
                                Bạn có chắc muốn xóa bình luận này? Hành động này không thể hoàn tác.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Hủy</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive hover:bg-destructive/90"
                                onClick={() => handleDeleteComment(comment.binhLuanId)}
                              >
                                Xóa
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {editingComment === comment._id ? (
                  <div className="space-y-3">
                    <Textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="min-h-[80px]"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleCancelEdit}
                      >
                        <X className="h-4 w-4 mr-1" />
                        Hủy
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleSaveEdit(comment.binhLuanId)}
                        disabled={!editContent.trim()}
                        className="bg-cyan-600 hover:bg-cyan-700"
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Lưu
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-700 whitespace-pre-wrap">{comment.noiDung}</p>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
