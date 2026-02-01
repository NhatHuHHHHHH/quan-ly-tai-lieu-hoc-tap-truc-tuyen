import { type NextRequest, NextResponse } from "next/server"
import { connectToDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

// 📌 DELETE đánh giá (chỉ cho phép người tạo đánh giá xóa)
export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })
    }

    const params = await context.params
    const ratingId = params.id
    if (!ratingId) {
      return NextResponse.json({ error: "Thiếu ID đánh giá" }, { status: 400 })
    }

    const { db } = await connectToDatabase()
    const rating = await db.collection("DanhGia").findOne({ danhGiaId: ratingId })

    if (!rating) {
      return NextResponse.json({ error: "Không tìm thấy đánh giá" }, { status: 404 })
    }

    // Chỉ cho phép người tạo đánh giá xóa
    if (rating.nguoiDanhGia.userId !== user.userId) {
      return NextResponse.json({ error: "Không có quyền xóa đánh giá này" }, { status: 403 })
    }

    await db.collection("DanhGia").deleteOne({ danhGiaId: ratingId })

    // Tính toán lại soSaoTrungBinh cho tài liệu sau khi xóa đánh giá
    const remainingRatings = await db.collection("DanhGia").find({ doiTuong: "TaiLieu", doiTuongId: rating.doiTuongId }).toArray()
    const totalRatings = remainingRatings.length
    const averageRating = totalRatings > 0 ? remainingRatings.reduce((sum, r) => sum + r.soSao, 0) / totalRatings : 0

    // Cập nhật soSaoTrungBinh trong collection TaiLieu
    await db.collection("TaiLieu").updateOne(
      { taiLieuId: rating.doiTuongId },
      { $set: { soSaoTrungBinh: averageRating } }
    )

    return NextResponse.json({ message: "Xóa đánh giá thành công" })
  } catch (error) {
    console.error("Delete rating error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}

// 📌 PUT cập nhật đánh giá (chỉ cho phép người tạo đánh giá sửa trong 10 phút)
export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })
    }

    const params = await context.params
    const ratingId = params.id
    const body = await request.json()
    const { soSao, nhanXet } = body

    if (!ratingId || !soSao) {
      return NextResponse.json({ error: "Thiếu dữ liệu" }, { status: 400 })
    }

    const { db } = await connectToDatabase()
    const rating = await db.collection("DanhGia").findOne({ danhGiaId: ratingId })

    if (!rating) {
      return NextResponse.json({ error: "Không tìm thấy đánh giá" }, { status: 404 })
    }

    // Chỉ cho phép người tạo đánh giá sửa
    if (rating.nguoiDanhGia.userId !== user.userId) {
      return NextResponse.json({ error: "Không có quyền sửa đánh giá này" }, { status: 403 })
    }

    // Kiểm tra thời gian (chỉ được sửa trong 10 phút)
    const now = new Date()
    const ratingTime = new Date(rating.ngayDanhGia)
    const diffInMinutes = (now.getTime() - ratingTime.getTime()) / (1000 * 60)

    if (diffInMinutes > 10) {
      return NextResponse.json({ error: "Không thể sửa đánh giá sau 10 phút" }, { status: 400 })
    }

    await db.collection("DanhGia").updateOne(
      { danhGiaId: ratingId },
      {
        $set: {
          soSao,
          nhanXet: nhanXet || "",
          ngayCapNhat: new Date()
        }
      }
    )

    // Tính toán lại soSaoTrungBinh cho tài liệu sau khi cập nhật đánh giá
    const updatedRatings = await db.collection("DanhGia").find({ doiTuong: "TaiLieu", doiTuongId: rating.doiTuongId }).toArray()
    const totalRatings = updatedRatings.length
    const averageRating = totalRatings > 0 ? updatedRatings.reduce((sum, r) => sum + r.soSao, 0) / totalRatings : 0

    // Cập nhật soSaoTrungBinh trong collection TaiLieu
    await db.collection("TaiLieu").updateOne(
      { taiLieuId: rating.doiTuongId },
      { $set: { soSaoTrungBinh: averageRating } }
    )

    return NextResponse.json({ message: "Cập nhật đánh giá thành công" })
  } catch (error) {
    console.error("Update rating error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
