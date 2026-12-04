# Sport247

**Sport247** là ứng dụng web quản lý và đặt sân thể thao. Hệ thống kết nối khách hàng với các cơ sở sân, đồng thời hỗ trợ chủ sân và nhân viên quản lý lịch đặt, vận hành sân, dịch vụ và thanh toán.

## Mục lục

- [Chức năng](#chức-năng)
- [Công nghệ](#công-nghệ)
- [Kiến trúc](#kiến-trúc)
- [Cấu trúc repository](#cấu-trúc-repository)
- [Yêu cầu môi trường](#yêu-cầu-môi-trường)
- [Cài đặt và chạy local](#cài-đặt-và-chạy-local)
- [Biến môi trường](#biến-môi-trường)
- [Kiểm thử](#kiểm-thử)
- [Tài liệu và lưu ý](#tài-liệu-và-lưu-ý)

## Chức năng

### Khách hàng

- Tìm cơ sở và sân, xem lịch theo ngày và thông tin sân.
- Đặt một hoặc nhiều sân; hỗ trợ luồng đặt theo thời lượng linh hoạt.
- Theo dõi lịch sử đặt sân, thanh toán và yêu cầu hủy/hoàn tiền.
- Quản lý hồ sơ, xem tin tức, gửi liên hệ và đánh giá sân.

### Nhân viên và chủ sân

- Quản lý sân đang hoạt động, check-in/check-out và cập nhật trạng thái sân.
- Quản lý đơn đặt, lịch cố định, dịch vụ bán kèm và nhập kho.
- Theo dõi doanh thu, giao dịch và các thông tin vận hành của cơ sở.
- Cấu hình thanh toán và xem thông tin đối soát theo chức năng được triển khai.

### Quản trị và nội dung

- Quản lý người dùng, vai trò, cơ sở, sân, khung giờ và giá.
- Quản lý khuyến mãi, tin tức, banner, thông tin giới thiệu và liên hệ.
- Xem các báo cáo và thống kê được cung cấp trong Dashboard.

Một số tích hợp cần cấu hình dịch vụ bên ngoài: PayOS/VietQR, Cloudinary, Gmail SMTP và Google Sign-In. Các chức năng tương ứng có thể không hoạt động đầy đủ nếu thiếu cấu hình.

## Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Backend | Node.js, Express, TypeScript |
| Cơ sở dữ liệu | Microsoft SQL Server |
| Giao tiếp thời gian thực | Socket.IO |
| Tích hợp | PayOS, Cloudinary, Nodemailer, Google OAuth |
| Kiểm thử backend | Vitest |

## Kiến trúc

Repository gồm ba phần chính:

1. **Frontend** (`qlsanbong_fontend`): giao diện khách hàng, Dashboard quản trị/chủ sân và màn hình POS.
2. **Backend** (`qlsanbong_backend`): REST API, xác thực, nghiệp vụ, tích hợp dịch vụ bên ngoài và Socket.IO.
3. **Database** (`Data SQL server 2022`): schema, dữ liệu khởi tạo và Stored Procedures.

Luồng thông thường: trình duyệt gọi API backend → route chuyển request đến controller → backend đọc/ghi SQL Server (các nghiệp vụ chính sử dụng Stored Procedures) → trả kết quả về frontend. Socket.IO được dùng để đồng bộ một số cập nhật lịch và trạng thái theo thời gian thực.

## Cấu trúc repository

```text
.
├── Data SQL server 2022/
│   ├── QuanLySanBong.sql       # Tạo database, bảng và dữ liệu khởi tạo
│   ├── ThuTuc.sql              # Stored Procedures nghiệp vụ
│   └── xoathutuc.sql           # Script hỗ trợ Stored Procedures
├── Docs/                       # Tài liệu đồ án, thuyết trình và thiết kế
├── qlsanbong_backend/
│   ├── src/
│   │   ├── config/             # SQL Server, PayOS, Cloudinary
│   │   ├── controllers/        # Xử lý request và nghiệp vụ
│   │   ├── middlewares/        # Xác thực và kiểm tra request
│   │   ├── routes/             # Khai báo REST API
│   │   └── services/           # Logic dùng chung và tích hợp
│   ├── tests/
│   ├── OpenAPI.yaml
│   ├── server.ts
│   └── package.json
├── qlsanbong_fontend/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/              # Pages Router
│   │   ├── services/           # Gọi backend API
│   │   ├── styles/
│   │   └── utils/
│   └── package.json
└── Video/                      # Video minh họa đồ án
```

## Yêu cầu môi trường

- Node.js **20.9 trở lên** và npm.
- Microsoft SQL Server (khuyến nghị SQL Server 2022) và công cụ quản lý như SSMS.
- Các tài khoản/khóa dịch vụ ngoài nếu cần dùng thanh toán, email, đăng nhập Google hoặc tải media.

## Cài đặt và chạy local

### 1. Khởi tạo cơ sở dữ liệu

1. Mở SQL Server Management Studio và kết nối đến máy chủ SQL Server.
2. Chạy `Data SQL server 2022/QuanLySanBong.sql`.
3. Chạy `Data SQL server 2022/ThuTuc.sql`.

> **Cảnh báo:** `QuanLySanBong.sql` có thao tác xóa và tạo lại các bảng. Chỉ chạy trên database phát triển có thể tạo lại; sao lưu dữ liệu trước và không dùng trực tiếp để cập nhật production.

### 2. Cấu hình và chạy backend

Tạo file `qlsanbong_backend/.env` theo phần [Biến môi trường](#biến-môi-trường), sau đó:

```bash
cd qlsanbong_backend
npm install
npm run dev
```

Backend mặc định chạy tại `http://localhost:5000`. Tài liệu API có tại `http://localhost:5000/api-docs`.

### 3. Cấu hình và chạy frontend

Tạo file `qlsanbong_fontend/.env.local`, sau đó:

```bash
cd qlsanbong_fontend
npm install
npm run dev
```

Frontend mặc định chạy tại `http://localhost:3000`. Cần chạy backend và cấu hình database để sử dụng các chức năng cần dữ liệu.

## Biến môi trường

### Backend: `qlsanbong_backend/.env`

```env
PORT=5000
FRONTEND_URL=http://localhost:3000

DB_USER=sa
DB_PASSWORD=your_local_sql_password
DB_SERVER=localhost
DB_DATABASE=QuanLySanBong
DB_PORT=1433
DB_ENCRYPT=false

JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d

# Tùy chọn: PayOS
PAYOS_CLIENT_ID=
PAYOS_API_KEY=
PAYOS_CHECKSUM_KEY=

# Tùy chọn: Cloudinary
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Tùy chọn: gửi email SMTP
MAIL_ENABLED=true
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=
MAIL_PASSWORD=
MAIL_FROM=
ADMIN_NOTIFICATION_EMAIL=

# Tùy chọn: Google Sign-In và reCAPTCHA
GOOGLE_CLIENT_ID=
RECAPTCHA_SECRET_KEY=
```

`MAIL_ENABLED=false` có thể dùng để tắt gửi email. Với SQL Server trên môi trường yêu cầu mã hóa kết nối, đặt `DB_ENCRYPT=true`.

### Frontend: `qlsanbong_fontend/.env.local`

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000

# Tùy chọn nếu sử dụng Google Sign-In
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
```

Không commit file `.env`/`.env.local` hoặc đưa mật khẩu, JWT secret, khóa PayOS và Cloudinary secret vào mã nguồn hay tài liệu công khai. Frontend chỉ nên chứa biến `NEXT_PUBLIC_*` được phép công khai.

## Kiểm thử

Trong `qlsanbong_backend`:

```bash
npm test
npm run build
```

`npm test` chạy Vitest. Một số integration test cần SQL Server và có thể tạo/xóa dữ liệu; hãy cấu hình database kiểm thử riêng, không chạy trên dữ liệu production.

Trong `qlsanbong_fontend`:

```bash
npm run lint
npm run build
```

## Tài liệu và lưu ý

- API: `qlsanbong_backend/OpenAPI.yaml` và Swagger UI tại `/api-docs`.
- Tài liệu đồ án, yêu cầu nghiệp vụ và thuyết trình: thư mục `Docs/`.
- Khi thay đổi schema hoặc nghiệp vụ dữ liệu, kiểm tra đồng bộ controller/service và Stored Procedures liên quan. Cập nhật các script SQL tương ứng và thử nghiệm trên database phát triển.
- Trước khi triển khai, cấu hình URL API/Socket.IO, CORS, SQL Server và các dịch vụ tích hợp theo môi trường; rà soát xác thực và phân quyền cho các API quản trị.
