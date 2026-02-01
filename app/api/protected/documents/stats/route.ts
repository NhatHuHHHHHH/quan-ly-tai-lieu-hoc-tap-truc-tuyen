import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import fs from "fs"
import path from "path"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  const user = verifyToken(token)
  if (!user || !user.vaiTro) return null
  return user
}

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Không tìm thấy thông tin người dùng" }, { status: 401 })
    }

    const db = await getDatabase()
    const query: any = {}

    if (user.vaiTro === "Admin") {
      // Admin xem tất cả
    } else if (user.vaiTro === "Giáo viên") {
      const teacherClasses = await db.collection("LopHoc").find({ "giaoVien.userId": user.userId }).toArray()
      query.lopId = { $in: teacherClasses.map((cls) => cls.lopId) }
    } else if (user.vaiTro === "Sinh viên") {
      const currentUser = await db.collection("NguoiDung").findOne({ userId: user.userId })
      query.lopId = currentUser?.lopIds?.length ? { $in: currentUser.lopIds } : { $in: [] }
    } else {
      query.lopId = { $in: [] } // Không có vai trò hợp lệ
    }

    const documents = await db.collection("TaiLieu").find(query).toArray()

    let totalFiles = 0
    let totalSize = 0
    const fileTypeStats: { [key: string]: { count: number; size: number } } = {}
    const fileTypes = new Set<string>()

    for (const doc of documents) {
      totalFiles++
      let size = 0
      if (doc.duongDan && doc.duongDan.startsWith("/uploads/")) {
        const filePath = path.join(process.cwd(), "public", doc.duongDan)
        if (fs.existsSync(filePath)) {
          size = fs.statSync(filePath).size
        }
      } else if (doc.fileSize) {
        size = doc.fileSize
      }
      totalSize += size

      let fileType = doc.loaiFile || ""
      if (!fileType && doc.tenFile) {
        const ext = doc.tenFile.split('.').pop()?.toLowerCase()
        fileType = ext || "unknown"
      }
      if (!fileType) fileType = "unknown"

      fileTypes.add(fileType)
      if (!fileTypeStats[fileType]) {
        fileTypeStats[fileType] = { count: 0, size: 0 }
      }
      fileTypeStats[fileType].count++
      fileTypeStats[fileType].size += size
    }

    const fileTypeStatsArray = Object.entries(fileTypeStats).map(([type, stats]) => ({
      type,
      count: stats.count,
      size: stats.size
    }))

    return NextResponse.json({
      totalFiles,
      totalSize,
      fileTypesCount: fileTypes.size,
      fileTypeStats: fileTypeStatsArray
    })
  } catch (error) {
    console.error("Get documents stats error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
