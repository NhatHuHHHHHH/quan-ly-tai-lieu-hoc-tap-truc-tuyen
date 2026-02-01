import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import { ActivityLogger } from "@/lib/activity-logger"
import { generateUniqueId } from "@/lib/server-utils"
import type { LopHoc } from "@/lib/types"

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("auth-token")?.value
    if (!token) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })
    }

    const decoded = verifyToken(token)
    if (!decoded || !decoded.userId || !decoded.vaiTro) {
      return NextResponse.json({ error: "Token không hợp lệ" }, { status: 401 })
    }

    const { userId, vaiTro } = decoded
    const db = await getDatabase()
    let classes: LopHoc[] = []

    if (vaiTro === "Admin") {
      classes = await db.collection<LopHoc>("LopHoc").find({}).toArray()
    } else if (vaiTro === "Giáo viên") {
      classes = await db.collection<LopHoc>("LopHoc").find({ "giaoVien.userId": userId }).toArray()
    } else if (vaiTro === "Sinh viên") {
      classes = await db.collection<LopHoc>("LopHoc").find({ sinhVienIds: userId }).toArray()
    } else {
      classes = []
    }

    return NextResponse.json({ classes })
  } catch (error) {
    console.error("Get classes error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("auth-token")?.value
    if (!token) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })
    }

    const decoded = verifyToken(token)
    if (!decoded || !decoded.userId || !decoded.vaiTro) {
      return NextResponse.json({ error: "Token không hợp lệ" }, { status: 401 })
    }

    const { userId, vaiTro } = decoded

    // Chỉ giáo viên được phép tạo lớp
    if (vaiTro !== "Giáo viên") {
      return NextResponse.json({ error: "Chỉ giáo viên mới có thể tạo lớp học" }, { status: 403 })
    }

    const body = await request.json()
    const { tenLop, moTa, maLop } = body

    if (!tenLop || !maLop) {
      return NextResponse.json({ error: "Tên lớp và mã lớp là bắt buộc" }, { status: 400 })
    }

    const db = await getDatabase()

    const existingClass = await db.collection<LopHoc>("LopHoc").findOne({ maLop })
    if (existingClass) {
      return NextResponse.json({ error: "Mã lớp đã tồn tại" }, { status: 409 })
    }

    const teacher = await db.collection("NguoiDung").findOne({ userId })
    if (!teacher) {
      return NextResponse.json({ error: "Không tìm thấy thông tin giáo viên" }, { status: 404 })
    }

    // Tạo lopId ngẫu nhiên duy nhất
    const lopId = await generateUniqueId("L", "LopHoc", "lopId")

    const newClass: Omit<LopHoc, "_id"> = {
      lopId,
      tenLop,
      moTa: moTa || "",
      maLop,
      giaoVien: {
        userId: teacher.userId,
        hoTen: teacher.hoTen,
      },
      sinhVienIds: [],
      ngayTao: new Date(),
    }

    await db.collection<LopHoc>("LopHoc").insertOne(newClass as LopHoc)
    await db.collection("NguoiDung").updateOne({ userId }, { $addToSet: { lopIds: lopId } })

    // Ghi log hoạt động
    const user = {
      userId: teacher.userId,
      hoTen: teacher.hoTen,
      email: teacher.email,
      vaiTro: teacher.vaiTro,
      anhDaiDien: teacher.anhDaiDien,
      lopIds: teacher.lopIds
    }
    await ActivityLogger.log(user, ActivityLogger.ACTIONS.CREATE_CLASS, {
      className: tenLop,
      classCode: maLop,
      lopId
    })

    // 🔔 Thêm thông báo cho chính giáo viên
    await db.collection("ThongBao").insertOne({
      nguoiNhan: { userId: teacher.userId },
      tieuDe: "Lớp học mới được tạo",
      noiDung: `Bạn vừa tạo lớp "${tenLop}" với mã lớp ${maLop}.`,
      loai: "THONG_BAO_CHUNG",
      lienQuan: { lopId },
      ngayGui: new Date(),
      daDoc: false,
    })

    // (Optional) Nếu muốn Admin cũng nhận được thông báo thì thêm:
    // await db.collection("ThongBao").insertOne({
    //   nguoiNhan: { userId: "ADMIN" }, // hoặc duyệt tất cả user Admin
    //   tieuDe: "Lớp học mới được tạo",
    //   noiDung: `Giáo viên ${teacher.hoTen} vừa tạo lớp "${tenLop}".`,
    //   loai: "THONG_BAO_CHUNG",
    //   lienQuan: { lopId },
    //   ngayGui: new Date(),
    //   daDoc: false,
    // })

    return NextResponse.json({ message: "Tạo lớp học thành công", lopId }, { status: 201 })
  } catch (error) {
    console.error("Create class error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
