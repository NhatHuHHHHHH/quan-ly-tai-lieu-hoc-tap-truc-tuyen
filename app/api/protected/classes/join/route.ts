import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import { ActivityLogger } from "@/lib/activity-logger"
import type { LopHoc } from "@/lib/types"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

function normalizeRole(role: string) {
  return role
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // bỏ dấu tiếng Việt
    .replace(/\s/g, "")
}

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)

    if (!user || normalizeRole(user.vaiTro) !== "sinhvien") {
      return NextResponse.json(
        { error: "Chỉ sinh viên mới có thể tham gia lớp học" },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { maLop } = body

    if (!maLop) {
      return NextResponse.json({ error: "Mã lớp là bắt buộc" }, { status: 400 })
    }

    const db = await getDatabase()

    // Tìm lớp theo mã lớp
    const classData = await db.collection<LopHoc>("LopHoc").findOne({ maLop })
    if (!classData) {
      return NextResponse.json({ error: "Không tìm thấy lớp học với mã này" }, { status: 404 })
    }

    // Kiểm tra nếu sinh viên đã tham gia
    if (classData.sinhVienIds.includes(user.userId)) {
      return NextResponse.json({ error: "Bạn đã tham gia lớp học này" }, { status: 409 })
    }

    // Thêm sinh viên vào lớp
    await db
      .collection<LopHoc>("LopHoc")
      .updateOne({ lopId: classData.lopId }, { $addToSet: { sinhVienIds: user.userId } })

    // Thêm lớp vào danh sách lớp của sinh viên
    await db
      .collection("NguoiDung")
      .updateOne({ userId: user.userId }, { $addToSet: { lopIds: classData.lopId } })

    // Ghi log hoạt động
    await ActivityLogger.log(user, ActivityLogger.ACTIONS.JOIN_CLASS, {
      className: classData.tenLop,
      classCode: classData.maLop,
      lopId: classData.lopId,
      giaoVienId: classData.giaoVien.userId
    })

    return NextResponse.json({ message: "Tham gia lớp học thành công", class: classData })
  } catch (error) {
    console.error("Join class error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
