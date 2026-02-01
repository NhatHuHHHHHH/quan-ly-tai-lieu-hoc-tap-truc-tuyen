import { NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth-server"
import { getDatabase } from "@/lib/mongodb"
import { cookies } from "next/headers"

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get("auth-token")?.value
    if (!token) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })
    }

    const decoded = verifyToken(token)
    if (!decoded || !decoded.userId) {
      return NextResponse.json({ error: "Token không hợp lệ" }, { status: 401 })
    }

    const { classId, userId: studentId } = await request.json()
    const requesterId = decoded.userId

    if (!classId || !studentId) {
      return NextResponse.json({ error: "Thiếu classId hoặc userId" }, { status: 400 })
    }

    const db = await getDatabase()

    // Kiểm tra xem requester có phải giáo viên của lớp hoặc admin không
    const lop = await db.collection("LopHoc").findOne({ lopId: classId })
    if (!lop) {
      return NextResponse.json({ error: "Lớp học không tồn tại" }, { status: 404 })
    }

    if (lop.giaoVien.userId !== requesterId) {
      return NextResponse.json({ error: "Không có quyền thực hiện hành động này" }, { status: 403 })
    }

    // Kiểm tra sinh viên có trong lớp không
    if (!lop.sinhVienIds.includes(studentId)) {
      return NextResponse.json({ error: "Sinh viên không tồn tại trong lớp" }, { status: 404 })
    }

    // Xóa sinh viên khỏi mảng sinhVienIds
    const result = await db.collection("LopHoc").updateOne(
      { lopId: classId },
      { $pull: { sinhVienIds: studentId } }
    )

    if (result.modifiedCount === 0) {
      return NextResponse.json({ error: "Không thể xóa sinh viên khỏi lớp" }, { status: 500 })
    }

    return NextResponse.json({ message: "Đã kick sinh viên khỏi lớp" })
  } catch (error) {
    console.error("Lỗi khi kick sinh viên:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
