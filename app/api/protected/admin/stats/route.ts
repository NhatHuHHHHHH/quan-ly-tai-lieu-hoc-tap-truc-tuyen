import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"

// Middleware lấy user từ token
function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

// 📌 GET: Lấy thống kê người dùng theo vai trò
export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user || user.vaiTro !== "Admin") {
      return NextResponse.json({ error: "Không có quyền" }, { status: 403 })
    }

    const db = await getDatabase()

    // Aggregation pipeline để thống kê người dùng theo vai trò
    const stats = await db.collection("NguoiDung").aggregate([
      { $group: { _id: "$vaiTro", totalUsers: { $sum: 1 } } },
      { $sort: { totalUsers: -1 } }
    ]).toArray()

    // Chuyển đổi format để dễ sử dụng
    const formattedStats = stats.map(stat => ({
      role: stat._id,
      totalUsers: stat.totalUsers
    }))

    return NextResponse.json({ stats: formattedStats })
  } catch (error) {
    console.error("Get user stats error:", error)
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
  }
}

// 📌 POST: Lấy thống kê tài liệu theo loại file
export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user || user.vaiTro !== "Admin") {
      return NextResponse.json({ error: "Không có quyền" }, { status: 403 })
    }

    const db = await getDatabase()

    // Aggregation pipeline để thống kê tài liệu theo loại file
    const documentStats = await db.collection("TaiLieu").aggregate([
      {
        $group: {
          _id: "$loaiFile",
          totalFiles: { $sum: 1 },
          totalSizeMB: { $sum: { $ifNull: ["$fileSizeMB", 0] } }
        }
      },
      { $sort: { totalSizeMB: -1 } }
    ]).toArray()

    // Chuyển đổi format để dễ sử dụng
    const formattedDocumentStats = documentStats.map(stat => ({
      fileType: stat._id || "Không xác định",
      totalFiles: stat.totalFiles,
      totalSizeMB: Math.round(stat.totalSizeMB * 100) / 100 // Làm tròn 2 chữ số thập phân
    }))

    return NextResponse.json({ documentStats: formattedDocumentStats })
  } catch (error) {
    console.error("Get document stats error:", error)
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
  }
}
