import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"

export async function GET(request: NextRequest) {
  try {
    // Verify user authentication
    const token = request.cookies.get("auth-token")?.value
    if (!token) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })
    }

    const decoded = verifyToken(token)
    if (!decoded || !decoded.userId || !decoded.vaiTro) {
      return NextResponse.json({ error: "Token không hợp lệ" }, { status: 401 })
    }

    const { userId, vaiTro } = decoded
    const db = await getDatabase()

    // Filter classes based on user role first
    let matchStage: any = {}
    if (vaiTro === "Admin") {
      // Admin can see all
    } else if (vaiTro === "Giáo viên") {
      matchStage = { "classInfo.giaoVien.userId": userId }
    } else if (vaiTro === "Sinh viên") {
      matchStage = { "classInfo.sinhVienIds": userId }
    } else {
      matchStage = { "classInfo._id": null } // Không có vai trò hợp lệ, không trả về gì
    }

    // Aggregation pipeline to count documents per class
    const pipeline: any[] = [
      {
        $group: {
          _id: "$lopId",
          totalDocs: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: "LopHoc",
          localField: "_id",
          foreignField: "lopId",
          as: "classInfo"
        }
      },
      {
        $unwind: "$classInfo"
      },
      {
        $project: {
          className: "$classInfo.tenLop",
          classCode: "$classInfo.maLop",
          totalDocs: 1,
          teacher: "$classInfo.giaoVien",
          _id: 0
        }
      },
      {
        $sort: { totalDocs: -1 }
      }
    ]

    if (Object.keys(matchStage).length > 0) {
      pipeline.splice(3, 0, { $match: matchStage })
    }

    const stats = await db.collection("TaiLieu").aggregate(pipeline).toArray()

    return NextResponse.json({ classStats: stats })
  } catch (error) {
    console.error("Get class stats error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
