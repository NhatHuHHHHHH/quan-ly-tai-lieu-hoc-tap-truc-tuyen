import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import { ActivityLogger } from "@/lib/activity-logger"
import fs from "fs"
import path from "path"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

function normalizeRole(role: string) {
  return role.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s/g, "")
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const user = getUserFromRequest(request)

    if (!user || normalizeRole(user.vaiTro) !== "sinhvien") {
      return NextResponse.json({ error: "Chỉ sinh viên mới có thể hủy nộp bài" }, { status: 403 })
    }

    const db = await getDatabase()

    // Tìm bài nộp
    const submission = await db.collection("NopBai").findOne({ nopBaiId: id })
    if (!submission) {
      return NextResponse.json({ error: "Không tìm thấy bài nộp" }, { status: 404 })
    }

    // Kiểm tra quyền sở hữu
    if (submission.sinhVien.userId !== user.userId) {
      return NextResponse.json({ error: "Bạn không có quyền hủy bài nộp này" }, { status: 403 })
    }

    // Kiểm tra trạng thái - chỉ cho phép hủy nếu chưa được chấm
    if (submission.trangThai === "Đã chấm") {
      return NextResponse.json({ error: "Không thể hủy bài nộp đã được chấm điểm" }, { status: 400 })
    }

    // Xóa file nếu là file upload (không phải URL)
    if (submission.duongDanBaiNop.startsWith("/uploads/")) {
      const filePath = path.join(process.cwd(), "public", submission.duongDanBaiNop)
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath)
        }
      } catch (error) {
        console.warn("Không thể xóa file:", error)
      }
    }

    // Xóa bài nộp khỏi database
    await db.collection("NopBai").deleteOne({ nopBaiId: id })

    // Ghi log hoạt động
    await ActivityLogger.log(user, ActivityLogger.ACTIONS.CANCEL_SUBMISSION, {
      submissionId: id,
      baiTapId: submission.baiTapId,
      assignmentTitle: submission.baiTap?.tieuDe || "Không xác định"
    })

    return NextResponse.json({ message: "Hủy nộp bài thành công" })
  } catch (error) {
    console.error("Delete submission error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
