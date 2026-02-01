import { type NextRequest, NextResponse } from "next/server"
import { getUserByEmail, verifyPassword, generateToken } from "@/lib/auth-server"
import type { LoginRequest } from "@/lib/types"

export async function POST(request: NextRequest) {
  try {
    const body: LoginRequest = await request.json()
    const { email, matKhau } = body

    if (!email || !matKhau) {
      return NextResponse.json({ error: "Email và mật khẩu là bắt buộc" }, { status: 400 })
    }

    const user = await getUserByEmail(email)
    if (!user) {
      return NextResponse.json({ error: "Email hoặc mật khẩu không đúng" }, { status: 401 })
    }

    const isValidPassword = await verifyPassword(matKhau, user.matKhau)
    if (!isValidPassword) {
      return NextResponse.json({ error: "Email hoặc mật khẩu không đúng" }, { status: 401 })
    }

    const authUser = {
      userId: user.userId,
      hoTen: user.hoTen,
      email: user.email,
      vaiTro: user.vaiTro,
      anhDaiDien: user.anhDaiDien,
      lopIds: user.lopIds,
    }

    const token = generateToken(authUser)

    // Response JSON
    const response = NextResponse.json({
      message: "Đăng nhập thành công",
      user: authUser,
      token,
    })

    // ✅ Cookie toàn cục, middleware đọc được
    response.cookies.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",                    // 👈 quan trọng
      maxAge: 7 * 24 * 60 * 60,     // 7 ngày
    })

    return response
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
