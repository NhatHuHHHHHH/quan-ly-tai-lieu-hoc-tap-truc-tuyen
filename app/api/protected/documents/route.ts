import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import { ActivityLogger } from "@/lib/activity-logger"
import { generateUniqueId } from "@/lib/server-utils"
import type { TaiLieu } from "@/lib/types"
import formidable, { Fields, Files } from "formidable"
import fs from "fs"
import path from "path"
import { Readable } from "stream"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  const user = verifyToken(token)
  if (!user || !user.vaiTro) return null
  return user
}

// Convert NextRequest → IncomingMessage để dùng với formidable
function toIncomingMessage(req: NextRequest): any {
  const body = req.body ? Readable.from(req.body as any) : undefined
  return Object.assign(body || new Readable(), {
    headers: Object.fromEntries(req.headers),
    method: req.method,
    url: req.url,
  })
}

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Không tìm thấy thông tin người dùng" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const lopId = searchParams.get("lopId")
    const search = searchParams.get("search")

    const db = await getDatabase()
    const query: any = {}

    if (lopId) {
      const classData = await db.collection("LopHoc").findOne({ lopId })
      if (!classData) {
        return NextResponse.json({ error: "Không tìm thấy lớp học" }, { status: 404 })
      }

      const hasAccess =
        user.vaiTro === "Admin" ||
        classData.giaoVien.userId === user.userId ||
        classData.sinhVienIds.includes(user.userId)

      if (!hasAccess) {
        return NextResponse.json({ error: "Bạn không có quyền truy cập lớp học này" }, { status: 403 })
      }

      query.lopId = lopId
    } else {
      if (user.vaiTro === "Admin") {
        // Admin xem tất cả
      } else if (user.vaiTro === "Giáo viên") {
        const teacherClasses = await db.collection("LopHoc").find({ "giaoVien.userId": user.userId }).toArray()
        query.lopId = { $in: teacherClasses.map((cls) => cls.lopId) }
      } else if (user.vaiTro === "Sinh viên") {
        const currentUser = await db.collection("NguoiDung").findOne({ userId: user.userId })
        query.lopId = currentUser?.lopIds?.length ? { $in: currentUser.lopIds } : { $in: [] }
      } else {
        query.lopId = { $in: [] } // Không có vai trò hợp lệ
      }
    }

    // Thêm điều kiện tìm kiếm nếu có từ khóa
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), "i")
      query.$or = [
        { tieuDe: { $regex: searchRegex } },
        { moTa: { $regex: searchRegex } },
        { chuongMuc: { $regex: searchRegex } },
        { the: { $in: [searchRegex] } }
      ]
    }

    const documents = await db
      .collection<TaiLieu>("TaiLieu")
      .find(query)
      .sort({ ngayUpload: -1 })
      .toArray()

    return NextResponse.json({ documents })
  } catch (error) {
    console.error("Get documents error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
}

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user || user.vaiTro !== "Giáo viên") {
      return NextResponse.json({ error: "Chỉ giáo viên mới có thể tải lên tài liệu" }, { status: 403 })
    }

    // Tạo formidable với options
    const form = formidable({
      uploadDir: path.join(process.cwd(), "public", "uploads"),
      keepExtensions: true,
    })

    // Đảm bảo thư mục uploads tồn tại
    if (!fs.existsSync(path.join(process.cwd(), "public", "uploads"))) {
      fs.mkdirSync(path.join(process.cwd(), "public", "uploads"), { recursive: true })
    }

    // Chuyển request
    const nodeReq = toIncomingMessage(request)

    const { fields, files } = await new Promise<{ fields: Fields; files: Files }>((resolve, reject) => {
      form.parse(nodeReq, (err, fields, files) => {
        if (err) reject(err)
        else resolve({ fields, files })
      })
    })

    // Lấy dữ liệu từ fields (an toàn với string[])
    const tieuDe = Array.isArray(fields.tieuDe) ? fields.tieuDe[0] : fields.tieuDe
    const moTa = Array.isArray(fields.moTa) ? fields.moTa[0] : fields.moTa || ""
    const loaiFile = Array.isArray(fields.loaiFile) ? fields.loaiFile[0] : fields.loaiFile || ""
    const lopId = Array.isArray(fields.lopId) ? fields.lopId[0] : fields.lopId
    const chuongMuc = Array.isArray(fields.chuongMuc) ? fields.chuongMuc[0] : fields.chuongMuc || ""
    const the = fields.the ? JSON.parse(Array.isArray(fields.the) ? fields.the[0] : fields.the) : []

    if (!tieuDe || !lopId) {
      return NextResponse.json({ error: "Thiếu thông tin bắt buộc" }, { status: 400 })
    }

    let duongDan = Array.isArray(fields.duongDan) ? fields.duongDan[0] : (fields.duongDan as string | undefined)

    if (files.file) {
      const file = Array.isArray(files.file) ? files.file[0] : files.file
      const originalFileName = file.originalFilename || path.basename(file.filepath)
      const fileName = path.basename(file.filepath)
      duongDan = `/uploads/${fileName}`
    }

    if (!duongDan) {
      return NextResponse.json({ error: "Vui lòng chọn file hoặc nhập đường dẫn file" }, { status: 400 })
    }

    const db = await getDatabase()
    const classData = await db.collection("LopHoc").findOne({ lopId })
    if (!classData) {
      return NextResponse.json({ error: "Không tìm thấy lớp học" }, { status: 404 })
    }

    if (user.vaiTro !== "Admin" && classData.giaoVien.userId !== user.userId) {
      return NextResponse.json({ error: "Bạn không có quyền tải tài liệu lên lớp học này" }, { status: 403 })
    }

    // Tạo taiLieuId ngẫu nhiên duy nhất
    const taiLieuId = await generateUniqueId("T", "TaiLieu", "taiLieuId")

    const newDocument: Omit<TaiLieu, "_id"> = {
      taiLieuId,
      tieuDe,
      moTa,
      duongDan,
      tenFile: files.file ? (Array.isArray(files.file) ? files.file[0].originalFilename : (files.file as any).originalFilename) : undefined,
      loaiFile,
      lopId,
      chuongMuc,
      nguoiUpload: {
        userId: user.userId,
        hoTen: user.hoTen,
        vaiTro: user.vaiTro, // fix lỗi thiếu vaiTro
      },
      the,
      ngayUpload: new Date(),
    }

    await db.collection<TaiLieu>("TaiLieu").insertOne(newDocument as TaiLieu)

    // Ghi log hoạt động
    await ActivityLogger.log(user, ActivityLogger.ACTIONS.UPLOAD_DOCUMENT, {
      documentTitle: tieuDe,
      className: classData.tenLop,
      taiLieuId,
      lopId
    })

    // 🔔 Thêm thông báo cho sinh viên
    const notifications = classData.sinhVienIds.map((svId: string) => ({
      nguoiNhan: { userId: svId },
      tieuDe: "Tài liệu mới",
      noiDung: `Giáo viên ${user.hoTen} vừa đăng tài liệu "${tieuDe}" trong lớp ${classData.tenLop}`,
      loai: "TAI_LIEU_MOI",
      lienQuan: { lopId, taiLieuId },
      ngayGui: new Date(),
      daDoc: false,
    }))
    if (notifications.length > 0) {
      await db.collection("ThongBao").insertMany(notifications)
    }

    return NextResponse.json({ message: "Tải lên tài liệu thành công", taiLieuId }, { status: 201 })
  } catch (error) {
    console.error("Upload document error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
