import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import type { PhienBanTaiLieu, TaiLieu } from "@/lib/types"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

// 📌 GET danh sách phiên bản của tài liệu
export async function GET(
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

    // Kiểm tra quyền truy cập tài liệu gốc
    const document = await db.collection<TaiLieu>("TaiLieu").findOne({ taiLieuId: id })
    if (!document) {
      return NextResponse.json({ error: "Không tìm thấy tài liệu" }, { status: 404 })
    }

    const classData = await db.collection("LopHoc").findOne({ lopId: document.lopId })
    if (!classData) {
      return NextResponse.json({ error: "Không tìm thấy lớp học" }, { status: 404 })
    }

    const hasAccess =
      user.vaiTro === "Admin" ||
      classData.giaoVien.userId === user.userId ||
      classData.sinhVienIds.includes(user.userId)

    if (!hasAccess) {
      return NextResponse.json({ error: "Bạn không có quyền truy cập tài liệu này" }, { status: 403 })
    }

    // Lấy danh sách phiên bản
    const versions = await db.collection<PhienBanTaiLieu>("PhienBanTaiLieu")
      .find({ taiLieuId: id })
      .sort({ phienBan: -1 })
      .toArray()

    return NextResponse.json({ versions })
  } catch (error) {
    console.error("Get document versions error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}

// 📌 POST khôi phục phiên bản cũ
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const user = getUserFromRequest(request)

    if (!user || (user.vaiTro !== "Giáo viên" && user.vaiTro !== "Admin")) {
      return NextResponse.json({ error: "Chỉ giáo viên hoặc admin mới có quyền khôi phục phiên bản" }, { status: 403 })
    }

    const { phienBanId } = await request.json()

    const db = await getDatabase()

    // Lấy phiên bản cần khôi phục
    const versionToRestore = await db.collection<PhienBanTaiLieu>("PhienBanTaiLieu").findOne({
      phienBanId,
      taiLieuId: id
    })

    if (!versionToRestore) {
      return NextResponse.json({ error: "Không tìm thấy phiên bản" }, { status: 404 })
    }

    // Lấy tài liệu hiện tại
    const currentDoc = await db.collection<TaiLieu>("TaiLieu").findOne({ taiLieuId: id })
    if (!currentDoc) {
      return NextResponse.json({ error: "Không tìm thấy tài liệu" }, { status: 404 })
    }

    // Kiểm tra quyền (chỉ người upload hoặc admin)
    if (user.vaiTro !== "Admin" && currentDoc.nguoiUpload.userId !== user.userId) {
      return NextResponse.json({ error: "Bạn không có quyền khôi phục phiên bản này" }, { status: 403 })
    }

    // Tạo phiên bản backup của tài liệu hiện tại trước khi khôi phục
    const backupVersion: Omit<PhienBanTaiLieu, "_id"> = {
      phienBanId: `PV${id}_${Date.now()}`,
      taiLieuId: id,
      phienBan: (currentDoc.phienBanHienTai || 1) + 1,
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
      ngayCapNhat: new Date()
    }

    await db.collection<PhienBanTaiLieu>("PhienBanTaiLieu").insertOne(backupVersion as PhienBanTaiLieu)

    // Khôi phục phiên bản cũ
    const updateData = {
      tieuDe: versionToRestore.tieuDe,
      moTa: versionToRestore.moTa,
      duongDan: versionToRestore.duongDan,
      tenFile: versionToRestore.tenFile,
      loaiFile: versionToRestore.loaiFile,
      chuongMuc: versionToRestore.chuongMuc,
      the: versionToRestore.the,
      phienBanHienTai: backupVersion.phienBan
    }

    await db.collection<TaiLieu>("TaiLieu").updateOne(
      { taiLieuId: id },
      { $set: updateData }
    )

    return NextResponse.json({
      message: "Khôi phục phiên bản thành công",
      restoredVersion: versionToRestore.phienBan
    })
  } catch (error) {
    console.error("Restore document version error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
