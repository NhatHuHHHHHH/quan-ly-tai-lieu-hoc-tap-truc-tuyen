import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { ActivityLogger } from "@/lib/activity-logger"

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const userId = request.headers.get("x-user-id")
    const userRole = request.headers.get("x-user-role")

    if (!userId || (userRole !== "Giáo viên" && userRole !== "Admin")) {
      return NextResponse.json({ error: "Chỉ giáo viên mới có thể chấm điểm" }, { status: 403 })
    }

    const body = await request.json()
    const { diem, nhanXet } = body

    if (diem === undefined || diem < 0 || diem > 10) {
      return NextResponse.json({ error: "Điểm phải từ 0 đến 10" }, { status: 400 })
    }

    const db = await getDatabase()

    // Check if submission exists
    const submission = await db.collection("NopBai").findOne({ nopBaiId: params.id })
    if (!submission) {
      return NextResponse.json({ error: "Không tìm thấy bài nộp" }, { status: 404 })
    }

    // Check if user has permission to grade this submission
    const assignment = await db.collection("BaiTap").findOne({ baiTapId: submission.baiTapId })
    if (!assignment) {
      return NextResponse.json({ error: "Không tìm thấy bài tập" }, { status: 404 })
    }

    if (userRole !== "Admin" && assignment.giaoVien.userId !== userId) {
      return NextResponse.json({ error: "Bạn không có quyền chấm điểm bài nộp này" }, { status: 403 })
    }

    // Update submission with grade and feedback
    await db.collection("NopBai").updateOne(
      { nopBaiId: params.id },
      {
        $set: {
          diem,
          nhanXet: nhanXet || "",
          trangThai: "Đã chấm",
        },
      },
    )

    // Ghi log hoạt động
    const user: AuthUser = {
      userId,
      vaiTro: userRole as "Admin" | "Giáo viên" | "Sinh viên",
      hoTen: "Giáo viên",
      email: "",
      lopIds: []
    }
    await ActivityLogger.log(user, ActivityLogger.ACTIONS.GRADE_SUBMISSION, {
      submissionId: params.id,
      baiTapId: submission.baiTapId,
      studentName: submission.sinhVien.hoTen,
      grade: diem,
      assignmentTitle: assignment.tieuDe
    })

    return NextResponse.json({ message: "Chấm điểm thành công" })
  } catch (error) {
    console.error("Grade submission error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
