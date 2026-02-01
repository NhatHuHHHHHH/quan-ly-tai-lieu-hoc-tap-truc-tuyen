import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import { writeFile, mkdir } from "fs/promises"
import { join } from "path"
import type { TaiLieu, PhienBanTaiLieu } from "@/lib/types"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

// 📌 POST upload phiên bản mới của tài liệu
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const user = getUserFromRequest(request)

    if (!user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 })
    }

    const db = await getDatabase()
    const document = await db.collection<TaiLieu>("TaiLieu").findOne({ taiLieuId: id })

    if (!document) {
      return NextResponse.json({ error: "Không tìm thấy tài liệu" }, { status: 404 })
    }

    if (user.vaiTro !== "Giáo viên" || document.nguoiUpload.userId !== user.userId) {
      return NextResponse.json({ error: "Chỉ giáo viên tạo tài liệu mới có quyền tải lên phiên bản mới" }, { status: 403 })
    }

    const formData = await request.formData()
    const file = formData.get("file") as File
    const tieuDe = formData.get("tieuDe") as string
    const moTa = formData.get("moTa") as string

    if (!file) {
      return NextResponse.json({ error: "Không có file được tải lên" }, { status: 400 })
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: "Chỉ chấp nhận file PDF hoặc Word (.doc, .docx)" }, { status: 400 })
    }

    // Validate file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json({ error: "File không được vượt quá 50MB" }, { status: 400 })
    }

    // Lưu phiên bản cũ trước khi cập nhật
    const currentDoc = await db.collection<TaiLieu>("TaiLieu").findOne({ taiLieuId: id })
    if (currentDoc) {
      const versionCount = await db.collection("PhienBanTaiLieu").countDocuments({ taiLieuId: id })
      const newVersion = {
        phienBanId: `PV${id}_${Date.now()}`,
        taiLieuId: id,
        phienBan: versionCount + 1,
        tieuDe: currentDoc.tieuDe,
        moTa: currentDoc.moTa,
        duongDan: currentDoc.duongDan,
        tenFile: currentDoc.tenFile,
        loaiFile: currentDoc.loaiFile,
        chuongMuc: currentDoc.chuongMuc,
        the: currentDoc.the,
        nguoiCapNhat: {
          userId: user.userId,
          hoTen: user.hoTen,
          vaiTro: user.vaiTro
        },
        ngayCapNhat: new Date(),
        tomTatThayDoi: "Cập nhật file tài liệu",
        thayDoi: ["File tài liệu"]
      }

      await db.collection("PhienBanTaiLieu").insertOne(newVersion as PhienBanTaiLieu)
    }

    // Upload file mới
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Tạo tên file unique
    const fileExtension = file.name.split('.').pop()
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 15)}.${fileExtension}`
    const filePath = join(process.cwd(), 'public', 'uploads', fileName)

    // Đảm bảo thư mục uploads tồn tại
    await mkdir(join(process.cwd(), 'public', 'uploads'), { recursive: true })

    // Lưu file
    await writeFile(filePath, buffer)

    // Cập nhật tài liệu với file mới
    const updateData: Partial<TaiLieu> = {
      duongDan: `/uploads/${fileName}`,
      tenFile: file.name,
      loaiFile: fileExtension || 'unknown',
      phienBanHienTai: (currentDoc?.phienBanHienTai || 0) + 1
    }

    // Cập nhật metadata nếu có
    if (tieuDe) updateData.tieuDe = tieuDe
    if (moTa) updateData.moTa = moTa

    await db.collection<TaiLieu>("TaiLieu").updateOne({ taiLieuId: id }, { $set: updateData })

    // Lấy tài liệu đã cập nhật
    const updatedDocument = await db.collection<TaiLieu>("TaiLieu").findOne({ taiLieuId: id })

    return NextResponse.json({
      message: "Tải lên phiên bản mới thành công",
      document: updatedDocument
    })
  } catch (error) {
    console.error("Upload new version error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
