import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.cookies.get("auth-token")?.value
    if (!token) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })
    }

    const decoded = verifyToken(token)
    if (!decoded || !decoded.userId || !decoded.vaiTro) {
      return NextResponse.json({ error: "Token không hợp lệ" }, { status: 401 })
    }

    const { userId, vaiTro } = decoded
    const { id: lopId } = await params

    const db = await getDatabase()

    // Verify access to class
    const classData = await db.collection("LopHoc").findOne({ lopId })
    if (!classData) {
      return NextResponse.json({ error: "Không tìm thấy lớp học" }, { status: 404 })
    }

    const hasAccess =
      vaiTro === "Admin" ||
      (vaiTro === "Giáo viên" && classData.giaoVien.userId === userId)

    if (!hasAccess) {
      return NextResponse.json({ error: "Bạn không có quyền truy cập lớp học này" }, { status: 403 })
    }

    // Lấy danh sách bài tập của lớp
    const assignments = await db.collection("BaiTap").find({ lopId }).toArray()

    const unsubmittedData = []

    for (const assignment of assignments) {
      // Tìm sinh viên chưa nộp bài
      const submittedStudents = await db.collection("NopBai").distinct("sinhVien.userId", {
        baiTapId: assignment.baiTapId,
        trangThai: { $in: ["Chưa chấm", "Đã chấm", "Nộp muộn"] }
      })

      const unsubmittedStudents = classData.sinhVienIds.filter(
        (studentId: string) => !submittedStudents.includes(studentId)
      )

      if (unsubmittedStudents.length > 0) {
        // Lấy thông tin chi tiết sinh viên chưa nộp
        const unsubmittedStudentDetails = await db.collection("NguoiDung")
          .find({ userId: { $in: unsubmittedStudents } })
          .project({ userId: 1, hoTen: 1, email: 1 })
          .toArray()

        unsubmittedData.push({
          baiTapId: assignment.baiTapId,
          tieuDe: assignment.tieuDe,
          hanNop: assignment.hanNop,
          unsubmittedCount: unsubmittedStudents.length,
          unsubmittedStudents: unsubmittedStudentDetails
        })
      }
    }

    return NextResponse.json({
      className: classData.tenLop,
      unsubmittedData
    })

  } catch (error) {
    console.error("Get unsubmitted students error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
