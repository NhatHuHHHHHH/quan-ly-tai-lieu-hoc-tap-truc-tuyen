import { type NextRequest, NextResponse } from "next/server"
import { connectToDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 })
    }

    const { db } = await connectToDatabase()
    const now = new Date()
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000) // 24 giờ tới

    let query: any = {
      hanNop: {
        $gte: now,
        $lte: tomorrow
      }
    }

    // Nếu là giáo viên, chỉ lấy bài tập của các lớp mà giáo viên đó quản lý
    if (user.vaiTro === "Giáo viên") {
      // Tìm các lớp mà giáo viên này quản lý
      const classes = await db.collection("LopHoc").find({
        "giaoVien.userId": user.userId
      }).toArray()

      const classIds = classes.map(cls => cls.lopId)
      if (classIds.length === 0) {
        return NextResponse.json({
          assignments: [],
          userRole: user.vaiTro
        })
      }

      query.lopId = { $in: classIds }
    }

    // Lấy các bài tập sắp hết hạn
    const upcomingAssignments = await db.collection("BaiTap").find(query).toArray()

    const assignmentsWithDetails = await Promise.all(
      upcomingAssignments.map(async (assignment) => {
        // Lấy thông tin lớp học
        const classData = await db.collection("LopHoc").findOne({ lopId: assignment.lopId })

        if (!classData) return null

        // Đếm số sinh viên chưa nộp bài
        const totalStudents = classData.sinhVienIds.length
        const submittedCount = await db.collection("NopBai").countDocuments({
          baiTapId: assignment.baiTapId,
          trangThai: { $in: ["Chưa chấm", "Đã chấm", "Nộp muộn"] }
        })

        const sinhVienChuaNop = totalStudents - submittedCount

        return {
          baiTapId: assignment.baiTapId,
          tieuDe: assignment.tieuDe,
          hanNop: assignment.hanNop,
          lopId: assignment.lopId,
          tenLop: classData.tenLop,
          giaoVien: assignment.giaoVien,
          sinhVienChuaNop
        }
      })
    )

    // Lọc bỏ các assignment null (lớp không tồn tại)
    const validAssignments = assignmentsWithDetails.filter(Boolean)

    return NextResponse.json({
      assignments: validAssignments,
      total: validAssignments.length
    })

  } catch (error) {
    console.error("Error fetching upcoming deadlines:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
