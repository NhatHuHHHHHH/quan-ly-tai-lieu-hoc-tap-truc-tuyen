import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

// 📌 PUT cập nhật bình luận
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })
    }

    const { noiDung } = await request.json()
    if (!noiDung) {
      return NextResponse.json({ error: "Thiếu nội dung bình luận" }, { status: 400 })
    }

    const resolvedParams = await params
    const db = await getDatabase()
    const comment = await db.collection("BinhLuan").findOne({ binhLuanId: resolvedParams.id })

    if (!comment) {
      return NextResponse.json({ error: "Không tìm thấy bình luận" }, { status: 404 })
    }

    if (comment.nguoiBinhLuan.userId !== user.userId) {
      return NextResponse.json({ error: "Không có quyền chỉnh sửa" }, { status: 403 })
    }

    // Kiểm tra thời gian (chỉ được sửa trong 10 phút)
    const now = new Date()
    const commentTime = new Date(comment.ngayTao)
    const diffInMinutes = (now.getTime() - commentTime.getTime()) / (1000 * 60)

    if (diffInMinutes > 10) {
      return NextResponse.json({ error: "Không thể sửa bình luận sau 10 phút" }, { status: 400 })
    }

    await db.collection("BinhLuan").updateOne(
      { binhLuanId: resolvedParams.id },
      {
        $set: {
          noiDung,
          ngaySua: new Date()
        }
      }
    )

    return NextResponse.json({ message: "Cập nhật bình luận thành công" })
  } catch (error) {
    console.error("Update comment error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}

// 📌 DELETE xóa bình luận
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })
    }

    const resolvedParams = await params
    const db = await getDatabase()
    const comment = await db.collection("BinhLuan").findOne({ binhLuanId: resolvedParams.id })

    if (!comment) {
      return NextResponse.json({ error: "Không tìm thấy bình luận" }, { status: 404 })
    }

    if (comment.nguoiBinhLuan.userId !== user.userId) {
      return NextResponse.json({ error: "Không có quyền xóa" }, { status: 403 })
    }

    await db.collection("BinhLuan").deleteOne({ binhLuanId: resolvedParams.id })

    return NextResponse.json({ message: "Xóa bình luận thành công" })
  } catch (error) {
    console.error("Delete comment error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
