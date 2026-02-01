import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import { ActivityLogger } from "@/lib/activity-logger"
import type { BaiTap } from "@/lib/types"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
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
    const assignment = await db.collection<BaiTap>("BaiTap").findOne({ baiTapId: id })

    if (!assignment) {
      return NextResponse.json({ error: "Không tìm thấy bài tập" }, { status: 404 })
    }

    const classData = await db.collection("LopHoc").findOne({ lopId: assignment.lopId })

    const hasAccess =
      user.vaiTro === "Admin" ||
      (user.vaiTro === "Giáo viên" && assignment.giaoVien.userId === user.userId) ||
      (classData && user.vaiTro === "Sinh viên" && classData.sinhVienIds.includes(user.userId))

    if (!hasAccess) {
      return NextResponse.json({ error: "Bạn không có quyền truy cập bài tập này" }, { status: 403 })
    }

    if (!classData && user.vaiTro === "Sinh viên") {
      return NextResponse.json({ error: "Không tìm thấy lớp học" }, { status: 404 })
    }

    let userSubmission = null
    if (user.vaiTro === "Sinh viên" && classData) {
      userSubmission = await db
        .collection("NopBai")
        .findOne({ baiTapId: id, "sinhVien.userId": user.userId })
    }

    return NextResponse.json({ assignment, class: classData, userSubmission })
  } catch (error) {
    console.error("Get assignment error:", error)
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
    const assignment = await db.collection<BaiTap>("BaiTap").findOne({ baiTapId: id })

    if (!assignment) {
      return NextResponse.json({ error: "Không tìm thấy bài tập" }, { status: 404 })
    }

    if (user.vaiTro !== "Giáo viên" || assignment.giaoVien.userId !== user.userId) {
      return NextResponse.json({ error: "Chỉ giáo viên tạo bài tập mới có quyền chỉnh sửa" }, { status: 403 })
    }

    // Handle FormData instead of JSON
    const formData = await request.formData()
    const tieuDe = formData.get("tieuDe") as string
    const noiDung = formData.get("noiDung") as string
    const hanNop = formData.get("hanNop") as string
    const existingFiles = formData.getAll("existingFiles") as string[]
    const newFiles = formData.getAll("files") as File[]

    const updateData: Partial<BaiTap> = {}
    if (tieuDe) updateData.tieuDe = tieuDe
    if (noiDung) updateData.noiDung = noiDung
    if (hanNop) updateData.hanNop = new Date(hanNop)

    // Handle file attachments
    let tepDinhKem = existingFiles

    // Upload new files
    if (newFiles.length > 0) {
      const fs = require("fs")
      const path = require("path")

      if (!fs.existsSync(path.join(process.cwd(), "public", "uploads"))) {
        fs.mkdirSync(path.join(process.cwd(), "public", "uploads"), { recursive: true })
      }

      for (const file of newFiles) {
        const fileName = `${Date.now()}-${file.name}`
        const filePath = path.join(process.cwd(), "public", "uploads", fileName)
        const buffer = Buffer.from(await file.arrayBuffer())
        fs.writeFileSync(filePath, buffer)
        tepDinhKem.push(`/uploads/${fileName}`)
      }
    }

    updateData.tepDinhKem = tepDinhKem

    await db.collection<BaiTap>("BaiTap").updateOne({ baiTapId: id }, { $set: updateData })

    // Ghi log hoạt động
    await ActivityLogger.log(user, ActivityLogger.ACTIONS.UPDATE_ASSIGNMENT, {
      assignmentTitle: assignment.tieuDe,
      baiTapId: id,
      lopId: assignment.lopId,
      changes: Object.keys(updateData)
    })

    return NextResponse.json({ message: "Cập nhật bài tập thành công" })
  } catch (error) {
    console.error("Update assignment error:", error)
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
    const assignment = await db.collection<BaiTap>("BaiTap").findOne({ baiTapId: id })

    if (!assignment) {
      return NextResponse.json({ error: "Không tìm thấy bài tập" }, { status: 404 })
    }

    if (assignment.giaoVien.userId !== user.userId) {
      return NextResponse.json({ error: "Chỉ giáo viên tạo bài tập mới có quyền xóa" }, { status: 403 })
    }

    await db.collection("NopBai").deleteMany({ baiTapId: id })
    await db.collection<BaiTap>("BaiTap").deleteOne({ baiTapId: id })

    // Ghi log hoạt động
    await ActivityLogger.log(user, ActivityLogger.ACTIONS.DELETE_ASSIGNMENT, {
      assignmentTitle: assignment.tieuDe,
      baiTapId: id,
      lopId: assignment.lopId
    })

    return NextResponse.json({ message: "Xóa bài tập thành công" })
  } catch (error) {
    console.error("Delete assignment error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
