import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import type { NopBai, BaiTap } from "@/lib/types"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string; submissionId: string }> }
) {
  try {
    const { id, submissionId } = await context.params
    const user = getUserFromRequest(request)

    if (!user || (user.vaiTro !== "Admin" && user.vaiTro !== "Giáo viên")) {
      return NextResponse.json({ error: "Chỉ giáo viên hoặc admin mới được chấm bài" }, { status: 403 })
    }

    const body = await request.json()
    const { diem, nhanXet } = body

    const db = await getDatabase()

    // Lấy bài nộp để biết sinh viên nào nộp
    const submission = await db.collection<NopBai>("NopBai").findOne({ nopBaiId: submissionId })
    if (!submission) {
      return NextResponse.json({ error: "Không tìm thấy bài nộp" }, { status: 404 })
    }

    // Lấy thông tin bài tập để đưa vào nội dung thông báo
    const assignment = await db.collection<BaiTap>("BaiTap").findOne({ baiTapId: id })

    // Cập nhật điểm & nhận xét
    await db.collection("NopBai").updateOne(
      { nopBaiId: submissionId },
      { $set: { diem, nhanXet, trangThai: "Đã chấm" } }
    )

    // 🔔 Thêm thông báo cho sinh viên
    await db.collection("ThongBao").insertOne({
      nguoiNhan: { userId: submission.sinhVien.userId },
      tieuDe: "Điểm mới",
      noiDung: `Bạn đã được chấm bài "${assignment?.tieuDe || ""}" với số điểm ${diem}.`,
      loai: "DIEM_MOI",
      lienQuan: { baiTapId: id, nopBaiId: submissionId },
      ngayGui: new Date(),
      daDoc: false,
    })

    return NextResponse.json({ message: "Chấm bài thành công" })
  } catch (error) {
    console.error("Grade submission error:", error)
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
  }
}
