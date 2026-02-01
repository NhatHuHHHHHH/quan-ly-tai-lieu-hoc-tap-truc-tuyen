import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import { ActivityLogger } from "@/lib/activity-logger"
import type { LopHoc, NguoiDung } from "@/lib/types"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  const user = verifyToken(token)
  if (!user || !user.vaiTro) return null
  return user
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Không tìm thấy thông tin người dùng" }, { status: 401 })
    }

    const db = await getDatabase()
    const classData = await db.collection<LopHoc>("LopHoc").findOne({ lopId: id })

    if (!classData) {
      return NextResponse.json({ error: "Không tìm thấy lớp học" }, { status: 404 })
    }

    const hasAccess =
      user.vaiTro === "Admin" ||
      classData.giaoVien.userId === user.userId ||
      classData.sinhVienIds.includes(user.userId)

    if (!hasAccess) {
      return NextResponse.json({ error: "Bạn không có quyền truy cập lớp học này" }, { status: 403 })
    }

    const students = await db
      .collection<NguoiDung>("NguoiDung")
      .find({ userId: { $in: classData.sinhVienIds } })
      .project({ userId: 1, hoTen: 1, email: 1, anhDaiDien: 1 })
      .toArray()

    return NextResponse.json({ class: classData, students })
  } catch (error) {
    console.error("Get class error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Không tìm thấy thông tin người dùng" }, { status: 401 })
    }

    const db = await getDatabase()
    const classData = await db.collection<LopHoc>("LopHoc").findOne({ lopId: id })
    if (!classData) {
      return NextResponse.json({ error: "Không tìm thấy lớp học" }, { status: 404 })
    }

    if (user.vaiTro !== "Admin" && classData.giaoVien.userId !== user.userId) {
      return NextResponse.json({ error: "Bạn không có quyền chỉnh sửa lớp học này" }, { status: 403 })
    }

    const body = await request.json()
    const { tenLop, moTa } = body

    const updateData: Partial<LopHoc> = {}
    if (tenLop) updateData.tenLop = tenLop
    if (moTa !== undefined) updateData.moTa = moTa

    await db.collection<LopHoc>("LopHoc").updateOne({ lopId: id }, { $set: updateData })

    return NextResponse.json({ message: "Cập nhật lớp học thành công" })
  } catch (error) {
    console.error("Update class error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Không tìm thấy thông tin người dùng" }, { status: 401 })
    }

    const db = await getDatabase()
    const classData = await db.collection<LopHoc>("LopHoc").findOne({ lopId: id })
    if (!classData) {
      return NextResponse.json({ error: "Không tìm thấy lớp học" }, { status: 404 })
    }

    if (classData.giaoVien.userId !== user.userId) {
      return NextResponse.json({ error: "Bạn không có quyền xóa lớp học này" }, { status: 403 })
    }

    await db.collection<NguoiDung>("NguoiDung").updateMany({}, { $pull: { lopIds: id } })
    await db.collection<LopHoc>("LopHoc").deleteOne({ lopId: id })

    // Ghi log hoạt động
    await ActivityLogger.log(user, ActivityLogger.ACTIONS.DELETE_CLASS, {
      className: classData.tenLop,
      classCode: classData.maLop,
      lopId: classData.lopId
    })

    return NextResponse.json({ message: "Xóa lớp học thành công" })
  } catch (error) {
    console.error("Delete class error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
