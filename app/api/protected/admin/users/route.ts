import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import type { NguoiDung } from "@/lib/types"

// Middleware lấy user từ token
function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

// 📌 GET: Lấy danh sách user
export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user || user.vaiTro !== "Admin") {
      return NextResponse.json({ error: "Không có quyền" }, { status: 403 })
    }

    const db = await getDatabase()
    const users = await db.collection<NguoiDung>("NguoiDung").find({}).toArray()

    return NextResponse.json({ users })
  } catch (error) {
    console.error("Get users error:", error)
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
  }
}

// 📌 POST: Thêm user mới
export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user || user.vaiTro !== "Admin") {
      return NextResponse.json({ error: "Không có quyền" }, { status: 403 })
    }

    const body = await request.json()
    const { hoTen, email, matKhau, vaiTro } = body

    if (!hoTen || !email || !matKhau || !vaiTro) {
      return NextResponse.json({ error: "Thiếu thông tin" }, { status: 400 })
    }

    const db = await getDatabase()
    const existing = await db.collection<NguoiDung>("NguoiDung").findOne({ email })
    if (existing) {
      return NextResponse.json({ error: "Email đã tồn tại" }, { status: 409 })
    }

    const userId = `U${Date.now()}`
    const newUser: Omit<NguoiDung, "_id"> = {
      userId,
      hoTen,
      email,
      matKhau, // ⚠️ Nên mã hoá mật khẩu trước khi lưu
      vaiTro,
      anhDaiDien: "",
      lopIds: [],
      ngayTao: new Date(),
    }

    await db.collection<NguoiDung>("NguoiDung").insertOne(newUser as NguoiDung)
    return NextResponse.json({ message: "Tạo user thành công" }, { status: 201 })
  } catch (error) {
    console.error("Create user error:", error)
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
  }
}

// 📌 PUT: Cập nhật user
export async function PUT(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user || user.vaiTro !== "Admin") {
      return NextResponse.json({ error: "Không có quyền" }, { status: 403 })
    }

    const body = await request.json()
    const { userId, hoTen, vaiTro } = body
    if (!userId) return NextResponse.json({ error: "Thiếu userId" }, { status: 400 })

    const db = await getDatabase()
    await db.collection<NguoiDung>("NguoiDung").updateOne(
      { userId },
      { $set: { hoTen, vaiTro } }
    )

    return NextResponse.json({ message: "Cập nhật thành công" })
  } catch (error) {
    console.error("Update user error:", error)
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
  }
}

// 📌 DELETE: Xoá user
export async function DELETE(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user || user.vaiTro !== "Admin") {
      return NextResponse.json({ error: "Không có quyền" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")
    if (!userId) return NextResponse.json({ error: "Thiếu userId" }, { status: 400 })

    const db = await getDatabase()
    await db.collection("NguoiDung").deleteOne({ userId })

    return NextResponse.json({ message: "Xoá user thành công" })
  } catch (error) {
    console.error("Delete user error:", error)
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
  }
}
