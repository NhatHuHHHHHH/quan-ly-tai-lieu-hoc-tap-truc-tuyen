import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { connectToDatabase } from "@/lib/mongodb"
import { generateUniqueId } from "@/lib/server-utils"
import type { NguoiDung, RegisterRequest } from "@/lib/types"

export async function POST(req: Request) {
  try {
    const body: RegisterRequest = await req.json()
    const { hoTen, email, matKhau, vaiTro } = body

    // Kết nối DB
    const { db } = await connectToDatabase()

    // Kiểm tra email đã tồn tại chưa
    const existingUser = await db.collection<NguoiDung>("NguoiDung").findOne({ email })
    if (existingUser) {
      return NextResponse.json(
        { error: "Email đã tồn tại" },
        { status: 400 }
      )
    }

    // Hash mật khẩu
    const hashedPassword = await bcrypt.hash(matKhau, 10)

    // Tạo userId ngẫu nhiên duy nhất
    const userId = await generateUniqueId("U", "NguoiDung", "userId")

    // Tạo user mới
    const newUser: Omit<NguoiDung, "_id" | "ngayTao"> = {
      userId,
      hoTen,
      email,
      matKhau: hashedPassword,
      vaiTro,
      anhDaiDien: "", // Nếu chưa có avatar mặc định
      lopIds: []
    }

    // Insert vào DB
    const result = await db.collection<NguoiDung>("NguoiDung").insertOne({
      ...newUser,
      ngayTao: new Date()
    })

    return NextResponse.json(
      {
        message: "Đăng ký thành công",
        userId: newUser.userId
      },
      { status: 201 }
    )
  } catch (error: any) {
    console.error("Lỗi khi đăng ký:", error)
    return NextResponse.json(
      { error: "Lỗi server" },
      { status: 500 }
    )
  }
}
