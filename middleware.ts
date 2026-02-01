import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export function middleware(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value

  // Nếu không có token, chuyển hướng về trang đăng nhập
  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  // Nếu có token, cho phép truy cập (xác thực sẽ được xử lý ở API routes)
  return NextResponse.next()
}

// Cấu hình các đường dẫn cần được bảo vệ bởi middleware
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/classes/:path*",
    "/documents/:path*",
  ],
}
