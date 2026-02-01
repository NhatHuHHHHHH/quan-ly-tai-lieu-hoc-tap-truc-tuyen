import { getDatabase } from "./mongodb"

export class NotificationScheduler {
  private static instance: NotificationScheduler
  private intervalId: NodeJS.Timeout | null = null
  private isRunning = false

  private constructor() {}

  static getInstance(): NotificationScheduler {
    if (!NotificationScheduler.instance) {
      NotificationScheduler.instance = new NotificationScheduler()
    }
    return NotificationScheduler.instance
  }

  async start() {
    if (this.isRunning) return

    this.isRunning = true
    console.log("Notification scheduler started")

    // Chạy ngay lần đầu
    await this.sendDeadlineReminders()

    // Sau đó chạy mỗi giờ
    this.intervalId = setInterval(async () => {
      await this.sendDeadlineReminders()
    }, 60 * 60 * 1000) // 1 giờ
  }

  async stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
    this.isRunning = false
    console.log("Notification scheduler stopped")
  }

  private async sendDeadlineReminders() {
    try {
      console.log("Checking for deadline reminders...")

      const db = await getDatabase()
      const now = new Date()
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000) // 24 giờ sau

      // Tìm các bài tập sắp đến hạn trong 24 giờ
      const upcomingAssignments = await db.collection("BaiTap").find({
        hanNop: {
          $gte: now,
          $lte: tomorrow
        }
      }).toArray()

      if (upcomingAssignments.length === 0) {
        console.log("No assignments due within 24 hours")
        return
      }

      console.log(`Found ${upcomingAssignments.length} assignments due within 24 hours`)

      let totalNotifications = 0

      for (const assignment of upcomingAssignments) {
        // Kiểm tra đã gửi thông báo cho bài tập này trong 24 giờ qua chưa
        const recentNotification = await db.collection("ThongBao").findOne({
          "lienQuan.baiTapId": assignment.baiTapId,
          tieuDe: "⏰ Nhắc nhở: Bài tập sắp đến hạn",
          ngayGui: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) } // Trong 24 giờ qua
        })

        if (recentNotification) {
          console.log(`Already sent reminder for assignment ${assignment.baiTapId}`)
          continue
        }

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

        // Tạo thông báo cho từng sinh viên trong lớp chưa nộp bài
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

      if (totalNotifications > 0) {
        console.log(`Sent ${totalNotifications} deadline reminder notifications`)
      }

    } catch (error) {
      console.error("Error in deadline reminder scheduler:", error)
    }
  }
}
