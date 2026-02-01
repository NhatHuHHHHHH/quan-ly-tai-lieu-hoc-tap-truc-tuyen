import { NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"

export async function POST(request: Request) {
  try {
    const db = await getDatabase()
    const now = new Date()
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000) // 1 ngày sau

    // Lấy thông tin user từ request để xác định quyền
    const cookieHeader = request.headers.get('cookie')
    const token = cookieHeader?.split(';').find(c => c.trim().startsWith('auth-token='))?.split('=')[1]
    if (!token) {
      return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 })
    }

    const { verifyToken } = await import("@/lib/auth-server")
    const user = verifyToken(token)
    if (!user) {
      return NextResponse.json({ error: "Token không hợp lệ" }, { status: 403 })
    }

    let query: any = {
      hanNop: {
        $gte: now,
        $lte: tomorrow
      }
    }

    // Nếu là giáo viên, chỉ gửi thông báo cho các lớp mà giáo viên đó quản lý
    if (user.vaiTro === "Giáo viên") {
      const classes = await db.collection("LopHoc").find({
        "giaoVien.userId": user.userId
      }).toArray()

      const classIds = classes.map(cls => cls.lopId)
      if (classIds.length === 0) {
        return NextResponse.json({
          message: "Không có lớp nào để gửi thông báo",
          totalNotifications: 0
        })
      }

      query.lopId = { $in: classIds }
    }

    // Tìm các bài tập sắp đến hạn trong 24 giờ
    const upcomingAssignments = await db.collection("BaiTap").find(query).toArray()

    console.log(`Found ${upcomingAssignments.length} assignments due within 24 hours`)

    let totalNotifications = 0

    for (const assignment of upcomingAssignments) {
      // Lấy thông tin lớp học
      const classData = await db.collection("LopHoc").findOne({ lopId: assignment.lopId })
      if (!classData) continue

      // Tạo thông báo cho giáo viên
      const teacherNotification = {
        thongBaoId: `TB${Date.now()}${Math.random().toString(36).substr(2, 9)}`,
        nguoiNhan: {
          userId: classData.giaoVien.userId
        },
        tieuDe: `⏰ Nhắc nhở: Bài tập sắp đến hạn`,
        noiDung: `Bài tập "${assignment.tieuDe}" trong lớp "${classData.tenLop}" sẽ hết hạn vào ${assignment.hanNop.toLocaleString('vi-VN')}. Hãy kiểm tra tình hình nộp bài của sinh viên.`,
        loai: "BAI_TAP_MOI",
        lienQuan: {
          baiTapId: assignment.baiTapId,
          lopId: assignment.lopId
        },
        ngayGui: new Date(),
        daDoc: false
      }

      await db.collection("ThongBao").insertOne(teacherNotification)
      totalNotifications++

      // Tạo thông báo cho từng sinh viên trong lớp
      for (const studentId of classData.sinhVienIds) {
        // Kiểm tra sinh viên đã nộp bài chưa
        const hasSubmitted = await db.collection("NopBai").findOne({
          baiTapId: assignment.baiTapId,
          "sinhVien.userId": studentId,
          trangThai: { $in: ["Chưa chấm", "Đã chấm", "Nộp muộn"] }
        })

        if (!hasSubmitted) {
          const studentNotification = {
            thongBaoId: `TB${Date.now()}${Math.random().toString(36).substr(2, 9)}`,
            nguoiNhan: {
              userId: studentId
            },
            tieuDe: `⏰ Nhắc nhở: Bài tập sắp đến hạn`,
            noiDung: `Bài tập "${assignment.tieuDe}" trong lớp "${classData.tenLop}" sẽ hết hạn vào ${assignment.hanNop.toLocaleString('vi-VN')}. Hãy nộp bài kịp thời!`,
            loai: "BAI_TAP_MOI",
            lienQuan: {
              baiTapId: assignment.baiTapId,
              lopId: assignment.lopId
            },
            ngayGui: new Date(),
            daDoc: false
          }

          await db.collection("ThongBao").insertOne(studentNotification)
          totalNotifications++
        }
      }
    }

    return NextResponse.json({
      message: `Đã gửi ${totalNotifications} thông báo nhắc hạn thành công`,
      assignmentsProcessed: upcomingAssignments.length
    })

  } catch (error) {
    console.error("Error sending deadline reminders:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
