import { NextResponse } from "next/server"

export async function POST() {
  // Xoá cookie bằng cách set maxAge = 0
  const response = NextResponse.json({ message: "Đăng xuất thành công" })
  response.cookies.set("auth-token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",      // xoá toàn bộ
    maxAge: 0,      // 👈 hết hạn ngay lập tức
  })
  return response
}
