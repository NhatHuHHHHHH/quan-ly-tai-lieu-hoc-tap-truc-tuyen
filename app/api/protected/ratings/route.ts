import { type NextRequest, NextResponse } from "next/server"
import { connectToDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import { generateUniqueId } from "@/lib/server-utils"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const taiLieuId = searchParams.get("taiLieuId")

    if (!taiLieuId) {
      return NextResponse.json({ error: "Thiếu taiLieuId" }, { status: 400 })
    }

    const { db } = await connectToDatabase()

    const ratings = await db
      .collection("DanhGia")
      .aggregate([
        { $match: { doiTuong: "TaiLieu", doiTuongId: taiLieuId } },
        {
          $lookup: {
            from: "NguoiDung",
            localField: "nguoiDanhGia.userId",
            foreignField: "userId",
            as: "nguoiDanhGiaInfo"
          }
        },
        { $unwind: { path: "$nguoiDanhGiaInfo", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            danhGiaId: 1,
            soSao: 1,
            nhanXet: 1,
            ngayDanhGia: 1,
            "nguoiDanhGia.userId": "$nguoiDanhGiaInfo.userId",
            "nguoiDanhGia.hoTen": "$nguoiDanhGiaInfo.hoTen",
            "nguoiDanhGia.vaiTro": "$nguoiDanhGiaInfo.vaiTro",
            "nguoiDanhGia.anhDaiDien": "$nguoiDanhGiaInfo.anhDaiDien"
          }
        },
        { $sort: { ngayDanhGia: -1 } }
      ])
      .toArray()

    const totalRatings = ratings.length
    const averageRating = totalRatings > 0
      ? ratings.reduce((sum, r) => sum + (r.soSao || 0), 0) / totalRatings
      : 0

    return NextResponse.json({
      averageRating,
      totalRatings,
      ratings
    })
  } catch (error) {
    console.error("Lỗi khi lấy đánh giá:", error)
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("auth-token")?.value
    const user = token ? verifyToken(token) : null
    if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })

    // Admin không được phép đánh giá
    if (user.vaiTro === "Admin") {
      return NextResponse.json({ error: "Admin không có quyền đánh giá" }, { status: 403 })
    }

    const { taiLieuId, diem, nhanXet } = await request.json()
    if (!taiLieuId || !diem) {
      return NextResponse.json({ error: "Thiếu dữ liệu" }, { status: 400 })
    }

    const { db } = await connectToDatabase()

    // Kiểm tra xem user đã đánh giá tài liệu này chưa
    const existingRating = await db.collection("DanhGia").findOne({
      doiTuong: "TaiLieu",
      doiTuongId: taiLieuId,
      "nguoiDanhGia.userId": user.userId
    })

    if (existingRating) {
      return NextResponse.json({ error: "Bạn đã đánh giá tài liệu này rồi" }, { status: 400 })
    }

    // Tạo danhGiaId ngẫu nhiên duy nhất
    const danhGiaId = await generateUniqueId("DG", "DanhGia", "danhGiaId")

    const newRating = {
      danhGiaId,
      doiTuong: "TaiLieu",
      doiTuongId: taiLieuId,
      soSao: diem,
      nhanXet: nhanXet || "",
      ngayDanhGia: new Date(),
      nguoiDanhGia: { userId: user.userId, hoTen: user.hoTen }
    }

    await db.collection("DanhGia").insertOne(newRating)

    // Tính toán lại soSaoTrungBinh cho tài liệu
    const ratings = await db.collection("DanhGia").find({ doiTuong: "TaiLieu", doiTuongId: taiLieuId }).toArray()
    const totalRatings = ratings.length
    const averageRating = totalRatings > 0 ? ratings.reduce((sum, r) => sum + r.soSao, 0) / totalRatings : 0

    // Cập nhật soSaoTrungBinh trong collection TaiLieu
    await db.collection("TaiLieu").updateOne(
      { taiLieuId },
      { $set: { soSaoTrungBinh: averageRating } }
    )

    return NextResponse.json({ message: "Đánh giá thành công" })
  } catch (error) {
    console.error("Lỗi khi tạo đánh giá:", error)
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
  }
}
