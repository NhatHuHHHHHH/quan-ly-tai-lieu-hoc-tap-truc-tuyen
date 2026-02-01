import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  const user = verifyToken(token)
  if (!user || user.vaiTro !== "Admin") return null
  return user
}

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 })
    }

    const db = await getDatabase()

    // Tổng số liệu cơ bản
    const totalUsers = await db.collection("NguoiDung").countDocuments()
    const totalClasses = await db.collection("LopHoc").countDocuments()
    const totalDocuments = await db.collection("TaiLieu").countDocuments()
    const totalAssignments = await db.collection("BaiTap").countDocuments()
    const totalSubmissions = await db.collection("NopBai").countDocuments()

    // Hoạt động gần đây (24h) - lấy chi tiết thay vì chỉ count
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const recentActivities = await db.collection("activity_logs").aggregate([
      {
        $match: { timestamp: { $gte: oneDayAgo } }
      },
      {
        $lookup: {
          from: "NguoiDung",
          localField: "userId",
          foreignField: "userId",
          as: "user"
        }
      },
      {
        $unwind: { path: "$user", preserveNullAndEmptyArrays: true }
      },
      {
        $project: {
          _id: 1,
          action: 1,
          details: 1,
          timestamp: 1,
          userName: { $ifNull: ["$user.hoTen", "Unknown"] },
          userRole: { $ifNull: ["$user.vaiTro", "Unknown"] }
        }
      },
      { $sort: { timestamp: -1 } },
      { $limit: 10 }
    ]).toArray()

    const recentActivitiesCount = recentActivities.length

    // Thống kê người dùng theo vai trò
    const userStats = await db.collection("NguoiDung").aggregate([
      { $group: { _id: "$vaiTro", count: { $sum: 1 } } },
      { $project: { role: "$_id", count: 1, _id: 0 } }
    ]).toArray()

    // Xu hướng hoạt động 7 ngày
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    const activityTrends = await db.collection("activity_logs").aggregate([
      {
        $match: { timestamp: { $gte: sevenDaysAgo } }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$timestamp" }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { "_id": 1 }
      },
      {
        $project: { date: "$_id", count: 1, _id: 0 }
      }
    ]).toArray()

    // Thống kê tài liệu theo loại
    const documentStats = await db.collection("TaiLieu").aggregate([
      {
        $group: {
          _id: "$loaiFile",
          count: { $sum: 1 },
          totalSize: { $sum: { $ifNull: ["$fileSize", 0] } }
        }
      },
      {
        $project: {
          type: { $ifNull: ["$_id", "Không xác định"] },
          count: 1,
          size: "$totalSize",
          _id: 0
        }
      },
      { $sort: { count: -1 } }
    ]).toArray()

    const stats = {
      totalUsers,
      totalClasses,
      totalDocuments,
      totalAssignments,
      totalSubmissions,
      recentActivities,
      userStats,
      activityTrends,
      documentStats
    }

    return NextResponse.json({ stats })
  } catch (error) {
    console.error("Get admin overview error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
