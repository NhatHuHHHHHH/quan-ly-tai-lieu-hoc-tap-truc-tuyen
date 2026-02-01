import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import { ActivityLogger } from "@/lib/activity-logger"
import { generateUniqueId } from "@/lib/server-utils"
import type { NopBai } from "@/lib/types"
import formidable, { Fields, Files } from "formidable"
import fs from "fs"
import path from "path"
import { Readable } from "stream"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

function normalizeRole(role: string) {
  return role.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s/g, "")
}

function toIncomingMessage(req: NextRequest): any {
  const body = req.body ? Readable.from(req.body as any) : undefined
  return Object.assign(body || new Readable(), {
    headers: Object.fromEntries(req.headers),
    method: req.method,
    url: req.url,
  })
}

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const user = getUserFromRequest(request)

    if (!user) {
      return NextResponse.json({ error: "Không tìm thấy thông tin người dùng" }, { status: 401 })
    }

    const db = await getDatabase()
    const assignment = await db.collection("BaiTap").findOne({ baiTapId: id })
    if (!assignment) {
      return NextResponse.json({ error: "Không tìm thấy bài tập" }, { status: 404 })
    }

    if (user.vaiTro !== "Admin" && assignment.giaoVien.userId !== user.userId) {
      return NextResponse.json({ error: "Bạn không có quyền xem danh sách nộp bài" }, { status: 403 })
    }

    // Lấy danh sách sinh viên trong lớp
    const classData = await db.collection("LopHoc").findOne({ lopId: assignment.lopId })
    if (!classData) {
      return NextResponse.json({ error: "Không tìm thấy lớp học" }, { status: 404 })
    }

    // Lấy danh sách bài nộp hiện tại
    const submissions = await db
      .collection<NopBai>("NopBai")
      .find({ baiTapId: id })
      .sort({ ngayNop: -1 })
      .toArray()

    // Tạo danh sách đầy đủ sinh viên với trạng thái nộp bài
    const studentSubmissions = await Promise.all(
      classData.sinhVienIds.map(async (studentId: string) => {
        const student = await db.collection("NguoiDung").findOne({ userId: studentId })
        if (!student) return null

        const submission = submissions.find(s => s.sinhVien.userId === studentId)

        if (submission) {
          return submission
        } else {
          // Sinh viên chưa nộp bài
          const now = new Date()
          const isLate = now > assignment.hanNop

          return {
            nopBaiId: `NB${String(Math.random()).substring(2, 8)}`, // Temporary ID
            baiTapId: id,
            sinhVien: {
              userId: student.userId,
              hoTen: student.hoTen,
            },
            duongDanBaiNop: "",
            ngayNop: new Date(0), // Default date for non-submitted
            trangThai: "Chưa nộp",
            diem: undefined,
            nhanXet: ""
          } as NopBai
        }
      })
    )

    const validSubmissions = studentSubmissions.filter(s => s !== null)

    return NextResponse.json({ submissions: validSubmissions })
  } catch (error) {
    console.error("Get submissions error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const user = getUserFromRequest(request)

    if (!user || normalizeRole(user.vaiTro) !== "sinhvien") {
      return NextResponse.json({ error: "Chỉ sinh viên mới có thể nộp bài" }, { status: 403 })
    }

    const form = formidable({
      uploadDir: path.join(process.cwd(), "tmp"), // lưu tạm
      keepExtensions: true,
    })

    if (!fs.existsSync(path.join(process.cwd(), "public", "uploads"))) {
      fs.mkdirSync(path.join(process.cwd(), "public", "uploads"), { recursive: true })
    }

    const nodeReq = toIncomingMessage(request)

    const { fields, files } = await new Promise<{ fields: Fields; files: Files }>((resolve, reject) => {
      form.parse(nodeReq, (err, fields, files) => {
        if (err) reject(err)
        else resolve({ fields, files })
      })
    })

    let duongDanBaiNop =
      (Array.isArray(fields.duongDanBaiNop) ? fields.duongDanBaiNop[0] : fields.duongDanBaiNop) || ""

    if (files.file) {
      const file = Array.isArray(files.file) ? files.file[0] : files.file
      const originalFileName = file.originalFilename || path.basename(file.filepath)
      const fileName = path.basename(file.filepath)
      const destPath = path.join(process.cwd(), "public", "uploads", fileName)
      fs.renameSync(file.filepath, destPath)
      duongDanBaiNop = `/uploads/${fileName}`
    }

    if (!duongDanBaiNop) {
      return NextResponse.json({ error: "Đường dẫn bài nộp là bắt buộc" }, { status: 400 })
    }

    const db = await getDatabase()
    const assignment = await db.collection("BaiTap").findOne({ baiTapId: id })
    if (!assignment) {
      return NextResponse.json({ error: "Không tìm thấy bài tập" }, { status: 404 })
    }

    // Kiểm tra nếu bài tập đã quá hạn
    const currentTime = new Date()
    if (currentTime > assignment.hanNop) {
      return NextResponse.json({ error: "Bài tập đã quá hạn nộp, không thể nộp bài" }, { status: 403 })
    }

    const classData = await db.collection("LopHoc").findOne({ lopId: assignment.lopId })
    if (!classData || !classData.sinhVienIds.includes(user.userId)) {
      return NextResponse.json({ error: "Bạn không có quyền nộp bài tập này" }, { status: 403 })
    }

    // Kiểm tra bài nộp hiện tại - cho phép nộp lại nếu bài cũ chưa được chấm
    const existingSubmission = await db.collection("NopBai").findOne({ baiTapId: id, "sinhVien.userId": user.userId })
    if (existingSubmission && existingSubmission.trangThai === "Đã chấm") {
      return NextResponse.json({ error: "Bài tập đã được chấm điểm, không thể nộp lại" }, { status: 409 })
    }

    // Nếu có bài nộp cũ chưa chấm, xóa nó trước khi nộp mới
    if (existingSubmission && existingSubmission.trangThai !== "Đã chấm") {
      // Xóa file cũ nếu có
      if (existingSubmission.duongDanBaiNop.startsWith("/uploads/")) {
        const oldFilePath = path.join(process.cwd(), "public", existingSubmission.duongDanBaiNop)
        try {
          if (fs.existsSync(oldFilePath)) {
            fs.unlinkSync(oldFilePath)
          }
        } catch (error) {
          console.warn("Không thể xóa file cũ:", error)
        }
      }
      await db.collection("NopBai").deleteOne({ nopBaiId: existingSubmission.nopBaiId })
    }

    const student = await db.collection("NguoiDung").findOne({ userId: user.userId })
    if (!student) {
      return NextResponse.json({ error: "Không tìm thấy thông tin sinh viên" }, { status: 404 })
    }

    // Tạo nopBaiId ngẫu nhiên duy nhất
    const nopBaiId = await generateUniqueId("NB", "NopBai", "nopBaiId")

    const now = new Date()
    const isLate = now > assignment.hanNop

    const newSubmission: Omit<NopBai, "_id"> = {
      nopBaiId,
      baiTapId: id,
      sinhVien: {
        userId: student.userId,
        hoTen: student.hoTen,
      },
      duongDanBaiNop,
      tenFile: files.file ? (Array.isArray(files.file) ? files.file[0].originalFilename : (files.file as any).originalFilename) : undefined,
      ngayNop: now,
      trangThai: isLate ? "Nộp muộn" : "Chưa chấm",
    }

    await db.collection<NopBai>("NopBai").insertOne(newSubmission as NopBai)

    // Ghi log hoạt động
    await ActivityLogger.log(user, ActivityLogger.ACTIONS.SUBMIT_ASSIGNMENT, {
      assignmentTitle: assignment.tieuDe,
      baiTapId: assignment.baiTapId,
      lopId: assignment.lopId,
      giaoVienId: assignment.giaoVien.userId
    })

    return NextResponse.json({ message: "Nộp bài thành công", nopBaiId }, { status: 201 })
  } catch (error) {
    console.error("Submit assignment error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
