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

    const { db } = await connectToDatabase()

    // Lấy dữ liệu từ các collection
    const users = await db.collection("NguoiDung").find({}).toArray()
    const classes = await db.collection("LopHoc").find({}).toArray()
    const documents = await db.collection("TaiLieu").find({}).toArray()
    const assignments = await db.collection("BaiTap").find({}).toArray()
    const submissions = await db.collection("NopBai").find({}).toArray()
    const notifications = await db.collection("ThongBao").find({}).toArray()
    const comments = await db.collection("BinhLuan").find({}).toArray()
    const ratings = await db.collection("DanhGia").find({}).toArray()

    // Tạo object backup
    const backupData = {
      timestamp: new Date().toISOString(),
      version: "1.0",
      data: {
        users,
        classes,
        documents,
        assignments,
        submissions,
        notifications,
        comments,
        ratings
      }
    }

    // Tạo tên file với timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
    const filename = `backup-${timestamp}.json`
    const filepath = path.join(process.cwd(), 'public', 'backups', filename)

    // Ghi file JSON
    fs.writeFileSync(filepath, JSON.stringify(backupData, null, 2), 'utf8')

    return NextResponse.json({
      success: true,
      message: "Sao lưu dữ liệu thành công",
      filename,
      filepath: `/backups/${filename}`,
      timestamp: backupData.timestamp
    })

  } catch (error) {
    console.error("Error creating backup:", error)
    return NextResponse.json({ error: "Lỗi khi tạo sao lưu" }, { status: 500 })
  }
}
