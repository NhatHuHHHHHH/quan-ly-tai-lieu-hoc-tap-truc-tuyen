// import { type NextRequest, NextResponse } from "next/server"
// import { connectToDatabase } from "@/lib/mongodb"
// import { ObjectId } from "mongodb"
// import { verifyToken } from "@/lib/auth-server"

// function isValidObjectId(id: string) {
//   return ObjectId.isValid(id) && /^[0-9a-fA-F]{24}$/.test(id)
// }

// function getUserFromRequest(request: NextRequest) {
//   const token = request.cookies.get("auth-token")?.value
//   if (!token) return null
//   return verifyToken(token)
// }

// export async function GET(request: NextRequest) {
//   try {
//     const { searchParams } = new URL(request.url)
//     const taiLieuId = searchParams.get("taiLieuId")
//     const baiTapId = searchParams.get("baiTapId")

//     if (!taiLieuId && !baiTapId) {
//       return NextResponse.json({ error: "Cần taiLieuId hoặc baiTapId" }, { status: 400 })
//     }

//     const { db } = await connectToDatabase()
//     const filter: any = {}
//     if (taiLieuId) filter.taiLieuId = isValidObjectId(taiLieuId) ? new ObjectId(taiLieuId) : taiLieuId
//     if (baiTapId) filter.baiTapId = isValidObjectId(baiTapId) ? new ObjectId(baiTapId) : baiTapId

//     const comments = await db
//       .collection("BinhLuan")
//       .aggregate([
//         { $match: filter },
//         {
//           $lookup: {
//             from: "NguoiDung",
//             localField: "nguoiDungId",
//             foreignField: "userId",
//             as: "nguoiDung",
//           },
//         },
//         { $unwind: "$nguoiDung" },
//         {
//           $project: {
//             noiDung: 1,
//             thoiGianTao: 1,
//             "nguoiDung.hoTen": 1,
//             "nguoiDung.vaiTro": 1,
//           },
//         },
//         { $sort: { thoiGianTao: -1 } },
//       ])
//       .toArray()

//     return NextResponse.json(comments)
//   } catch (error) {
//     console.error("Lỗi khi lấy bình luận:", error)
//     return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
//   }
// }

// export async function POST(request: NextRequest) {
//   try {
//     const user = getUserFromRequest(request)
//     if (!user) {
//       return NextResponse.json({ error: "Không tìm thấy thông tin người dùng" }, { status: 401 })
//     }

//     const { noiDung, taiLieuId, baiTapId } = await request.json()
//     if (!noiDung || (!taiLieuId && !baiTapId)) {
//       return NextResponse.json({ error: "Thiếu thông tin bắt buộc" }, { status: 400 })
//     }

//     const { db } = await connectToDatabase()
//     const comment = {
//       nguoiDungId: user.userId,
//       noiDung,
//       thoiGianTao: new Date(),
//       ...(taiLieuId && { taiLieuId }),
//       ...(baiTapId && { baiTapId }),
//     }

//     const result = await db.collection("BinhLuan").insertOne(comment)

//     // 🔔 Gửi thông báo cho giáo viên hoặc người đăng
//     if (baiTapId) {
//       const assignment = await db.collection("BaiTap").findOne({ baiTapId })
//       if (assignment) {
//         await db.collection("ThongBao").insertOne({
//           nguoiNhan: { userId: assignment.giaoVien.userId },
//           tieuDe: "Bình luận mới",
//           noiDung: `${user.hoTen} đã bình luận vào bài tập "${assignment.tieuDe}"`,
//           loai: "NHAN_XET",
//           lienQuan: { baiTapId },
//           ngayGui: new Date(),
//           daDoc: false,
//         })
//       }
//     }
//     if (taiLieuId) {
//       const doc = await db.collection("TaiLieu").findOne({ taiLieuId })
//       if (doc) {
//         await db.collection("ThongBao").insertOne({
//           nguoiNhan: { userId: doc.nguoiUpload.userId },
//           tieuDe: "Bình luận mới",
//           noiDung: `${user.hoTen} đã bình luận vào tài liệu "${doc.tieuDe}"`,
//           loai: "NHAN_XET",
//           lienQuan: { taiLieuId },
//           ngayGui: new Date(),
//           daDoc: false,
//         })
//       }
//     }

//     return NextResponse.json({ message: "Tạo bình luận thành công", commentId: result.insertedId })
//   } catch (error) {
//     console.error("Lỗi khi tạo bình luận:", error)
//     return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
//   }
// }

import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import { generateUniqueId } from "@/lib/server-utils"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

// 📌 GET danh sách bình luận
export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const taiLieuId = searchParams.get("taiLieuId")
    const baiTapId = searchParams.get("baiTapId")

    const db = await getDatabase()
    const query: any = {}
    if (taiLieuId) query.doiTuongId = taiLieuId
    if (baiTapId) query.doiTuongId = baiTapId

    const comments = await db.collection("BinhLuan")
      .find(query)
      .sort({ ngayTao: -1 })
      .toArray()

    return NextResponse.json(comments)
  } catch (error) {
    console.error("Get comments error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}

// 📌 POST thêm bình luận
export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })
    }

    // Admin không được phép bình luận
    if (user.vaiTro === "Admin") {
      return NextResponse.json({ error: "Admin không có quyền bình luận" }, { status: 403 })
    }

    const body = await request.json()
    const { noiDung, taiLieuId, baiTapId } = body
    if (!noiDung || (!taiLieuId && !baiTapId)) {
      return NextResponse.json({ error: "Thiếu dữ liệu" }, { status: 400 })
    }

    const db = await getDatabase()
    // Tạo binhLuanId ngẫu nhiên duy nhất
    const binhLuanId = await generateUniqueId("BL", "BinhLuan", "binhLuanId")

    const newComment = {
      binhLuanId,
      noiDung,
      doiTuong: taiLieuId ? "TaiLieu" : "BaiTap",
      doiTuongId: taiLieuId || baiTapId,
      ngayTao: new Date(),
      nguoiBinhLuan: {
        userId: user.userId,
        hoTen: user.hoTen,
        vaiTro: user.vaiTro,
      },
    }

    const result = await db.collection("BinhLuan").insertOne(newComment)

    return NextResponse.json({ ...newComment, _id: result.insertedId })
  } catch (error) {
    console.error("Post comment error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
