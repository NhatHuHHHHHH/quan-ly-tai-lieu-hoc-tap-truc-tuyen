import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { verifyToken } from "@/lib/auth-server"
import { ActivityLogger } from "@/lib/activity-logger"
import type { TaiLieu } from "@/lib/types"

function getUserFromRequest(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return null
  return verifyToken(token)
}

// 📌 GET chi tiết tài liệu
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
    const document = await db.collection<TaiLieu>("TaiLieu").findOne({ taiLieuId: id })

    if (!document) {
      return NextResponse.json({ error: "Không tìm thấy tài liệu" }, { status: 404 })
    }

    // check quyền truy cập lớp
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

    // Lấy thống kê từ document
    const stats = {
      luotXem: document.luotXem || 0,
      luotTai: document.luotTai || 0,
      soSaoTrungBinh: document.soSaoTrungBinh || null
    }

    return NextResponse.json({ document, class: classData, stats })
  } catch (error) {
    console.error("Get document error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}

// 📌 PUT cập nhật tài liệu
export async function PUT(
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
      return NextResponse.json({ error: "Chỉ giáo viên tạo tài liệu mới có quyền chỉnh sửa" }, { status: 403 })
    }

    const body = await request.json()
    const { tieuDe, moTa, chuongMuc, the } = body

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

      await db.collection("PhienBanTaiLieu").insertOne(newVersion)
    }

    const updateData: Partial<TaiLieu> = {}
    if (tieuDe) updateData.tieuDe = tieuDe
    if (moTa !== undefined) updateData.moTa = moTa
    if (chuongMuc !== undefined) updateData.chuongMuc = chuongMuc
    if (the !== undefined) updateData.the = the

    // Cập nhật phiên bản hiện tại
    updateData.phienBanHienTai = (currentDoc?.phienBanHienTai || 0) + 1

    await db.collection<TaiLieu>("TaiLieu").updateOne({ taiLieuId: id }, { $set: updateData })

    return NextResponse.json({ message: "Cập nhật tài liệu thành công" })
  } catch (error) {
    console.error("Update document error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}

// 📌 DELETE xóa tài liệu
export async function DELETE(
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

    if (document.nguoiUpload.userId !== user.userId) {
      return NextResponse.json({ error: "Chỉ giáo viên tạo tài liệu mới có quyền xóa" }, { status: 403 })
    }

    await db.collection<TaiLieu>("TaiLieu").deleteOne({ taiLieuId: id })

    // Ghi log hoạt động
    const classData = await db.collection("LopHoc").findOne({ lopId: document.lopId })
    await ActivityLogger.log(user, ActivityLogger.ACTIONS.DELETE_DOCUMENT, {
      documentTitle: document.tieuDe,
      className: classData?.tenLop || "Unknown",
      taiLieuId: id,
      lopId: document.lopId
    })

    return NextResponse.json({ message: "Xóa tài liệu thành công" })
  } catch (error) {
    console.error("Delete document error:", error)
    return NextResponse.json({ error: "Lỗi server nội bộ" }, { status: 500 })
  }
}
