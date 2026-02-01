import { type NextRequest, NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth-server"
import fs from "fs"
import path from "path"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user || user.vaiTro !== "Admin") {
      return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 })
    }

    const backupsDir = path.join(process.cwd(), 'public', 'backups')

    // Tạo thư mục nếu chưa tồn tại
    if (!fs.existsSync(backupsDir)) {
      fs.mkdirSync(backupsDir, { recursive: true })
      return NextResponse.json({ backups: [] })
    }

    // Lấy danh sách file backup
    const files = fs.readdirSync(backupsDir)
      .filter(file => file.startsWith('backup-') && file.endsWith('.json'))
      .map(filename => {
        const filepath = path.join(backupsDir, filename)
        const stats = fs.statSync(filepath)

        // Đọc thông tin từ file
        let backupInfo = null
        try {
          const content = fs.readFileSync(filepath, 'utf8')
          const data = JSON.parse(content)
          backupInfo = {
            timestamp: data.timestamp,
            version: data.version,
            recordCounts: {
              users: data.data.users?.length || 0,
              classes: data.data.classes?.length || 0,
              documents: data.data.documents?.length || 0,
              assignments: data.data.assignments?.length || 0,
              submissions: data.data.submissions?.length || 0,
              notifications: data.data.notifications?.length || 0,
              comments: data.data.comments?.length || 0,
              ratings: data.data.ratings?.length || 0
            }
          }
        } catch (error) {
          console.error(`Error reading backup file ${filename}:`, error)
        }

        return {
          filename,
          filepath: `/backups/${filename}`,
          size: stats.size,
          createdAt: stats.birthtime.toISOString(),
          modifiedAt: stats.mtime.toISOString(),
          ...backupInfo
        }
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    return NextResponse.json({ backups: files })

  } catch (error) {
    console.error("Error listing backups:", error)
    return NextResponse.json({ error: "Lỗi khi lấy danh sách sao lưu" }, { status: 500 })
  }
}
