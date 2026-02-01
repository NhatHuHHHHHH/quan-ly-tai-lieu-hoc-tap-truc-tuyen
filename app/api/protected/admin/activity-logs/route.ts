import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"

// Middleware lấy user từ token
function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

function normalizeRole(role: string) {
  return role
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // bỏ dấu tiếng Việt
    .replace(/\s/g, "")
}

// 📌 GET: Lấy danh sách nhật ký hoạt động
export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user || (normalizeRole(user.vaiTro) !== "admin" && normalizeRole(user.vaiTro) !== "giaovien" && normalizeRole(user.vaiTro) !== "sinhvien")) {
      return NextResponse.json({ error: "Không có quyền" }, { status: 403 })
    }

    const db = await getDatabase()

    // Lấy tham số query
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get("page") || "1")
    const limit = parseInt(url.searchParams.get("limit") || "20")
    const skip = (page - 1) * limit

    // Lấy tổng số logs dựa trên vai trò
    let totalLogsQuery = {}
    if (normalizeRole(user.vaiTro) === "giaovien") {
      // Giáo viên chỉ thấy hoạt động của chính mình
      totalLogsQuery = { userId: user.userId }
    } else if (normalizeRole(user.vaiTro) === "sinhvien") {
      // Sinh viên chỉ thấy hoạt động của chính mình
      totalLogsQuery = {
        userId: user.userId,
        action: { $in: ["join_class", "submit_assignment"] }
      }
    }
    // Admin thấy tất cả logs

    // Lấy tổng số logs dựa trên vai trò
    const totalLogs = await db.collection("activity_logs").countDocuments(totalLogsQuery)

    // Lấy logs với thông tin user và thông tin lớp/bài tập
    let logsQuery = [
      {
        $lookup: {
          from: "NguoiDung",
          localField: "userId",
          foreignField: "userId",
          as: "user"
        }
      },
      {
        $unwind: {
          path: "$user",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
          from: "LopHoc",
          let: { lopId: { $ifNull: ["$details.lopId", "$details.classId"] } },
          pipeline: [
            { $match: { $expr: { $eq: ["$lopId", "$$lopId"] } } },
            {
              $lookup: {
                from: "NguoiDung",
                localField: "giaoVien.userId",
                foreignField: "userId",
                as: "teacher"
              }
            },
            {
              $unwind: {
                path: "$teacher",
                preserveNullAndEmptyArrays: true
              }
            }
          ],
          as: "classInfo"
        }
      },
      {
        $unwind: {
          path: "$classInfo",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
          from: "BaiTap",
          let: { baiTapId: { $ifNull: ["$details.baiTapId", "$details.assignmentId"] } },
          pipeline: [
            { $match: { $expr: { $eq: ["$baiTapId", "$$baiTapId"] } } },
            {
              $lookup: {
                from: "NguoiDung",
                localField: "giaoVien.userId",
                foreignField: "userId",
                as: "teacher"
              }
            },
            {
              $unwind: {
                path: "$teacher",
                preserveNullAndEmptyArrays: true
              }
            }
          ],
          as: "assignmentInfo"
        }
      },
      {
        $unwind: {
          path: "$assignmentInfo",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $project: {
          _id: 0,
          logId: 1,
          userId: 1,
          action: 1,
          details: 1,
          timestamp: 1,
          user: {
            hoTen: "$user.hoTen",
            vaiTro: "$user.vaiTro",
            anhDaiDien: "$user.anhDaiDien"
          },
          classInfo: {
            lopId: "$classInfo.lopId",
            tenLop: "$classInfo.tenLop",
            teacher: {
              hoTen: "$classInfo.teacher.hoTen"
            }
          },
          assignmentInfo: {
            baiTapId: "$assignmentInfo.baiTapId",
            tenBaiTap: "$assignmentInfo.tenBaiTap",
            teacher: {
              hoTen: "$assignmentInfo.teacher.hoTen"
            }
          },
          teacherName: {
            $ifNull: ["$classInfo.teacher.hoTen", "$assignmentInfo.teacher.hoTen"]
          }
        }
      },
      { $sort: { timestamp: -1 } },
      { $skip: skip },
      { $limit: limit }
    ]

    // Thêm filter dựa trên vai trò
    if (normalizeRole(user.vaiTro) === "giaovien") {
      // Giáo viên chỉ thấy hoạt động của chính mình
      logsQuery.unshift({
        $match: { userId: user.userId }
      } as any)
    } else if (normalizeRole(user.vaiTro) === "sinhvien") {
      // Sinh viên chỉ thấy hoạt động của chính mình
      logsQuery.unshift({
        $match: {
          userId: user.userId,
          action: { $in: ["join_class", "submit_assignment"] }
        }
      } as any)
    }
    // Admin thấy tất cả logs

    const logs = await db.collection("activity_logs").aggregate(logsQuery).toArray()

    const totalPages = Math.ceil(totalLogs / limit)

    return NextResponse.json({
      logs,
      pagination: {
        currentPage: page,
        totalPages,
        totalLogs,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    })
  } catch (error) {
    console.error("Get activity logs error:", error)
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
  }
}

// 📌 POST: Tạo nhật ký hoạt động mới
export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Không có quyền" }, { status: 403 })
    }

    const body = await request.json()
    const { action, details } = body

    if (!action) {
      return NextResponse.json({ error: "Thiếu thông tin action" }, { status: 400 })
    }

    const db = await getDatabase()

    const logId = `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    const newLog = {
      logId,
      userId: user.userId,
      action,
      details: details || {},
      timestamp: new Date()
    }

    await db.collection("activity_logs").insertOne(newLog)

    return NextResponse.json({ success: true, logId })
  } catch (error) {
    console.error("Create activity log error:", error)
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 })
  }
}
