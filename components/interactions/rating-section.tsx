"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Star, Trash2, Edit, Check, X } from "lucide-react"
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

interface RatingData {
  averageRating: number
  totalRatings: number
  ratings: any[]
}

interface RatingSectionProps {
  taiLieuId: string
  onRatingUpdate?: () => void
}

export function RatingSection({ taiLieuId, onRatingUpdate }: RatingSectionProps) {
  const [ratingData, setRatingData] = useState<RatingData>({ averageRating: 0, totalRatings: 0, ratings: [] })
  const [userRating, setUserRating] = useState(0)
  const [userComment, setUserComment] = useState("")
  const [loading, setLoading] = useState(false)
  const [editingRating, setEditingRating] = useState<string | null>(null)
  const [editStars, setEditStars] = useState(0)
  const [editComment, setEditComment] = useState("")
  const { user } = useAuth()

  useEffect(() => {
    fetchRatings()
  }, [taiLieuId])

  const fetchRatings = async () => {
    try {
      const response = await fetch(`/api/protected/ratings?taiLieuId=${taiLieuId}`, {
        credentials: "include", // 👈 gửi cookie
      })

      if (response.ok) {
        const data = await response.json()
        setRatingData(data)
      }
    } catch (error) {
      console.error("Lỗi khi tải đánh giá:", error)
    }
  }

  const handleSubmitRating = async () => {
    if (!userRating) return

    setLoading(true)
    try {
      const response = await fetch("/api/protected/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include", // 👈 gửi cookie
        body: JSON.stringify({
          taiLieuId,
          diem: userRating,
          nhanXet: userComment,
        }),
      })

      if (response.ok) {
        setUserRating(0)
        setUserComment("")
        fetchRatings()
        // Trigger parent component to refresh stats
        onRatingUpdate?.()
      } else {
        const error = await response.json()
        alert(error.error || "Lỗi khi gửi đánh giá")
      }
    } catch (error) {
      console.error("Lỗi khi gửi đánh giá:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteRating = async (ratingId: string) => {
    try {
      const response = await fetch(`/api/protected/ratings/${ratingId}`, {
        method: "DELETE",
        credentials: "include",
      })
      if (response.ok) {
        fetchRatings()
        // Trigger parent component to refresh stats
        onRatingUpdate?.()
      } else {
        const error = await response.json()
        alert(error.error || "Lỗi khi xóa đánh giá")
      }
    } catch (error) {
      console.error("Lỗi khi xóa đánh giá:", error)
    }
  }

  const handleEditRating = (rating: any) => {
    setEditingRating(rating.danhGiaId)
    setEditStars(rating.soSao)
    setEditComment(rating.nhanXet || "")
  }

  const handleSaveEdit = async (ratingId: string) => {
    if (!editStars) return

    try {
      const response = await fetch(`/api/protected/ratings/${ratingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          soSao: editStars,
          nhanXet: editComment,
        }),
      })
      if (response.ok) {
        setEditingRating(null)
        setEditStars(0)
        setEditComment("")
        fetchRatings()
        // Trigger parent component to refresh stats
        onRatingUpdate?.()
      } else {
        const error = await response.json()
        alert(error.error || "Lỗi khi cập nhật đánh giá")
      }
    } catch (error) {
      console.error("Lỗi khi cập nhật đánh giá:", error)
    }
  }

  const handleCancelEdit = () => {
    setEditingRating(null)
    setEditStars(0)
    setEditComment("")
  }

  const renderStars = (rating: number, interactive = false, onStarClick?: (star: number) => void) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-5 w-5 ${
              star <= rating ? "fill-amber-400 text-amber-400" : "text-gray-300"
            } ${interactive ? "cursor-pointer hover:text-amber-400" : ""}`}
            onClick={() => interactive && onStarClick?.(star)}
          />
        ))}
      </div>
    )
  }

  const canEditRating = (rating: any) => {
    if (!user || rating.nguoiDanhGia?.userId !== user.userId) return false

    // Kiểm tra thời gian (chỉ được sửa trong 10 phút)
    const now = new Date()
    const ratingTime = new Date(rating.ngayDanhGia)
    const diffInMinutes = (now.getTime() - ratingTime.getTime()) / (1000 * 60)

    return diffInMinutes <= 10
  }

  const canDeleteRating = (rating: any) => {
    return user && rating.nguoiDanhGia?.userId === user.userId
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Star className="h-5 w-5 text-amber-500" />
        <h3 className="text-lg font-semibold">Đánh giá</h3>
      </div>

      {/* Rating Summary */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="text-3xl font-bold text-amber-600">{ratingData.averageRating.toFixed(1)}</div>
              {renderStars(Math.round(ratingData.averageRating))}
            </div>
            <div className="text-sm text-gray-600">
              <p>{ratingData.totalRatings} đánh giá</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Danh sách đánh giá */}
      {ratingData.ratings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Các đánh giá gần đây</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {ratingData.ratings.map((r: any) => (
              <div key={r._id} className="border-b pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-medium">{r.nguoiDanhGia?.hoTen || "Người dùng ẩn danh"}</span>
                    {renderStars(r.soSao)}
                  </div>

                  {/* Action buttons */}
                  {user && (canEditRating(r) || canDeleteRating(r)) && (
                    <div className="flex items-center gap-1">
                      {canEditRating(r) && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEditRating(r)}
                          className="h-8 w-8 p-0"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      )}
                      {canDeleteRating(r) && (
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
                                Bạn có chắc muốn xóa đánh giá này? Hành động này không thể hoàn tác.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Hủy</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive hover:bg-destructive/90"
                                onClick={() => handleDeleteRating(r.danhGiaId)}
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

                {editingRating === r.danhGiaId ? (
                  <div className="space-y-3 mt-3">
                    <div>
                      <label className="block text-sm font-medium mb-2">Điểm đánh giá</label>
                      {renderStars(editStars, true, setEditStars)}
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Nhận xét</label>
                      <Textarea
                        value={editComment}
                        onChange={(e) => setEditComment(e.target.value)}
                        className="min-h-[80px]"
                      />
                    </div>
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
                        onClick={() => handleSaveEdit(r.danhGiaId)}
                        disabled={!editStars}
                        className="bg-amber-600 hover:bg-amber-700"
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Lưu
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    {r.nhanXet && <p className="text-gray-600 mt-1">{r.nhanXet}</p>}
                    <span className="text-xs text-gray-400">{new Date(r.ngayDanhGia).toLocaleString("vi-VN")}</span>
                  </>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}


      {/* Add Rating */}
      {user && user.vaiTro === "Sinh viên" && !ratingData.ratings.some((r: any) => r.nguoiDanhGia?.userId === user.userId) && (
        <Card>
          <CardHeader>
            <CardTitle>Đánh giá tài liệu này</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Điểm đánh giá</label>
              {renderStars(userRating, true, setUserRating)}
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Nhận xét (tùy chọn)</label>
              <Textarea
                placeholder="Chia sẻ nhận xét của bạn về tài liệu..."
                value={userComment}
                onChange={(e) => setUserComment(e.target.value)}
                className="min-h-[80px]"
              />
            </div>
            <Button
              onClick={handleSubmitRating}
              disabled={!userRating || loading}
              className="bg-amber-600 hover:bg-amber-700"
            >
              {loading ? "Đang gửi..." : "Gửi đánh giá"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
