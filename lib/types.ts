import type { ObjectId } from "mongodb"

// ==========================
// User types
// ==========================
export interface NguoiDung {
  _id?: ObjectId
  userId: string
  hoTen: string
  email: string
  matKhau: string
  vaiTro: "Admin" | "Giáo viên" | "Sinh viên"
  anhDaiDien?: string
  lopIds: string[]
  ngayTao: Date
}

// ==========================
// Class types
// ==========================
export interface LopHoc {
  _id?: ObjectId
  lopId: string
  tenLop: string
  moTa: string
  maLop: string
  giaoVien: {
    userId: string
    hoTen: string
    vaiTro?: "Giáo viên" | "Admin"
  }
  sinhVienIds: string[]
  ngayTao: Date
}

// ==========================
// Document types
// ==========================
export interface TaiLieu {
  _id?: ObjectId
  taiLieuId: string
  tieuDe: string
  moTa: string
  duongDan: string
  tenFile?: string
  loaiFile: string
  lopId: string
  chuongMuc: string
  nguoiUpload: {
    userId: string
    hoTen: string
    vaiTro: "Admin" | "Giáo viên" | "Sinh viên"   // ⬅ thêm vai trò
    anhDaiDien?: string
  }
  the: string[]
  ngayUpload: Date
  luotXem?: number
  luotTai?: number
  soSaoTrungBinh?: number
  phienBanHienTai?: number  // Thêm trường phiên bản hiện tại
}

// ==========================
// Document versions types
// ==========================
export interface PhienBanTaiLieu {
  _id?: ObjectId
  phienBanId: string
  taiLieuId: string
  phienBan: number
  tieuDe: string
  moTa: string
  duongDan: string
  tenFile?: string
  loaiFile: string
  chuongMuc: string
  the: string[]
  nguoiCapNhat: {
    userId: string
    hoTen: string
    vaiTro: "Admin" | "Giáo viên" | "Sinh viên"
  }
  ngayCapNhat: Date
  tomTatThayDoi?: string // Tóm tắt những thay đổi trong phiên bản này
  thayDoi?: string[] // Mảng các trường đã thay đổi (vd: ["Tiêu đề", "File PDF", "Mô tả"])
}

// ==========================
// Assignment types
// ==========================
export interface BaiTap {
  _id?: ObjectId
  baiTapId: string
  tieuDe: string
  noiDung: string
  lopId: string
  giaoVien: {
    userId: string
    hoTen: string
    vaiTro?: "Giáo viên" | "Admin"
  }
  hanNop: Date
  tepDinhKem: string[]
  ngayTao: Date
}

// ==========================
// Submission types
// ==========================
export interface NopBai {
  _id?: ObjectId
  nopBaiId: string
  baiTapId: string
  sinhVien: {
    userId: string
    hoTen: string
    vaiTro?: "Sinh viên"
  }
  duongDanBaiNop: string
  tenFile?: string
  ngayNop: Date
  trangThai: "Chưa nộp" | "Chưa chấm" | "Đã chấm" | "Nộp muộn"
  diem?: number
  nhanXet?: string
}

// ==========================
// Notification types
// ==========================
export interface ThongBao {
  _id?: ObjectId
  thongBaoId: string
  nguoiNhan: {
    userId: string
  }
  tieuDe: string
  noiDung: string
  loai: "TAI_LIEU_MOI" | "BAI_TAP_MOI" | "DIEM_MOI" | "THONG_BAO_CHUNG"
  lienQuan?: {
    lopId?: string
    taiLieuId?: string
    baiTapId?: string
  }
  ngayGui: Date
  daDoc: boolean
}

// ==========================
// Comment types
// ==========================
export interface BinhLuan {
  _id?: ObjectId
  binhLuanId: string
  nguoiBinhLuan: {
    userId: string
    hoTen: string
    vaiTro: "Admin" | "Giáo viên" | "Sinh viên"   // ⬅ thêm vai trò
    anhDaiDien?: string
  }
  doiTuong: "TaiLieu" | "BaiTap"
  doiTuongId: string
  noiDung: string
  ngayTao: Date
}

// ==========================
// Rating types
// ==========================
export interface DanhGia {
  _id?: ObjectId
  danhGiaId: string
  nguoiDanhGia: {
    userId: string
    hoTen: string
    vaiTro: "Admin" | "Giáo viên" | "Sinh viên"   // ⬅ thêm vai trò
  }
  doiTuong: "TaiLieu" | "BaiTap"
  doiTuongId: string
  soSao: number
  nhanXet?: string
  ngayDanhGia: Date
}

// ==========================
// Activity log types
// ==========================
export interface NhatKy {
  _id?: ObjectId
  logId: string
  nguoiThucHien: {
    userId: string
    hoTen: string
    vaiTro?: "Admin" | "Giáo viên" | "Sinh viên"
  }
  hanhDong: string
  chiTiet: string
  doiTuong: string
  doiTuongId: string
  thoiGian: Date
}

// ==========================
// Auth types
// ==========================
export interface LoginRequest {
  email: string
  matKhau: string
}

export interface RegisterRequest {
  hoTen: string
  email: string
  matKhau: string
  vaiTro: "Sinh viên" | "Giáo viên"
}

export interface AuthUser {
  userId: string
  hoTen: string
  email: string
  vaiTro: "Admin" | "Giáo viên" | "Sinh viên"
  anhDaiDien?: string
  lopIds: string[]
}
