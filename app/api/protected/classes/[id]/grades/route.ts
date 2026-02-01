import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import { ObjectId } from "mongodb"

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
    console.log("User accessing grades:", { userId, vaiTro })
    const { id: lopId } = await params

    const db = await getDatabase()

    // Verify access to class
    const classData = await db.collection("LopHoc").findOne({ lopId })
    if (!classData) {
      return NextResponse.json({ error: "Không tìm thấy lớp học" }, { status: 404 })
    }

    const hasAccess =
      vaiTro === "Admin" ||
      (vaiTro === "Giáo viên" && classData.giaoVien.userId === userId) ||
      (vaiTro === "Sinh viên" && classData.sinhVienIds.includes(userId))

    if (!hasAccess) {
      return NextResponse.json({ error: "Bạn không có quyền truy cập lớp học này" }, { status: 403 })
    }

    // Aggregation pipeline for student grades - calculate average score
    // First lookup BaiTap to get lopId, then filter and group
    const pipeline = [
      {
        $lookup: {
          from: "BaiTap",
          localField: "baiTapId",
          foreignField: "baiTapId",
          as: "assignment"
        }
      },
      {
        $unwind: "$assignment"
      },
      {
        $match: {
          "assignment.lopId": lopId,
          trangThai: { $in: ["Đã chấm", "Nộp muộn"] },
          diem: { $exists: true, $ne: null, $gte: 0 }
        }
      },
      {
        $group: {
          _id: "$sinhVien.userId",
          studentName: { $first: "$sinhVien.hoTen" },
          totalScore: { $sum: "$diem" },
          totalAssignments: { $sum: 1 },
          avgScore: { $avg: "$diem" }
        }
      },
      {
        $project: {
          studentId: "$_id",
          studentName: 1,
          totalScore: 1,
          totalAssignments: 1,
          avgScore: { $round: ["$avgScore", 2] },
          _id: 0
        }
      },
      {
        $sort: { avgScore: -1, totalScore: -1 }
      }
    ]

    const topStudents = await db.collection("NopBai").aggregate(pipeline).toArray()
    console.log("Top students for class", lopId, ":", topStudents)

    // Get student's own grade if they're a student
    let studentGrade = null
    if (vaiTro === "Sinh viên") {
      const studentPipeline = [
        {
          $lookup: {
            from: "BaiTap",
            localField: "baiTapId",
            foreignField: "baiTapId",
            as: "assignment"
          }
        },
        {
          $unwind: "$assignment"
        },
        {
          $match: {
            "assignment.lopId": lopId,
            "sinhVien.userId": userId,
            trangThai: { $in: ["Đã chấm", "Nộp muộn"] },
            diem: { $exists: true, $ne: null }
          }
        },
        {
          $group: {
            _id: "$sinhVien.userId",
            studentName: { $first: "$sinhVien.hoTen" },
            avgScore: { $avg: "$diem" },
            totalAssignments: { $sum: 1 },
            totalScore: { $sum: "$diem" }
          }
        },
        {
          $project: {
            studentId: "$_id",
            studentName: 1,
            avgScore: { $round: ["$avgScore", 2] },
            totalAssignments: 1,
            totalScore: 1,
            _id: 0
          }
        }
      ]

      const studentResult = await db.collection("NopBai").aggregate(studentPipeline).toArray()
      studentGrade = studentResult[0] || null
    }

    return NextResponse.json({
      topStudents,
      studentGrade: vaiTro === "Sinh viên" ? studentGrade : null,
      className: classData.tenLop
    })
  } catch (error) {
    console.error("Get class grades error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
