import { type NextRequest, NextResponse } from "next/server"
import { connectToDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import { ObjectId } from "mongodb"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })
    }

    const { db } = await connectToDatabase()
    const { documentId } = await params

    // Lấy thông tin tài liệu hiện tại
    const currentDoc = await db.collection("TaiLieu").findOne({
      taiLieuId: documentId
    })

    if (!currentDoc) {
      return NextResponse.json({ error: "Tài liệu không tồn tại" }, { status: 404 })
    }

    // Thuật toán gợi ý thông minh
    const recommendations = await db.collection("TaiLieu").aggregate([
      {
        $match: {
          _id: { $ne: currentDoc._id },
          // Chỉ lấy tài liệu từ các lớp mà user tham gia
          lopId: { $in: user.lopIds }
        }
      },
      {
        $addFields: {
          relevanceScore: {
            $add: [
              // Điểm tags chung (mỗi tag trùng = 3 điểm)
              { $multiply: [{ $size: { $ifNull: ["$tags", []] } }, 3] },
              // Điểm cùng lớp (2 điểm)
              { $cond: { if: { $eq: ["$lopId", currentDoc.lopId] }, then: 2, else: 0 } },
              // Điểm popularity (luotXem / 10)
              { $divide: [{ $ifNull: ["$luotXem", 0] }, 10] },
              // Điểm rating (soSaoTrungBinh * 0.5)
              { $multiply: [{ $ifNull: ["$soSaoTrungBinh", 0] }, 0.5] }
            ]
          }
        }
      },
      {
        $match: {
          relevanceScore: { $gt: 0 } // Chỉ lấy tài liệu có điểm liên quan > 0
        }
      },
      {
        $sort: { relevanceScore: -1, ngayUpload: -1 } // Sắp xếp theo điểm liên quan, sau đó theo ngày upload
      },
      {
        $limit: 5
      },
      {
        $lookup: {
          from: "LopHoc",
          localField: "lopId",
          foreignField: "lopId",
          as: "lopInfo"
        }
      },
      {
        $unwind: { path: "$lopInfo", preserveNullAndEmptyArrays: true }
      },
      {
        $project: {
          _id: 0,
          taiLieuId: 1,
          tieuDe: 1,
          moTa: 1,
          duongDan: 1,
          loaiFile: 1,
          chuongMuc: 1,
          tags: 1,
          ngayUpload: 1,
          luotXem: 1,
          soSaoTrungBinh: 1,
          relevanceScore: 1,
          lopInfo: {
            tenLop: 1,
            lopId: 1
          }
        }
      }
    ]).toArray()

    return NextResponse.json({
      recommendations,
      currentDocument: {
        taiLieuId: currentDoc.taiLieuId,
        tieuDe: currentDoc.tieuDe,
        tags: currentDoc.tags || []
      }
    })

  } catch (error) {
    console.error("Error getting document recommendations:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
