import { type NextRequest, NextResponse } from "next/server"
import { connectToDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

export async function PATCH(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Không tìm thấy thông tin người dùng" }, { status: 401 })
    }

    const { db } = await connectToDatabase()
    const result = await db.collection("ThongBao").updateMany(
      {
        "nguoiNhan.userId": user.userId,
        daDoc: false,
      },
      {
        $set: {
          daDoc: true,
          thoiGianDoc: new Date(),
        },
      },
    )

    return NextResponse.json({
      message: `Đánh dấu ${result.modifiedCount} thông báo đã đọc thành công`,
      modifiedCount: result.modifiedCount,
    })
  } catch (error) {
    console.error("Lỗi khi đánh dấu tất cả đã đọc:", error)
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
  }
}
