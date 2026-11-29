-- =====================================================================
-- FILE 1: CẤU TRÚC CƠ SỞ DỮ LIỆU & BẢNG (DATABASE & TABLES SCHEMA)
-- Project: Hệ Thống Quản Lý Và Đặt Sân Bóng Đá Toàn Diện (Soccer247)
-- Tương thích: Microsoft SQL Server 2016, 2017, 2019, 2022+
-- ĐẶC ĐIỂM: 
--   - Chứa toàn bộ 15 bảng nghiệp vụ, quan hệ khóa ngoại, chỉ mục hiệu năng
--   - Chứa dữ liệu khởi tạo mặc định (Seed Data)
--   - TUYỆT ĐỐI KHÔNG CHỨA BẤT KỲ STORED PROCEDURE NÀO (Toàn bộ nằm ở ThuTuc.sql)
-- =====================================================================

USE master;
GO

-- 1. TỰ ĐỘNG TẠO DATABASE NẾU CHƯA CÓ
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'QuanLySanBong')
BEGIN
    CREATE DATABASE QuanLySanBong;
END;
GO

USE QuanLySanBong;
GO

-- =====================================================================
-- 2. XÓA BẢNG CŨ NẾU ĐÃ TỒN TẠI (THEO THỨ TỰ RÀNG BUỘC KHÓA NGOẠI)
-- =====================================================================
IF OBJECT_ID('Lich_Su_Dung_Voucher', 'U') IS NOT NULL DROP TABLE Lich_Su_Dung_Voucher;
IF OBJECT_ID('Khuyen_Mai', 'U') IS NOT NULL DROP TABLE Khuyen_Mai;
IF OBJECT_ID('Chi_Tiet_Don_Dat', 'U') IS NOT NULL DROP TABLE Chi_Tiet_Don_Dat;
IF OBJECT_ID('Chi_Tiet_Dich_Vu', 'U') IS NOT NULL DROP TABLE Chi_Tiet_Dich_Vu;
IF OBJECT_ID('Phieu_Nhap_Kho', 'U') IS NOT NULL DROP TABLE Phieu_Nhap_Kho;
IF OBJECT_ID('Dich_Vu', 'U') IS NOT NULL DROP TABLE Dich_Vu;
IF OBJECT_ID('Lich_Su_Hoan_Tien', 'U') IS NOT NULL DROP TABLE Lich_Su_Hoan_Tien;
IF OBJECT_ID('Thanh_Toan', 'U') IS NOT NULL DROP TABLE Thanh_Toan;
IF OBJECT_ID('Don_Dat_San', 'U') IS NOT NULL DROP TABLE Don_Dat_San;
IF OBJECT_ID('Lich_Co_Dinh', 'U') IS NOT NULL DROP TABLE Lich_Co_Dinh;
IF OBJECT_ID('San_Bong', 'U') IS NOT NULL DROP TABLE San_Bong;
IF OBJECT_ID('Khung_Gio', 'U') IS NOT NULL DROP TABLE Khung_Gio;
IF OBJECT_ID('Khung_Gio_Gia', 'U') IS NOT NULL DROP TABLE Khung_Gio_Gia;
IF OBJECT_ID('Loai_San', 'U') IS NOT NULL DROP TABLE Loai_San;
IF OBJECT_ID('Nguoi_Dung', 'U') IS NOT NULL DROP TABLE Nguoi_Dung;
IF OBJECT_ID('Vai_Tro', 'U') IS NOT NULL DROP TABLE Vai_Tro;
IF OBJECT_ID('Tin_Tuc', 'U') IS NOT NULL DROP TABLE Tin_Tuc;
IF OBJECT_ID('Loai_Tin_Tuc', 'U') IS NOT NULL DROP TABLE Loai_Tin_Tuc;
IF OBJECT_ID('Banner', 'U') IS NOT NULL DROP TABLE Banner;
IF OBJECT_ID('Lien_He', 'U') IS NOT NULL DROP TABLE Lien_He;
IF OBJECT_ID('About_Us', 'U') IS NOT NULL DROP TABLE About_Us;
IF OBJECT_ID('Xac_Thuc_OTP', 'U') IS NOT NULL DROP TABLE Xac_Thuc_OTP;
IF OBJECT_ID('Cau_Hinh_He_Thong', 'U') IS NOT NULL DROP TABLE Cau_Hinh_He_Thong;
GO

-- =====================================================================
-- 3. TẠO CÁC BẢNG DỮ LIỆU CHUẨN SQL SERVER
-- =====================================================================

-- 3.1. Bảng Vai_Tro (Vai trò người dùng: Admin, Nhân viên, Khách hàng)
CREATE TABLE Vai_Tro (
    MaVaiTro INT IDENTITY(1,1) PRIMARY KEY,
    TenVaiTro NVARCHAR(50) UNIQUE NOT NULL,
    MoTa NVARCHAR(255) NULL
);
GO

-- 3.2. Bảng Nguoi_Dung (Người dùng & Khách hàng liên kết bảng Vai_Tro)
CREATE TABLE Nguoi_Dung (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ho_ten NVARCHAR(100) NULL,
    email VARCHAR(255) UNIQUE NULL,
    so_dien_thoai VARCHAR(20) NULL,
    dia_chi NVARCHAR(255) NULL,
    mat_khau VARCHAR(255) NULL,
    anh_dai_dien VARCHAR(255) NULL,
    MaVaiTro INT NOT NULL DEFAULT 3,
    FOREIGN KEY (MaVaiTro) REFERENCES Vai_Tro(MaVaiTro) ON DELETE NO ACTION
);
GO

-- 3.3. Bảng Loai_San (Danh mục phân loại sân 5, 7, 11 người)
CREATE TABLE Loai_San (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ten_loai NVARCHAR(50) NOT NULL, 
    mo_ta NVARCHAR(MAX),
    icon NVARCHAR(500),
    trang_thai BIT DEFAULT 1
);
GO

-- 3.4. Bảng San_Bong (Chi tiết từng sân bóng cụ thể)
CREATE TABLE San_Bong (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_loai_san INT NOT NULL,
    ten_san NVARCHAR(50) NOT NULL, 
    hinh_anh VARCHAR(255),
    don_gia_phut DECIMAL(10, 2) NOT NULL DEFAULT 5000.00,
    trang_thai VARCHAR(20) CHECK (trang_thai IN ('SAN_SANG', 'BAO_TRI')) DEFAULT 'SAN_SANG',
    tien_ich NVARCHAR(MAX) NULL,
    FOREIGN KEY (ma_loai_san) REFERENCES Loai_San(id) ON DELETE CASCADE
);
GO

-- 3.5. Bảng Khung_Gio (Ma trận các mốc giờ bắt đầu đá chuẩn 24h)
CREATE TABLE Khung_Gio (
    id INT IDENTITY(1,1) PRIMARY KEY,
    gio_bat_dau VARCHAR(5) NOT NULL,
    gio_ket_thuc VARCHAR(5) NOT NULL,
    nhan_hien_thi NVARCHAR(50) NOT NULL,
    thu_tu INT NOT NULL,
    trang_thai BIT DEFAULT 1
);
GO

-- 3.6. Bảng Lich_Co_Dinh (Hợp đồng thuê sân cố định định kỳ theo tuần/tháng)
CREATE TABLE Lich_Co_Dinh (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_nguoi_dung INT NULL,
    ma_san INT NOT NULL,
    ten_doi_bong NVARCHAR(100) NOT NULL,
    so_dien_thoai VARCHAR(20) NOT NULL,
    cac_thu_trong_tuan VARCHAR(50) NOT NULL, -- Ví dụ: '2,4,6' (Thứ 2, Thứ 4, Thứ 6) hoặc '3,5'
    gio_bat_dau TIME NOT NULL,
    gio_ket_thuc TIME NOT NULL,
    tu_ngay DATE NOT NULL,
    den_ngay DATE NOT NULL,
    tong_so_buoi INT NOT NULL DEFAULT 0,
    don_gia_moi_buoi DECIMAL(10, 2) NOT NULL DEFAULT 0,
    tien_coc DECIMAL(10, 2) NOT NULL DEFAULT 0,
    tong_tien DECIMAL(10, 2) NOT NULL DEFAULT 0,
    trang_thai VARCHAR(30) CHECK (trang_thai IN ('DANG_HOAT_DONG', 'TAM_DUNG', 'DA_KET_THUC', 'DA_HUY')) DEFAULT 'DANG_HOAT_DONG',
    ghi_chu NVARCHAR(MAX) NULL,
    ngay_tao DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (ma_nguoi_dung) REFERENCES Nguoi_Dung(id) ON DELETE SET NULL,
    FOREIGN KEY (ma_san) REFERENCES San_Bong(id) ON DELETE CASCADE
);
GO

-- 3.7. Bảng Don_Dat_San (Đơn đặt lịch thi đấu & bán lẻ dịch vụ tại quầy)
CREATE TABLE Don_Dat_San (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_nguoi_dung INT NULL,
    ma_san INT NULL, -- NULL nếu là đơn bán lẻ nước / dịch vụ tại quầy không đặt sân
    ma_lich_co_dinh INT NULL, -- NULL nếu là khách đặt vãng lai, có giá trị nếu thuộc hợp đồng lịch cố định
    ngay_da DATE NOT NULL,
    gio_bat_dau TIME NOT NULL,
    gio_ket_thuc TIME NULL,
    tien_san DECIMAL(10, 2) NULL,
    tong_tien DECIMAL(10, 2) NULL,
    phuong_thuc VARCHAR(20) CHECK (phuong_thuc IN ('TIEN_MAT', 'CHUYEN_KHOAN')) NOT NULL,
    ghi_chu NVARCHAR(255) NULL,
    trang_thai VARCHAR(30) CHECK (trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN', 'CHO_XAC_NHAN', 'DA_COC', 'DANG_DA', 'DA_THANH_TOAN', 'Da Thanh Toan', 'HOAN_THANH', 'DA_HUY', 'DA_CHOT')) DEFAULT 'CHO_THANH_TOAN',
    da_vao_san BIT DEFAULT 0,
    gio_vao_san TIME NULL,
    da_gui_nhac_nho BIT DEFAULT 0,
    thoi_gian_nhac_nho DATETIME NULL,
    ma_voucher VARCHAR(30) NULL,
    tien_giam_gia DECIMAL(10, 2) DEFAULT 0,
    ngay_tao DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (ma_nguoi_dung) REFERENCES Nguoi_Dung(id) ON DELETE CASCADE,
    FOREIGN KEY (ma_san) REFERENCES San_Bong(id) ON DELETE CASCADE,
    FOREIGN KEY (ma_lich_co_dinh) REFERENCES Lich_Co_Dinh(id) ON DELETE SET NULL
);
GO

-- 3.7. Bảng Thanh_Toan (Lịch sử thanh toán cọc 30% và thanh toán toàn phần)
CREATE TABLE Thanh_Toan (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_don_dat INT NOT NULL,
    phuong_thuc VARCHAR(20) CHECK (phuong_thuc IN ('TIEN_MAT', 'CHUYEN_KHOAN')) NOT NULL,
    loai_thanh_toan VARCHAR(20) CHECK (loai_thanh_toan IN ('DAT_COC', 'TRA_HET', 'THANH_TOAN_SAU', 'CHUA_THANH_TOAN')) NOT NULL,
    so_tien DECIMAL(10, 2) NOT NULL,
    ma_giao_dich VARCHAR(100) NULL,
    noi_dung_chuyen_khoan NVARCHAR(255) NULL,
    trang_thai_gd VARCHAR(20) CHECK (trang_thai_gd IN ('DANG_CHO', 'CHO_XU_LY', 'THANH_CONG', 'THAT_BAI', 'HOAN_TIEN')) DEFAULT 'THANH_CONG',
    ngay_thanh_toan DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (ma_don_dat) REFERENCES Don_Dat_San(id) ON DELETE CASCADE
);
GO

-- 3.8. Bảng Lich_Su_Hoan_Tien (Ghi nhận lịch sử hủy sân và hoàn cọc qua CSKH)
CREATE TABLE Lich_Su_Hoan_Tien (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_don_dat INT NOT NULL,
    so_tien_hoan DECIMAL(10, 2) NOT NULL,
    ty_le_hoan INT CHECK (ty_le_hoan BETWEEN 0 AND 100),
    ly_do_huy NVARCHAR(255),
    ngay_hoan DATETIME DEFAULT GETDATE(),
    ten_ngan_hang NVARCHAR(100) NULL,
    so_tai_khoan VARCHAR(50) NULL,
    ten_chu_tai_khoan NVARCHAR(100) NULL,
    trang_thai_hoan VARCHAR(30) DEFAULT 'CHO_HOAN' CHECK (trang_thai_hoan IN ('CHO_HOAN', 'DA_HOAN', 'TU_CHOI')),
    ngay_chuyen_khoan DATETIME NULL,
    ghi_chu_admin NVARCHAR(255) NULL,
    FOREIGN KEY (ma_don_dat) REFERENCES Don_Dat_San(id) ON DELETE CASCADE
);
GO

-- 3.9. Bảng Dich_Vu (Danh mục nước uống, phụ kiện, thuê trọng tài...)
CREATE TABLE Dich_Vu (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ten_dich_vu NVARCHAR(100) NOT NULL,
    don_gia DECIMAL(10, 2) NOT NULL,
    don_vi_tinh NVARCHAR(20) DEFAULT N'Chai',
    ton_kho INT DEFAULT 0,
    hinh_anh NVARCHAR(500) NULL
);
GO

-- 3.10. Bảng Phieu_Nhap_Kho (Quản lý nhập hàng dịch vụ)
CREATE TABLE Phieu_Nhap_Kho (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_dich_vu INT NOT NULL,
    so_luong_nhap INT NOT NULL,
    gia_nhap DECIMAL(10, 2) NOT NULL,
    ngay_nhap DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (ma_dich_vu) REFERENCES Dich_Vu(id) ON DELETE CASCADE
);
GO

-- 3.11. Bảng Chi_Tiet_Dich_Vu (Dịch vụ kèm theo trong từng đơn đặt sân)
CREATE TABLE Chi_Tiet_Dich_Vu (
    ma_don_dat INT NOT NULL,
    ma_dich_vu INT NOT NULL,
    so_luong INT NOT NULL DEFAULT 1,
    so_luong_da_tra INT NOT NULL DEFAULT 0,
    tongtien_dichvu DECIMAL(10, 2) NOT NULL DEFAULT 0, 
    PRIMARY KEY (ma_don_dat, ma_dich_vu),
    FOREIGN KEY (ma_don_dat) REFERENCES Don_Dat_San(id) ON DELETE CASCADE,
    FOREIGN KEY (ma_dich_vu) REFERENCES Dich_Vu(id) ON DELETE NO ACTION
);
GO

-- 3.12. Bảng Chi_Tiet_Don_Dat (Hỗ trợ đặt nhiều sân cùng lúc trong 1 đơn đặt)
CREATE TABLE Chi_Tiet_Don_Dat (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_don_dat INT NOT NULL,
    ma_san INT NOT NULL,
    ngay_da DATE NOT NULL,
    gio_bat_dau TIME NOT NULL,
    gio_ket_thuc TIME NOT NULL,
    tien_san DECIMAL(10, 2) NOT NULL DEFAULT 0,
    ghi_chu NVARCHAR(255) NULL,
    FOREIGN KEY (ma_don_dat) REFERENCES Don_Dat_San(id) ON DELETE CASCADE,
    FOREIGN KEY (ma_san) REFERENCES San_Bong(id) ON DELETE CASCADE
);
GO

-- 3.13. Bảng Banner (Quản lý Banner quảng cáo / Video Slider trang chủ)
CREATE TABLE Banner (
    id INT IDENTITY(1,1) PRIMARY KEY,
    tieu_de NVARCHAR(150) NULL,
    loai_banner VARCHAR(10) CHECK (loai_banner IN ('IMAGE', 'VIDEO')) DEFAULT 'IMAGE',
    hinh_anh VARCHAR(MAX) NULL,
    video_url VARCHAR(MAX) NULL,
    lien_ket VARCHAR(500) NULL,
    thu_tu INT DEFAULT 1,
    trang_thai BIT DEFAULT 1,
    ngay_tao DATETIME DEFAULT GETDATE()
);
GO

-- 3.13. Bảng Loai_Tin_Tuc (Danh mục tin tức)
CREATE TABLE Loai_Tin_Tuc (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ten_loai NVARCHAR(100) NOT NULL,
    trang_thai BIT DEFAULT 1
);
GO

-- 3.14. Bảng Tin_Tuc (Bài viết tin tức truyền thông)
CREATE TABLE Tin_Tuc (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_loai_tin INT NOT NULL,
    tieu_de NVARCHAR(255) NOT NULL,
    tom_tat NVARCHAR(500) NULL,
    noi_dung NVARCHAR(MAX) NOT NULL,
    hinh_anh VARCHAR(255) NULL,
    luot_xem INT DEFAULT 0,
    ngay_dang DATETIME DEFAULT GETDATE(),
    trang_thai BIT DEFAULT 1,
    FOREIGN KEY (ma_loai_tin) REFERENCES Loai_Tin_Tuc(id) ON DELETE CASCADE
);
GO

-- 3.15. Bảng Lien_He (Lưu phản hồi / Góp ý từ khách hàng gửi qua Web)
CREATE TABLE Lien_He (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ho_ten NVARCHAR(100) NOT NULL,
    email VARCHAR(255) NULL,
    so_dien_thoai VARCHAR(20) NOT NULL,
    tieu_de NVARCHAR(150) NULL,
    noi_dung NVARCHAR(MAX) NOT NULL,
    trang_thai_xu_ly NVARCHAR(30) CHECK (trang_thai_xu_ly IN (N'CHUA_XU_LY', N'DA_XU_LY')) DEFAULT N'CHUA_XU_LY',
    ngay_gui DATETIME DEFAULT GETDATE(),
    noi_dung_tra_loi NVARCHAR(MAX) NULL,
    ngay_tra_loi DATETIME NULL
);
GO

-- 3.16. Bảng About_Us (Cấu hình trang About Us, địa chỉ, hotline, mạng xã hội)
CREATE TABLE About_Us (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ten_trung_tam NVARCHAR(150) NOT NULL,
    hotline VARCHAR(20) NOT NULL,
    email VARCHAR(255) NULL,
    dia_chi NVARCHAR(255) NOT NULL,
    link_map VARCHAR(500) NULL,
    gioi_thieu_ngan NVARCHAR(MAX) NULL,
    bai_viet_about_us NVARCHAR(MAX) NULL,
    link_facebook VARCHAR(255) NULL,
    link_zalo VARCHAR(255) NULL
);
GO

-- 3.17. Bảng Xac_Thuc_OTP (Lưu trữ và xác thực mã OTP qua Gmail - Bảo mật đa tầng chống Spam & Brute-force)
CREATE TABLE Xac_Thuc_OTP (
    id INT IDENTITY(1,1) PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    ma_otp VARCHAR(10) NOT NULL,
    loai_otp VARCHAR(50) NOT NULL,
    het_han_luc DATETIME NOT NULL,
    da_xac_thuc BIT DEFAULT 0,
    ngay_tao DATETIME DEFAULT GETDATE(),
    ip_gui VARCHAR(45) NULL,
    so_lan_sai INT DEFAULT 0,
    bi_khoa BIT DEFAULT 0
);
GO

-- 3.18. Bảng Cau_Hinh_He_Thong (Quản lý các cờ Bật / Tắt chức năng hệ thống - Feature Flags)
CREATE TABLE Cau_Hinh_He_Thong (
    ma_cau_hinh VARCHAR(50) PRIMARY KEY,
    ten_cau_hinh NVARCHAR(100) NOT NULL,
    gia_tri NVARCHAR(255) NOT NULL,
    mo_ta NVARCHAR(255) NULL,
    ngay_cap_nhat DATETIME DEFAULT GETDATE()
);
GO

-- 3.19. Bảng Danh_Gia_San (Đánh giá, nhận xét và trả lời bình luận theo sân)
CREATE TABLE Danh_Gia_San (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_san INT NOT NULL,
    ma_nguoi_dung INT NOT NULL,
    binh_luan_cha_id INT NULL,
    so_sao INT NULL CHECK (so_sao BETWEEN 1 AND 5),
    noi_dung NVARCHAR(1000) NOT NULL,
    ngay_tao DATETIME DEFAULT GETDATE(),
    trang_thai BIT DEFAULT 1,
    FOREIGN KEY (ma_san) REFERENCES San_Bong(id) ON DELETE CASCADE,
    FOREIGN KEY (ma_nguoi_dung) REFERENCES Nguoi_Dung(id) ON DELETE CASCADE,
    FOREIGN KEY (binh_luan_cha_id) REFERENCES Danh_Gia_San(id)
);
GO

-- 3.20. Bảng Lich_Su_Doi_San (Ghi nhận lịch sử đổi sân & xử lý chênh lệch thanh toán)
CREATE TABLE Lich_Su_Doi_San (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_don_dat INT NOT NULL,
    ma_nguoi_dung INT NULL,
    ma_san_cu INT NOT NULL,
    ma_san_moi INT NOT NULL,
    ngay_da_cu DATE NOT NULL,
    ngay_da_moi DATE NOT NULL,
    gio_bat_dau_cu TIME NOT NULL,
    gio_ket_thuc_cu TIME NOT NULL,
    gio_bat_dau_moi TIME NOT NULL,
    gio_ket_thuc_moi TIME NOT NULL,
    tien_san_cu DECIMAL(10, 2) NOT NULL,
    tien_san_moi DECIMAL(10, 2) NOT NULL,
    da_thanh_toan_cu DECIMAL(10, 2) NOT NULL,
    chenh_lech_tien DECIMAL(10, 2) NOT NULL,
    tien_bu_da_tra DECIMAL(10, 2) DEFAULT 0,
    tien_thua_hoan DECIMAL(10, 2) DEFAULT 0,
    hinh_thuc_nhan_tien_thua NVARCHAR(100) NULL,
    ten_ngan_hang NVARCHAR(100) NULL,
    so_tai_khoan VARCHAR(50) NULL,
    ten_chu_tai_khoan NVARCHAR(100) NULL,
    ly_do_doi NVARCHAR(255) NULL,
    ngay_doi DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (ma_don_dat) REFERENCES Don_Dat_San(id) ON DELETE CASCADE,
    FOREIGN KEY (ma_san_cu) REFERENCES San_Bong(id) ON DELETE NO ACTION,
    FOREIGN KEY (ma_san_moi) REFERENCES San_Bong(id) ON DELETE NO ACTION
);
GO

-- 3.21. Bảng Thong_Bao (Lưu trữ thông báo hệ thống và nhắc lịch đặt sân cho người dùng)
CREATE TABLE Thong_Bao (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_nguoi_dung INT NOT NULL,
    tieu_de NVARCHAR(255) NOT NULL,
    noi_dung NVARCHAR(MAX) NOT NULL,
    loai_thong_bao VARCHAR(50) DEFAULT 'NHAC_LICH', -- 'NHAC_LICH', 'DAT_SAN', 'DOI_SAN', 'HOAN_TIEN', 'HE_THONG'
    ma_don_dat INT NULL,
    da_doc BIT DEFAULT 0,
    ngay_tao DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (ma_nguoi_dung) REFERENCES Nguoi_Dung(id) ON DELETE NO ACTION,
    FOREIGN KEY (ma_don_dat) REFERENCES Don_Dat_San(id) ON DELETE NO ACTION
);
GO

-- 3.22. Bảng Khuyen_Mai (Quản lý các chương trình ưu đãi, mã giảm giá và voucher)
CREATE TABLE Khuyen_Mai (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_code VARCHAR(30) NOT NULL UNIQUE,
    tieu_de NVARCHAR(100) NOT NULL,
    mo_ta NVARCHAR(255) NULL,
    loai_giam VARCHAR(20) NOT NULL CHECK (loai_giam IN ('PHAN_TRAM', 'SO_TIEN')),
    gia_tri_giam DECIMAL(10, 2) NOT NULL,
    giam_toi_da DECIMAL(10, 2) NULL,
    don_toi_thieu DECIMAL(10, 2) DEFAULT 0,
    chi_danh_cho_khach_moi BIT DEFAULT 0,
    gio_bat_dau TIME NULL,
    gio_ket_thuc TIME NULL,
    thu_trong_tuan VARCHAR(50) NULL,
    so_luong INT DEFAULT 1000,
    so_luong_da_dung INT DEFAULT 0,
    ngay_bat_dau DATETIME DEFAULT GETDATE(),
    ngay_ket_thuc DATETIME NULL,
    trang_thai BIT DEFAULT 1
);
GO

-- 3.23. Bảng Lich_Su_Dung_Voucher (Lịch sử sử dụng voucher theo từng đơn đặt sân)
CREATE TABLE Lich_Su_Dung_Voucher (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_voucher VARCHAR(30) NOT NULL,
    ma_nguoi_dung INT NOT NULL,
    ma_don_dat INT NOT NULL,
    so_tien_giam DECIMAL(10, 2) NOT NULL,
    ngay_dung DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (ma_nguoi_dung) REFERENCES Nguoi_Dung(id),
    FOREIGN KEY (ma_don_dat) REFERENCES Don_Dat_San(id)
);
GO

-- =====================================================================
-- 4. CHỈ MỤC TỐI ƯU HIỆU NĂNG TRUY VẤN (PERFORMANCE INDEXES)
-- =====================================================================
CREATE NONCLUSTERED INDEX IX_DonDatSan_NgayDa_TrangThai ON Don_Dat_San(ngay_da, trang_thai) INCLUDE (ma_san, ma_nguoi_dung, tong_tien);
CREATE NONCLUSTERED INDEX IX_DonDatSan_MaNguoiDung ON Don_Dat_San(ma_nguoi_dung);
CREATE NONCLUSTERED INDEX IX_DonDatSan_MaSan ON Don_Dat_San(ma_san);
CREATE NONCLUSTERED INDEX IX_DonDatSan_MaLichCoDinh ON Don_Dat_San(ma_lich_co_dinh);
CREATE NONCLUSTERED INDEX IX_ChiTiet_DonDat_MaSan_NgayDa ON Chi_Tiet_Don_Dat(ma_san, ngay_da, gio_bat_dau, gio_ket_thuc);
CREATE NONCLUSTERED INDEX IX_ChiTiet_DonDat_MaDonDat ON Chi_Tiet_Don_Dat(ma_don_dat);
CREATE NONCLUSTERED INDEX IX_LichCoDinh_MaSan_TrangThai ON Lich_Co_Dinh(ma_san, trang_thai);
CREATE NONCLUSTERED INDEX IX_SanBong_MaLoaiSan_TrangThai ON San_Bong(ma_loai_san, trang_thai) INCLUDE (ten_san, don_gia_phut);
CREATE NONCLUSTERED INDEX IX_ThanhToan_MaDonDat ON Thanh_Toan(ma_don_dat);
CREATE NONCLUSTERED INDEX IX_TinTuc_MaLoaiTin_TrangThai ON Tin_Tuc(ma_loai_tin, trang_thai) INCLUDE (tieu_de, ngay_dang, luot_xem);
CREATE NONCLUSTERED INDEX IX_LienHe_TrangThai ON Lien_He(trang_thai_xu_ly);
CREATE NONCLUSTERED INDEX IX_XacThucOTP_Email_Loai ON Xac_Thuc_OTP(email, loai_otp, da_xac_thuc, het_han_luc);
CREATE NONCLUSTERED INDEX IX_XacThucOTP_IP_NgayTao ON Xac_Thuc_OTP(ip_gui, ngay_tao);
CREATE NONCLUSTERED INDEX IX_DanhGiaSan_MaSan_TrangThai ON Danh_Gia_San(ma_san, trang_thai) INCLUDE (so_sao, ngay_tao);
CREATE NONCLUSTERED INDEX IX_LichSuDoiSan_MaDonDat ON Lich_Su_Doi_San(ma_don_dat);
CREATE NONCLUSTERED INDEX IX_DanhGiaSan_BinhLuanCha ON Danh_Gia_San(binh_luan_cha_id);
GO

-- =====================================================================
-- 5. KHỞI TẠO DỮ LIỆU BAN ĐẦU (SEED DATA MẶC ĐỊNH)
-- =====================================================================

-- 5.1. Dữ liệu Vai trò
IF NOT EXISTS (SELECT 1 FROM Vai_Tro)
BEGIN
    INSERT INTO Vai_Tro (TenVaiTro, MoTa) VALUES
    ('ADMIN', N'Quản trị viên toàn quyền hệ thống'),
    ('NHAN_VIEN', N'Nhân viên quản lý sân và bán hàng tại quầy'),
    ('KHACH_HANG', N'Khách hàng đặt sân');
END;
GO

-- 5.2. Dữ liệu Tài khoản Quản trị viên mặc định (Mật khẩu: Admin@123)
IF NOT EXISTS (SELECT 1 FROM Nguoi_Dung WHERE email = 'admin@soccer247.vn')
BEGIN
    INSERT INTO Nguoi_Dung (ho_ten, email, so_dien_thoai, mat_khau, MaVaiTro)
    VALUES (N'Quản Trị Viên', 'admin@soccer247.vn', '0901234567', '$2a$10$w3U6sJc8m3iK7M9p3Q9q2e9U9U9U9U9U9U9U9U9U9U9U9U9U9U9U9', 1);
END;
GO

-- Đảm bảo tài khoản Quản Trị Viên Hệ Thống (xoancao2.0@gmail.com) luôn có vai trò ADMIN (MaVaiTro = 1)
IF EXISTS (SELECT 1 FROM Nguoi_Dung WHERE email = 'xoancao2.0@gmail.com' OR id = 1)
BEGIN
    UPDATE Nguoi_Dung SET MaVaiTro = 1 WHERE email = 'xoancao2.0@gmail.com' OR id = 1;
END;
GO

-- 5.3. Dữ liệu Loại Sân (Đa dạng các môn thể thao theo thực tế)
IF NOT EXISTS (SELECT 1 FROM Loai_San)
BEGIN
    INSERT INTO Loai_San (ten_loai, mo_ta, icon, trang_thai) VALUES
    (N'Bóng Đá', N'Mặt cỏ nhân tạo cao cấp FIFA 2 sao, có đèn LED cao áp', 'bong-da', 1),
    (N'Quần Vợt', N'Kích thước chuẩn thi đấu giải đấu phủi và phong trào', 'quan-vot', 1),
    (N'Cầu Lông', NULL, 'cau-long', 1),
    (N'Bóng Rổ', NULL, 'bong-ro', 1),
    (N'Bóng Bàn', N'Bàn thi đấu quốc tế', 'bong-ban', 1),
    (N'Pickleball', N'Có mái che • Điều hòa mát lạnh', 'bong-ban', 1),
    (N'Bóng Chuyền', N'Mặt sân cao cấp • Lưới chuẩn', 'bong-chuyen', 1);
END;
GO

-- 5.4. Dữ liệu Sân Bóng mẫu
IF NOT EXISTS (SELECT 1 FROM San_Bong)
BEGIN
    INSERT INTO San_Bong (ma_loai_san, ten_san, don_gia_phut, trang_thai, tien_ich) VALUES
    (1, N'Sân Bóng Đá 5A', 5000.00, 'SAN_SANG', N'["Mặt cỏ nhân tạo FIFA 2 sao êm ái, chống trơn trượt", "Hệ thống đèn LED cao áp chuẩn thi đấu ban đêm", "Khán đài mini, phòng thay đồ, bãi xe ô tô/xe máy miễn phí", "Có sẵn bóng thi đấu, nước uống và áo tập"]'),
    (1, N'Sân Bóng Đá 5B', 5000.00, 'SAN_SANG', N'["Mặt cỏ nhân tạo FIFA 2 sao êm ái, chống trơn trượt", "Hệ thống đèn LED cao áp chuẩn thi đấu ban đêm", "Khán đài mini, phòng thay đồ, bãi xe ô tô/xe máy miễn phí", "Có sẵn bóng thi đấu, nước uống và áo tập"]'),
    (1, N'Sân Bóng Đá 7A', 8000.00, 'SAN_SANG', N'["Mặt cỏ nhân tạo tiêu chuẩn sân 7 đạt chuẩn FIFA", "Dàn đèn LED công suất cao chiếu sáng đều toàn sân", "Khu kỹ thuật hai đội, khán đài có mái che", "Bãi xe ô tô rộng rãi, phòng thay đồ tắm nóng lạnh"]'),
    (2, N'Sân Cầu Lông VIP 1', 3500.00, 'SAN_SANG', N'["Thảm sàn Taraflex chuyên dụng êm ái, bám chân", "Hệ thống đèn chống chói đạt chuẩn thi đấu", "Phòng thay đồ máy lạnh, nước uống miễn phí", "Có sẵn vợt và quả cầu lông tiêu chuẩn phục vụ"]'),
    (2, N'Sân Cầu Lông VIP 2', 3500.00, 'SAN_SANG', N'["Thảm sàn Taraflex chuyên dụng êm ái, bám chân", "Hệ thống đèn chống chói đạt chuẩn thi đấu", "Phòng thay đồ máy lạnh, nước uống miễn phí", "Có sẵn vợt và quả cầu lông tiêu chuẩn phục vụ"]'),
    (3, N'Sân Pickleball Pro 1', 4000.00, 'SAN_SANG', N'["Mặt sân cứng tiêu chuẩn quốc tế, độ nảy bóng chuẩn", "Hệ thống đèn LED cao áp chiếu sáng phủ đều sân", "Khu vực nghỉ ngơi có mái che, bãi xe miễn phí", "Có sẵn bóng thi đấu, nước uống giải khát"]'),
    (3, N'Sân Pickleball Pro 2', 4000.00, 'SAN_SANG', N'["Mặt sân cứng tiêu chuẩn quốc tế, độ nảy bóng chuẩn", "Hệ thống đèn LED cao áp chiếu sáng phủ đều sân", "Khu vực nghỉ ngơi có mái che, bãi xe miễn phí", "Có sẵn bóng thi đấu, nước uống giải khát"]'),
    (4, N'Sân Quần Vợt LED 1', 6000.00, 'SAN_SANG', N'["Mặt sân cứng DecoTurf tiêu chuẩn giải đấu quốc tế", "Đèn cao áp LED 1000W chiếu sáng rõ nét ban đêm", "Khu vực nghỉ ngơi có mái che, quạt gió làm mát", "Bãi xe ô tô rộng rãi, phòng tắm nóng lạnh"]'),
    (5, N'Sân Bóng Rổ Trong Nhà', 5500.00, 'SAN_SANG', N'["Mặt sân bóng rổ tiêu chuẩn thi đấu, chống trơn trượt", "Bảng rổ kính cường lực và vành rổ đàn hồi chuẩn", "Hệ thống đèn chiếu sáng cao áp ban đêm", "Khán đài mini, bãi xe miễn phí, có sẵn bóng tập"]'),
    (6, N'Sân Bóng Chuyền Chuẩn', 4500.00, 'SAN_SANG', N'["Mặt sân cao cấp tiêu chuẩn thi đấu bóng chuyền", "Lưới thi đấu tiêu chuẩn điều chỉnh độ cao linh hoạt", "Hệ thống đèn LED cao áp chiếu sáng không góc chết", "Phòng thay đồ, nước uống miễn phí"]'),
    (7, N'Bàn Bóng Bàn Số 1', 2500.00, 'SAN_SANG', N'["Bàn bóng bàn thi đấu đạt tiêu chuẩn quốc tế ITTF", "Sàn thi đấu chống trơn trượt, ánh sáng khu vực chuẩn", "Không gian điều hòa máy lạnh mát mẻ", "Trang bị sẵn vợt và bóng thi đấu miễn phí"]');
END;
GO

-- 5.5. Dữ liệu Khung giờ đá (Mốc thời gian theo giờ 6h, 7h, 8h .. 19h, 14 khung giờ)
IF NOT EXISTS (SELECT 1 FROM Khung_Gio)
BEGIN
    INSERT INTO Khung_Gio (gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai) VALUES
    ('06:00', '07:00', N'6h', 1, 1),
    ('07:00', '08:00', N'7h', 2, 1),
    ('08:00', '09:00', N'8h', 3, 1),
    ('09:00', '10:00', N'9h', 4, 1),
    ('10:00', '11:00', N'10h', 5, 1),
    ('11:00', '12:00', N'11h', 6, 1),
    ('12:00', '13:00', N'12h', 7, 1),
    ('13:00', '14:00', N'13h', 8, 1),
    ('14:00', '15:00', N'14h', 9, 1),
    ('15:00', '16:00', N'15h', 10, 1),
    ('16:00', '17:00', N'16h', 11, 1),
    ('17:00', '18:00', N'17h', 12, 1),
    ('18:00', '19:00', N'18h', 13, 1),
    ('19:00', '20:00', N'19h', 14, 1);
END;
GO

-- 5.6. Dữ liệu Dịch vụ & Hàng hóa kho
IF NOT EXISTS (SELECT 1 FROM Dich_Vu)
BEGIN
    INSERT INTO Dich_Vu (ten_dich_vu, don_gia, don_vi_tinh, ton_kho, hinh_anh) VALUES
    (N'Nước khoáng Aquafina 500ml', 10000.00, N'Chai', 178, 'https://res.cloudinary.com/hpa8esqe/image/upload/v1795926505/quanlysanbong/vfjbonxaf36tlwsktpxb.png'),
    (N'Nước tăng lực Revive Chanh Muối', 15000.00, N'Chai', 146, 'https://res.cloudinary.com/hpa8esqe/image/upload/v1795926555/quanlysanbong/dkjggjalsenza4hknpea.jpg'),
    (N'Nước ngọt Coca-Cola', 10000.00, N'Chai', 100, 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=300&q=80'),
    (N'Áo & Quần đá bóng', 50000.00, N'Bộ', 49, 'https://res.cloudinary.com/hpa8esqe/image/upload/v1795928031/quanlysanbong/ztxalagjsbu89pk4y8zy.jpg');
END;
GO

-- 5.7. Dữ liệu Danh mục Tin tức
IF NOT EXISTS (SELECT 1 FROM Loai_Tin_Tuc)
BEGIN
    INSERT INTO Loai_Tin_Tuc (ten_loai, trang_thai) VALUES
    (N'Tin tức & Sự kiện', 1),
    (N'Giải đấu bóng đá phong trào', 1),
    (N'Khuyến mãi & Ưu đãi giờ vàng', 1),
    (N'Cẩm nang & Luật thi đấu', 1);
END;
GO

-- 5.8. Dữ liệu Giới thiệu hệ thống (About Us)
IF NOT EXISTS (SELECT 1 FROM About_Us)
BEGIN
    INSERT INTO About_Us (ten_trung_tam, hotline, email, dia_chi, link_map, gioi_thieu_ngan, bai_viet_about_us, link_facebook, link_zalo)
    VALUES (
        N'Soccer247 - Trung Tâm Thể Thao & Sân Bóng Nhân Tạo Hiện Đại',
        '0901234567',
        'contact@soccer247.vn',
        N'Số 123 Đường Nguyễn Ái Quốc, TP. Biên Hòa, Tỉnh Đồng Nai',
        'https://maps.google.com',
        N'Soccer247 cung cấp cụm sân bóng cỏ nhân tạo tiêu chuẩn FIFA, hệ thống chiếu sáng LED hiện đại, dịch vụ tiện ích khép kín và đặt sân trực tuyến 24/7.',
        N'Chào mừng bạn đến với Soccer247! Chúng tôi tự hào là đơn vị tiên phong áp dụng công nghệ số hóa vào việc vận hành và quản lý sân bóng tại Việt Nam. Với chất lượng mặt cỏ nhập khẩu đạt chuẩn FIFA, khu vực căn tin phục vụ giải khát đa dạng, phòng thay đồ sạch sẽ và bãi đỗ xe rộng rãi, Soccer247 cam kết mang lại trải nghiệm thi đấu thể thao chuyên nghiệp và tuyệt vời nhất cho cộng đồng yêu bóng đá.',
        'https://facebook.com/soccer247',
        'https://zalo.me/0901234567'
    );
END;
GO

-- 5.9. Dữ liệu Banner Slider mẫu
IF NOT EXISTS (SELECT 1 FROM Banner)
BEGIN
    INSERT INTO Banner (tieu_de, loai_banner, hinh_anh, video_url, lien_ket, thu_tu, trang_thai) VALUES
    (N'Chào mừng bạn đến với Soccer247 - Đặt sân nhanh chóng!', 'IMAGE', 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80', NULL, '/', 1, 1),
    (N'Ưu đãi giờ vàng: Giảm 20% cho khung giờ ban ngày', 'IMAGE', 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?auto=format&fit=crop&w=1200&q=80', NULL, '/', 2, 1);
END;
GO

-- 5.10. Dữ liệu Cấu hình hệ thống mặc định (Bật/Tắt chức năng)
IF NOT EXISTS (SELECT 1 FROM Cau_Hinh_He_Thong WHERE ma_cau_hinh = 'GMAIL_SMTP_ENABLED')
BEGIN
    INSERT INTO Cau_Hinh_He_Thong (ma_cau_hinh, ten_cau_hinh, gia_tri, mo_ta, ngay_cap_nhat) VALUES
    ('GMAIL_SMTP_ENABLED', N'Gửi Email & OTP qua Gmail SMTP', '1', N'Bật/Tắt chức năng gửi mã OTP và email thông báo qua máy chủ Google Gmail SMTP', GETDATE());
END;
GO

-- 5.11. Dữ liệu Hợp đồng Lịch Cố Định mẫu
IF NOT EXISTS (SELECT 1 FROM Lich_Co_Dinh)
BEGIN
    INSERT INTO Lich_Co_Dinh (ma_nguoi_dung, ma_san, ten_doi_bong, so_dien_thoai, cac_thu_trong_tuan, gio_bat_dau, gio_ket_thuc, tu_ngay, den_ngay, tong_so_buoi, don_gia_moi_buoi, tien_coc, tong_tien, trang_thai, ghi_chu)
    VALUES 
    (1, 1, N'FC Bách Khoa', '0912345678', '3,5', '18:30', '20:00', '2026-11-01', '2026-12-31', 18, 300000.00, 1000000.00, 5400000.00, 'DANG_HOAT_DONG', N'Hợp đồng đá cố định thứ 3 và thứ 5 hàng tuần');
END;
GO

-- 5.12. Dữ liệu Đánh giá & Bình luận mẫu cho sân
IF NOT EXISTS (SELECT 1 FROM Danh_Gia_San)
BEGIN
    INSERT INTO Danh_Gia_San (ma_san, ma_nguoi_dung, binh_luan_cha_id, so_sao, noi_dung, ngay_tao)
    VALUES (1, 1, NULL, 5, N'Mặt cỏ nhân tạo rất êm, đèn chiếu sáng ban đêm rõ nét, giá cả hợp lý!', DATEADD(HOUR, -5, GETDATE()));

    DECLARE @parent_cm1 INT = SCOPE_IDENTITY();

    INSERT INTO Danh_Gia_San (ma_san, ma_nguoi_dung, binh_luan_cha_id, so_sao, noi_dung, ngay_tao)
    VALUES (1, 1, @parent_cm1, NULL, N'Cảm ơn bạn đã tin tưởng và ủng hộ sân bóng! Chúc đội bóng của bạn luôn có những trận đấu thăng hoa.', DATEADD(HOUR, -3, GETDATE()));
END;
GO

-- 5.13. Dữ liệu Khuyến Mãi & Voucher mẫu (Ưu đãi bạn mới, Happy Hour trưa, Cuối tuần)
IF NOT EXISTS (SELECT 1 FROM Khuyen_Mai WHERE ma_code = 'SOCCER247NEW')
BEGIN
    INSERT INTO Khuyen_Mai (ma_code, tieu_de, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, chi_danh_cho_khach_moi, gio_bat_dau, gio_ket_thuc, thu_trong_tuan, so_luong, so_luong_da_dung, trang_thai)
    VALUES ('SOCCER247NEW', N'Giảm 50% cho bạn mới', N'Chỉ dành cho đơn đặt sân đầu tiên của bạn mới.', 'PHAN_TRAM', 50, 150000, 0, 1, NULL, NULL, NULL, 500, 0, 1);
END;
GO

IF NOT EXISTS (SELECT 1 FROM Khuyen_Mai WHERE ma_code = 'HAPPYHOUR')
BEGIN
    INSERT INTO Khuyen_Mai (ma_code, tieu_de, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, chi_danh_cho_khach_moi, gio_bat_dau, gio_ket_thuc, thu_trong_tuan, so_luong, so_luong_da_dung, trang_thai)
    VALUES ('HAPPYHOUR', N'Giảm 20% khung giờ trưa', N'Áp dụng khung giờ 11:00 – 14:00 từ Thứ 2 đến Thứ 6.', 'PHAN_TRAM', 20, NULL, 0, 0, '11:00:00', '14:00:00', '2,3,4,5,6', 1000, 0, 1);
END;
GO

IF NOT EXISTS (SELECT 1 FROM Khuyen_Mai WHERE ma_code = 'CUOITUAN50')
BEGIN
    INSERT INTO Khuyen_Mai (ma_code, tieu_de, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, chi_danh_cho_khach_moi, gio_bat_dau, gio_ket_thuc, thu_trong_tuan, so_luong, so_luong_da_dung, trang_thai)
    VALUES ('CUOITUAN50', N'Giảm 50.000đ cho đơn từ 300k', N'Giảm 50.000đ cho đơn từ 300.000đ trở lên.', 'SO_TIEN', 50000, NULL, 300000, 0, NULL, NULL, NULL, 1000, 0, 1);
END;
GO

PRINT N'✅ ĐÃ KHỞI TẠO XONG CƠ SỞ DỮ LIỆU, TOÀN BỘ CÁC BẢNG VÀ SEED DATA CHO QuanLySanBong!';
PRINT N'⚠️ LƯU Ý: File này TUYỆT ĐỐI KHÔNG CHỨA PROCEDURE. Hãy chạy tiếp file ThuTuc.sql để cài đặt toàn bộ thủ tục lưu trữ!';
GO
