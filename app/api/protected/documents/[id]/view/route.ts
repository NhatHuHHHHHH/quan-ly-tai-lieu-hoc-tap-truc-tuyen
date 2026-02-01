import { type NextRequest, NextResponse } from "next/server"
import { connectToDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })
    }

    const { db } = await connectToDatabase()
    const { id } = await params
    const documentId = id

    // Tăng lượt xem
    const result = await db.collection("TaiLieu").updateOne(
      { taiLieuId: documentId },
      { $inc: { luotXem: 1 } }
    )

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Tài liệu không tồn tại" }, { status: 404 })
    }

    return NextResponse.json({ message: "Đã cập nhật lượt xem" })

  } catch (error) {
    console.error("Error incrementing view count:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
