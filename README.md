# Quản Lý Tài Liệu Học Tập Trực Tuyến Theo Lớp Học

## Mô tả dự án
Đây là một ứng dụng web được xây dựng bằng Next.js để quản lý tài liệu học tập trực tuyến theo lớp học. Dự án cho phép người dùng đăng ký, đăng nhập, tạo lớp học, tải lên tài liệu, quản lý bài tập và tương tác với các thành viên trong lớp.

## Tính năng chính
- **Xác thực người dùng**: Đăng ký, đăng nhập, đăng xuất
- **Quản lý lớp học**: Tạo lớp học, tham gia lớp học
- **Quản lý tài liệu**: Tải lên, chỉnh sửa, phiên bản hóa tài liệu
- **Bài tập**: Tạo và quản lý bài tập
- **Thông báo**: Hệ thống thông báo trong ứng dụng
- **Dashboard**: Giao diện tổng quan cho người dùng và admin
- **Tương tác**: Bình luận và đánh giá tài liệu

## Công nghệ sử dụng
- **Frontend**: Next.js 15, React 19, TypeScript
- **UI Components**: Radix UI, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: MongoDB
- **Authentication**: JSON Web Tokens (JWT), bcryptjs
- **File Upload**: Formidable
- **Other**: Zod (validation), React Hook Form, Lucide React (icons)

## Cài đặt và chạy dự án

### Yêu cầu hệ thống
- Node.js (phiên bản 18 trở lên)
- MongoDB (có thể sử dụng MongoDB Atlas hoặc cài đặt cục bộ)
- Git

### Các bước cài đặt

1. **Clone repository**:
   ```bash
   git clone https://github.com/your-username/quan-ly-tai-lieu-hoc-tap-truc-tuyen.git
   cd quan-ly-tai-lieu-hoc-tap-truc-tuyen
   ```

2. **Cài đặt dependencies**:
   ```bash
   npm install
   # hoặc
   pnpm install
   ```

3. **Thiết lập biến môi trường**:
   Tạo file `.env.local` trong thư mục gốc và thêm các biến sau:
   ```
   MONGODB_URI=mongodb://localhost:27017/your-database-name
   JWT_SECRET=your-jwt-secret-key
   NEXTAUTH_SECRET=your-nextauth-secret
   NEXTAUTH_URL=http://localhost:3000
   ```

4. **Chạy ứng dụng**:
   ```bash
   npm run dev
   # hoặc
   pnpm dev
   ```

5. **Truy cập ứng dụng**:
   Mở trình duyệt và truy cập `http://localhost:3000`

## Cấu trúc dự án
```
/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   ├── dashboard/         # Trang dashboard
│   ├── login/             # Trang đăng nhập
│   └── register/          # Trang đăng ký
├── components/            # React components
│   ├── ui/               # UI components (shadcn/ui)
│   ├── auth/             # Components xác thực
│   ├── classes/          # Components lớp học
│   └── documents/        # Components tài liệu
├── lib/                  # Utility functions
├── public/               # Static assets
└── styles/               # Global styles
```

## Sử dụng
1. Đăng ký tài khoản mới hoặc đăng nhập nếu đã có.
2. Truy cập dashboard để xem tổng quan.
3. Tạo hoặc tham gia lớp học.
4. Tải lên tài liệu và quản lý bài tập.
5. Sử dụng các tính năng tương tác như bình luận và đánh giá.

## Đóng góp
Chúng tôi hoan nghênh mọi đóng góp! Vui lòng:
1. Fork repository
2. Tạo branch mới cho tính năng của bạn (`git checkout -b feature/AmazingFeature`)
3. Commit các thay đổi (`git commit -m 'Add some AmazingFeature'`)
4. Push lên branch (`git push origin feature/AmazingFeature`)
5. Tạo Pull Request

## Giấy phép
Dự án này được phân phối dưới giấy phép MIT. Xem file `LICENSE` để biết thêm chi tiết.

## Liên hệ
Nếu bạn có câu hỏi hoặc cần hỗ trợ, vui lòng tạo issue trên GitHub hoặc liên hệ với nhóm phát triển.

---
*Được phát triển bởi Nhóm 16 - Nguyễn Hoàng Nhật Huy, Lý và Tú*
