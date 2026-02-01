import { type NextRequest, NextResponse } from "next/server"
import { connectToDatabase } from "@/lib/mongodb"
import { ObjectId } from "mongodb"
import { verifyToken } from "@/lib/auth-server"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Không tìm thấy thông tin người dùng" }, { status: 401 })
    }

    const resolvedParams = await params
    const { db } = await connectToDatabase()

    // Try to find by thongBaoId first, then by _id if not found
    let filter: any = {
      thongBaoId: resolvedParams.id,
      "nguoiNhan.userId": user.userId,
    }

    let result = await db.collection("ThongBao").updateOne(
      filter,
      {
        $set: {
          daDoc: true,
          thoiGianDoc: new Date(),
        },
      },
    )

    // If not found by thongBaoId, try by _id
    if (result.matchedCount === 0) {
      filter = {
        _id: new ObjectId(resolvedParams.id),
        "nguoiNhan.userId": user.userId,
      }
      result = await db.collection("ThongBao").updateOne(
        filter,
        {
          $set: {
            daDoc: true,
            thoiGianDoc: new Date(),
          },
        },
      )
    }

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Không tìm thấy thông báo" }, { status: 404 })
    }

    return NextResponse.json({ message: "Đánh dấu đã đọc thành công" })
  } catch (error) {
    console.error("Lỗi khi đánh dấu đã đọc:", error)
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
  }
}
