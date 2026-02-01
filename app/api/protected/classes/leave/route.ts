import { NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth-server"
import { connectToDatabase } from "@/lib/mongodb"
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

    const { classId } = await request.json()
    const userId = decoded.userId

    if (!classId) {
      return NextResponse.json({ error: "Thiếu classId" }, { status: 400 })
    }

    const { db } = await connectToDatabase()

    // Giả sử có collection "class_students" lưu quan hệ sinh viên - lớp
    // Xóa bản ghi sinh viên khỏi lớp
    const result = await db.collection("class_students").deleteOne({
      classId: classId,
      userId: userId,
    })

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Sinh viên không tồn tại trong lớp" }, { status: 404 })
    }

    return NextResponse.json({ message: "Rời lớp thành công" })
  } catch (error) {
    console.error("Lỗi khi rời lớp:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
