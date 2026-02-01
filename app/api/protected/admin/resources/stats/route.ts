import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import fs from "fs"
import path from "path"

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

    // Fetch all documents, assignments, and submissions
    const [documents, assignments, submissions] = await Promise.all([
      db.collection("TaiLieu").find({}).toArray(),
      db.collection("BaiTap").find({}).toArray(),
      db.collection("NopBai").find({}).toArray()
    ])

    let totalFiles = 0
    let totalSize = 0
    const fileTypeStats: { [key: string]: { count: number; size: number } } = {}
    const fileTypes = new Set<string>()

    // Process documents
    for (const doc of documents) {
      totalFiles++
      let size = 0
      if (doc.duongDan && doc.duongDan.startsWith("/uploads/")) {
        const filePath = path.join(process.cwd(), "public", doc.duongDan)
        if (fs.existsSync(filePath)) {
          size = fs.statSync(filePath).size
        }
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

    // Process assignments (attachments)
    for (const assignment of assignments) {
      if (assignment.dinhKem && Array.isArray(assignment.dinhKem)) {
        for (const attachment of assignment.dinhKem) {
          totalFiles++
          let size = 0
          if (attachment.duongDan && attachment.duongDan.startsWith("/uploads/")) {
            const filePath = path.join(process.cwd(), "public", attachment.duongDan)
            if (fs.existsSync(filePath)) {
              size = fs.statSync(filePath).size
            }
          }
          totalSize += size

          let fileType = attachment.loaiFile || ""
          if (!fileType && attachment.tenFile) {
            const ext = attachment.tenFile.split('.').pop()?.toLowerCase()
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
      }
    }

    // Process submissions
    for (const submission of submissions) {
      totalFiles++
      let size = 0
      if (submission.duongDanBaiNop && submission.duongDanBaiNop.startsWith("/uploads/")) {
        const filePath = path.join(process.cwd(), "public", submission.duongDanBaiNop)
        if (fs.existsSync(filePath)) {
          size = fs.statSync(filePath).size
        }
      }
      totalSize += size

      let fileType = submission.loaiFile || ""
      if (!fileType && submission.tenFile) {
        const ext = submission.tenFile.split('.').pop()?.toLowerCase()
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
    console.error("Get resources stats error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
