import { type NextRequest, NextResponse } from "next/server"
import { connectToDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import { generateUniqueId } from "@/lib/server-utils"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Không tìm thấy thông tin người dùng" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "20")
    const unreadOnly = searchParams.get("unreadOnly") === "true"
    const readOnly = searchParams.get("readOnly") === "true"

    const { db } = await connectToDatabase()

    const filter: any = { "nguoiNhan.userId": user.userId }
    if (unreadOnly) {
      filter.daDoc = false
    } else if (readOnly) {
      filter.daDoc = true
    }

    const notifications = await db
      .collection("ThongBao")
      .find(filter)
      .sort({ ngayGui: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray()

    const total = await db.collection("ThongBao").countDocuments(filter)
    const unreadCount = await db.collection("ThongBao").countDocuments({
      "nguoiNhan.userId": user.userId,
      daDoc: false,
    })

    return NextResponse.json({
      notifications,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      unreadCount,
    })
  } catch (error) {
    console.error("Lỗi khi lấy thông báo:", error)
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user || user.vaiTro !== "Admin") {
      return NextResponse.json({ error: "Không có quyền" }, { status: 403 })
    }

    const { nguoiNhan, tieuDe, noiDung, loai, lienKet } = await request.json()
    if (!nguoiNhan || !tieuDe || !noiDung || !loai) {
      return NextResponse.json({ error: "Thiếu thông tin bắt buộc" }, { status: 400 })
    }

    const { db } = await connectToDatabase()
    // Tạo thongBaoId ngẫu nhiên duy nhất
    const thongBaoId = await generateUniqueId("TB", "ThongBao", "thongBaoId")
    const notification = {
      thongBaoId,
      nguoiNhan, // { userId: string }
      tieuDe,
      noiDung,
      loai,
      daDoc: false,
      ngayGui: new Date(),
      ...(lienKet && { lienKet }),
    }

    const result = await db.collection("ThongBao").insertOne(notification)
    return NextResponse.json({
      message: "Tạo thông báo thành công",
      notificationId: result.insertedId,
    })
  } catch (error) {
    console.error("Lỗi khi tạo thông báo:", error)
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
  }
}
