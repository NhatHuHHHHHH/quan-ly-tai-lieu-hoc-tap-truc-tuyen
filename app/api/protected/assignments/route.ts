import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import { ActivityLogger } from "@/lib/activity-logger"
import { generateUniqueId } from "@/lib/server-utils"
import type { BaiTap } from "@/lib/types"
import formidable, { Fields, Files } from "formidable"
import fs from "fs"
import path from "path"
import { Readable } from "stream"

// ✅ lấy user từ request
function getUserFromRequest(req: NextRequest | Request) {
  let token: string | undefined

  if ("cookies" in req) {
    const nextReq = req as NextRequest
    token = nextReq.cookies.get("auth-token")?.value
  } else {
    token = req.headers
      .get("cookie")
      ?.split("; ")
      .find((c) => c.startsWith("auth-token="))
      ?.split("=")[1]
  }

  if (!token) return null
  return verifyToken(token)
}

// ✅ convert NextRequest → IncomingMessage để dùng với formidable
function toIncomingMessage(req: NextRequest): any {
  const body = req.body ? Readable.from(req.body as any) : undefined
  return Object.assign(body || new Readable(), {
    headers: Object.fromEntries(req.headers),
    method: req.method,
    url: req.url,
  })
}

export const config = {
  api: {
    bodyParser: false,
  },
}

// ⚡ GET: lấy danh sách bài tập
export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Không tìm thấy thông tin người dùng" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const lopId = searchParams.get("lopId")

    const db = await getDatabase()
    const query: any = {}

    if (lopId) {
      query.lopId = lopId
    } else if (user.vaiTro === "Admin") {
      // Admin xem tất cả
    } else if (user.vaiTro === "Giáo viên") {
      const teacherClasses = await db.collection("LopHoc").find({ "giaoVien.userId": user.userId }).toArray()
      const classIds = teacherClasses.map((cls) => cls.lopId)
      query.lopId = { $in: classIds }
    } else if (user.vaiTro === "Sinh viên") {
      const currentUser = await db.collection("NguoiDung").findOne({ userId: user.userId })
      query.lopId = currentUser?.lopIds?.length ? { $in: currentUser.lopIds } : { $in: [] }
    } else {
      query.lopId = { $in: [] } // Không có vai trò hợp lệ
    }

    const assignments = await db.collection<BaiTap>("BaiTap").find(query).sort({ ngayTao: -1 }).toArray()
    return NextResponse.json({ assignments })
  } catch (error) {
    console.error("Get assignments error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}

// ⚡ POST: tạo bài tập mới
export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user || user.vaiTro !== "Giáo viên") {
      return NextResponse.json(
        { error: "Chỉ giáo viên mới có thể tạo bài tập" },
        { status: 403 }
      )
    }

    // đảm bảo thư mục tmp và uploads tồn tại
    const tmpDir = path.join(process.cwd(), "tmp")
    if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true })

    const uploadDir = path.join(process.cwd(), "public", "uploads")
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

    const form = formidable({
      uploadDir: tmpDir,
      keepExtensions: true,
    })

    const nodeReq = toIncomingMessage(request)
    const { fields, files } = await new Promise<{ fields: Fields; files: Files }>((resolve, reject) => {
      form.parse(nodeReq, (err, fields, files) => {
        if (err) reject(err)
        else resolve({ fields, files })
      })
    })

    const tieuDe = (Array.isArray(fields.tieuDe) ? fields.tieuDe[0] : fields.tieuDe) || ""
    const noiDung = (Array.isArray(fields.noiDung) ? fields.noiDung[0] : fields.noiDung) || ""
    const lopId = (Array.isArray(fields.lopId) ? fields.lopId[0] : fields.lopId) || ""
    const hanNop = (Array.isArray(fields.hanNop) ? fields.hanNop[0] : fields.hanNop) || ""

    let tepDinhKem: string[] = []

    if (fields.tepDinhKem) {
      try {
        const parsed = JSON.parse(Array.isArray(fields.tepDinhKem) ? fields.tepDinhKem[0] : fields.tepDinhKem)
        tepDinhKem = Array.isArray(parsed) ? parsed : []
      } catch (e) {
        // Nếu không parse được JSON, coi như không có tepDinhKem
        tepDinhKem = []
      }
    }

    if (!tieuDe || !noiDung || !lopId || !hanNop) {
      return NextResponse.json({ error: "Thiếu thông tin bắt buộc" }, { status: 400 })
    }

    // ✅ chỉ giữ link ngoài (http, https)
    const validLinks = Array.isArray(tepDinhKem)
      ? tepDinhKem.filter((x: string) => x.startsWith("http"))
      : []

    // ✅ xử lý file upload
    let uploadedFileUrls: string[] = []
    if (files.files) {
      const uploadedFiles = Array.isArray(files.files) ? files.files : [files.files]
      uploadedFileUrls = uploadedFiles.map((file: any) => {
        const fileName = path.basename(file.filepath)
        const destPath = path.join(uploadDir, fileName)
        fs.renameSync(file.filepath, destPath)
        return `/uploads/${fileName}`
      })
    }

    const db = await getDatabase()
    const classData = await db.collection("LopHoc").findOne({ lopId })
    if (!classData) {
      return NextResponse.json({ error: "Không tìm thấy lớp học" }, { status: 404 })
    }

    if (user.vaiTro !== "Admin" && classData.giaoVien.userId !== user.userId) {
      return NextResponse.json(
        { error: "Bạn không có quyền tạo bài tập cho lớp này" },
        { status: 403 }
      )
    }

    // Tạo baiTapId ngẫu nhiên duy nhất
    const baiTapId = await generateUniqueId("BT", "BaiTap", "baiTapId")

    const newAssignment: Omit<BaiTap, "_id"> = {
      baiTapId,
      tieuDe,
      noiDung,
      lopId,
      giaoVien: { userId: user.userId, hoTen: user.hoTen },
      hanNop: new Date(hanNop),
      tepDinhKem: [...validLinks, ...uploadedFileUrls], // ✅ không nhân đôi tên file
      ngayTao: new Date(),
    }

    await db.collection<BaiTap>("BaiTap").insertOne(newAssignment as BaiTap)

    // Ghi log hoạt động
    await ActivityLogger.log(user, ActivityLogger.ACTIONS.CREATE_ASSIGNMENT, {
      assignmentTitle: tieuDe,
      className: classData.tenLop,
      baiTapId,
      lopId,
      dueDate: hanNop
    })

    return NextResponse.json({ message: "Tạo bài tập thành công", baiTapId }, { status: 201 })
  } catch (error) {
    console.error("Create assignment error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
