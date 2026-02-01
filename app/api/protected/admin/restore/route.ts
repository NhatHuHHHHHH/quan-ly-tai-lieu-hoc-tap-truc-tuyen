import { type NextRequest, NextResponse } from "next/server"
import { connectToDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import fs from "fs"
import path from "path"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user || user.vaiTro !== "Admin") {
      return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 })
    }

    const { filename } = await request.json()

    if (!filename) {
      return NextResponse.json({ error: "Thiếu tên file backup" }, { status: 400 })
    }

    const filepath = path.join(process.cwd(), 'public', 'backups', filename)

    // Kiểm tra file tồn tại
    if (!fs.existsSync(filepath)) {
      return NextResponse.json({ error: "File backup không tồn tại" }, { status: 404 })
    }

    // Đọc file backup
    const backupContent = fs.readFileSync(filepath, 'utf8')
    const backupData = JSON.parse(backupContent)

    // Validate cấu trúc backup
    if (!backupData.data || !backupData.data.users) {
      return NextResponse.json({ error: "File backup không hợp lệ" }, { status: 400 })
    }

    const { db } = await connectToDatabase()

    // Khôi phục dữ liệu theo thứ tự để đảm bảo referential integrity
    const collections = [
      { name: "NguoiDung", data: backupData.data.users },
      { name: "LopHoc", data: backupData.data.classes },
      { name: "TaiLieu", data: backupData.data.documents },
      { name: "BaiTap", data: backupData.data.assignments },
      { name: "NopBai", data: backupData.data.submissions },
      { name: "ThongBao", data: backupData.data.notifications },
      { name: "BinhLuan", data: backupData.data.comments },
      { name: "DanhGia", data: backupData.data.ratings }
    ]

    // Xóa dữ liệu hiện tại và chèn dữ liệu mới
    for (const collection of collections) {
      if (collection.data && collection.data.length > 0) {
        await db.collection(collection.name).deleteMany({})
        await db.collection(collection.name).insertMany(collection.data)
      }
    }

    return NextResponse.json({
      success: true,
      message: "Khôi phục dữ liệu thành công",
      restoredAt: new Date().toISOString(),
      backupTimestamp: backupData.timestamp
    })

  } catch (error) {
    console.error("Error restoring backup:", error)
    return NextResponse.json({ error: "Lỗi khi khôi phục dữ liệu" }, { status: 500 })
  }
}
