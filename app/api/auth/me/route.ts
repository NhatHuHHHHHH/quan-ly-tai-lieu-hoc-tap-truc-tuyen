import { type NextRequest, NextResponse } from "next/server"
import { verifyToken, getUserById } from "@/lib/auth-server"

export async function GET(request: NextRequest) {
  try {
    // Lấy token từ cookie
    const token = request.cookies.get("auth-token")?.value
    if (!token) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })
    }

    // Giải mã token
    const decoded = verifyToken(token)
    if (!decoded || !decoded.userId) {
      return NextResponse.json({ error: "Token không hợp lệ" }, { status: 401 })
    }

    // Tìm user trong DB
    const user = await getUserById(decoded.userId)
    if (!user) {
      return NextResponse.json({ error: "Người dùng không tồn tại" }, { status: 404 })
    }

    // Trả về thông tin user
    const authUser = {
      userId: user.userId,
      hoTen: user.hoTen,
      email: user.email,
      vaiTro: user.vaiTro,
      anhDaiDien: user.anhDaiDien,
      lopIds: user.lopIds,
    }

    return NextResponse.json({ user: authUser })
  } catch (error) {
    console.error("Get user error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
