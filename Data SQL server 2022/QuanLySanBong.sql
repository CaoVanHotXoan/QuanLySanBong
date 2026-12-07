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

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

-- =====================================================================
-- 2. XÓA BẢNG CŨ NẾU ĐÃ TỒN TẠI (THEO THỨ TỰ RÀNG BUỘC KHÓA NGOẠI)
-- =====================================================================
IF OBJECT_ID('Lich_Su_Dung_Voucher', 'U') IS NOT NULL DROP TABLE Lich_Su_Dung_Voucher;
IF OBJECT_ID('Thong_Bao', 'U') IS NOT NULL DROP TABLE Thong_Bao;
IF OBJECT_ID('Lich_Su_Doi_San', 'U') IS NOT NULL DROP TABLE Lich_Su_Doi_San;
IF OBJECT_ID('Danh_Gia_Co_So', 'U') IS NOT NULL DROP TABLE Danh_Gia_Co_So;
IF OBJECT_ID('Danh_Gia_San', 'U') IS NOT NULL DROP TABLE Danh_Gia_San;
IF OBJECT_ID('Don_Thanh_Toan_Goi_Dich_Vu', 'U') IS NOT NULL DROP TABLE Don_Thanh_Toan_Goi_Dich_Vu;
IF OBJECT_ID('Lich_Su_Cap_Goi_Co_So', 'U') IS NOT NULL DROP TABLE Lich_Su_Cap_Goi_Co_So;
IF OBJECT_ID('Khuyen_Mai', 'U') IS NOT NULL DROP TABLE Khuyen_Mai;
IF OBJECT_ID('Chi_Tiet_Don_Dat', 'U') IS NOT NULL DROP TABLE Chi_Tiet_Don_Dat;
IF OBJECT_ID('Chi_Tiet_Dich_Vu', 'U') IS NOT NULL DROP TABLE Chi_Tiet_Dich_Vu;
IF OBJECT_ID('Phieu_Nhap_Kho', 'U') IS NOT NULL DROP TABLE Phieu_Nhap_Kho;
IF OBJECT_ID('Dich_Vu', 'U') IS NOT NULL DROP TABLE Dich_Vu;
IF OBJECT_ID('Yeu_Cau_Rut_Tien', 'U') IS NOT NULL DROP TABLE Yeu_Cau_Rut_Tien;
IF OBJECT_ID('Lich_Su_Hoan_Tien', 'U') IS NOT NULL DROP TABLE Lich_Su_Hoan_Tien;
IF OBJECT_ID('Thanh_Toan', 'U') IS NOT NULL DROP TABLE Thanh_Toan;
IF OBJECT_ID('Don_Dat_San', 'U') IS NOT NULL DROP TABLE Don_Dat_San;
IF OBJECT_ID('Lich_Co_Dinh', 'U') IS NOT NULL DROP TABLE Lich_Co_Dinh;
IF OBJECT_ID('Yeu_Cau_Chu_San', 'U') IS NOT NULL DROP TABLE Yeu_Cau_Chu_San;
IF OBJECT_ID('Yeu_Cau_Dat_Ho', 'U') IS NOT NULL DROP TABLE Yeu_Cau_Dat_Ho;
IF OBJECT_ID('dbo.San_Bong', 'SN') IS NOT NULL DROP SYNONYM dbo.San_Bong;
IF OBJECT_ID('San', 'U') IS NOT NULL DROP TABLE San;
IF OBJECT_ID('Co_So', 'U') IS NOT NULL DROP TABLE Co_So;
IF OBJECT_ID('Goi_Dich_Vu', 'U') IS NOT NULL DROP TABLE Goi_Dich_Vu;
IF OBJECT_ID('Tinh_Thanh', 'U') IS NOT NULL DROP TABLE Tinh_Thanh;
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
    ten_dang_nhap NVARCHAR(100) NULL,
    email VARCHAR(255) NULL,
    so_dien_thoai VARCHAR(20) NULL,
    dia_chi NVARCHAR(255) NULL,
    mat_khau VARCHAR(255) NULL,
    anh_dai_dien VARCHAR(255) NULL,
    MaVaiTro INT NOT NULL DEFAULT 3,
    ma_chu_san_quan_ly INT NULL, -- Chủ sân quản lý (dành cho nhân viên thuộc chủ sân)
    tai_khoan_bi_vo_hieu_hoa BIT NOT NULL DEFAULT 0,
    FOREIGN KEY (MaVaiTro) REFERENCES Vai_Tro(MaVaiTro) ON DELETE NO ACTION
);
GO

IF COL_LENGTH('dbo.Nguoi_Dung', 'tai_khoan_bi_vo_hieu_hoa') IS NULL
BEGIN
    ALTER TABLE dbo.Nguoi_Dung
    ADD tai_khoan_bi_vo_hieu_hoa BIT NOT NULL
        CONSTRAINT DF_Nguoi_Dung_TaiKhoanVoHieuHoa DEFAULT 0;
END;
GO

CREATE UNIQUE INDEX UX_Nguoi_Dung_Email ON Nguoi_Dung(email) WHERE email IS NOT NULL;
GO
CREATE UNIQUE INDEX UX_Nguoi_Dung_TenDangNhap ON Nguoi_Dung(ten_dang_nhap) WHERE ten_dang_nhap IS NOT NULL;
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

-- 3.4a. Bảng Tinh_Thanh (Danh mục 63 Tỉnh/Thành phố đất liền Việt Nam & Tọa độ trung tâm)
CREATE TABLE Tinh_Thanh (
    id INT PRIMARY KEY,
    ten_tinh NVARCHAR(100) NOT NULL,
    ten_ngan NVARCHAR(60) NOT NULL,
    vung_mien NVARCHAR(30) NOT NULL,
    vi_do DECIMAL(10,8) NOT NULL,
    kinh_do DECIMAL(11,8) NOT NULL
);
GO

-- 3.3b. Bảng Goi_Dich_Vu (Bảng giá 3 gói phần mềm quản lý sân dành cho Chủ Sân)
CREATE TABLE Goi_Dich_Vu (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_goi VARCHAR(30) UNIQUE NOT NULL,
    ten_goi NVARCHAR(120) NOT NULL,
    mo_ta_ngan NVARCHAR(300) NULL,
    gia_thang DECIMAL(12, 0) NOT NULL DEFAULT 0,
    so_san_toi_da INT NULL, -- NULL = Không giới hạn sân
    co_dashboard_chu_san BIT DEFAULT 1,
    co_bao_cao_doanh_thu BIT DEFAULT 1,
    co_man_hinh_quay_pos BIT DEFAULT 0,
    co_voucher BIT DEFAULT 0,
    danh_sach_tinh_nang NVARCHAR(MAX) NULL,
    noi_bat BIT DEFAULT 0,
    thu_tu INT DEFAULT 1,
    trang_thai BIT DEFAULT 1,
    ngay_tao DATETIME DEFAULT GETDATE()
);
GO

-- 3.4. Bảng Co_So (Cơ sở / Trung tâm thể thao đa địa điểm thuộc quyền sở hữu của Chủ sân hoặc tham khảo bản đồ)
CREATE TABLE Co_So (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ten_co_so NVARCHAR(150) NOT NULL,
    dia_chi NVARCHAR(255) NOT NULL,
    quan_huyen NVARCHAR(100) NULL,
    tinh_thanh NVARCHAR(100) DEFAULT N'Đồng Nai',
    kinh_do DECIMAL(11,8) NULL,
    vi_do DECIMAL(10,8) NULL,
    so_dien_thoai VARCHAR(20) NULL,
    hinh_anh NVARCHAR(500) NULL,
    gio_mo_cua VARCHAR(5) DEFAULT '06:00',
    gio_dong_cua VARCHAR(5) DEFAULT '23:00',
    tien_ich NVARCHAR(MAX) NULL,
    mo_ta NVARCHAR(MAX) NULL,
    loai_san_chinh NVARCHAR(100) DEFAULT N'Bóng Đá',
    ma_chu_san INT NULL,
    da_lien_ket BIT DEFAULT 0, -- 1 = Đối tác đặt Online (Nhóm 1), 0 = Sân tham khảo bản đồ (Nhóm 2)
    ma_goi_dich_vu INT NULL,
    ngay_het_han_goi DATETIME NULL,
    la_dung_thu BIT DEFAULT 0, -- 1 = Đang trong thời gian dùng thử 30 ngày (hết hạn nếu không gia hạn sẽ thu hồi gói)
    tu_dong_gia_han BIT DEFAULT 1, -- 1 = Tự động trừ Số dư thu hộ để gia hạn 1 tháng khi tới hạn (nếu không đủ tiền -> mất gói)
    che_do_thanh_toan VARCHAR(20) DEFAULT 'SAN_THU_HO', -- 'SAN_THU_HO' (Cach 1) | 'PAYOS_RIENG' (Cach 2)
    ty_le_phi_san DECIMAL(5, 2) DEFAULT 0,
    ten_ngan_hang NVARCHAR(100) NULL,
    ma_bin_ngan_hang VARCHAR(20) NULL,
    so_tai_khoan VARCHAR(50) NULL,
    ten_chu_tai_khoan NVARCHAR(100) NULL,
    payos_client_id NVARCHAR(120) NULL,
    payos_api_key NVARCHAR(120) NULL,
    payos_checksum_key NVARCHAR(120) NULL,
    trang_thai BIT DEFAULT 1,
    ngay_tao DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (ma_chu_san) REFERENCES Nguoi_Dung(id) ON DELETE SET NULL,
    FOREIGN KEY (ma_goi_dich_vu) REFERENCES Goi_Dich_Vu(id) ON DELETE SET NULL
);
GO

-- 3.4d. Bảng Lich_Su_Cap_Goi_Co_So (Lịch sử cấp / gia hạn / nâng cấp gói phần mềm theo từng Cơ Sở)
CREATE TABLE Lich_Su_Cap_Goi_Co_So (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_co_so INT NOT NULL,
    ma_goi_dich_vu INT NOT NULL,
    so_thang INT NOT NULL DEFAULT 1,
    so_tien DECIMAL(12, 0) NOT NULL DEFAULT 0,
    tu_ngay DATETIME NOT NULL DEFAULT GETDATE(),
    den_ngay DATETIME NULL,
    ghi_chu NVARCHAR(300) NULL,
    ngay_tao DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (ma_co_so) REFERENCES Co_So(id) ON DELETE CASCADE,
    FOREIGN KEY (ma_goi_dich_vu) REFERENCES Goi_Dich_Vu(id)
);
GO

-- 3.4e. Bảng Don_Thanh_Toan_Goi_Dich_Vu (Giao dịch mua/gia hạn gói qua QR PayOS hoặc trừ Ví Thu Hộ)
CREATE TABLE Don_Thanh_Toan_Goi_Dich_Vu (
    id INT IDENTITY(1,1) PRIMARY KEY,
    order_code BIGINT NULL,
    ma_co_so INT NOT NULL,
    ma_chu_san INT NULL,
    ma_nguoi_dung INT NULL,
    ma_yeu_cau_chu_san INT NULL,
    ma_goi_dich_vu INT NOT NULL,
    so_thang INT NOT NULL DEFAULT 1,
    so_tien DECIMAL(12, 0) NOT NULL,
    phuong_thuc VARCHAR(30) NOT NULL, -- 'PAYOS_QR' | 'VI_THU_HO' | 'TU_DONG_VI'
    trang_thai VARCHAR(30) DEFAULT 'CHO_THANH_TOAN', -- 'CHO_THANH_TOAN' | 'DA_THANH_TOAN' | 'DA_HUY'
    ma_yeu_cau_rut INT NULL,
    ghi_chu NVARCHAR(300) NULL,
    ngay_tao DATETIME DEFAULT GETDATE(),
    ngay_thanh_toan DATETIME NULL,
    FOREIGN KEY (ma_co_so) REFERENCES Co_So(id) ON DELETE CASCADE,
    FOREIGN KEY (ma_chu_san) REFERENCES Nguoi_Dung(id),
    CONSTRAINT FK_Don_Thanh_Toan_Goi_NguoiDung
        FOREIGN KEY (ma_nguoi_dung) REFERENCES Nguoi_Dung(id),
    FOREIGN KEY (ma_goi_dich_vu) REFERENCES Goi_Dich_Vu(id)
);
GO

CREATE UNIQUE INDEX UX_Don_Thanh_Toan_Goi_OrderCode ON Don_Thanh_Toan_Goi_Dich_Vu(order_code) WHERE order_code IS NOT NULL;
GO

-- 3.4b. Bảng Yeu_Cau_Dat_Ho (Nhóm 2 - Cách 2: Khách gửi yêu cầu đặt hộ đối với sân chưa liên kết)
CREATE TABLE Yeu_Cau_Dat_Ho (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_co_so INT NOT NULL,
    ten_khach_hang NVARCHAR(100) NOT NULL,
    so_dien_thoai VARCHAR(20) NOT NULL,
    ngay_da DATE NOT NULL,
    gio_bat_dau VARCHAR(5) NOT NULL,
    thoi_luong_phut INT DEFAULT 60,
    ghi_chu NVARCHAR(500) NULL,
    trang_thai VARCHAR(30) DEFAULT 'CHO_XU_LY',
    ngay_tao DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (ma_co_so) REFERENCES Co_So(id) ON DELETE CASCADE
);
GO

-- 3.4c. Bảng Yeu_Cau_Chu_San (Nhóm 2 - Cách 3: Chủ sân xác nhận quyền sở hữu & đăng ký sử dụng phần mềm)
CREATE TABLE Yeu_Cau_Chu_San (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_co_so INT NULL,
    ma_nguoi_dung INT NULL,
    ma_tai_khoan_chu_san INT NULL,
    ma_goi_dich_vu INT NULL,
    loai_yeu_cau VARCHAR(20) NOT NULL DEFAULT 'CO_SO_CO_SAN',
    ten_co_so_moi NVARCHAR(150) NULL,
    dia_chi_co_so_moi NVARCHAR(255) NULL,
    quan_huyen_moi NVARCHAR(100) NULL,
    tinh_thanh_moi NVARCHAR(100) NULL,
    kinh_do_moi DECIMAL(11,8) NULL,
    vi_do_moi DECIMAL(10,8) NULL,
    loai_san_chinh_moi NVARCHAR(100) NULL DEFAULT N'Bóng Đá',
    bat_buoc_thanh_toan BIT NOT NULL DEFAULT 0,
    ho_ten NVARCHAR(100) NOT NULL,
    so_dien_thoai VARCHAR(20) NOT NULL,
    email VARCHAR(255) NULL,
    ghi_chu_xac_minh NVARCHAR(500) NULL,
    la_dung_thu BIT DEFAULT 1, -- 1 = Yêu cầu đăng ký dùng thử 30 ngày (mặc định Gói 2 - Tiêu Chuẩn)
    trang_thai VARCHAR(30) DEFAULT 'CHO_DUYET',
    ngay_tao DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (ma_co_so) REFERENCES Co_So(id) ON DELETE CASCADE,
    FOREIGN KEY (ma_nguoi_dung) REFERENCES Nguoi_Dung(id) ON DELETE SET NULL,
    FOREIGN KEY (ma_goi_dich_vu) REFERENCES Goi_Dich_Vu(id) ON DELETE SET NULL
);
GO

ALTER TABLE Don_Thanh_Toan_Goi_Dich_Vu
ADD CONSTRAINT FK_Don_Thanh_Toan_Goi_YeuCauChuSan
    FOREIGN KEY (ma_yeu_cau_chu_san) REFERENCES Yeu_Cau_Chu_San(id);
GO

-- Bổ sung liên kết tài khoản chủ sân riêng cho các yêu cầu được duyệt trên database đã tồn tại.
IF COL_LENGTH('dbo.Yeu_Cau_Chu_San', 'ma_tai_khoan_chu_san') IS NULL
BEGIN
    ALTER TABLE dbo.Yeu_Cau_Chu_San ADD ma_tai_khoan_chu_san INT NULL;
END;
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.foreign_keys
    WHERE name = 'FK_Yeu_Cau_Chu_San_TaiKhoanChuSan'
)
BEGIN
    ALTER TABLE dbo.Yeu_Cau_Chu_San
    ADD CONSTRAINT FK_Yeu_Cau_Chu_San_TaiKhoanChuSan
        FOREIGN KEY (ma_tai_khoan_chu_san) REFERENCES dbo.Nguoi_Dung(id);
END;
GO

IF COL_LENGTH('dbo.Yeu_Cau_Chu_San', 'loai_san_chinh_moi') IS NULL
BEGIN
    ALTER TABLE dbo.Yeu_Cau_Chu_San ADD loai_san_chinh_moi NVARCHAR(100) NULL DEFAULT N'Bóng Đá';
END;
GO

-- 3.5. Bảng San (Chi tiết từng sân bóng, sân thi đấu con thuộc cơ sở)
CREATE TABLE San (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_co_so INT NULL,
    ma_loai_san INT NOT NULL,
    ten_san NVARCHAR(50) NOT NULL, 
    hinh_anh VARCHAR(255),
    don_gia_phut DECIMAL(10, 2) NOT NULL DEFAULT 5000.00,
    trang_thai VARCHAR(20) CHECK (trang_thai IN ('SAN_SANG', 'BAO_TRI', 'KHOA_SAN')) DEFAULT 'SAN_SANG',
    tien_ich NVARCHAR(MAX) NULL,
    FOREIGN KEY (ma_co_so) REFERENCES Co_So(id) ON DELETE SET NULL,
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
    FOREIGN KEY (ma_san) REFERENCES San(id) ON DELETE CASCADE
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
    FOREIGN KEY (ma_san) REFERENCES San(id) ON DELETE CASCADE,
    FOREIGN KEY (ma_lich_co_dinh) REFERENCES Lich_Co_Dinh(id) ON DELETE NO ACTION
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
    ma_co_so INT NULL,
    kenh_thu VARCHAR(20) DEFAULT 'SAN_THU_HO', -- 'SAN_THU_HO' | 'PAYOS_RIENG' | 'TAI_SAN'
    so_tien_phi_san DECIMAL(10, 2) DEFAULT 0,
    so_tien_chu_san DECIMAL(10, 2) NULL,
    trang_thai_doi_soat VARCHAR(25) DEFAULT 'CHUA_DOI_SOAT', -- 'TRUC_TIEP_CHU_SAN' | 'CHUA_DOI_SOAT' | 'CHO_CHI_TRA' | 'DA_CHI_TRA'
    ma_yeu_cau_rut INT NULL,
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

-- 3.8b. Bảng Yeu_Cau_Rut_Tien (Cách 1: Đối soát Sàn thu hộ & Chi trả về ngân hàng Chủ sân)
CREATE TABLE Yeu_Cau_Rut_Tien (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_chu_san INT NOT NULL,
    ma_co_so INT NULL,
    tong_doanh_thu DECIMAL(12, 2) NOT NULL,
    phi_san DECIMAL(12, 2) DEFAULT 0,
    so_tien_rut DECIMAL(12, 2) NOT NULL,
    ten_ngan_hang NVARCHAR(100) NOT NULL,
    ma_bin_ngan_hang VARCHAR(20) NULL,
    so_tai_khoan VARCHAR(50) NOT NULL,
    ten_chu_tai_khoan NVARCHAR(100) NOT NULL,
    trang_thai VARCHAR(30) DEFAULT 'CHO_DUYET' CHECK (trang_thai IN ('CHO_DUYET', 'DA_CHUYEN_KHOAN', 'TU_CHOI')),
    ma_giao_dich_chi VARCHAR(100) NULL,
    ghi_chu_chu_san NVARCHAR(255) NULL,
    ghi_chu_admin NVARCHAR(255) NULL,
    ngay_tao DATETIME DEFAULT GETDATE(),
    ngay_xu_ly DATETIME NULL,
    FOREIGN KEY (ma_chu_san) REFERENCES Nguoi_Dung(id) ON DELETE CASCADE,
    FOREIGN KEY (ma_co_so) REFERENCES Co_So(id) ON DELETE NO ACTION
);
GO

-- 3.9. Bảng Dich_Vu (Danh mục nước uống, phụ kiện, thuê trọng tài...)
CREATE TABLE Dich_Vu (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_chu_san INT NULL,
    ten_dich_vu NVARCHAR(100) NOT NULL,
    don_gia DECIMAL(10, 2) NOT NULL,
    don_vi_tinh NVARCHAR(20) DEFAULT N'Chai',
    ton_kho INT DEFAULT 0,
    hinh_anh NVARCHAR(500) NULL,
    FOREIGN KEY (ma_chu_san) REFERENCES Nguoi_Dung(id) ON DELETE SET NULL
);
GO

-- 3.10. Bảng Phieu_Nhap_Kho (Quản lý nhập hàng dịch vụ)
CREATE TABLE Phieu_Nhap_Kho (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_chu_san INT NULL,
    ma_dich_vu INT NOT NULL,
    so_luong_nhap INT NOT NULL,
    gia_nhap DECIMAL(10, 2) NOT NULL,
    ngay_nhap DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (ma_chu_san) REFERENCES Nguoi_Dung(id) ON DELETE SET NULL,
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
    FOREIGN KEY (ma_san) REFERENCES San(id) ON DELETE NO ACTION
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
    media_urls NVARCHAR(MAX) NULL,
    ngay_tao DATETIME DEFAULT GETDATE(),
    trang_thai BIT DEFAULT 1,
    FOREIGN KEY (ma_san) REFERENCES San(id) ON DELETE CASCADE,
    FOREIGN KEY (ma_nguoi_dung) REFERENCES Nguoi_Dung(id) ON DELETE CASCADE,
    FOREIGN KEY (binh_luan_cha_id) REFERENCES Danh_Gia_San(id)
);
GO

-- 3.19a. Bảng Danh_Gia_Co_So (Đánh giá và trả lời bình luận theo cơ sở)
CREATE TABLE Danh_Gia_Co_So (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ma_co_so INT NOT NULL,
    ma_nguoi_dung INT NOT NULL,
    binh_luan_cha_id INT NULL,
    so_sao INT NULL CHECK (so_sao BETWEEN 1 AND 5),
    noi_dung NVARCHAR(1000) NOT NULL,
    media_urls NVARCHAR(MAX) NULL,
    ngay_tao DATETIME DEFAULT GETDATE(),
    trang_thai BIT DEFAULT 1,
    ma_danh_gia_san_cu INT NULL,
    FOREIGN KEY (ma_co_so) REFERENCES Co_So(id),
    FOREIGN KEY (ma_nguoi_dung) REFERENCES Nguoi_Dung(id) ON DELETE CASCADE,
    FOREIGN KEY (binh_luan_cha_id) REFERENCES Danh_Gia_Co_So(id)
);
GO

IF COL_LENGTH('dbo.Danh_Gia_Co_So', 'media_urls') IS NULL
BEGIN
    ALTER TABLE dbo.Danh_Gia_Co_So ADD media_urls NVARCHAR(MAX) NULL;
END;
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
    FOREIGN KEY (ma_san_cu) REFERENCES San(id) ON DELETE NO ACTION,
    FOREIGN KEY (ma_san_moi) REFERENCES San(id) ON DELETE NO ACTION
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
    ma_chu_san INT NULL,
    ma_co_so INT NULL,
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
    trang_thai BIT DEFAULT 1,
    FOREIGN KEY (ma_chu_san) REFERENCES Nguoi_Dung(id) ON DELETE SET NULL,
    FOREIGN KEY (ma_co_so) REFERENCES Co_So(id) ON DELETE SET NULL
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
CREATE NONCLUSTERED INDEX IX_SanBong_MaLoaiSan_TrangThai ON San(ma_loai_san, trang_thai) INCLUDE (ten_san, don_gia_phut);
IF OBJECT_ID('dbo.San_Bong', 'SN') IS NULL CREATE SYNONYM dbo.San_Bong FOR dbo.San;
CREATE NONCLUSTERED INDEX IX_ThanhToan_MaDonDat ON Thanh_Toan(ma_don_dat);
CREATE NONCLUSTERED INDEX IX_TinTuc_MaLoaiTin_TrangThai ON Tin_Tuc(ma_loai_tin, trang_thai) INCLUDE (tieu_de, ngay_dang, luot_xem);
CREATE NONCLUSTERED INDEX IX_LienHe_TrangThai ON Lien_He(trang_thai_xu_ly);
CREATE NONCLUSTERED INDEX IX_XacThucOTP_Email_Loai ON Xac_Thuc_OTP(email, loai_otp, da_xac_thuc, het_han_luc);
CREATE NONCLUSTERED INDEX IX_XacThucOTP_IP_NgayTao ON Xac_Thuc_OTP(ip_gui, ngay_tao);
CREATE NONCLUSTERED INDEX IX_DanhGiaSan_MaSan_TrangThai ON Danh_Gia_San(ma_san, trang_thai) INCLUDE (so_sao, ngay_tao);
CREATE NONCLUSTERED INDEX IX_LichSuDoiSan_MaDonDat ON Lich_Su_Doi_San(ma_don_dat);
CREATE NONCLUSTERED INDEX IX_DanhGiaSan_BinhLuanCha ON Danh_Gia_San(binh_luan_cha_id);
CREATE NONCLUSTERED INDEX IX_DanhGiaCoSo_MaCoSo_TrangThai ON Danh_Gia_Co_So(ma_co_so, trang_thai) INCLUDE (so_sao, ngay_tao);
CREATE NONCLUSTERED INDEX IX_DanhGiaCoSo_BinhLuanCha ON Danh_Gia_Co_So(binh_luan_cha_id);
CREATE UNIQUE NONCLUSTERED INDEX UX_DanhGiaCoSo_MaDanhGiaSanCu ON Danh_Gia_Co_So(ma_danh_gia_san_cu) WHERE ma_danh_gia_san_cu IS NOT NULL;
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
    ('KHACH_HANG', N'Khách hàng đặt sân'),
    ('CHU_SAN', N'Chủ sân / Đối tác quản lý cơ sở thể thao');
END;
GO

-- 5.2. Dữ liệu Tài khoản Quản trị viên mặc định (Mật khẩu: 123456)
IF NOT EXISTS (SELECT 1 FROM Nguoi_Dung WHERE email = 'admin@soccer247.vn')
BEGIN
    INSERT INTO Nguoi_Dung (ho_ten, email, so_dien_thoai, mat_khau, MaVaiTro)
    VALUES (N'Quản Trị Viên', 'admin@soccer247.vn', '0901234567', '$2a$10$EY9MoVpuAotO4L5ZDJfeF.GSdD9EgVIYIftHT1Fo1xV9OjYVbNRp2', 1);
END;
GO

-- Tài khoản hệ thống cố định là ID 1; các tài khoản khác lấy vai trò từ dữ liệu của chính chúng.
IF EXISTS (SELECT 1 FROM Nguoi_Dung WHERE id = 1)
BEGIN
    UPDATE Nguoi_Dung
    SET MaVaiTro = (SELECT TOP 1 MaVaiTro FROM Vai_Tro WHERE TenVaiTro = 'ADMIN')
    WHERE id = 1
      AND EXISTS (SELECT 1 FROM Vai_Tro WHERE TenVaiTro = 'ADMIN');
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

-- 5.4. Dữ liệu Hệ thống Cơ sở Thể thao (Co_So)
IF NOT EXISTS (SELECT 1 FROM Co_So)
BEGIN
    INSERT INTO Co_So (ten_co_so, dia_chi, quan_huyen, tinh_thanh, kinh_do, vi_do, so_dien_thoai, hinh_anh, gio_mo_cua, gio_dong_cua, tien_ich, mo_ta)
    VALUES 
    (
        N'Sân Thể Thao Sport247 - Lạc Hồng',
        N'Số 10 Huỳnh Văn Nghệ, P. Bửu Long, TP. Biên Hòa, Đồng Nai',
        N'TP. Biên Hòa',
        N'Đồng Nai',
        106.81250000,
        10.96320000,
        '0816344504',
        '/logo-bird-icon.png',
        '06:00',
        '23:00',
        N'["Bãi đỗ xe ô tô & xe máy rộng rãi", "Wifi tốc độ cao miễn phí", "Căn tin & Nước uống giải khát", "Hệ thống đèn LED chuẩn thi đấu", "Phòng thay đồ & Tắm nóng lạnh", "Cho thuê bóng, giày, áo tập"]',
        N'Tổ hợp thể thao đa năng Sport247 cơ sở Đại học Lạc Hồng gồm 12 sân thi đấu tiêu chuẩn (Bóng đá cỏ nhân tạo 5-7 người, Cầu lông thảm chuyên dụng, Pickleball, Bóng rổ, Tennis). Phục vụ sinh viên, giảng viên và cộng đồng thể thao phong trào Biên Hòa.'
    ),
    (
        N'Sân Thể Thao Sport247 - Trảng Dài',
        N'Đường Nguyễn Khuyến, P. Trảng Dài, TP. Biên Hòa, Đồng Nai',
        N'TP. Biên Hòa',
        N'Đồng Nai',
        106.84200000,
        10.98500000,
        '0912312312',
        '/logo-bird-icon.png',
        '06:00',
        '22:30',
        N'["Mặt cỏ FIFA mới 100%", "Bãi đỗ ô tô miễn phí", "Căn tin máy lạnh", "Đèn cao áp không chói mắt"]',
        N'Cụm sân bóng đá cỏ nhân tạo và sân Pickleball chất lượng cao tại Trảng Dài. Không gian thoáng đãng, mặt cỏ êm ái chống trượt, bãi giữ xe an ninh.'
    ),
    (
        N'Sân Thể Thao Sport247 - Tân Phong',
        N'Đường Đồng Khởi, P. Tân Phong, TP. Biên Hòa, Đồng Nai',
        N'TP. Biên Hòa',
        N'Đồng Nai',
        106.83500000,
        10.97000000,
        '0912312313',
        '/logo-bird-icon.png',
        '05:30',
        '23:00',
        N'["Khán đài có mái che", "Bãi giữ xe an ninh", "Hệ thống quạt làm mát", "Phục vụ 24/7"]',
        N'Cơ sở thể thao năng động tại trung tâm Tân Phong, thuận tiện đi lại, đầy đủ dịch vụ tiện ích đi kèm, kết nối cộng đồng người chơi thể thao sôi nổi.'
    ),
    (
        N'Sân Thể Thao Sport247 - Long Bình (Amata)',
        N'Khu Công Nghiệp Amata, P. Long Bình, TP. Biên Hòa, Đồng Nai',
        N'TP. Biên Hòa',
        N'Đồng Nai',
        106.87800000,
        10.94500000,
        '0816344504',
        '/logo-bird-icon.png',
        '06:00',
        '23:00',
        N'["Sân 7 chuẩn FIFA", "Tắm nước nóng", "Wifi tốc độ cao", "Khu cà phê giải khát"]',
        N'Cụm sân chuyên tổ chức các giải đấu phong trào công nhân viên chức và doanh nghiệp khu vực KCN Amata.'
    );
END;
GO

-- 5.5. Dữ liệu Sân thi đấu con (Bảng San)
IF NOT EXISTS (SELECT 1 FROM San)
BEGIN
    INSERT INTO San (ma_co_so, ma_loai_san, ten_san, don_gia_phut, trang_thai, tien_ich) VALUES
    (1, 1, N'Sân Bóng Đá 5A', 5000.00, 'SAN_SANG', N'["Mặt cỏ nhân tạo FIFA 2 sao êm ái, chống trơn trượt", "Hệ thống đèn LED cao áp chuẩn thi đấu ban đêm", "Khán đài mini, phòng thay đồ, bãi xe ô tô/xe máy miễn phí", "Có sẵn bóng thi đấu, nước uống và áo tập"]'),
    (1, 1, N'Sân Bóng Đá 5B', 5000.00, 'SAN_SANG', N'["Mặt cỏ nhân tạo FIFA 2 sao êm ái, chống trơn trượt", "Hệ thống đèn LED cao áp chuẩn thi đấu ban đêm", "Khán đài mini, phòng thay đồ, bãi xe ô tô/xe máy miễn phí", "Có sẵn bóng thi đấu, nước uống và áo tập"]'),
    (1, 1, N'Sân Bóng Đá 7A', 8000.00, 'SAN_SANG', N'["Mặt cỏ nhân tạo tiêu chuẩn sân 7 đạt chuẩn FIFA", "Dàn đèn LED công suất cao chiếu sáng đều toàn sân", "Khu kỹ thuật hai đội, khán đài có mái che", "Bãi xe ô tô rộng rãi, phòng thay đồ tắm nóng lạnh"]'),
    (1, 2, N'Sân Cầu Lông VIP 1', 3500.00, 'SAN_SANG', N'["Thảm sàn Taraflex chuyên dụng êm ái, bám chân", "Hệ thống đèn chống chói đạt chuẩn thi đấu", "Phòng thay đồ máy lạnh, nước uống miễn phí", "Có sẵn vợt và quả cầu lông tiêu chuẩn phục vụ"]'),
    (1, 2, N'Sân Cầu Lông VIP 2', 3500.00, 'SAN_SANG', N'["Thảm sàn Taraflex chuyên dụng êm ái, bám chân", "Hệ thống đèn chống chói đạt chuẩn thi đấu", "Phòng thay đồ máy lạnh, nước uống miễn phí", "Có sẵn vợt và quả cầu lông tiêu chuẩn phục vụ"]'),
    (1, 3, N'Sân Pickleball Pro 1', 4000.00, 'SAN_SANG', N'["Mặt sân cứng tiêu chuẩn quốc tế, độ nảy bóng chuẩn", "Hệ thống đèn LED cao áp chiếu sáng phủ đều sân", "Khu vực nghỉ ngơi có mái che, bãi xe miễn phí", "Có sẵn bóng thi đấu, nước uống giải khát"]'),
    (1, 3, N'Sân Pickleball Pro 2', 4000.00, 'SAN_SANG', N'["Mặt sân cứng tiêu chuẩn quốc tế, độ nảy bóng chuẩn", "Hệ thống đèn LED cao áp chiếu sáng phủ đều sân", "Khu vực nghỉ ngơi có mái che, bãi xe miễn phí", "Có sẵn bóng thi đấu, nước uống giải khát"]'),
    (1, 4, N'Sân Quần Vợt LED 1', 6000.00, 'SAN_SANG', N'["Mặt sân cứng DecoTurf tiêu chuẩn giải đấu quốc tế", "Đèn cao áp LED 1000W chiếu sáng rõ nét ban đêm", "Khu vực nghỉ ngơi có mái che, quạt gió làm mát", "Bãi xe ô tô rộng rãi, phòng tắm nóng lạnh"]'),
    (1, 5, N'Sân Bóng Rổ Trong Nhà', 5500.00, 'SAN_SANG', N'["Mặt sân bóng rổ tiêu chuẩn thi đấu, chống trơn trượt", "Bảng rổ kính cường lực và vành rổ đàn hồi chuẩn", "Hệ thống đèn chiếu sáng cao áp ban đêm", "Khán đài mini, bãi xe miễn phí, có sẵn bóng tập"]'),
    (1, 6, N'Sân Bóng Chuyền Chuẩn', 4500.00, 'SAN_SANG', N'["Mặt sân cao cấp tiêu chuẩn thi đấu bóng chuyền", "Lưới thi đấu tiêu chuẩn điều chỉnh độ cao linh hoạt", "Hệ thống đèn LED cao áp chiếu sáng không góc chết", "Phòng thay đồ, nước uống miễn phí"]'),
    (1, 7, N'Bàn Bóng Bàn Số 1', 2500.00, 'SAN_SANG', N'["Bàn bóng bàn thi đấu đạt tiêu chuẩn quốc tế ITTF", "Sàn thi đấu chống trơn trượt, ánh sáng khu vực chuẩn", "Không gian điều hòa máy lạnh mát mẻ", "Trang bị sẵn vợt và bóng thi đấu miễn phí"]');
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


-- 5.4b. Dữ liệu 63 Tỉnh/Thành Việt Nam & Sân Thể Thao Toàn Quốc
-- Nguồn dữ liệu địa điểm thực tế từ bản đồ mở OpenStreetMap (Nominatim) - Thu hẹp trong phạm vi đất liền VN
IF NOT EXISTS (SELECT 1 FROM Tinh_Thanh)
BEGIN
    INSERT INTO Tinh_Thanh (id, ten_tinh, ten_ngan, vung_mien, vi_do, kinh_do) VALUES
    (1, N'Thành phố Hà Nội', N'Hà Nội', N'Miền Bắc', 21.0285, 105.8542),
    (2, N'Thành phố Hồ Chí Minh', N'TP.HCM', N'Miền Nam', 10.7769, 106.7009),
    (3, N'Thành phố Đà Nẵng', N'Đà Nẵng', N'Miền Trung', 16.0544, 108.2022),
    (4, N'Thành phố Hải Phòng', N'Hải Phòng', N'Miền Bắc', 20.8449, 106.6881),
    (5, N'Thành phố Cần Thơ', N'Cần Thơ', N'Miền Nam', 10.0452, 105.7469),
    (6, N'Tỉnh Đồng Nai', N'Đồng Nai', N'Miền Nam', 10.9574, 106.8427),
    (7, N'Tỉnh Bình Dương', N'Bình Dương', N'Miền Nam', 10.9804, 106.6519),
    (8, N'Tỉnh Bà Rịa - Vũng Tàu', N'Bà Rịa - Vũng Tàu', N'Miền Nam', 10.4114, 107.1362),
    (9, N'Tỉnh An Giang', N'An Giang', N'Miền Nam', 10.5216, 105.1259),
    (10, N'Tỉnh Bắc Giang', N'Bắc Giang', N'Miền Bắc', 21.2819, 106.1975),
    (11, N'Tỉnh Bắc Kạn', N'Bắc Kạn', N'Miền Bắc', 22.147, 105.8348),
    (12, N'Tỉnh Bạc Liêu', N'Bạc Liêu', N'Miền Nam', 9.294, 105.7216),
    (13, N'Tỉnh Bắc Ninh', N'Bắc Ninh', N'Miền Bắc', 21.1861, 106.0763),
    (14, N'Tỉnh Bến Tre', N'Bến Tre', N'Miền Nam', 10.2434, 106.3756),
    (15, N'Tỉnh Bình Định', N'Bình Định', N'Miền Trung', 13.783, 109.2197),
    (16, N'Tỉnh Bình Phước', N'Bình Phước', N'Miền Nam', 11.535, 106.8906),
    (17, N'Tỉnh Bình Thuận', N'Bình Thuận', N'Miền Trung', 10.9333, 108.1),
    (18, N'Tỉnh Cà Mau', N'Cà Mau', N'Miền Nam', 9.1769, 105.1524),
    (19, N'Tỉnh Cao Bằng', N'Cao Bằng', N'Miền Bắc', 22.6667, 106.25),
    (20, N'Tỉnh Đắk Lắk', N'Đắk Lắk', N'Miền Trung', 12.6667, 108.05),
    (21, N'Tỉnh Đắk Nông', N'Đắk Nông', N'Miền Trung', 12.0033, 107.6907),
    (22, N'Tỉnh Điện Biên', N'Điện Biên', N'Miền Bắc', 21.386, 103.023),
    (23, N'Tỉnh Đồng Tháp', N'Đồng Tháp', N'Miền Nam', 10.459, 105.6363),
    (24, N'Tỉnh Gia Lai', N'Gia Lai', N'Miền Trung', 13.9833, 108),
    (25, N'Tỉnh Hà Giang', N'Hà Giang', N'Miền Bắc', 22.8233, 104.9836),
    (26, N'Tỉnh Hà Nam', N'Hà Nam', N'Miền Bắc', 20.5453, 105.9122),
    (27, N'Tỉnh Hà Tĩnh', N'Hà Tĩnh', N'Miền Trung', 18.3428, 105.9057),
    (28, N'Tỉnh Hải Dương', N'Hải Dương', N'Miền Bắc', 20.9373, 106.3146),
    (29, N'Tỉnh Hậu Giang', N'Hậu Giang', N'Miền Nam', 9.7845, 105.4701),
    (30, N'Tỉnh Hòa Bình', N'Hòa Bình', N'Miền Bắc', 20.8133, 105.3383),
    (31, N'Tỉnh Hưng Yên', N'Hưng Yên', N'Miền Bắc', 20.6464, 106.0511),
    (32, N'Tỉnh Khánh Hòa', N'Khánh Hòa', N'Miền Trung', 12.2388, 109.1967),
    (33, N'Tỉnh Kiên Giang', N'Kiên Giang', N'Miền Nam', 10.0125, 105.0809),
    (34, N'Tỉnh Kon Tum', N'Kon Tum', N'Miền Trung', 14.3497, 108.0005),
    (35, N'Tỉnh Lai Châu', N'Lai Châu', N'Miền Bắc', 22.3964, 103.4582),
    (36, N'Tỉnh Lâm Đồng', N'Lâm Đồng', N'Miền Trung', 11.9404, 108.4583),
    (37, N'Tỉnh Lạng Sơn', N'Lạng Sơn', N'Miền Bắc', 21.8537, 106.7615),
    (38, N'Tỉnh Lào Cai', N'Lào Cai', N'Miền Bắc', 22.4856, 103.9707),
    (39, N'Tỉnh Long An', N'Long An', N'Miền Nam', 10.5359, 106.4137),
    (40, N'Tỉnh Nam Định', N'Nam Định', N'Miền Bắc', 20.4388, 106.1621),
    (41, N'Tỉnh Nghệ An', N'Nghệ An', N'Miền Trung', 18.6796, 105.6813),
    (42, N'Tỉnh Ninh Bình', N'Ninh Bình', N'Miền Bắc', 20.2506, 105.9745),
    (43, N'Tỉnh Ninh Thuận', N'Ninh Thuận', N'Miền Trung', 11.5752, 108.989),
    (44, N'Tỉnh Phú Thọ', N'Phú Thọ', N'Miền Bắc', 21.3227, 105.402),
    (45, N'Tỉnh Phú Yên', N'Phú Yên', N'Miền Trung', 13.0955, 109.3209),
    (46, N'Tỉnh Quảng Bình', N'Quảng Bình', N'Miền Trung', 17.4689, 106.6223),
    (47, N'Tỉnh Quảng Nam', N'Quảng Nam', N'Miền Trung', 15.5736, 108.474),
    (48, N'Tỉnh Quảng Ngãi', N'Quảng Ngãi', N'Miền Trung', 15.1214, 108.8044),
    (49, N'Tỉnh Quảng Ninh', N'Quảng Ninh', N'Miền Bắc', 20.9712, 107.0448),
    (50, N'Tỉnh Quảng Trị', N'Quảng Trị', N'Miền Trung', 16.8163, 107.1003),
    (51, N'Tỉnh Sóc Trăng', N'Sóc Trăng', N'Miền Nam', 9.6025, 105.9739),
    (52, N'Tỉnh Sơn La', N'Sơn La', N'Miền Bắc', 21.3256, 103.9188),
    (53, N'Tỉnh Tây Ninh', N'Tây Ninh', N'Miền Nam', 11.31, 106.0983),
    (54, N'Tỉnh Thái Bình', N'Thái Bình', N'Miền Bắc', 20.4463, 106.3366),
    (55, N'Tỉnh Thái Nguyên', N'Thái Nguyên', N'Miền Bắc', 21.5942, 105.8482),
    (56, N'Tỉnh Thanh Hóa', N'Thanh Hóa', N'Miền Trung', 19.8067, 105.7852),
    (57, N'Tỉnh Thừa Thiên Huế', N'Huế', N'Miền Trung', 16.4637, 107.5909),
    (58, N'Tỉnh Tiền Giang', N'Tiền Giang', N'Miền Nam', 10.36, 106.36),
    (59, N'Tỉnh Trà Vinh', N'Trà Vinh', N'Miền Nam', 9.9347, 106.3456),
    (60, N'Tỉnh Tuyên Quang', N'Tuyên Quang', N'Miền Bắc', 21.8236, 105.2142),
    (61, N'Tỉnh Vĩnh Long', N'Vĩnh Long', N'Miền Nam', 10.2537, 105.9722),
    (62, N'Tỉnh Vĩnh Phúc', N'Vĩnh Phúc', N'Miền Bắc', 21.3089, 105.6049),
    (63, N'Tỉnh Yên Bái', N'Yên Bái', N'Miền Bắc', 21.7229, 104.9113);
END;
GO

-- Đảm bảo 4 cơ sở ban đầu là Đối tác chính thức (Nhóm 1: da_lien_ket = 1)
UPDATE Co_So SET da_lien_ket = 1 WHERE id <= 4;
GO

-- Bổ sung dữ liệu sân thể thao tham khảo trên 63 tỉnh thành (Nhóm 2: da_lien_ket = 0, ma_chu_san = NULL)
IF (SELECT COUNT(*) FROM Co_So) <= 10
BEGIN

    INSERT INTO Co_So (ten_co_so, dia_chi, quan_huyen, tinh_thanh, kinh_do, vi_do, loai_san_chinh, da_lien_ket, ma_chu_san, trang_thai)
    VALUES
(
            N'Sân bóng',
            N'Sân bóng, Đường 2 chiều, Phường Dương Nội, Hà Nội, 12114, Việt Nam',
            N'Phường Dương Nội',
            N'Hà Nội',
            105.7489881,
            20.9613858,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Hàng Đẫy',
            N'Sân vận động Hàng Đẫy, 9, Phố Trịnh Hoài Đức, Tổ dân phố 1, Phường Ô Chợ Dừa, Hà Nội, 11511, Việt Nam',
            N'Phường Ô Chợ Dừa',
            N'Hà Nội',
            105.8329431,
            21.0298698,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá',
            N'Sân bóng đá, Ngõ 52 đường Cổ Bi, Voi Phục, Cổ Bi, Xã Gia Lâm, Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9406274,
            21.023204,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'sân bóng',
            N'sân bóng, Ngô Thị Nhạn, Khu phố 40, Phường Tân Thuận, Thành phố Hồ Chí Minh, 72917, Việt Nam',
            N'Phường Tân Thuận',
            N'TP.HCM',
            106.7208515,
            10.7510071,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động',
            N'Sân vận động, Đường D6, Khu phố 30, Phường Tân Hưng, Thành phố Hồ Chí Minh, 72912, Việt Nam',
            N'Phường Tân Hưng',
            N'TP.HCM',
            106.6977519,
            10.7326564,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'sân bóng đá',
            N'sân bóng đá, Trần Đại Nghĩa, Khu đô thị Đại học Quốc gia Thành phố Hồ Chí Minh, Khu phố Tân Quý, Phường Đông Hòa, Thành phố Hồ Chí Minh, 75308, Việt Nam',
            N'Phường Đông Hòa',
            N'TP.HCM',
            106.7758437,
            10.8836335,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Goden Hill',
            N'Sân bóng Goden Hill, Đường A-02, Tổ dân phố Nam Ô 1, Phường Hải Vân, Thành phố Đà Nẵng, Việt Nam',
            N'Phường Hải Vân',
            N'Đà Nẵng',
            108.1199411,
            16.1037385,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng rổ Quân Khu 5',
            N'Sân bóng rổ Quân Khu 5, Đường Nguyễn Sơn Hà, Tổ dân phố 34, Phường Hòa Cường, Thành phố Đà Nẵng, 50219, Việt Nam',
            N'Phường Hòa Cường',
            N'Đà Nẵng',
            108.2159443,
            16.046809,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Đối Diện Sân Bóng Mini Tiên Sơn',
            N'Đối Diện Sân Bóng Mini Tiên Sơn, Xô Viết Nghệ Tĩnh, Tổ dân phố 53, Phường Hòa Cường, Thành phố Đà Nẵng, 50219, Việt Nam',
            N'Phường Hòa Cường',
            N'Đà Nẵng',
            108.2277312,
            16.0336128,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Khu Sân Bóng Đá Tiên Sơn',
            N'Khu Sân Bóng Đá Tiên Sơn, Xô Viết Nghệ Tĩnh, Tổ dân phố 43, Phường Hòa Cường, Thành phố Đà Nẵng, 50219, Việt Nam',
            N'Phường Hòa Cường',
            N'Đà Nẵng',
            108.2280819,
            16.03389,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Chi Lăng',
            N'Sân vận động Chi Lăng, Tổ dân phố 31 Hải Châu, Phường Hải Châu, Thành phố Đà Nẵng, 50206, Việt Nam',
            N'Phường Hải Châu',
            N'Đà Nẵng',
            108.2163334,
            16.0694828,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Tam Kỳ',
            N'Sân vận động Tam Kỳ, Ngô Thì Nhậm, Phường Hương Trà, Tam Kỳ, Thành phố Đà Nẵng, 51122, Việt Nam',
            N'Phường Hư��ng Trà',
            N'Đà Nẵng',
            108.5067467,
            15.5599366,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Nhà Thi đấu Đa Năng',
            N'Nhà Thi đấu Đa Năng, Nguyễn An Ninh, Khu phố 6, Phường Tam Thắng, Thành phố Hồ Chí Minh, 76666, Việt Nam',
            N'Phường Tam Thắng',
            N'Đà Nẵng',
            107.0969502,
            10.3620144,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Nhà thi đấu Đa Năng Núi Béo',
            N'Nhà thi đấu Đa Năng Núi Béo, Phố Hải Đông, Hồng Hà, Phường Hạ Long, Thành phố Quảng Ninh, 01010, Việt Nam',
            N'Phường Hạ Long',
            N'Đà Nẵng',
            107.1118041,
            20.9414847,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng PVA',
            N'Sân Bóng PVA, Quang Trung, Phường Hải Dương, Thành phố Hải Phòng, 03127, Việt Nam',
            N'Hải Phòng',
            N'Hải Phòng',
            106.3354702,
            20.9449202,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Nhân Tạo Hàng Hải',
            N'Sân Bóng Nhân Tạo Hàng Hải, lối vào ktx, Kênh Dương, Phường Lê Chân, Thành phố Hải Phòng, 04721, Việt Nam',
            N'Phường Lê Chân',
            N'Hải Phòng',
            106.6887867,
            20.833746,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Đông Hải',
            N'Sân bóng Đông Hải, Ngõ 9/271 Bùi Thị Tự Nhiên, Phường Đông Hải, Thành phố Hải Phòng, 04815, Việt Nam',
            N'Phường Đông Hải',
            N'Hải Phòng',
            106.7157726,
            20.854665,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Đá Cỏ Nhân Tạo',
            N'Sân Bóng Đá Cỏ Nhân Tạo, Phố Phan Hiền, Xã An Lão, Thành phố Hải Phòng, 04506, Việt Nam',
            N'Xã An Lão',
            N'Hải Phòng',
            106.5537329,
            20.8191906,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá chuyên Trần Phú',
            N'Sân bóng đá chuyên Trần Phú, Phố Đoàn Kết, Phường Hải An, Thành phố Hải Phòng, 04814, Việt Nam',
            N'Phường Hải An',
            N'Hải Phòng',
            106.7123238,
            20.8438175,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'sân bóng Dương Quan',
            N'sân bóng Dương Quan, xóm giữa Dương Quan, Đầu Cầu, Phường Thủy Nguyên, Thành phố Hải Phòng, 04344, Việt Nam',
            N'Phường Thủy Nguyên',
            N'Hải Phòng',
            106.6875527,
            20.8946601,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng thiếu nhi - Rio Club',
            N'Sân bóng thiếu nhi - Rio Club, Đường vòng Hồ An Biên, Lạch Tray, Phường Gia Viên, Thành phố Hải Phòng, 04213, Việt Nam',
            N'Phường Gia Viên',
            N'Hải Phòng',
            106.6946064,
            20.8452886,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'CLB bóng đá sân cỏ nhân tạo,Thể Dục Thể Thao thanh Niên',
            N'CLB bóng đá sân cỏ nhân tạo,Thể Dục Thể Thao thanh Niên, Phố Thiên Lôi, Vĩnh Niệm, Phường An Biên, Phường Lê Chân, Thành phố Hải Phòng, 04707, Việt Nam',
            N'Phường Lê Chân',
            N'Hải Phòng',
            106.6865651,
            20.8256518,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Nhân Tạo dân lập',
            N'Sân Bóng Nhân Tạo dân lập, Đường Kênh Dư��ng (Quán Nam), Kênh Dương, Phường Gia Viên, Phường Lê Chân, Thành phố Hải Phòng, 04721, Việt Nam',
            N'Phường Lê Chân',
            N'Hải Phòng',
            106.6899513,
            20.8354403,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'sân bóng đá mini',
            N'sân bóng đá mini, Đường Hùng Vương, Sở Dầu, Phường Hồng An, Phường Hồng Bàng, Thành phố Hải Phòng, 04117, Việt Nam',
            N'Phường Hồng Bàng',
            N'Hải Phòng',
            106.6525949,
            20.8741862,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng',
            N'Sân bóng, Phường Tân An, Thành phố Cần Thơ, Việt Nam',
            N'Phường Tân An',
            N'Cần Thơ',
            105.7658429,
            10.0151855,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Cần Thơ',
            N'Sân vận động Cần Thơ, Trần Văn Khéo, Phường Cái Khế, Thành phố Cần Thơ, 94111, Việt Nam',
            N'Phường Cái Khế',
            N'Cần Thơ',
            105.7889097,
            10.0490568,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá',
            N'Sân bóng đá, Cách Mạng Tháng 8, Phường Bình Thủy, Thành phố Cần Thơ, 94108, Việt Nam',
            N'Phường Bình Thủy',
            N'Cần Thơ',
            105.7610825,
            10.0625076,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Bình Đa',
            N'Sân bóng đá Bình Đa, Đường Vũ Hồng Phô, Khu phố 2, Phường Tam Hiệp, Đồng Nai, Thành phố Đồng Nai, 76109, Việt Nam',
            N'Phường Tam Hiệp',
            N'Đồng Nai',
            106.8610212,
            10.938064,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Biên Hòa',
            N'Sân bóng đá Biên Hòa, 79, Đường Huỳnh Văn Lũy, Khu phố Hòa Bình, Phường Trấn Biên, Đồng Nai, Thành phố Đồng Nai, 76137, Việt Nam',
            N'Phường Trấn Biên',
            N'Đồng Nai',
            106.8126857,
            10.9488182,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Tân Phong',
            N'Sân bóng đá Tân Phong, Hẻm 41 Đường Nguyễn Văn Hoài, Khu phố Tân Thành, Phường Tân Triều, Đồng Nai, Thành phố Đồng Nai, 76139, Việt Nam',
            N'Phường Tân Triều',
            N'Đồng Nai',
            106.8439207,
            10.9676967,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Phạm Nguyễn',
            N'Sân bóng đá Phạm Nguyễn, Hẻm 179 Đường Nguyễn Văn Tiên, Khu phố Tân Thành, Phường Tân Triều, Đồng Nai, Thành phố Đồng Nai, 76139, Việt Nam',
            N'Phường Tân Triều',
            N'Đồng Nai',
            106.8424446,
            10.9776288,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng đá mini Phòng Cháy',
            N'Sân Bóng đá mini Phòng Cháy, Hẻm 620 Đường Đồng Khởi, Khu phố 1, Phường Trảng Dài, Đồng Nai, Thành phố Đồng Nai, 76116, Việt Nam',
            N'Phường Trảng Dài',
            N'Đồng Nai',
            106.8561318,
            10.9701366,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Lê Hoàng',
            N'Sân bóng đá Lê Hoàng, Hẻm 34 Đường Nguyễn Văn Tiên, Khu phố Tân Thịnh, Phường Tân Triều, Đồng Nai, Thành phố Đồng Nai, 76139, Việt Nam',
            N'Phường Tân Triều',
            N'Đồng Nai',
            106.8452177,
            10.9828083,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đa mini Dona',
            N'Sân bóng đa mini Dona, Hẻm 1077 Đường Nguyễn Ái Quốc, Khu phố 8, Phường Tam Hiệp, Đồng Nai, Thành phố Đồng Nai, 76109, Việt Nam',
            N'Phường Tam Hiệp',
            N'Đồng Nai',
            106.8610692,
            10.9647276,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Mini Hoa Lư',
            N'Sân bóng Mini Hoa Lư, Hẻm 1186 Phạm Văn Thuận, Khu phố 10, Phường Tam Hiệp, Đồng Nai, Thành phố Đồng Nai, 76109, Việt Nam',
            N'Phường Tam Hiệp',
            N'Đồng Nai',
            106.8390363,
            10.9592863,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng chợ Hera',
            N'Sân bóng chợ Hera, Đường cao tốc Biên Hòa – Vũng Tàu, Thiên Bình, Phường Tam Phước, Thanh Nguyên, Thành phố Đồng Nai, 76133, Việt Nam',
            N'Phường Tam Phước',
            N'Đồng Nai',
            106.9256853,
            10.8650821,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Tân Tiến',
            N'Sân bóng đá Tân Tiến, Hẻm 1377  Nguyễn Ái Quốc, Khu phố 9, Phường Tam Hiệp, Đồng Nai, Thành phố Đồng Nai, 76109, Việt Nam',
            N'Phường Tam Hiệp',
            N'Đồng Nai',
            106.8462749,
            10.9632126,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'sân bóng',
            N'sân bóng, Đường số 16, Khu phố Nhị Đồng 2, Phường Dĩ An, Thành phố Hồ Chí Minh, 75306, Việt Nam',
            N'Phường Dĩ An',
            N'Bình Dương',
            106.7640465,
            10.8884705,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Ninh Bình',
            N'Sân vận động Ninh Bình, Đường Cát Linh, Đông Thành, P. Hoa Lư, Phường Hoa Lư, Tỉnh Ninh Bình, 08000, Việt Nam',
            N'P. Hoa Lư',
            N'Bình Dương',
            105.9690996,
            20.2580555,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động',
            N'Sân vận động, Đường Võ Thị Sáu, Ấp Hải Hà 2, Xã Long Hải, Thành phố Hồ Chí Minh, Việt Nam',
            N'Xã Long Hải',
            N'Bình Dương',
            107.2247739,
            10.4028629,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'SVĐ tỉnh Hòa Bình',
            N'SVĐ tỉnh Hòa Bình, Đường Ngô Thì Nhậm, Phường Hòa Bình, Tỉnh Phú Thọ, 36107, Việt Nam',
            N'Phường Hòa Bình',
            N'Bình Dương',
            105.3402734,
            20.8170278,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Lam Sơn',
            N'Sân vận động Lam Sơn, 15, Đường Lê Lợi, Khu phố 21, Phường Vũng Tàu, Thành phố Hồ Chí Minh, 78223, Việt Nam',
            N'Phường Vũng Tàu',
            N'Bà Rịa - Vũng Tàu',
            107.0736469,
            10.3523688,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'sân bóng',
            N'sân bóng, Ấp 8, Xã Giồng Riềng, Tỉnh An Giang, Việt Nam',
            N'Xã Giồng Riềng',
            N'An Giang',
            105.3102452,
            9.9084733,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Vận Động',
            N'Sân Vận Động, Võ Văn Kiệt, Phường Tân Châu, Tân Châu, Tỉnh An Giang, 90420, Việt Nam',
            N'Phường Tân Châu',
            N'An Giang',
            105.2432542,
            10.7961803,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng đá',
            N'Sân Bóng đá, Nguyễn Thị Minh Khai, Núi Sập, Xã Thoại Sơn, Tỉnh An Giang, 90973, Việt Nam',
            N'Núi Sập',
            N'An Giang',
            105.2668809,
            10.2557735,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Bắc Giang',
            N'Sân vận động Bắc Giang, Đường Xương Giang, Ngô Quyền, Phường Bắc Giang, Thành phố Bắc Ninh, 26000, Việt Nam',
            N'Ngô Quyền',
            N'Bắc Giang',
            106.1956088,
            21.2806371,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Phương Cầu',
            N'Sân Bóng Phương Cầu, Phố Trần Bình Trọng, Phương Cầu, Phường Phương Liễu, Kinh Bắc, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Phương Liễu',
            N'Bạc Liêu',
            106.1022668,
            21.1756335,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Mao Lại',
            N'Sân bóng Mao Lại, Phố Mao Lại 2, Mao Lại, Phường Phương Liễu, Quế Võ, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Phương Liễu',
            N'Bạc Liêu',
            106.1483835,
            21.1471805,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Tây Hồ',
            N'Sân bóng Tây Hồ, Phố Lưu Trọng Lư, Khu đô thị Phượng Mao Green City, Phường Phương Liễu, Quế Võ, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Phương Liễu',
            N'Bạc Liêu',
            106.1427305,
            21.1585757,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Mao Trung',
            N'Sân Bóng Mao Trung, Ngõ 181 Đường Nguyễn Phong Sắc, Mao Trung, Phường Phương Liễu, Quế Võ, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Phương Liễu',
            N'Bạc Liêu',
            106.1441176,
            21.1517797,
            N'Bóng Đá',
            0,
            NULL,
            1
        );

    INSERT INTO Co_So (ten_co_so, dia_chi, quan_huyen, tinh_thanh, kinh_do, vi_do, loai_san_chinh, da_lien_ket, ma_chu_san, trang_thai)
    VALUES
(
            N'sân bóng đá làng Hạ Tân',
            N'sân bóng đá làng Hạ Tân, Đường cao tốc vành đai 4 vùng thủ đô Hà Nội, Thiện Dũ, Phường Ninh Xá, Thuận Thành, Thành phố Bắc Ninh, 17609, Việt Nam',
            N'Phường Ninh Xá',
            N'Bạc Liêu',
            106.0060522,
            20.9387185,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Bạc Liêu',
            N'Sân vận động Bạc Liêu, Đường 23 Tháng 8, Bạc Liêu, Phường Bạc Liêu, Tỉnh Cà Mau, 97000, Việt Nam',
            N'Phường Bạc Liêu',
            N'Bạc Liêu',
            105.7179138,
            9.2983452,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Đông Ngàn',
            N'Sân Bóng Đông Ngàn, Đường Lê Quang Đạo, Khu đô thị Phú Điền, Lê Hồng Phong, Phường Từ Sơn, Từ Sơn, Thành phố Bắc Ninh, 16300, Việt Nam',
            N'Phường Từ Sơn',
            N'Bắc Ninh',
            105.9687563,
            21.1202804,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng chuyền Tổ dân phố Dương Lôi',
            N'Sân bóng chuyền Tổ dân phố Dương Lôi, Ngách 23/28 Phố Dương Lôi, Dương Lôi, Phường Từ Sơn, Từ Sơn, Thành phố Bắc Ninh, 16300, Việt Nam',
            N'Phường Từ Sơn',
            N'Bắc Ninh',
            105.9759217,
            21.114859,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Vệ An',
            N'Sân bóng đá Vệ An, Đường Thiên Đức, Khu tâp thể Trường Sĩ quan Chính trị, Tổ dân phố Vệ An, Phường Kinh Bắc, Kinh Bắc, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Kinh Bắc',
            N'Bắc Ninh',
            106.0612245,
            21.1857484,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Y Na',
            N'Sân bóng Y Na, 63, Đường Âu Cơ, Thị Chung, Tổ dân phố Y Na, Phường Kinh Bắc, Kinh Bắc, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Kinh Bắc',
            N'Bắc Ninh',
            106.0670062,
            21.1890775,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Đá Trung Tâm Đối Ngoại Quốc Tế',
            N'Sân Bóng Đá Trung Tâm Đối Ngoại Quốc Tế, Đường Hàn Thuyên, Suối Hoa 3, Tổ dân phố Suối Hoa, Phường Kinh Bắc, Kinh Bắc, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Kinh Bắc',
            N'Bắc Ninh',
            106.0792438,
            21.1836243,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Trường Trung học phổ thông Chuyên Bắc Ninh',
            N'Sân bóng Trường Trung học phổ thông Chuyên Bắc Ninh, Đường Ngô Sĩ Liên, Yên Mẫn, Tổ dân phố Yên Chung, Phường Kinh Bắc, Kinh Bắc, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Kinh Bắc',
            N'Bắc Ninh',
            106.0618132,
            21.1908214,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Hồng Nguyên Phát',
            N'Sân bóng đá Hồng Nguyên Phát, Ấp Bắc, Xã Tân Tập, Tỉnh Tây Ninh, Việt Nam',
            N'Bắc Ninh',
            N'Bắc Ninh',
            106.6830203,
            10.5370737,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Đá Long Bình Sao Mai',
            N'Sân Bóng Đá Long Bình Sao Mai, Đường số 8, Phường Bến Tre, Tỉnh Vĩnh Long, 86116, Việt Nam',
            N'Phường Bến Tre',
            N'Bến Tre',
            106.3617305,
            10.2377806,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Vận Động Bến Tre',
            N'Sân Vận Động Bến Tre, Chợ Chùa - Hữu Định, Phường Phú Tân, Tỉnh Vĩnh Long, 86116, Việt Nam',
            N'Phường Phú Tân',
            N'Bến Tre',
            106.3635721,
            10.2510827,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá',
            N'Sân bóng đá, Nguyễn Hữu Thọ, Ấp 27, Xã Nhà Bè, Thành phố Hồ Chí Minh, 73206, Việt Nam',
            N'Xã Nhà Bè',
            N'Bến Tre',
            106.704697,
            10.7222427,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Vận Động Bồng Sơn',
            N'Sân Vận Động Bồng Sơn, Đường Phan Đình Tuyển, Khu phố 5, Phường Bồng Sơn, Tỉnh Gia Lai, 820000, Việt Nam',
            N'Phường Bồng Sơn',
            N'Bình Định',
            109.0132202,
            14.4327764,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá',
            N'Sân bóng đá, Lê Phước Thọ, Phường Bình Thủy, Thành phố Cần Thơ, 94108, Việt Nam',
            N'Phường Bình Thủy',
            N'Bình Phước',
            105.7607215,
            10.0621505,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Đá Kim Long An Thạnh',
            N'Sân Bóng Đá Kim Long An Thạnh, Đường Vành đai 4 Thành phố Hồ Chí Minh, Ấp 4, Xã Bến Lức, Xã Thạnh Lợi, Tỉnh Tây Ninh, Việt Nam',
            N'Xã Bến Lức',
            N'Bình Phước',
            106.4723587,
            10.6527259,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng MiNi',
            N'Sân Bóng MiNi, 74C, Đường Hải Thượng Lãn Ông, Phường Phan Thiết, Phan Thiết, Tỉnh Lâm Đồng, 77120, Việt Nam',
            N'Phường Phan Thiết',
            N'Bình Thuận',
            108.0941845,
            10.9340104,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Phan Thiết',
            N'Sân vận động Phan Thiết, Đường Hải Thượng Lãn Ông, Phường Phan Thiết, Phan Thiết, Tỉnh Lâm Đồng, 77120, Việt Nam',
            N'Phường Phan Thiết',
            N'Bình Thuận',
            108.0938854,
            10.9332308,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá nhân tạo Hồng Tước',
            N'Sân bóng đá nhân tạo Hồng Tước, Đường N4, Khu công nghiệp Hàm Kiệm I, Dân Phú, Xã Tuyên Quang, Tỉnh Lâm Đồng, Việt Nam',
            N'Xã Tuyên Quang',
            N'Bình Thuận',
            108.0269955,
            10.9328632,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá mini',
            N'Sân bóng đá mini, Nguyễn Gia Tú, Phường Phú Thủy, Phan Thiết, Tỉnh Lâm Đồng, 77120, Việt Nam',
            N'Phường Phú Thủy',
            N'Bình Thuận',
            108.1086989,
            10.9437162,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Hoàng Y',
            N'Sân Bóng Hoàng Y, Hương Lộ Láng Trâm - Gành Hào, Xã Định Thành, Tỉnh Cà Mau, Việt Nam',
            N'Xã Định Thành',
            N'Cà Mau',
            105.2888654,
            9.1257891,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Minh Hùng',
            N'Sân bóng Minh Hùng, Hương Lộ Láng Trâm - Gành Hào, Xã Định Thành, Tỉnh Cà Mau, Việt Nam',
            N'Xã Định Thành',
            N'Cà Mau',
            105.2813761,
            9.1664893,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng mini Minh Thư',
            N'Sân bóng mini Minh Thư, Trùm Thuật - Bác Ba Phi, Xã Khánh Hưng, Tỉnh Cà Mau, Việt Nam',
            N'Xã Khánh Hưng',
            N'Cà Mau',
            104.859498,
            9.0939563,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Hưng Thành số 1',
            N'Sân vận động Hưng Thành số 1, Xã Hưng Hội, Tỉnh Cà Mau, Việt Nam',
            N'Xã Hưng Hội',
            N'Cà Mau',
            105.8304402,
            9.3725377,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Mini Xuân Yên',
            N'Sân bóng Mini Xuân Yên, Lê Thành Phương, Phường Sông Cầu, Sông Cầu, Tỉnh Đắk Lắk, Việt Nam',
            N'Phường Sông Cầu',
            N'Đắk Lắk',
            109.2165856,
            13.4604914,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Khánh Minh',
            N'Sân bóng Khánh Minh, Quốc lộ 25, Mỹ Thành, Phú Hòa, Xã Phú Hòa 1, Tỉnh Đắk Lắk, Việt Nam',
            N'Phú Hòa',
            N'Đắk Lắk',
            109.23824,
            13.0388995,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Thành Tiến',
            N'Sân bóng Thành Tiến, Quốc lộ 29, Xê Đăng, Xã Tam Giang, Tỉnh Đắk Lắk, Việt Nam',
            N'Xã Tam Giang',
            N'Đắk Lắk',
            108.4181389,
            12.9572687,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Buôn Ma Thuột',
            N'Sân vận động Buôn Ma Thuột, Nguyễn Công Trứ, Tổ dân phố 12, Phường Buôn Ma Thuột, Buôn Ma Thuột, Tỉnh Đắk Lắk, 63107, Việt Nam',
            N'Tổ dân phố 12',
            N'Đắk Lắk',
            108.0425492,
            12.6777483,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Vận Động Easiên',
            N'Sân Vận Động Easiên, Đường tỉnh 699D, Phường Cư Bao, Thôn 7C, Xã Ea Phê, Tỉnh Đắk Lắk, Việt Nam',
            N'Xã Ea Phê',
            N'Đắk Lắk',
            108.3243613,
            12.8305033,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Vận Động Lê Trung Kiên',
            N'Sân Vận Động Lê Trung Kiên, Nguyễn Huệ, Phường Tuy Hòa, Tuy Hòa, Tỉnh Đắk Lắk, 62000, Việt Nam',
            N'Phường Tuy Hòa',
            N'Đắk Lắk',
            109.3106598,
            13.0922696,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Vận Động Sông Cầu',
            N'Sân Vận Động Sông Cầu, Lý Thường Kiệt, Phường Sông Cầu, Sông Cầu, Tỉnh Đắk Lắk, Việt Nam',
            N'Phường Sông Cầu',
            N'Đắk Lắk',
            109.2210928,
            13.4623411,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Vận Động Củng Sơn',
            N'Sân Vận Động Củng Sơn, Đường 24 Tháng 3, Củng Sơn, Xã Sơn Hòa, Tỉnh Đắk Lắk, Việt Nam',
            N'Củng Sơn',
            N'Đắk Lắk',
            108.9781711,
            13.039098,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động M''Đrăk',
            N'Sân vận động M''Đrăk, Tuyến tránh M''Rắk, Tổ dân phố 9, Thôn 2, Xã M''Drắk, Tỉnh Đắk Lắk, Việt Nam',
            N'Xã M''Drắk',
            N'Đắk Lắk',
            108.740252,
            12.7450749,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Quảng trường huyện Đắk R''Lấp',
            N'Quảng trường huyện Đắk R''Lấp, Nguyễn Huệ, Thôn 2, Xã Kiến Đức, Tỉnh Lâm Đồng, Việt Nam',
            N'Xã Kiến Đức',
            N'Đắk Nông',
            107.5146339,
            12.002618,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Trường Trung học phổ thông Bảo Lâm',
            N'Sân bóng đá Trường Trung học phổ thông Bảo Lâm, Đường Lê Duẩn, Thôn 9 Lộc Thắng, Lộc Thắng, Xã Bảo Lâm 1, Tỉnh Lâm Đồng, Việt Nam',
            N'Lộc Thắng',
            N'Đắk Nông',
            107.8315521,
            11.6256009,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá mini - Trường Trung học cơ sở Nguyễn Du',
            N'Sân bóng đá mini - Trường Trung học cơ sở Nguyễn Du, Nguyễn Tri Phương, Thôn 18 Lộc Thắng, Lộc Thắng, Xã Bảo Lâm 1, Tỉnh Lâm Đồng, Việt Nam',
            N'Lộc Thắng',
            N'Đắk Nông',
            107.8176818,
            11.6374934,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá - Ban CHQS Xã Đam Rông 2',
            N'Sân bóng đá - Ban CHQS Xã Đam Rông 2, Đường tỉnh 722B, Thôn 2, Xã Đam Rông 2, Tỉnh Lâm Đồng, Việt Nam',
            N'Xã Đam Rông 2',
            N'Đắk Nông',
            108.1519671,
            12.0597299,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Đắk Ru',
            N'Sân bóng đá Đắk Ru, Tân Phú, Xã Quảng Tín, Tỉnh Lâm Đồng, Việt Nam',
            N'Xã Quảng Tín',
            N'Đắk Nông',
            107.4182613,
            11.9228857,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Sunrise',
            N'Sân bóng đá Sunrise, Ngõ 76 Nguyễn Trường Tộ, Điện Biên, Phường Hạc Thành, Tỉnh Thanh Hóa, 45000, Việt Nam',
            N'Điện Biên',
            N'Điện Biên',
            105.7785311,
            19.8155495,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Điện Biên Phủ',
            N'Sân vận động Điện Biên Phủ, Đường Phan Đình Giót, Mường Thanh, Điện Biên Phủ, Phường Điện Biên Phủ, Tỉnh Điện Biên, Việt Nam',
            N'Phường Điện Biên Phủ',
            N'Điện Biên',
            103.0218031,
            21.3870446,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động huyện Mường Chà',
            N'Sân vận động huyện Mường Chà, Quốc lộ 4H, Na Sang, Xã Na Sang, Tỉnh Điện Biên, Việt Nam',
            N'Na Sang',
            N'Điện Biên',
            103.0939675,
            21.7630476,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Cao Lãnh',
            N'Sân vận động Cao Lãnh, Thủ Khoa Huân, Khu phố Mỹ Tây, Phường Mỹ Trà, Cao Lãnh, Tỉnh Đồng Tháp, Việt Nam',
            N'Phường Mỹ Trà',
            N'Đồng Tháp',
            105.6426099,
            10.4646283,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Cai Lậy',
            N'Sân vận động Cai Lậy, Mỹ Trang, Phường Cai Lậy, Tỉnh Đồng Tháp, Việt Nam',
            N'Phường Cai Lậy',
            N'Đồng Tháp',
            106.1261912,
            10.408107,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Vận động Hồng Ngự',
            N'Sân Vận động Hồng Ngự, Tôn Đức Thắng, Phường An Bình, Hồng Ngự, Tỉnh Đồng Tháp, Việt Nam',
            N'Phường An Bình',
            N'Đồng Tháp',
            105.345143,
            10.8017327,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Tân Hồng',
            N'Sân vận động Tân Hồng, Gò Tự Do, Sa Rài, Xã Tân Hồng, Tỉnh Đồng Tháp, Việt Nam',
            N'Sa Rài',
            N'Đồng Tháp',
            105.4568209,
            10.8794843,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Lai Vung',
            N'Sân vận động Lai Vung, TL3, Ấp Tân Lộc, Xã Lai Vung, Tỉnh Đồng Tháp, 81768, Việt Nam',
            N'Xã Lai Vung',
            N'Đồng Tháp',
            105.5974864,
            10.2551516,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động huyện Thanh Bình',
            N'Sân vận động huyện Thanh Bình, Ba Tháng Hai, Thanh Bình, Xã Thanh Bình, Tỉnh Đồng Tháp, 90225, Việt Nam',
            N'Thanh Bình',
            N'Đồng Tháp',
            105.4921058,
            10.5558614,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Mini Tin Tin',
            N'Sân bóng Mini Tin Tin, Quốc lộ 25, Xã Uar, Tỉnh Gia Lai, Việt Nam',
            N'Xã Uar',
            N'Gia Lai',
            108.5861756,
            13.3194155,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá 2 - Công viên Phạm Văn Đồng',
            N'Sân bóng đá 2 - Công viên Phạm Văn Đồng, Đường Nguyễn Thiện Thuật, Xã Chư Sê, Tỉnh Gia Lai, Việt Nam',
            N'Xã Chư Sê',
            N'Gia Lai',
            108.0732006,
            13.704948,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá 1 - Công viên Phạm Văn Đồng',
            N'Sân bóng đá 1 - Công viên Phạm Văn Đồng, Đường Nguyễn Thiện Thuật, Xã Chư Sê, Tỉnh Gia Lai, Việt Nam',
            N'Xã Chư Sê',
            N'Gia Lai',
            108.0730068,
            13.7047957,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng chuyền - Thể dục Trường',
            N'Sân Bóng chuyền - Thể dục Trường, Đường Thôn 16, Khu Kinh Tế Mới, Thôn 16, Xã Bờ Ngoong, Tỉnh Gia Lai, Việt Nam',
            N'Xã Bờ Ngoong',
            N'Gia Lai',
            108.1020481,
            13.8060775,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        );

    INSERT INTO Co_So (ten_co_so, dia_chi, quan_huyen, tinh_thanh, kinh_do, vi_do, loai_san_chinh, da_lien_ket, ma_chu_san, trang_thai)
    VALUES
(
            N'Sân vận động Pleiku',
            N'Sân vận động Pleiku, Quang Trung, Tổ dân phố 1, Phường Pleiku, Pleiku, Tỉnh Gia Lai, 61111, Việt Nam',
            N'Phường Pleiku',
            N'Gia Lai',
            108.0049003,
            13.9791553,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Quy Nhơn',
            N'Sân vận động Quy Nhơn, Hẻm 165 Phan Bội Châu, Tổ dân phố 7, Phường Quy Nhơn, Quy Nhơn, Tỉnh Gia Lai, 55114, Việt Nam',
            N'Phường Quy Nhơn',
            N'Gia Lai',
            109.2285764,
            13.7744235,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động huyện Ia Grai',
            N'Sân vận động huyện Ia Grai, Ia Kha, Xã Ia Grai, Tỉnh Gia Lai, Việt Nam',
            N'Ia Kha',
            N'Gia Lai',
            107.8503832,
            13.9602431,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Thành Công',
            N'Sân bóng Thành Công, 926, Đường Kim Giang, Vực, Phường Thanh Liệt, Hữu Lê, Hà Nội, 12510, Việt Nam',
            N'Phường Thanh Liệt',
            N'Hà Giang',
            105.8087203,
            20.9580421,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'SVĐ tỉnh Hà Giang',
            N'SVĐ tỉnh Hà Giang, Phố Lý Công Uẩn, Phường Hà Giang 2, Hà Giang, Tỉnh Tuyên Quang, 20152, Việt Nam',
            N'Phường Hà Giang 2',
            N'Hà Giang',
            104.9895495,
            22.833461,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Nhà thi đấu TDTT Hà Giang',
            N'Nhà thi đấu TDTT Hà Giang, Đường Xuân Thuỷ, Tổ 4, Lùng Càng, Phường Hà Giang 2, Hà Giang, Tỉnh Tuyên Quang, 20152, Việt Nam',
            N'Phường Hà Giang 2',
            N'Hà Giang',
            104.9764617,
            22.836015,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng',
            N'Sân bóng, Trường Chinh, Tổ dân phố 9, Phường Nam Đông Hà, Tỉnh Quảng Trị, Việt Nam',
            N'Phường Nam Đông Hà',
            N'Hà Nam',
            107.1069747,
            16.806075,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động tỉnh Hà Nam',
            N'Sân vận động tỉnh Hà Nam, Đường Lý Thái Tổ, Phường Phù Vân, Kiện Khê, Tỉnh Ninh Bình, Việt Nam',
            N'Kiện Khê',
            N'Hà Nam',
            105.9055379,
            20.536145,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Hà Tĩnh',
            N'Sân vận động Hà Tĩnh, 26 Tháng 3, Tổ dân phố 18, Phường Thành Sen, Hà Tĩnh, Tỉnh Hà Tĩnh, 45100, Việt Nam',
            N'Phường Thành Sen',
            N'Hà Tĩnh',
            105.9076685,
            18.3334066,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Đô Lương',
            N'Sân bóng Đô Lương, Đại lộ Trần Hưng Đạo, Trần Hưng Đạo, Phường Hải Dương, Thành phố Hải Phòng, 03127, Việt Nam',
            N'Hải Dương',
            N'Hải Dương',
            106.3415784,
            20.9409473,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Tân Phú Hưng',
            N'Sân bóng Tân Phú Hưng, Phố Bạch Thái Bưởi, Phường Tân Hưng, Thành phố Hải Dương, Thành phố Hải Phòng, 03120, Việt Nam',
            N'Phường Tân Hưng',
            N'Hải Dương',
            106.3241344,
            20.9150847,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Tiến Linh',
            N'Sân bóng Tiến Linh, Đường Huyện 19, Cao Xá, Phường Việt Hòa, Thành phố Hải Dương, Thành phố Hải Phòng, 03125, Việt Nam',
            N'Phường Việt Hòa',
            N'Hải Dương',
            106.2615198,
            20.9475448,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Phú An',
            N'Sân bóng Phú An, Đường Huyện 19, An Tĩnh, Phường Việt Hòa, Thành phố Hải Dương, Thành phố Hải Phòng, 03125, Việt Nam',
            N'Phường Việt Hòa',
            N'Hải Dương',
            106.2477417,
            20.9520252,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Thành phố Hải Dương',
            N'Sân vận động Thành phố Hải Dương, Phố Đội Cấn, Quang Trung, Phường Tân Hưng, Phường Hải Dương, Thành phố Hải Phòng, 03127, Việt Nam',
            N'Phường Tân Hưng',
            N'Hải Dương',
            106.3288025,
            20.9375551,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Tiền Tiến',
            N'Sân vận động Tiền Tiến, ĐT.390A, Tiền Tiến, Phường Nam Đồng, Thành phố Hải Dương, Thành phố Hải Phòng, 03121, Việt Nam',
            N'Phường Nam Đồng',
            N'Hải Dương',
            106.3647255,
            20.9181296,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động xã Quyết Thắng',
            N'Sân vận động xã Quyết Thắng, Đường tỉnh 390, Quyết Thắng, Phường Ái Quốc, Thành phố Hải Dương, Thành phố Hải Phòng, 03122, Việt Nam',
            N'Phường Ái Quốc',
            N'Hải Dương',
            106.3845897,
            20.9327643,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động TT Tân Hiệp',
            N'Sân vận động TT Tân Hiệp, Thoại Ngọc Hầu, Ấp Đồng Hưng, Xã Tân Hiệp, Tỉnh An Giang, Việt Nam',
            N'Xã Tân Hiệp',
            N'Hậu Giang',
            105.2784773,
            10.1088327,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Đường sắt đô thị số 1 Hà Nội (Nội Bài - Yên Viên - Ga Hà Nội - Ngọc Hồi - Sân vận động VinFast Trống Đồng)',
            N'Đường sắt đô thị số 1 Hà Nội (Nội Bài - Yên Viên - Ga Hà Nội - Ngọc Hồi - Sân vận động VinFast Trống Đồng), Đê Hữu Sông Cà Lồ, Yên Tân, Xã Thư Lâm, Hà Nội, Thành phố Bắc Ninh, 12330, Việt Nam',
            N'Xã Thư Lâm',
            N'Hậu Giang',
            105.8633381,
            21.1838959,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Đối diện sân bóng An Lư',
            N'Đối diện sân bóng An Lư, Đường 25 tháng 10, Rúp, Phường Hòa Bình, Thành phố Hải Phòng, 04308, Việt Nam',
            N'Phường Hòa Bình',
            N'Hòa Bình',
            106.6974628,
            20.9293765,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng An Lư',
            N'Sân bóng An Lư, Đường 25 tháng 10, Rúp, Phường Hòa Bình, Thành phố Hải Phòng, 04308, Việt Nam',
            N'Phường Hòa Bình',
            N'Hòa Bình',
            106.6975376,
            20.9291114,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Quảng Trường Hòa Bình',
            N'Quảng Trường Hòa Bình, Phạm Hồng Thái, P. Nam Định, Phường Nam Định, Tỉnh Ninh Bình, 42000, Việt Nam',
            N'P. Nam Định',
            N'Hòa Bình',
            106.1740214,
            20.4256684,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'SVĐ tỉnh Hòa Bình',
            N'SVĐ tỉnh Hòa Bình, Đường Điện Biên Phủ, Phương Lâm, Phường Hòa Bình, Tỉnh Phú Thọ, 36107, Việt Nam',
            N'Phường Hòa Bình',
            N'Hòa Bình',
            105.3402734,
            20.8170278,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động huyện Phong Thổ',
            N'Sân vận động huyện Phong Thổ, Đường Chu Văn An, Hòa Bình, Phong Thổ, Xã Phong Thổ, Tỉnh Lai Châu, Việt Nam',
            N'Phong Thổ',
            N'Hòa Bình',
            103.2976607,
            22.542259,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Trảng Bàng',
            N'Sân vận động Trảng Bàng, Quốc lộ 22, Khu phố Tân Lộc, Phường Gia Lộc, Tỉnh Tây Ninh, 89150, Việt Nam',
            N'Phường Gia Lộc',
            N'Hòa Bình',
            106.3453424,
            11.0445584,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'SVĐ xã Hòa Hiệp',
            N'SVĐ xã Hòa Hiệp, Đường tỉnh 999, Phú Hòa, Xã Hòa Hiệp, Thành phố Hồ Chí Minh, 78512, Việt Nam',
            N'Xã Hòa Hiệp',
            N'Hòa Bình',
            107.4976766,
            10.6877982,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Trung tâm Văn hóa Thể thao huyện Châu Đức',
            N'Trung tâm Văn hóa Thể thao huyện Châu Đức, Quốc lộ 56, Đức Trung, Xã Ngãi Giao, Thành phố Hồ Chí Minh, 78606, Việt Nam',
            N'Xã Ngãi Giao',
            N'Hòa Bình',
            107.2377291,
            10.6196487,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Đông Mai',
            N'Sân Bóng Đông Mai, Tỉnh Hưng Yên, Chợ Đông Mai, Thôn Đông Mai, 17607, Việt Nam',
            N'Hưng Yên',
            N'Hưng Yên',
            106.0546417,
            20.9909422,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng công an huyện',
            N'Sân bóng công an huyện, Đường liên tỉnh Hà Nội - Hưng Yên, Tỉnh Hưng Yên, Nhân Vực, Sở Đông, 17660, Việt Nam',
            N'Hưng Yên',
            N'Hưng Yên',
            105.9440979,
            20.9337189,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng làng Thủ Pháp',
            N'Sân Bóng làng Thủ Pháp, Đại lộ Ngọc Trai, Tỉnh Hưng Yên, The Empire Vinhomes Ocean Park 2, Thủ Pháp, Nhân Thục, 17660, Việt Nam',
            N'Hưng Yên',
            N'Hưng Yên',
            105.9934937,
            20.9406526,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Nhà chờ bus Eco (sân bóng Edison)',
            N'Nhà chờ bus Eco (sân bóng Edison), Đại lộ Ecopark, Tỉnh Hưng Yên, Ecopark, Đại Đòng, 17659, Việt Nam',
            N'Hưng Yên',
            N'Hưng Yên',
            105.9397683,
            20.9507347,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Thôn Sở Đông',
            N'Sân bóng đá Thôn Sở Đông, Đường Đỗ Tông, Tỉnh Hưng Yên, Nhân Vực, Ngọc Bộ, 17660, Việt Nam',
            N'Hưng Yên',
            N'Hưng Yên',
            105.9583391,
            20.9309124,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Ngọc trai',
            N'Sân bóng đá Ngọc trai, Ngọc Trai 2, Tỉnh Hưng Yên, The Empire Vinhomes Ocean Park 2, Nhân Vực, Nhân Thục, 17660, Việt Nam',
            N'Hưng Yên',
            N'Hưng Yên',
            105.989495,
            20.9436602,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Đối diện sân bóng Edison',
            N'Đối diện sân bóng Edison, Đại lộ Ecopark, Tỉnh Hưng Yên, Ecopark, Đại Đòng, 17659, Việt Nam',
            N'Hưng Yên',
            N'Hưng Yên',
            105.939606,
            20.9508041,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Hiến Nam',
            N'Sân bóng Hiến Nam, Phố Nguyễn Bỉnh Khiêm, Tỉnh Hưng Yên, Hiến Nam, Liên Phương, 17123, Việt Nam',
            N'Hiến Nam',
            N'Hưng Yên',
            106.0599347,
            20.6629587,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Chùa Nôm',
            N'Sân Bóng Chùa Nôm, ĐH.15, Tỉnh Hưng Yên, Chợ Bãi Sim, Thôn Đông Xá, Đại Đồng, 17609, Việt Nam',
            N'Đại Đồng',
            N'Hưng Yên',
            106.0813496,
            20.9901845,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Sầm Khúc',
            N'Sân Bóng Sầm Khúc, ĐH.16, Tỉnh Hưng Yên, Thôn Đồng Chung, Đại Đồng, Thành phố Bắc Ninh, 17609, Việt Nam',
            N'Đại Đồng',
            N'Hưng Yên',
            106.1059249,
            20.9932351,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Thi Sách',
            N'Sân bóng đá Thi Sách, Chí Linh, Phước Hòa, Phường Nha Trang, Nha Trang, Khánh Hòa, 57124, Việt Nam',
            N'Phước Hòa',
            N'Khánh Hòa',
            109.1832791,
            12.2408936,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Đá Mini Mỹ Gia 3',
            N'Sân Bóng Đá Mini Mỹ Gia 3, Bùi Ngọc Dương, TDP Vĩnh Xuân, Phường Nam Nha Trang, Nha Trang, Khánh Hòa, 57124, Việt Nam',
            N'Phường Nam Nha Trang',
            N'Khánh Hòa',
            109.1699171,
            12.2371414,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Mini Mỹ Gia 2',
            N'Sân bóng Mini Mỹ Gia 2, Đường Số 24, TDP Vĩnh Xuân, Phường Nam Nha Trang, Nha Trang, Khánh Hòa, 57124, Việt Nam',
            N'Phường Nam Nha Trang',
            N'Khánh Hòa',
            109.1681616,
            12.236151,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng chuyền Yến Sào',
            N'Sân bóng chuyền Yến Sào, Trần Phú, Phường Nha Trang, Nha Trang, Khánh Hòa, 57100, Việt Nam',
            N'Phường Nha Trang',
            N'Khánh Hòa',
            109.1983044,
            12.2578816,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Lộc Phát',
            N'Sân bóng Lộc Phát, Phạm Văn Đồng, Cam Linh, Cam Ranh, Phường Cam Ranh, Khánh Hòa, Việt Nam',
            N'Cam Linh',
            N'Khánh Hòa',
            109.159056,
            11.9243531,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Đá Hoàn Mỹ',
            N'Sân Bóng Đá Hoàn Mỹ, Phạm Ngũ Lão, Phường Bảo An, Phan Rang – Tháp Chàm, Khánh Hòa, Việt Nam',
            N'Phường Bảo An',
            N'Khánh Hòa',
            108.9687375,
            11.5820683,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá mini Ninh Hiệp',
            N'Sân bóng đá mini Ninh Hiệp, Võ Văn Ký, Phường Ninh Hòa, Ninh Hòa, Khánh Hòa, 57000, Việt Nam',
            N'Ninh Hòa',
            N'Khánh Hòa',
            109.1240061,
            12.4911859,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Mini 14/8',
            N'Sân bóng Mini 14/8, Nguyễn Trãi, Xã Vạn Ninh, Vạn Giã, Khánh Hòa, Việt Nam',
            N'Vạn Giã',
            N'Khánh Hòa',
            109.2223383,
            12.6904712,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Diên Khánh',
            N'Sân bóng đá Diên Khánh, Đường Chu Văn An, Xã Diên Khánh, Khánh Hòa, Việt Nam',
            N'Xã Diên Khánh',
            N'Khánh Hòa',
            109.1033915,
            12.2552226,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Mini Hai Nhân Diên Sơn',
            N'Sân bóng Mini Hai Nhân Diên Sơn, Đường Trụ Sở Cũ 1, Xã Diên Điền, Nha Trang, Khánh Hòa, Việt Nam',
            N'Xã Diên Điền',
            N'Khánh Hòa',
            109.0965536,
            12.2679216,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Nam Anh',
            N'Sân bóng Nam Anh, Ngô Thời Nhiệm, Kiên Lương, Xã Kiên Lương, Tỉnh An Giang, 91606, Việt Nam',
            N'Kiên Lương',
            N'Kiên Giang',
            104.646086,
            10.2838242,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Tỉnh Kon Tum',
            N'Sân vận động Tỉnh Kon Tum, Trường Chinh, Tổ dân phố 17, Phường Kon Tum, Kon Tum, Tỉnh Quảng Ngãi, Việt Nam',
            N'Phường Kon Tum',
            N'Kon Tum',
            108.0163971,
            14.3639932,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Cầu Lông Nhà Văn Hóa Lao Động Kon Tum',
            N'Sân Cầu Lông Nhà Văn Hóa Lao Động Kon Tum, 309, Nơ Trang Long, Tổ dân phố 19, Phường Kon Tum, Kon Tum, Tỉnh Quảng Ngãi, 60000, Việt Nam',
            N'Phường Kon Tum',
            N'Kon Tum',
            108.0084353,
            14.3723843,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Thành phố Lai Châu',
            N'Sân vận động Thành phố Lai Châu, Phố Chiêu Tấn, Quyết Tiến, Làng Giảng, Phường Đoàn Kết, Tỉnh Lai Châu, Việt Nam',
            N'Phường Đoàn Kết',
            N'Lai Châu',
            103.4539191,
            22.398964,
            N'Bóng Đá',
            0,
            NULL,
            1
        );

    INSERT INTO Co_So (ten_co_so, dia_chi, quan_huyen, tinh_thanh, kinh_do, vi_do, loai_san_chinh, da_lien_ket, ma_chu_san, trang_thai)
    VALUES
(
            N'Sân vận động trung tâm huyện Tam Đường',
            N'Sân vận động trung tâm huyện Tam Đường, Đường Võ Nguyên Giáp, Mường Mới, Tam Đường, Xã Bình Lư, Tỉnh Lai Châu, Việt Nam',
            N'Tam Đường',
            N'Lai Châu',
            103.6153881,
            22.324225,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động huyện Mường Tè',
            N'Sân vận động huyện Mường Tè, Đường Chu Văn An, Nà Áng, Mường Tè, Xã Bum Tở, Tỉnh Lai Châu, Việt Nam',
            N'Mường Tè',
            N'Lai Châu',
            102.8073039,
            22.3844307,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'khu vui chơi , sân bóng đá Xuân An',
            N'khu vui chơi , sân bóng đá Xuân An, 15C, Nhà Chung, Ấp Xuân An, Phường Xuân Hương - Đà Lạt, Đà Lạt, Tỉnh Lâm Đồng, 02633, Việt Nam',
            N'Phường Xuân Hương - Đà Lạt',
            N'Lâm Đồng',
            108.4370342,
            11.9341982,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Trường trung học phổ thông Trường Chinh - Hòa Ninh',
            N'Sân bóng đá Trường trung học phổ thông Trường Chinh - Hòa Ninh, Trường THPT Trường Chinh - Hòa Ninh, Thôn 14, Xã Hòa Ninh, Tỉnh Lâm Đồng, Việt Nam',
            N'Xã Hòa Ninh',
            N'Lâm Đồng',
            107.918285,
            11.4862284,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá mini - Trường Trung học cơ sở Nguyễn Du',
            N'Sân bóng đá mini - Trường Trung học cơ sở Nguyễn Du, Ngô Tất Tố, Thôn 18 Lộc Thắng, Lộc Thắng, Xã Bảo Lâm 1, Tỉnh Lâm Đồng, Việt Nam',
            N'Lộc Thắng',
            N'Lâm Đồng',
            107.8176818,
            11.6374934,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Tuấn Đức',
            N'Sân bóng Tuấn Đức, 26, Nguyễn Trãi, Phường La Gi, La Gi, Tỉnh Lâm Đồng, 77650, Việt Nam',
            N'Phường La Gi',
            N'Lâm Đồng',
            107.77586,
            10.6699019,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Đường chạy Sân vận động',
            N'Đường chạy Sân vận động, Văn Quan, Xã Văn Quan, Tỉnh Lạng Sơn, Việt Nam',
            N'Văn Quan',
            N'Lạng Sơn',
            106.5405384,
            21.8630439,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động trung tâm xã Văn Quan',
            N'Sân vận động trung tâm xã Văn Quan, Đường Lê Quý Đôn, Văn Quan, Xã Văn Quan, Tỉnh Lạng Sơn, Việt Nam',
            N'Văn Quan',
            N'Lạng Sơn',
            106.5405567,
            21.8630818,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Đường xóm Sân Vận Động',
            N'Đường xóm Sân Vận Động, Phường Yên Bái, Tỉnh Lào Cai, Việt Nam',
            N'Lào Cai',
            N'Lào Cai',
            104.9077968,
            21.7303338,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Thanh Niên',
            N'Sân vận động Thanh Niên, Đường xóm Sân Vận Động, Phường Yên Bái, Tỉnh Lào Cai, 321800, Việt Nam',
            N'Lào Cai',
            N'Lào Cai',
            104.9080142,
            21.7280161,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Vận Động Tỉnh Yên Bái',
            N'Sân Vận Động Tỉnh Yên Bái, Đường Trần Hưng Đạo, Phường Yên Bái, Tỉnh Lào Cai, Việt Nam',
            N'Lào Cai',
            N'Lào Cai',
            104.876126,
            21.6984854,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Cam Đường',
            N'Sân vận động Cam Đường, Phố Hoàng Sào, Pom Hán, Phường Cam Đường, Thành phố Lào Cai, Tỉnh Lào Cai, Việt Nam',
            N'Phường Cam Đường',
            N'Lào Cai',
            104.0187758,
            22.4209901,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Nghĩa Lộ',
            N'Sân vận động Nghĩa Lộ, Đường Hoa Ban, Bản Noọng, Bản Đêu, Phường Nghĩa Lộ, Tỉnh Lào Cai, 02163, Việt Nam',
            N'Lào Cai',
            N'Lào Cai',
            104.4981658,
            21.5934122,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Si Ma Cai',
            N'Sân vận động Si Ma Cai, Phố Cũ, Si Ma Cai, Xã Si Ma Cai, Tỉnh Lào Cai, Việt Nam',
            N'Si Ma Cai',
            N'Lào Cai',
            104.2730658,
            22.68927,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động huyện Mường Khương',
            N'Sân vận động huyện Mường Khương, Đường Giải Phóng 11-11, Tung Chung Phố, Mường Khương, Xã Mường Khương, Tỉnh Lào Cai, Việt Nam',
            N'Mường Khương',
            N'Lào Cai',
            104.1250591,
            22.7610319,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Văn Chấn',
            N'Sân vận động Văn Chấn, Quốc lộ 32, Văn Chấn, Xã Văn Chấn, Tỉnh Lào Cai, Việt Nam',
            N'Văn Chấn',
            N'Lào Cai',
            104.5807377,
            21.566143,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động huyện Trấn Yên',
            N'Sân vận động huyện Trấn Yên, Đường tỉnh 163, Phường Nam Cường, Cổ Phúc, Xã Trấn Yên, Tỉnh Lào Cai, Việt Nam',
            N'Cổ Phúc',
            N'Lào Cai',
            104.8283948,
            21.7568787,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Mù Cang Chải',
            N'Sân vận động Mù Cang Chải, Quốc lộ 32, Xã Mù Cang Chải, Tỉnh Lào Cai, Việt Nam',
            N'Xã Mù Cang Chải',
            N'Lào Cai',
            104.0881327,
            21.8495907,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Ngãi Cầu',
            N'Sân bóng Ngãi Cầu, Đường Chùa Tổng, Xã An Khánh, Hà Nội, 12008, Việt Nam',
            N'Xã An Khánh',
            N'Long An',
            105.72326,
            20.9903748,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Yên Lũng',
            N'Sân bóng Yên Lũng, Đường Tây Vân Lũng, Yên Lũng, Xã An Khánh, Hà Nội, 12008, Việt Nam',
            N'Xã An Khánh',
            N'Long An',
            105.714068,
            21.0056365,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Thôn An Thọ',
            N'Sân bóng đá Thôn An Thọ, Đông An Thọ, Khu đô thị Nam An Khánh, Xã An Khánh, Hà Nội, 12008, Việt Nam',
            N'Xã An Khánh',
            N'Long An',
            105.7259115,
            21.0054887,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'S1 Sân Bóng Dá 1',
            N'S1 Sân Bóng Dá 1, Ngõ 5 đường D, An Đào, Xã Gia Lâm, Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Long An',
            105.9437707,
            20.9965808,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Cự Đà',
            N'Sân bóng đá Cự Đà, Ngách 341/6 Đường Ỷ Lan, Thôn Cự Đà, Đặng Xá, Xã Thuận An, Hà Nội, 12429, Việt Nam',
            N'Xã Thuận An',
            N'Long An',
            105.9576849,
            21.0274284,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Pavilion Sân Bóng Rổ 1',
            N'Pavilion Sân Bóng Rổ 1, Đường Lý Thánh Tông, An Đào, Xã Gia Lâm, Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Long An',
            105.9453454,
            21.0032413,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'S1 Sân Bóng Chuyền Hơi 4',
            N'S1 Sân Bóng Chuyền Hơi 4, Ngõ 5 đường D, An Đào, Xã Gia Lâm, Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Long An',
            105.9437688,
            20.9969471,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Yên Viên',
            N'Sân bóng Yên Viên, Đường Đặng Công Chất, Thiên Đức, Thôn Thượng, Xã Phù Đổng, Hà Nội, 12413, Việt Nam',
            N'Xã Phù Đổng',
            N'Long An',
            105.9229591,
            21.0894218,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Thiên Trường',
            N'Sân vận động Thiên Trường, Đặng Xuân Thiều, P. Nam Định, Phường Nam Định, Tỉnh Ninh Bình, 42000, Việt Nam',
            N'P. Nam Định',
            N'Nam Định',
            106.1799923,
            20.4362614,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Dệt Nam Định',
            N'Sân vận động Dệt Nam Định, Trần Đăng Ninh, P. Nam Định, Phường Nam Định, Tỉnh Ninh Bình, 42000, Việt Nam',
            N'P. Nam Định',
            N'Nam Định',
            106.1682245,
            20.4243432,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Đá Ngọc Hòa',
            N'Sân Bóng Đá Ngọc Hòa, Đường Hoà Sơn, Ngọc Hòa, Phường Chương Mỹ, Hà Nội, 13400, Việt Nam',
            N'Phường Chương Mỹ',
            N'Nam Định',
            105.6940891,
            20.9204363,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Yên Hòa',
            N'Sân bóng Yên Hòa, Phố Dương Đình Nghệ, Hạ Yên Quyết, Phường Yên Hòa, Hà Nội, 11312, Việt Nam',
            N'Phường Yên Hòa',
            N'Nghệ An',
            105.7914137,
            21.0233223,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Vinh',
            N'Sân vận động Vinh, Đường Trần Xuân, Phường Thành Vinh, Tỉnh Nghệ An, Việt Nam',
            N'Nghệ An',
            N'Nghệ An',
            105.6692763,
            18.6691074,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'SÂN VẬN ĐỘNG XÓM TRUNG CẦN',
            N'SÂN VẬN ĐỘNG XÓM TRUNG CẦN, Xã Thiên Nhẫn, Tỉnh Nghệ An, Việt Nam',
            N'Xã Thiên Nhẫn',
            N'Nghệ An',
            105.5784058,
            18.6039724,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng phố đi bộ',
            N'Sân bóng phố đi bộ, Đường Tràng An, Đông Thành, P. Hoa Lư, Phường Hoa Lư, Tỉnh Ninh Bình, 08000, Việt Nam',
            N'P. Hoa Lư',
            N'Ninh Bình',
            105.9708127,
            20.2655803,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Ninh Bình',
            N'Sân vận động Ninh Bình, Đường Phúc Am, Vân Giang, P. Hoa Lư, Phường Hoa Lư, Tỉnh Ninh Bình, 08000, Việt Nam',
            N'P. Hoa Lư',
            N'Ninh Bình',
            105.9690996,
            20.2580555,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Chi Hồ - Tân Chi',
            N'Sân bóng Chi Hồ - Tân Chi, Quốc lộ 38, Chi Trung, Xã Tân Chi, Thuận Thành, Thành phố Bắc Ninh, 16400, Việt Nam',
            N'Xã Tân Chi',
            N'Ninh Thuận',
            106.0880774,
            21.0796979,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Đá Hoàn Mỹ',
            N'Sân Bóng Đá Hoàn Mỹ, Nguyễn Trung Trực, Phường Bảo An, Phan Rang – Tháp Chàm, Khánh Hòa, Việt Nam',
            N'Phường Bảo An',
            N'Ninh Thuận',
            108.9687375,
            11.5820683,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Văn Phú',
            N'Sân bóng Văn Phú, Quốc lộ 21 - Đường Hồ Chí Minh, Xã Xuân Mai, Hà Nội, Xã Lương Sơn, Tỉnh Phú Thọ, Việt Nam',
            N'Xã Xuân Mai',
            N'Phú Thọ',
            105.6301975,
            20.8490183,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng 29/12',
            N'Sân bóng 29/12, Phố Lê Xoay, Phường Vĩnh Phúc, Vĩnh Yên, Tỉnh Phú Thọ, Việt Nam',
            N'Phường Vĩnh Phúc',
            N'Phú Thọ',
            105.5957112,
            21.308848,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động phường Phú Thọ',
            N'Sân vận động phường Phú Thọ, Đường Sa Đéc, Phường Phú Thọ, Phú Thọ, Tỉnh Phú Thọ, Việt Nam',
            N'Phường Phú Thọ',
            N'Phú Thọ',
            105.2169494,
            21.4023214,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Vận Động Xã Văn Miếu',
            N'Sân Vận Động Xã Văn Miếu, dẹ 1, Xã Văn Miếu, Tỉnh Phú Thọ, Việt Nam',
            N'Xã Văn Miếu',
            N'Phú Thọ',
            105.1135418,
            21.113939,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá',
            N'Sân bóng đá, Đường Liên Hà, Xã Thư Lâm, Hà Nội, 12330, Việt Nam',
            N'Xã Thư Lâm',
            N'Phú Thọ',
            105.8926327,
            21.1530763,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng thôn Yên Phú',
            N'Sân bóng thôn Yên Phú, Đường Cửa Đình, Xóm 3, Xã Thường Tín, Hà Nội, 13606, Việt Nam',
            N'Xã Thường Tín',
            N'Phú Yên',
            105.8513262,
            20.863253,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Lã Côi',
            N'Sân bóng Lã Côi, Ngõ 41 Đường Đặng Phúc Thông, Yên Viên, Thôn Yên Viên, Xã Phù Đổng, Hà Nội, 12413, Việt Nam',
            N'Xã Phù Đổng',
            N'Phú Yên',
            105.9177321,
            21.096272,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Trần Hưng Đạo',
            N'Sân Bóng Trần Hưng Đạo, Quốc lộ 10, Xã Phụ Dực, 06649, Việt Nam',
            N'Xã Phụ Dực',
            N'Phú Yên',
            106.4075499,
            20.6365098,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Đường sắt đô thị số 1 Hà Nội (Nội Bài - Yên Viên - Ga Hà Nội - Ngọc Hồi - Sân vận động VinFast Trống Đồng)',
            N'Đường sắt đô thị số 1 Hà Nội (Nội Bài - Yên Viên - Ga Hà Nội - Ngọc Hồi - Sân vận động VinFast Trống Đồng), Ngõ 78 Đường Yên Thường, Xã Phù Đổng, Hà Nội, 12413, Việt Nam',
            N'Xã Phù Đổng',
            N'Phú Yên',
            105.9233109,
            21.1012019,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Trần Phú',
            N'Sân bóng đá Trần Phú, Nguyễn Bình Khiêm, Tổ dân phố 12, Phường Nghĩa Lộ, Quảng Ngãi, Tỉnh Quảng Ngãi, Việt Nam',
            N'Phường Nghĩa Lộ',
            N'Quảng Bình',
            108.7848901,
            15.1252544,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Đại Hào',
            N'Sân bóng Đại Hào, Đường tỉnh 578B, Xã Triệu Bình, Tỉnh Quảng Trị, Việt Nam',
            N'Xã Triệu Bình',
            N'Quảng Bình',
            107.1826044,
            16.8140463,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá số 1',
            N'Sân bóng đá số 1, Nguyễn Hữu Dật, Tổ dân phố 9 Bắc Lý, P. Đồng Hới, Đồng Hới, Phường Đồng Hới, Tỉnh Quảng Trị, Việt Nam',
            N'Phường Đồng Hới',
            N'Quảng Bình',
            106.5976122,
            17.4707748,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá số 2',
            N'Sân bóng đá số 2, Ngõ 1  Vũ Trọng Phụng, P. Đồng Hới, Đồng Hới, Phường Đồng Hới, Tỉnh Quảng Trị, Việt Nam',
            N'Phường Đồng Hới',
            N'Quảng Bình',
            106.5977941,
            17.4708419,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá số 3',
            N'Sân bóng đá số 3, Ngõ 1  Vũ Trọng Phụng, P. Đồng Hới, Đồng Hới, Phường Đồng Hới, Tỉnh Quảng Trị, Việt Nam',
            N'Phường Đồng Hới',
            N'Quảng Bình',
            106.5979985,
            17.4708596,
            N'Bóng Đá',
            0,
            NULL,
            1
        );

    INSERT INTO Co_So (ten_co_so, dia_chi, quan_huyen, tinh_thanh, kinh_do, vi_do, loai_san_chinh, da_lien_ket, ma_chu_san, trang_thai)
    VALUES
(
            N'Sân vận động xã Tịnh Hoà',
            N'Sân vận động xã Tịnh Hoà, Đường Hoàng Văn Thái, Thôn Mỹ Lại, Bình Châu, Xã Đông Sơn, Tỉnh Quảng Ngãi, Việt Nam',
            N'Xã Đông Sơn',
            N'Quảng Ngãi',
            108.8859503,
            15.2083759,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Nghĩa Lâm',
            N'Sân vận động Nghĩa Lâm, Đường Quảng Ngãi – Thạch Nham, Thạch Nham, Xã Trà Giang, Tỉnh Quảng Ngãi, Việt Nam',
            N'Xã Trà Giang',
            N'Quảng Ngãi',
            108.6298838,
            15.1538517,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Xã Sa Thầy',
            N'Sân vận động Xã Sa Thầy, Lê Duẩn, Thôn 1, Sa Sơn, Xã Sa Thầy, Tỉnh Quảng Ngãi, Việt Nam',
            N'Xã Sa Thầy',
            N'Quảng Ngãi',
            107.7880028,
            14.4101454,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động xã Hành Thuận',
            N'Sân vận động xã Hành Thuận, Đường Quảng Ngãi - Ba Động, Nghĩa Hành, Xã Nghĩa Hành, Tỉnh Quảng Ngãi, Việt Nam',
            N'Nghĩa Hành',
            N'Quảng Ngãi',
            108.7788017,
            15.079742,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động xã Đăk Trăm',
            N'Sân vận động xã Đăk Trăm, Quốc lộ 40B, Đăk Trăm, Xã Kon Đào, Tỉnh Quảng Ngãi, Việt Nam',
            N'Xã Kon Đào',
            N'Quảng Ngãi',
            107.8650333,
            14.7717624,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động xã Đăk Rơ Nga',
            N'Sân vận động xã Đăk Rơ Nga, Quốc lộ 14 - Đường Hồ Chí Minh, Thôn 5, Bờ Y, Xã Bờ Y, Tỉnh Quảng Ngãi, Việt Nam',
            N'Bờ Y',
            N'Quảng Ngãi',
            107.7531006,
            14.7330174,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá Cao Sơn',
            N'Sân bóng đá Cao Sơn, Phố Cao Sơn, Cẩm Sơn, Phường Cửa Ông, Thành phố Quảng Ninh, 01250, Việt Nam',
            N'Phường Cửa Ông',
            N'Quảng Ninh',
            107.3148762,
            21.0003758,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Trưng Vương',
            N'Sân bóng Trưng Vương, Phố Sông Uông, Phường Vàng Danh, Thành phố Quảng Ninh, 02306, Việt Nam',
            N'Phường Vàng Danh',
            N'Quảng Ninh',
            106.7878586,
            21.0355028,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Cẩm Phả',
            N'Sân vận động Cẩm Phả, Phố Võ Huy Tâm, Cẩm Thành, Phường Cẩm Phả, Thành phố Quảng Ninh, 01250, Việt Nam',
            N'Quảng Ninh',
            N'Quảng Ninh',
            107.275834,
            21.0066598,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Phường Móng Cái 3',
            N'Sân vận động Phường Móng Cái 3, Đường Đoan Tĩnh, Phường Móng Cái 3, Móng Cái, Thành phố Quảng Ninh, 02033, Việt Nam',
            N'Phường Móng Cái 3',
            N'Quảng Ninh',
            107.9299462,
            21.5312998,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Hà Lầm',
            N'Sân vận động Hà Lầm, Tân Lập, Hà Trung, Phường Hà Lầm, Thành phố Quảng Ninh, 01100, Việt Nam',
            N'Phường Hà Lầm',
            N'Quảng Ninh',
            107.1106612,
            20.9659538,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Uông Bí',
            N'Sân vận động Uông Bí, Phố Trần Quang Diệu, Quang Trung, Thanh Sơn, Phường Uông Bí, Thành phố Quảng Ninh, 02306, Việt Nam',
            N'Thanh Sơn',
            N'Quảng Ninh',
            106.7710221,
            21.0371163,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động thị xã Quảng Yên',
            N'Sân vận động thị xã Quảng Yên, Phố Đầm Bo, Yên Giang, Phường Quảng Yên, Quảng Yên, Thành phố Quảng Ninh, Việt Nam',
            N'Yên Giang',
            N'Quảng Ninh',
            106.7944862,
            20.9368541,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Cộn',
            N'Sân vận động Cộn, Đường Lý Thái Tổ, Phường Đồng Sơn, Tỉnh Quảng Trị, Việt Nam',
            N'Phường Đồng Sơn',
            N'Quảng Trị',
            106.5795353,
            17.4468091,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động - Trường Đại học Quảng Bình',
            N'Sân vận động - Trường Đại học Quảng Bình, Đường Nguyễn Văn Linh, Tổ dân phố 9 Bắc Lý, Phường Đồng Thuận, Đồng Hới, Phường Đồng Hới, Tỉnh Quảng Trị, Việt Nam',
            N'Phường Đồng Hới',
            N'Quảng Trị',
            106.6074172,
            17.4806432,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động huyện Hướng Hóa',
            N'Sân vận động huyện Hướng Hóa, Hùng Vương, Xã Khe Sanh, Tân Hợp, Tỉnh Quảng Trị, Việt Nam',
            N'Xã Khe Sanh',
            N'Quảng Trị',
            106.7372573,
            16.6230874,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Phù Lưu',
            N'Sân bóng Phù Lưu, Phố Phù Lưu, Hoàng Quốc Việt, Phường Từ Sơn, Từ Sơn, Thành phố Bắc Ninh, 16300, Việt Nam',
            N'Phường Từ Sơn',
            N'Sơn La',
            105.9605136,
            21.1127703,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Nam Hồng',
            N'Sân bóng Nam Hồng, Phố Đồng Kỵ 1, Thanh Nhàn, Phường Đồng Nguyên, Từ Sơn, Thành phố Bắc Ninh, 16300, Việt Nam',
            N'Phường Đồng Nguyên',
            N'Sơn La',
            105.9513139,
            21.1346913,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá',
            N'Sân bóng đá, Đường Nguyễn Quán Quang, Xóm Bé, Lễ Xuyên, Phường Đồng Nguyên, Từ Sơn, Thành phố Bắc Ninh, 16300, Việt Nam',
            N'Phường Đồng Nguyên',
            N'Sơn La',
            105.9748126,
            21.1308085,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng khu phố Tiêu Sơn',
            N'Sân bóng khu phố Tiêu Sơn, Phố Nghiêm Xá, Tiêu Sơn, Phường Tam Sơn, Từ Sơn, Thành phố Bắc Ninh, 16000, Việt Nam',
            N'Phường Tam Sơn',
            N'Sơn La',
            105.9948241,
            21.1339498,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Đoàn Kết',
            N'Sân bóng Đoàn Kết, Đường Phúc Sơn, Suối Hoa, Phường Vũ Ninh, Kinh Bắc, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Vũ Ninh',
            N'Sơn La',
            106.0719705,
            21.1983358,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Saigontel',
            N'Sân bóng Saigontel, Đường N2-4, Khu công nghiệp Đại Đồng - Hoàn Sơn, Đại Vi, Thôn Đoài, Xã Đại Đồng, Thành phố Bắc Ninh, 16400, Việt Nam',
            N'Sơn La',
            N'Sơn La',
            106.0063673,
            21.0968431,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Quan Độ',
            N'Sân bóng Quan Độ, Ngõ Cầu Sữa, Quan Độ, Xã Văn Môn, Yên Phong, Thành phố Bắc Ninh, 12330, Việt Nam',
            N'Xã Văn Môn',
            N'Sơn La',
            105.9241684,
            21.1684629,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Long An',
            N'Sân vận động Long An, Bùi Chí Nhuận, Tân An, Phường Long An, Tỉnh Tây Ninh, Việt Nam',
            N'Phường Long An',
            N'Tây Ninh',
            106.4081803,
            10.5362405,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'SVĐ Tây Ninh',
            N'SVĐ Tây Ninh, Nam Kỳ Khởi Nghĩa, Khu phố 5, Thành phố Tây Ninh, Phường Tân Ninh, Tỉnh Tây Ninh, 84060, Việt Nam',
            N'Phường Tân Ninh',
            N'Tây Ninh',
            106.1045298,
            11.3232359,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Kiến Tường',
            N'Sân vận động Kiến Tường, Thiên Hộ Dương, Phường Kiến Tường, Tỉnh Tây Ninh, Việt Nam',
            N'Tây Ninh',
            N'Tây Ninh',
            105.9397001,
            10.7739845,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Hoa Tươi Sân Vận Động',
            N'Hoa Tươi Sân Vận Động, Trương Định, Tân An, Phường Long An, Tỉnh Tây Ninh, Việt Nam',
            N'Phường Long An',
            N'Tây Ninh',
            106.4097754,
            10.5363162,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Dương Minh Châu',
            N'Sân vận động Dương Minh Châu, Dương Minh Châu, Ấp Suối Đá, Xã Dương Minh Châu, Tỉnh Tây Ninh, Việt Nam',
            N'Xã Dương Minh Châu',
            N'Tây Ninh',
            106.2297934,
            11.3799749,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động xã Tân Hưng',
            N'Sân vận động xã Tân Hưng, Đường tỉnh 785, Tân Đông, Xã Tân Phú, Tỉnh Tây Ninh, Việt Nam',
            N'Xã Tân Phú',
            N'Tây Ninh',
            106.1741204,
            11.4708435,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Hòa Thành',
            N'Sân vận động Hòa Thành, Đường số 12, Phường Thanh Điền, Tỉnh Tây Ninh, 84060, Việt Nam',
            N'Phường Thanh Điền',
            N'Tây Ninh',
            106.1253222,
            11.2925748,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng Hoàng Huy LK',
            N'Sân bóng Hoàng Huy LK, Lý Thái Tổ, Khu phố Phú Bình, Phường Long Khánh, Long Khánh, Thành phố Đồng Nai, Việt Nam',
            N'Phường Long Khánh',
            N'Thái Bình',
            107.2404486,
            10.9215228,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá đội 12',
            N'Sân bóng đá đội 12, Dương Tươi, Tỉnh Hưng Yên, Thủ Pháp, Nhân Thục, 17660, Việt Nam',
            N'Thái Bình',
            N'Thái Bình',
            105.9961928,
            20.9439315,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng thị trấn Chùa Hang',
            N'Sân bóng thị trấn Chùa Hang, Đường Thanh Niên, Chùa Hang, Phường Linh Sơn, Hóa Thượng, Thái Nguyên, Tỉnh Thái Nguyên, Việt Nam',
            N'Hóa Thượng',
            N'Thái Nguyên',
            105.8402393,
            21.6264691,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Thái Nguyên',
            N'Sân vận động Thái Nguyên, Đường Phúc Trìu, Phường Quyết Thắng, Phúc Trìu, Xã Đại Phúc, Tỉnh Thái Nguyên, Việt Nam',
            N'Xã Đại Phúc',
            N'Thái Nguyên',
            105.7785053,
            21.5557731,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'sân bóng lương nội',
            N'sân bóng lương nội, Xã Quý Lương, Tỉnh Thanh Hóa, Việt Nam',
            N'Xã Quý Lương',
            N'Thanh Hóa',
            105.3743573,
            20.3576272,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Thanh Hóa',
            N'Sân vận động Thanh Hóa, Lê Quý Đôn, Ba Đình, Phường Hạc Thành, Tỉnh Thanh Hóa, 45000, Việt Nam',
            N'Ba Đình',
            N'Thanh Hóa',
            105.7727072,
            19.7992185,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Tự Do',
            N'Sân vận động Tự Do, Kiệt 64 Nguyễn Công Trứ, Tổ dân phố 1, Phường Thuận Hoá, Hương Thuỷ, Thành phố Huế, 49118, Việt Nam',
            N'Phường Thuận Hoá',
            N'Huế',
            107.5975942,
            16.4672748,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Vận Động Thuỷ Biều',
            N'Sân Vận Động Thuỷ Biều, Ngô Hà, Thủy Biều, Tổ dân phố 20, Phường Thủy Xuân, Hương Thuỷ, Thành phố Huế, 54000, Việt Nam',
            N'Phường Thủy Xuân',
            N'Huế',
            107.544302,
            16.4439202,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Vận Động Trà Cú',
            N'Sân Vận Động Trà Cú, 2 Tháng 9, Trà Cú, Xã Trà Cú, Tỉnh Vĩnh Long, Việt Nam',
            N'Trà Cú',
            N'Trà Vinh',
            106.2629272,
            9.6927779,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'sân vận động xã Kháng Nhật',
            N'sân vận động xã Kháng Nhật, Đường tỉnh 185, Hop Hoa, Xã Tân Thanh, Tỉnh Tuyên Quang, Việt Nam',
            N'Xã Tân Thanh',
            N'Tuyên Quang',
            105.4278007,
            21.6687769,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'sân vận động xã Tân Thanh (điểm tại xã kháng nhật cũ)',
            N'sân vận động xã Tân Thanh (điểm tại xã kháng nhật cũ), Đường tỉnh 185, Hop Hoa, Xã Tân Thanh, Tỉnh Tuyên Quang, Việt Nam',
            N'Xã Tân Thanh',
            N'Tuyên Quang',
            105.4277497,
            21.6688624,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Yên Trung',
            N'Sân vận động Yên Trung, Đường Lý Tự Trọng, Yên Bình, Xã Quang Bình, Tỉnh Tuyên Quang, Việt Nam',
            N'Yên Bình',
            N'Tuyên Quang',
            104.5887089,
            22.4051125,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng chuyền',
            N'Sân bóng chuyền, Phường Hòa Thuận, Tỉnh Vĩnh Long, Việt Nam',
            N'Phường Hòa Thuận',
            N'Vĩnh Long',
            106.3485324,
            9.9203301,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng đá mini Vương Nam Hưng',
            N'Sân bóng đá mini Vương Nam Hưng, Nguyễn Văn Thảnh, Khóm 2, Bình Minh, Phường Cái Vồn, Tỉnh Vĩnh Long, 94111, Việt Nam',
            N'Phường Cái Vồn',
            N'Vĩnh Long',
            105.8086273,
            10.0662903,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng ấp 5',
            N'Sân bóng ấp 5, Cầu Đình, Xã Hưng Nhượng, Tỉnh Vĩnh Long, Việt Nam',
            N'Xã Hưng Nhượng',
            N'Vĩnh Long',
            106.4868416,
            10.0875303,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động tỉnh Vĩnh Long',
            N'Sân vận động tỉnh Vĩnh Long, Đường Nguyễn Huệ, Phường Long Châu, Vĩnh Long, Tỉnh Vĩnh Long, 85067, Việt Nam',
            N'Vĩnh Long',
            N'Vĩnh Long',
            105.9613648,
            10.246409,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Thị xã Bình Minh',
            N'Sân vận động Thị xã Bình Minh, Phan Văn Năm, Khóm 2, Bình Minh, Phường Cái Vồn, Tỉnh Vĩnh Long, 94111, Việt Nam',
            N'Phường Cái Vồn',
            N'Vĩnh Long',
            105.8084758,
            10.0658131,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động Mỹ Thạnh',
            N'Sân vận động Mỹ Thạnh, Đường tỉnh 885, Xã Lương Phú, Tỉnh Vĩnh Long, 86200, Việt Nam',
            N'Xã Lương Phú',
            N'Vĩnh Long',
            106.4323295,
            10.2238539,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân Vận Động Long Hòa',
            N'Sân Vận Động Long Hòa, Đường Sân Banh, Xã Châu Hưng, Tỉnh Vĩnh Long, Việt Nam',
            N'Xã Châu Hưng',
            N'Vĩnh Long',
            106.4573826,
            10.2672798,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Sân vận động xã Phước Thạnh',
            N'Sân vận động xã Phước Thạnh, Đường Huyện 14, Phường Phú Tân, Tỉnh Vĩnh Long, 86000, Việt Nam',
            N'Phường Phú Tân',
            N'Vĩnh Long',
            106.3867329,
            10.2810842,
            N'Bóng Đá',
            0,
            NULL,
            1
        );

    INSERT INTO Co_So (ten_co_so, dia_chi, quan_huyen, tinh_thanh, kinh_do, vi_do, loai_san_chinh, da_lien_ket, ma_chu_san, trang_thai)
    VALUES
(
            N'Sân Vận Động Hữu Định',
            N'Sân Vận Động Hữu Định, Lộ Vườn Hữu Định, Phường Phú Tân, Tỉnh Vĩnh Long, 86116, Việt Nam',
            N'Phường Phú Tân',
            N'Vĩnh Long',
            106.3886569,
            10.2713401,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Yên Bài (Cạnh sân bóng xã Yên Bài)',
            N'Yên Bài (Cạnh sân bóng xã Yên Bài), Đường Ba Vành, Xã Yên Bài, Hà Nội, 12630, Việt Nam',
            N'Xã Yên Bài',
            N'Yên Bái',
            105.4245223,
            21.0770483,
            N'Bóng Đá',
            0,
            NULL,
            1
        ),
(
            N'Nhà thi đấu đa năng',
            N'Nhà thi đấu đa năng, Quốc lộ 4A, Xã Bảo Lạc, Tỉnh Cao Bằng, Việt Nam',
            N'Cao Bằng',
            N'Cao Bằng',
            105.6816557,
            22.9477292,
            N'Bóng Đá',
            0,
            NULL,
            1
        );
END;
GO


-- 5.4c. Bổ sung dữ liệu thật các môn thể thao khác từ OpenStreetMap (Nominatim)
-- Bao gồm: Quần Vợt, Cầu Lông, Bóng Rổ, Bóng Bàn, Pickleball, Bóng Chuyền
IF NOT EXISTS (SELECT 1 FROM Co_So WHERE loai_san_chinh = N'Pickleball' AND da_lien_ket = 0)
BEGIN
    INSERT INTO Co_So (ten_co_so, dia_chi, quan_huyen, tinh_thanh, kinh_do, vi_do, loai_san_chinh, da_lien_ket, ma_chu_san, trang_thai)
    VALUES
(
            N'Sân Tennis',
            N'Sân Tennis, Thái Thuận, Khu phố 3, Phường Bình Trưng, Thành phố Hồ Chí Minh, 71322, Việt Nam',
            N'Phường Bình Trưng',
            N'TP.HCM',
            106.740719,
            10.7983767,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân tennis',
            N'Sân tennis, Cầu Cả Cấm, Phường Tân Mỹ, Nhà Bè, Thành phố Hồ Chí Minh, 72916, Việt Nam',
            N'Phường Tân Mỹ',
            N'TP.HCM',
            106.7241133,
            10.7230934,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân tennis',
            N'Sân tennis, Băng qua đường, Khu phố 30, Phường Tân Hưng, Thành phố Hồ Chí Minh, 72912, Việt Nam',
            N'Phường Tân Hưng',
            N'TP.HCM',
            106.6971512,
            10.7323727,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'sân tennis',
            N'sân tennis, Đường Hùng Vương, Sở Dầu, Phường Hồng An, Phường Hồng Bàng, Thành phố Hải Phòng, 04117, Việt Nam',
            N'Phường Hồng Bàng',
            N'Hải Phòng',
            106.6530734,
            20.8737743,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân Tennis',
            N'Sân Tennis, Đường 30 Tháng 4, Phường Tân An, Thành phố Cần Thơ, 94000, Việt Nam',
            N'Phường Tân An',
            N'Cần Thơ',
            105.7661349,
            10.0162419,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân Tennis',
            N'Sân Tennis, Phạm Ngũ Lão, Khóm 6, Trà Vinh, Phường Trà Vinh, Tỉnh Vĩnh Long, Việt Nam',
            N'Phường Trà Vinh',
            N'Nghệ An',
            106.3384459,
            9.936485,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân tennis',
            N'Sân tennis, Ngách 425/23 Đường Hoàng Quốc Việt, Đáp Cầu 2, Phường Vũ Ninh, Kinh Bắc, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Vũ Ninh',
            N'Bắc Ninh',
            106.0924059,
            21.1986603,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'San Tennis',
            N'San Tennis, Đường Nam Kỳ Khởi Nghĩa, Phường Ngũ Hành Sơn, Hội An, Thành phố Đà Nẵng, 50510, Việt Nam',
            N'Phường Ngũ Hành Sơn',
            N'Đà Nẵng',
            108.2515297,
            15.976461,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Tennis Court',
            N'Tennis Court, Nguyễn Trung Trực, Khu vực Đồng Tiến, Phường Phú Lợi, Thành phố Cần Thơ, 96113, Việt Nam',
            N'Phường Phú Lợi',
            N'Cần Thơ',
            105.9712572,
            9.6026294,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'CLB Tennis & Bơi lội Tăng Thiết Giáp',
            N'CLB Tennis & Bơi lội Tăng Thiết Giáp, Tăng Thiết Giáp, Cổ Nhuế Đống, Kẻ Noi (Cổ Nhuế), Phường Đông Ngạc, Thành phố Hà Nội, 11909, Việt Nam',
            N'Phường Đông Ngạc',
            N'Hà Nội',
            105.7798126,
            21.0579014,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'ALLEZSPORT-QUẢNG NGÃI(CLB Tennis)',
            N'ALLEZSPORT-QUẢNG NGÃI(CLB Tennis), Đường Mạc Đĩnh Chi, Tổ dân phố 16, Phường Nghĩa Lộ, Quảng Ngãi, Tỉnh Quảng Ngãi, Việt Nam',
            N'Phường Nghĩa Lộ',
            N'Quảng Ngãi',
            108.7994001,
            15.1268877,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân Quần Vợt',
            N'Sân Quần Vợt, Đường Lương Thế Vinh, Phùng Khoang, Tổ dân phố 51, Phường Thanh Xuân, Thành phố Hà Nội, 12010, Việt Nam',
            N'Phường Thanh Xuân',
            N'Hà Nội',
            105.7984988,
            20.9892073,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân quần vợt',
            N'Sân quần vợt, Nguyễn Đình Chiểu, Bạc Liêu, Phường Bạc Liêu, Tỉnh Cà Mau, 97000, Việt Nam',
            N'Phường Bạc Liêu',
            N'Bạc Liêu',
            105.7199253,
            9.2909445,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'An Duong Tennis Courts',
            N'An Duong Tennis Courts, 2, Ngõ 76 Phố An Dương, An Dương, Phường Hồng Hà, Thành phố Hà Nội, 11025, Việt Nam',
            N'Phường Hồng Hà',
            N'Hà Nội',
            105.8403355,
            21.0549446,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân Tennis-Pickleball Đại Kim',
            N'Sân Tennis-Pickleball Đại Kim, KĐT Đại Kim - Định Công, Khu đô thị Đại Kim - Định Công, Định Công, Phường Định Công, Thành phố Hà Nội, 11717, Việt Nam',
            N'Phường Định Công',
            N'Hà Nội',
            105.8369481,
            20.9776205,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Ngoc Trai Tennis Court',
            N'Ngoc Trai Tennis Court, Ngọc Trai 11, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9465657,
            20.9967277,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S2 Tennis Court 2',
            N'S2 Tennis Court 2, Đại Dương 8, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9402085,
            20.9916828,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Ngoc Trai Tennis Court',
            N'Ngoc Trai Tennis Court, Ngọc Trai 7, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9478074,
            20.994475,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S2 Tennis Court 1',
            N'S2 Tennis Court 1, Đại Dương 8, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.940072,
            20.9915767,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Ngoc Trai Tennis Court',
            N'Ngoc Trai Tennis Court, Ngọc Trai 6, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.947969,
            20.9945865,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Zenpark Tennis Court 1',
            N'Zenpark Tennis Court 1, Đường Biển Hồ, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9433531,
            21.0011268,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Hai Au Tennis Court 1',
            N'Hai Au Tennis Court 1, Hải Âu 7, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9539304,
            20.9910146,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S1 Tennis Court 7',
            N'S1 Tennis Court 7, Đường Hải Đăng, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9397911,
            20.9941369,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S1 Tennis Court 6',
            N'S1 Tennis Court 6, Đường Hải Đăng, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9396381,
            20.9942253,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S1 Tennis Court 2',
            N'S1 Tennis Court 2, Hải Đăng 8, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9448048,
            20.9945078,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S1 Tennis Court 5',
            N'S1 Tennis Court 5, Hải Đăng 5, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9445297,
            20.994079,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S1 Tennis Court 3',
            N'S1 Tennis Court 3, Hải Đăng 8, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9447124,
            20.9943639,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S1 Tennis Court 4',
            N'S1 Tennis Court 4, Hải Đăng 8, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9446211,
            20.9942217,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'San Ho Tennis Court 1',
            N'San Ho Tennis Court 1, San Hô 9, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9472819,
            20.9916201,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sao Bien Tennis Court 1',
            N'Sao Bien Tennis Court 1, Sao Biển 23, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9557404,
            20.997058,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S2 Tennis Court 3',
            N'S2 Tennis Court 3, Đại Dương 1, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9430212,
            20.9919367,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S2 Tennis Court 4',
            N'S2 Tennis Court 4, Đại Dương 8, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9423695,
            20.9904417,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S2 Table Tennis Court 1&2',
            N'S2 Table Tennis Court 1&2, Đường Hải Đăng, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9432117,
            20.9916737,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Hai Au Table Tennis Court 1',
            N'Hai Au Table Tennis Court 1, Hải Âu 8, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9536132,
            20.9907584,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S2 Table Tennis Court 3',
            N'S2 Table Tennis Court 3, Đại Dương 8, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9424854,
            20.9903578,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Bien Ho Table Tennis Court 1',
            N'Bien Ho Table Tennis Court 1, Đường Biển Hồ, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9447711,
            20.9968393,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S1 Table Tennis Court 1',
            N'S1 Table Tennis Court 1, Hải Đăng 5, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9410647,
            20.9951545,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S2 Table Tennis Court 4',
            N'S2 Table Tennis Court 4, Đại Dương 2, Sapphire 2 Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9400616,
            20.9925746,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'San Ho Table Tennis Court 1',
            N'San Ho Table Tennis Court 1, San Hô 6, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9471828,
            20.9913798,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S1 Table Tennis Court 3',
            N'S1 Table Tennis Court 3, Đường Hải Đăng, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9403401,
            20.9941966,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Ngọc Trai Table Tennis Court',
            N'Ngọc Trai Table Tennis Court, Ngọc Trai 11, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9470879,
            20.9976675,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'S1 Table Tennis Court 2',
            N'S1 Table Tennis Court 2, Hải Đăng 5, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9422524,
            20.9944686,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân Tennis Vĩnh Tuy',
            N'Sân Tennis Vĩnh Tuy, Ngõ 122 Phố Vĩnh Tuy, Công ty cổ phần VICEM Thương mại Xi măng, Vĩnh Hưng, Phường Vĩnh Hưng, Thành phố Hà Nội, 11712, Việt Nam',
            N'Phường Vĩnh Hưng',
            N'Hà Nội',
            105.8747737,
            20.9983768,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Kinh Bắc Tennis',
            N'Kinh Bắc Tennis, Đường Số 23, Phường Long Bình, Thành phố Hồ Chí Minh, 71217, Việt Nam',
            N'Phường Long Bình',
            N'TP.HCM',
            106.8314978,
            10.8292066,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân Tennis Quyết Tâm',
            N'Sân Tennis Quyết Tâm, Hẻm 114/15 Phạm Văn Chiêu, Khu phố 26, Phường Thông Tây Hội, Thành phố Hồ Chí Minh, 71500, Việt Nam',
            N'Phường Thông Tây Hội',
            N'TP.HCM',
            106.6462674,
            10.8461487,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Tennis Fans League',
            N'Tennis Fans League, Đông Tây 1, Khu phố 4, Phường Bình Trưng, Thành phố Hồ Chí Minh, 71322, Việt Nam',
            N'Phường Bình Trưng',
            N'TP.HCM',
            106.7481631,
            10.7987547,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân Tennis Khu Nam Long Q9',
            N'Sân Tennis Khu Nam Long Q9, Liên Phường, Khu phố 36, Phường Phước Long, Thành phố Hồ Chí Minh, 71321, Việt Nam',
            N'Phường Phước Long',
            N'TP.HCM',
            106.7795889,
            10.8049971,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân Tennis 66',
            N'Sân Tennis 66, Hẻm 9 Đường Số 66, Khu phố 12, Phường An Khánh, Thành phố Hồ Chí Minh, 71108, Việt Nam',
            N'Phường An Khánh',
            N'TP.HCM',
            106.7277291,
            10.8141441,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân Tennis S2 - S3',
            N'Sân Tennis S2 - S3, Cầu Vồng, Vinhomes Grand Park, Phường Long Bình, Thành phố Hồ Chí Minh, 71217, Việt Nam',
            N'Phường Long Bình',
            N'TP.HCM',
            106.8336081,
            10.8380369,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Mega Ruby Khang Điền Tennis Court',
            N'Mega Ruby Khang Điền Tennis Court, Đường N5 Cherry, Khu dân cư Mega Residence Khang Điều, Phường Long Trường, Thành phố Hồ Chí Minh, 71213, Việt Nam',
            N'Phường Long Trường',
            N'TP.HCM',
            106.7943707,
            10.8003395,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân tennis khu Greenlife 13C',
            N'Sân tennis khu Greenlife 13C, Đường 1B, Ấp 11, Xã Bình Hưng, Thành phố Hồ Chí Minh, 71813, Việt Nam',
            N'',
            N'TP.HCM',
            106.6443451,
            10.7128391,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Tennis Court Vietsovpetro Resort',
            N'Tennis Court Vietsovpetro Resort, Đường ven biển Vũng Tàu - Bình Thuận, Xã Hồ Tràm, Thành phố Hồ Chí Minh, Việt Nam',
            N'Xã Hồ Tràm',
            N'TP.HCM',
            107.3724089,
            10.4695794,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân Tennis khu Vui chơi Phần Lăng',
            N'Sân Tennis khu Vui chơi Phần Lăng, Đường Đinh Núp, Tổ dân phố An Xuân, Phường An Khê, Thành phố Đà Nẵng, 50309, Việt Nam',
            N'Phường An Khê',
            N'Đà Nẵng',
            108.183059,
            16.062626,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Golden Tennis Courts Da Nang',
            N'Golden Tennis Courts Da Nang, Đường Đầm Sen 17, Phường Ngũ Hành Sơn, Hội An, Thành phố Đà Nẵng, 50510, Việt Nam',
            N'Phường Ngũ Hành Sơn',
            N'Đà Nẵng',
            108.2506141,
            15.9976672,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Tennis & volleyball court',
            N'Tennis & volleyball court, Đường Khuê Mỹ Đông 8, Phường Ngũ Hành Sơn, Thành phố Đà Nẵng, 50510, Việt Nam',
            N'Phường Ngũ Hành Sơn',
            N'Đà Nẵng',
            108.2457157,
            16.0370221,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball & Tennis Mê Linh',
            N'Sân Pickleball & Tennis Mê Linh, Đường số 10, Khu biệt thự Mê Linh Village, Phường Hưng Đạo, Thành phố Hải Phòng, 04907, Việt Nam',
            N'Phường Hưng Đạo',
            N'Hải Phòng',
            106.6971087,
            20.811045,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'sân tennis yết kiều',
            N'sân tennis yết kiều, Phố Lý Thái Tổ, Vạn Hương, Phường Đồ Sơn, Thành phố Hải Phòng, 05014, Việt Nam',
            N'Phường Đồ Sơn',
            N'Hải Phòng',
            106.7894991,
            20.7020857,
            N'Quần Vợt',
            0,
            NULL,
            1
        ),
(
            N'Sân cầu lông.',
            N'Sân cầu lông., Sao Biển 7, Tỉnh Hưng Yên, The Empire Vinhomes Ocean Park 2, Xuân Cầu, 17660, Việt Nam',
            N'',
            N'Nghệ An',
            105.9743123,
            20.9477228,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân cầu lông',
            N'Sân cầu lông, Đường số 9, Khu phố 9, Phường Bình Trưng, Thành phố Hồ Chí Minh, 71322, Việt Nam',
            N'Phường Bình Trưng',
            N'TP.HCM',
            106.7739263,
            10.7930768,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân Cầu lông',
            N'Sân Cầu lông, Hà Hoàng Hổ, Núi Sập, Xã Thoại Sơn, Tỉnh An Giang, 90973, Việt Nam',
            N'Núi Sập',
            N'An Giang',
            105.2745339,
            10.271927,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'CLB Cầu Lông Hoàng Văn Thụ',
            N'CLB Cầu Lông Hoàng Văn Thụ, 202B, Hoàng Văn Thụ, Phường Đức Nhuận, Thành phố Hồ Chí Minh, 72215, Việt Nam',
            N'Phường Đức Nhuận',
            N'TP.HCM',
            106.6700708,
            10.8002755,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'CLB Cầu lông Trung Thành',
            N'CLB Cầu lông Trung Thành, Đường 3 Tháng 2, Chí Linh, Phường Rạch Dừa, Thành phố Hồ Chí Minh, 78000, Việt Nam',
            N'Phường Rạch Dừa',
            N'TP.HCM',
            107.1148868,
            10.3759947,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Câu Lạc Bộ Cầu Lông T793',
            N'Câu Lạc Bộ Cầu Lông T793, Hẻm 793/28/1 Trần Xuân Soạn, Khu phố 6, Phường Tân Hưng, Thành phố Hồ Chí Minh, 72912, Việt Nam',
            N'Phường Tân Hưng',
            N'TP.HCM',
            106.6985988,
            10.7471263,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Câu Lạc Bộ Cầu Lông Lan Anh',
            N'Câu Lạc Bộ Cầu Lông Lan Anh, Đường số 7, Khu phố 14, Phường Linh Xuân, Thành phố Hồ Chí Minh, 71309, Việt Nam',
            N'Phường Linh Xuân',
            N'TP.HCM',
            106.7696382,
            10.8600483,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Hai Au Badminton Court 1',
            N'Hai Au Badminton Court 1, Hải Âu 6, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9538592,
            20.9908548,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Ngoc Trai Badminton Court',
            N'Ngoc Trai Badminton Court, Đường Ngọc Trai, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9470188,
            20.9978489,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Ngoc Trai Badminton Court',
            N'Ngoc Trai Badminton Court, Ngọc Trai 9, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9468664,
            20.9965608,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Bien Ho Badminton Court 3',
            N'Bien Ho Badminton Court 3, Đường D, An Đào, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9441212,
            20.9984933,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sao Bien Badminton Court 1',
            N'Sao Bien Badminton Court 1, Sao Biển 11, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9560663,
            20.9968122,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'S2 Badminton Court 1',
            N'S2 Badminton Court 1, Đại Dương 8, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9403134,
            20.9913933,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'S2 Badminton Court 4',
            N'S2 Badminton Court 4, Đại Dương 1, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9431554,
            20.9915747,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Zenpark Badminton Court 1',
            N'Zenpark Badminton Court 1, Biển Hồ 2, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9437388,
            21.000601,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Bien Ho Badminton Court 2',
            N'Bien Ho Badminton Court 2, Đường Biển Hồ, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9444139,
            20.9970024,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'S1 Badminton Court 2',
            N'S1 Badminton Court 2, Đường Hải Đăng, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9401077,
            20.994398,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Bien Ho Badminton Court 1',
            N'Bien Ho Badminton Court 1, Đường Biển Hồ, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9445053,
            20.9969505,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Ngoc Trai Badminton Court',
            N'Ngoc Trai Badminton Court, Ngọc Trai 3, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9482088,
            20.9943432,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'S2 Badminton Court 3',
            N'S2 Badminton Court 3, Đại Dương 9, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9409833,
            20.9932454,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'S1 Badminton Court 1',
            N'S1 Badminton Court 1, Hải Đăng 5, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9441272,
            20.9938538,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'S2 Badminton Court 2',
            N'S2 Badminton Court 2, Đại Dương 9, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9411236,
            20.9931646,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'BE Badminton',
            N'BE Badminton, Hẻm 222 Quang Trung, Khu phố 8, Phường Gò Vấp, Thành phố Hồ Chí Minh, 71422, Việt Nam',
            N'Phường Gò Vấp',
            N'TP.HCM',
            106.6711668,
            10.8301873,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Rạch Cát Badminton Club',
            N'Rạch Cát Badminton Club, Hẻm 186 Mễ Cốc, Khu phố 29, Phường Phú Định, Thành phố Hồ Chí Minh, 71959, Việt Nam',
            N'Phường Phú Định',
            N'TP.HCM',
            106.626184,
            10.7148856,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Outdoor badminton court',
            N'Outdoor badminton court, Hẻm 39/4 Đường Đặng Thùy Trâm, Khu phố 36, Phường Bình Lợi Trung, Thành phố Hồ Chí Minh, 72329, Việt Nam',
            N'Phường Bình Lợi Trung',
            N'TP.HCM',
            106.7018339,
            10.8270363,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Hieuthunhat Badminton',
            N'Hieuthunhat Badminton, 709, Đường Ngô Gia Tự, Khu tâp thể Trường Sĩ quan Chính trị, Ninh Xá 1, Phường Kinh Bắc, Kinh Bắc, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Kinh Bắc',
            N'Bắc Ninh',
            106.0592365,
            21.1782415,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Leduc Badminton',
            N'Leduc Badminton, Huyền Trân Công Chúa, Tràm Chim, Xã Tràm Chim, Tỉnh Đồng Tháp, Việt Nam',
            N'Tràm Chim',
            N'Đồng Tháp',
            105.5576055,
            10.6717372,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân cầu Lông 71 Trần Phú',
            N'Sân cầu Lông 71 Trần Phú, Hẻm 71A Trần Phú, Phường Cái Khế, Thành phố Cần Thơ, 94111, Việt Nam',
            N'Phường Cái Khế',
            N'Cần Thơ',
            105.7824675,
            10.0487401,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân Cầu Lông TamBo',
            N'Sân Cầu Lông TamBo, Hẻm 51 Đường 3 Tháng 2, Phường Tân An, Thành phố Cần Thơ, 94000, Việt Nam',
            N'Phường Tân An',
            N'Cần Thơ',
            105.7631959,
            10.0274979,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Cầu Lông - Bơi Lội - Bóng Bàn',
            N'Cầu Lông - Bơi Lội - Bóng Bàn, Đường 3 Tháng 2, Phường Ninh Kiều, Thành phố Cần Thơ, 94000, Việt Nam',
            N'Phường Ninh Kiều',
            N'Cần Thơ',
            105.7737764,
            10.0321889,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân cầu lông Linh Vy Sport',
            N'Sân cầu lông Linh Vy Sport, Đường tỉnh 741, Đăk Son 1, Xã Phú Nghĩa, Thành phố Đồng Nai, 67506, Việt Nam',
            N'Xã Phú Nghĩa',
            N'Đồng Nai',
            107.002606,
            11.9002194,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân Quần vợt (Cầu lông) Thi Sách',
            N'Sân Quần vợt (Cầu lông) Thi Sách, Thi Sách, Phước Hòa, Phường Nha Trang, Nha Trang, Tỉnh Khánh Hòa, 57124, Việt Nam',
            N'Phước Hòa',
            N'Khánh Hòa',
            109.1839045,
            12.2409807,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân Cầu lông Hưng Con',
            N'Sân Cầu lông Hưng Con, Đường cao tốc Hà Nội - Bắc Giang, Tổ dân phố số 9, Phường Võ Cường, Kinh Bắc, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Võ Cường',
            N'Hà Nội',
            106.0867613,
            21.1703661,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân cầu lông Hưng Con',
            N'Sân cầu lông Hưng Con, Ngõ 555 Đường Nguyễn Văn Cừ, Xuân Ổ B, Phường Võ Cường, Kinh Bắc, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Võ Cường',
            N'Bắc Ninh',
            106.0402996,
            21.1599951,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân cầu lông Hưng Ánh',
            N'Sân cầu lông Hưng Ánh, Ngách 798/31 Đường Đấu Mã, Tổ dân phố số 1, Phường Võ Cường, Kinh Bắc, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Võ Cường',
            N'Bắc Ninh',
            106.0787256,
            21.1786405,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Maxping & Sân cầu lông Black Pink Định Công',
            N'Sân Pickleball Maxping & Sân cầu lông Black Pink Định Công, 120, Phố Định Công, Phương Liệt, Phường Phương Liệt, Thành phố Hà Nội, 11412, Việt Nam',
            N'Phường Phương Liệt',
            N'Hà Nội',
            105.8373728,
            20.9865596,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Xoài Arena - Tổ hợp sân Cầu Lông',
            N'Xoài Arena - Tổ hợp sân Cầu Lông, Ngõ 481 Đường Ngọc Lâm, Tổ dân phố 20, Phường Bồ Đề, Thành phố Hà Nội, 11813, Việt Nam',
            N'Phường Bồ Đề',
            N'Hà Nội',
            105.8814885,
            21.051603,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân cầu lông KĐT Ao Sào',
            N'Sân cầu lông KĐT Ao Sào, KĐT Ao Sào, Khu Đô Thị Ao Sào, Tổ dân phố 25, Phường Hoàng Mai, Văn Điển, Thành phố Hà Nội, 11720, Việt Nam',
            N'Phường Hoàng Mai',
            N'Hà Nội',
            105.8527786,
            20.9753298,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân cầu lông TVC',
            N'Sân cầu lông TVC, 1, Phố Tôn Thất Thuyết, Kẻ Vòng (Dịch Vọng), Phường Cầu Giấy, Thành phố Hà Nội, 10036, Việt Nam',
            N'Phường Cầu Giấy',
            N'Hà Nội',
            105.7872765,
            21.0261092,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân cầu lông Bia Bà - La Khê',
            N'Sân cầu lông Bia Bà - La Khê, Phố Phan Đình Giót, La Khê, Phường Hà Đông, Thành phố Hà Nội, 12123, Việt Nam',
            N'Phường Hà Đông',
            N'Hà Nội',
            105.7599265,
            20.9694496,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân cầu lông công viên Vĩnh Hoàng',
            N'Sân cầu lông công viên Vĩnh Hoàng, Ngõ 185 Phố Dương Văn Bé, Đông Thiên, Vĩnh Hưng, Phường Vĩnh Hưng, Thành phố Hà Nội, 11712, Việt Nam',
            N'Phường Vĩnh Hưng',
            N'Hà Nội',
            105.875442,
            20.9941367,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân cầu lông LC300',
            N'Sân cầu lông LC300, Phố Vũ Đức Úy, Kẻ Đơ, Phường Thanh Liệt, Thành phố Hà Nội, 12510, Việt Nam',
            N'Phường Thanh Liệt',
            N'Hà Nội',
            105.8003646,
            20.9762471,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Nhà thi đấu Cầu lông',
            N'Nhà thi đấu Cầu lông, Trần Khắc Chung, Khu phố 17, Phường Tam Thắng, Thành phố Hồ Chí Minh, 78860, Việt Nam',
            N'Phường Tam Thắng',
            N'TP.HCM',
            107.077779,
            10.3642163,
            N'Cầu Lông',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng rổ',
            N'Sân bóng rổ, Đường Liên Hà, Xã Thư Lâm, Thành phố Hà Nội, 12330, Việt Nam',
            N'Xã Thư Lâm',
            N'Hà Nội',
            105.8925999,
            21.1533815,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Rổ',
            N'Sân Bóng Rổ, Phố Nguyễn Vĩnh Bảo, Trung Kính Thượng, Kẻ Giàn (Trung Kính), Phường Yên Hòa, Thành phố Hà Nội, 11312, Việt Nam',
            N'Phường Yên Hòa',
            N'Hà Nội',
            105.8006105,
            21.0170137,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng rổ',
            N'Sân Bóng rổ, Ngách 67/34 Phố Lê Thanh Nghị, Bách Kinh Xây, Tổ dân phố 49, Phường Bạch Mai, Thành phố Hà Nội, 11618, Việt Nam',
            N'Phường Bạch Mai',
            N'Hà Nội',
            105.8446627,
            21.0004356,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng rổ',
            N'Sân bóng rổ, Nguyễn Lương Bằng, Phường Tân Mỹ, Nhà Bè, Thành phố Hồ Chí Minh, 72916, Việt Nam',
            N'Phường Tân Mỹ',
            N'TP.HCM',
            106.724392,
            10.7236071,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng rổ',
            N'Sân bóng rổ, Đường nội bộ VFiS, Khu phố 30, Phường Tân Hưng, Thành phố Hồ Chí Minh, 72912, Việt Nam',
            N'Phường Tân Hưng',
            N'TP.HCM',
            106.6970095,
            10.7323464,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng rổ',
            N'Sân bóng rổ, Cầu Vồng, Vinhomes Grand Park, Phường Long Bình, Thành phố Hồ Chí Minh, 71217, Việt Nam',
            N'Phường Long Bình',
            N'TP.HCM',
            106.8334044,
            10.8379517,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng rổ',
            N'Sân bóng rổ, Đường 12A, Khu phố 9, Phường Bình Trưng, Thành phố Hồ Chí Minh, 71322, Việt Nam',
            N'Phường Bình Trưng',
            N'TP.HCM',
            106.7714126,
            10.7925962,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng rổ',
            N'Sân bóng rổ, Đường sân bóng, Yên Mẫn, Tổ dân phố Yên Chung, Phường Kinh Bắc, Kinh Bắc, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Kinh Bắc',
            N'Bắc Ninh',
            106.0611228,
            21.1908499,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'S1 Basketball Court 3',
            N'S1 Basketball Court 3, Hải Đăng 5, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9444319,
            20.9939265,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Ngọc Trai Basketball Court',
            N'Ngọc Trai Basketball Court, Ngọc Trai 9, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9467472,
            20.9964774,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Ngọc Trai Basketball Court',
            N'Ngọc Trai Basketball Court, Ngọc Trai 7, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9479989,
            20.994235,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Sao Bien Basketball Court 1',
            N'Sao Bien Basketball Court 1, Sao Biển 11, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9559479,
            20.9969034,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Ngọc Trai Basketball Court',
            N'Ngọc Trai Basketball Court, Ngọc Trai 11, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9469298,
            20.997603,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'S2 Basketball Court 1',
            N'S2 Basketball Court 1, Đại Dương 8, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9404106,
            20.9914705,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Bien Ho Basketball Court 2',
            N'Bien Ho Basketball Court 2, Đường Biển Hồ, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9446234,
            20.9968837,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Bien Ho Basketball Court 3',
            N'Bien Ho Basketball Court 3, Đường Biển Hồ, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9440386,
            20.9985992,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'S2 Basketball Court 3',
            N'S2 Basketball Court 3, Đại Dương 1, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9428243,
            20.9920489,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Pavilion Basketball Court 1',
            N'Pavilion Basketball Court 1, Đường Lý Thánh Tông, An Đào, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9453454,
            21.0032413,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'S1 Basketball Court 4',
            N'S1 Basketball Court 4, Đường Hải Đăng, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9405062,
            20.9941545,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Zenpark Basketball Court 1',
            N'Zenpark Basketball Court 1, Biển Hồ 2, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9436252,
            21.0007536,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'S2 Basketball Court 2',
            N'S2 Basketball Court 2, Đường Hải Đăng, Sapphire 2 Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9410688,
            20.9934095,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'S2 Basketball Court 4',
            N'S2 Basketball Court 4, Đại Dương 8, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9424355,
            20.9902819,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'S1 Basketball Court 1',
            N'S1 Basketball Court 1, Hải Đăng 5, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9411124,
            20.9952252,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Hai Au Basketball Court 1',
            N'Hai Au Basketball Court 1, Hải Âu 6, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9536925,
            20.9907141,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'S2 Basketball Court 5',
            N'S2 Basketball Court 5, Đại Dương 8, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9400177,
            20.9925161,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'San Ho Basketball Court 1',
            N'San Ho Basketball Court 1, San Hô 6, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9471388,
            20.991312,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Pavilion Basketball Court 3',
            N'Pavilion Basketball Court 3, Biển Hồ 5, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9464279,
            21.0025611,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Bien Ho Basketball Court 1',
            N'Bien Ho Basketball Court 1, Đường Biển Hồ, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9447207,
            20.9967815,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Pavilion Basketball Court 2',
            N'Pavilion Basketball Court 2, Biển Hồ 5, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9463582,
            21.0025117,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'S1 Basketball Court 5',
            N'S1 Basketball Court 5, Đường Hải Đăng, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9403933,
            20.9942795,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Ngọc Trai Basketball Court',
            N'Ngọc Trai Basketball Court, Ngọc Trai 3, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9480571,
            20.9941009,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Hai Au Basketball Court 2',
            N'Hai Au Basketball Court 2, Hải Âu 6, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9536234,
            20.9906698,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Ngọc Trai Basketball Court',
            N'Ngọc Trai Basketball Court, Đường Ngọc Trai, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9470967,
            20.9977698,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'S1 Basketball Court 2',
            N'S1 Basketball Court 2, Hải Đăng 5, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9421659,
            20.9945088,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng đá & Bóng rổ Empire City',
            N'Sân Bóng đá & Bóng rổ Empire City, Nguyễn Thiện Thành, Khu phố 27, Phường An Khánh, Thành phố Hồ Chí Minh, 71108, Việt Nam',
            N'Phường An Khánh',
            N'TP.HCM',
            106.7120952,
            10.7681019,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Sân betong bóng rổ + đá bóng mini',
            N'Sân betong bóng rổ + đá bóng mini, Yên Xá, Phường Thanh Liệt, Hữu Lê, Thành phố Hà Nội, 12510, Việt Nam',
            N'Phường Thanh Liệt',
            N'Hà Nội',
            105.8019074,
            20.9620509,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng rổ Zone Six7',
            N'Sân bóng rổ Zone Six7, Ngõ Thịnh Quang, Tổ dân phố 19, Phường Đống Đa, Thành phố Hà Nội, 11527, Việt Nam',
            N'Phường Đống Đa',
            N'Hà Nội',
            105.8177246,
            21.0086062,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng rổ KTX Bách Khoa',
            N'Sân bóng rổ KTX Bách Khoa, Phố Trần Đại Nghĩa, Tổ dân phố 1, Phường Bạch Mai, Thành phố Hà Nội, 11618, Việt Nam',
            N'Phường Bạch Mai',
            N'Hà Nội',
            105.8461918,
            21.0058325,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng rổ UEL',
            N'Sân bóng rổ UEL, Lương Văn Can, Khu đô thị Đại học Quốc gia Thành phố Hồ Chí Minh, Phường Linh Xuân, Thành phố Hồ Chí Minh, 71309, Việt Nam',
            N'Phường Linh Xuân',
            N'TP.HCM',
            106.7776931,
            10.8727948,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng rổ nhà thiếu nhi huyện Nhà Bè',
            N'Sân bóng rổ nhà thiếu nhi huyện Nhà Bè, Hẻm 434 Nguyễn Bình, Ấp 16, Xã Nhà Bè, Thành phố Hồ Chí Minh, 73206, Việt Nam',
            N'Xã Nhà Bè',
            N'TP.HCM',
            106.7309514,
            10.6754552,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Rổ UIT',
            N'Sân Bóng Rổ UIT, Đường đến trạm xe bus, Khu đô thị Đại học Quốc gia Thành phố Hồ Chí Minh, Phường Linh Xuân, Thành phố Hồ Chí Minh, 71309, Việt Nam',
            N'Phường Linh Xuân',
            N'TP.HCM',
            106.802872,
            10.8691166,
            N'Bóng Rổ',
            0,
            NULL,
            1
        ),
(
            N'Câu Lạc Bộ bóng bàn',
            N'Câu Lạc Bộ bóng bàn, Tô Quyền, Tam Kỳ, 17660, Việt Nam',
            N'',
            N'Quảng Nam',
            105.9921687,
            20.9556128,
            N'Bóng Bàn',
            0,
            NULL,
            1
        ),
(
            N'CLB Bóng Bàn',
            N'CLB Bóng Bàn, Lê Lợi, Thạnh Sơn, Xã Hồ Tràm, Thành phố Hồ Chí Minh, 78500, Việt Nam',
            N'Xã Hồ Tràm',
            N'TP.HCM',
            107.3993826,
            10.5323668,
            N'Bóng Bàn',
            0,
            NULL,
            1
        ),
(
            N'CLB Bóng Bàn Thắng Trọc',
            N'CLB Bóng Bàn Thắng Trọc, Ngõ 188 Phố Tư Đình, Long Biên, Tổ dân phố Long Biên, Phường Long Biên, Thành phố Hà Nội, 11814, Việt Nam',
            N'Phường Long Biên',
            N'Hà Nội',
            105.890664,
            21.029965,
            N'Bóng Bàn',
            0,
            NULL,
            1
        ),
(
            N'Cầu lông & Bóng bàn',
            N'Cầu lông & Bóng bàn, Ngõ 87 Phố Lê Thanh Nghị, Bách Kinh Xây, Tổ dân phố 49, Phường Bạch Mai, Thành phố Hà Nội, 11618, Việt Nam',
            N'Phường Bạch Mai',
            N'Hà Nội',
            105.8440279,
            21.0007837,
            N'Bóng Bàn',
            0,
            NULL,
            1
        ),
(
            N'Hùng Anh Bóng Bàn',
            N'Hùng Anh Bóng Bàn, 1, Ngõ 6 Phố Đặng Thùy Trâm, Phường Nghĩa Đô, Thành phố Hà Nội, 11307, Việt Nam',
            N'Phường Nghĩa Đô',
            N'Hà Nội',
            105.784272,
            21.044792,
            N'Bóng Bàn',
            0,
            NULL,
            1
        ),
(
            N'Câu Lạc Bộ Bóng Bàn HD Young',
            N'Câu Lạc Bộ Bóng Bàn HD Young, Đặng Lộ, Phường Bắc Nha Trang, Nha Trang, Tỉnh Khánh Hòa, 57100, Việt Nam',
            N'Phường Bắc Nha Trang',
            N'Khánh Hòa',
            109.1930312,
            12.2780081,
            N'Bóng Bàn',
            0,
            NULL,
            1
        ),
(
            N'Pickleball',
            N'Pickleball, Ngô Quyền, Ấp Lạc Thành, Phường Cam Ly - Đà Lạt, Đà Lạt, Tỉnh Lâm Đồng, 66113, Việt Nam',
            N'Phường Cam Ly - Đà Lạt',
            N'Lâm Đồng',
            108.428158,
            11.9567441,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Pickleball',
            N'Pickleball, Đường Đam San, Phường Tân Lập, Thôn 2, Tỉnh Đắk Lắk, 64113, Việt Nam',
            N'Phường Tân Lập',
            N'Đắk Lắk',
            108.1134752,
            12.663323,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Pickleball',
            N'Pickleball, Đường Mẹ Thứ, Trà Quế, Phường Hội An Tây, Hội An, Thành phố Đà Nẵng, 51321, Việt Nam',
            N'Phường Hội An Tây',
            N'Đà Nẵng',
            108.3466572,
            15.9053313,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Caza Pickleball',
            N'Caza Pickleball, 1B, Phường Gia Viên, Thành phố Hải Phòng, 04213, Việt Nam',
            N'Phường Gia Viên',
            N'Hải Phòng',
            106.6977891,
            20.8295575,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball',
            N'Sân Pickleball, Phố Nguyễn Bá Khoản, Trung Kính Thượng, Kẻ Giàn (Trung Kính), Phường Yên Hòa, Thành phố Hà Nội, 11312, Việt Nam',
            N'Phường Yên Hòa',
            N'Hà Nội',
            105.800717,
            21.0171112,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball',
            N'Sân Pickleball, Đường Lý Tự Trọng, Phường Yên Bái, Tỉnh Lào Cai, Việt Nam',
            N'',
            N'Lào Cai',
            104.9071028,
            21.724538,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball',
            N'Sân Pickleball, Đường Tạ Quang Bửu, Yên Mẫn, Tổ dân phố Yên Chung, Phường Kinh Bắc, Kinh Bắc, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Kinh Bắc',
            N'Bắc Ninh',
            106.0630427,
            21.189316,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Hippi Club - Pickleball',
            N'Hippi Club - Pickleball, Ngách 464/18 Đường Âu Cơ, Âu Cơ, Phường Hồng Hà, Thành phố Hà Nội, 11025, Việt Nam',
            N'Phường Hồng Hà',
            N'Hà Nội',
            105.8223791,
            21.0832419,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Paradise Pickleball Club',
            N'Paradise Pickleball Club, Phố Nguyễn Thế Rục, Tổ dân phố 36, Phường Bồ Đề, Thành phố Hà Nội, 11813, Việt Nam',
            N'Phường Bồ Đề',
            N'Hà Nội',
            105.8695993,
            21.0516097,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Maymay Pickleball Club',
            N'Maymay Pickleball Club, Đường Nam Đuống, Tổ dân phố 43, Phường Việt Hưng, Mai Lâm, Thành phố Hà Nội, 11806, Việt Nam',
            N'Phường Việt Hưng',
            N'Hà Nội',
            105.8959621,
            21.0758668,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân HM Club Pickleball Hoàng Mai',
            N'Sân HM Club Pickleball Hoàng Mai, Ngõ 2 Phố Bùi Huy Bích, Pháp Vân, Phường Hoàng Mai, Yên Ngưu, Thành phố Hà Nội, 11720, Việt Nam',
            N'Phường Hoàng Mai',
            N'Hà Nội',
            105.8475695,
            20.967799,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'LUCKYBALL PICKLEBALL CLUB',
            N'LUCKYBALL PICKLEBALL CLUB, Ngõ 1 xóm Đồng, Nhân Vực, Đồng Tỉnh, 17660, Việt Nam',
            N'',
            N'Hà Nội',
            105.992726,
            20.9491648,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Dinkhaus Pickleball Club',
            N'Dinkhaus Pickleball Club, Đường tỉnh 379B, Báo Đáp, Như Lân, 12428, Việt Nam',
            N'',
            N'Hà Nội',
            105.9494269,
            20.9546562,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'ÔNG ĐỊA PICKLEBALL CLUB',
            N'ÔNG ĐỊA PICKLEBALL CLUB, Nguyễn Hoàng, Khu phố 1, Phường Bình Trưng, Thành phố Hồ Chí Minh, 71322, Việt Nam',
            N'Phường Bình Trưng',
            N'TP.HCM',
            106.7457683,
            10.7958978,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Pickleball Hàm Thuận Nam Club',
            N'Pickleball Hàm Thuận Nam Club, 681 Trần Hưng Đạo, xã Hàm Thuận Nam, tỉnh Lâm Đồng, Đường Trần Hưng Đạo, Lập Hòa, Xã Hàm Thuận Nam, Tỉnh Lâm Đồng, 77706, Việt Nam',
            N'Xã Hàm Thuận Nam',
            N'Lâm Đồng',
            107.85505,
            10.8430892,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Câu Lạc Bộ Pickleball Quảng An',
            N'Câu Lạc Bộ Pickleball Quảng An, Phố Đặng Thai Mai, Tây Hồ, Phường Tây Hồ, Thành phố Hà Nội, 11214, Việt Nam',
            N'Phường Tây Hồ',
            N'Hà Nội',
            105.8263923,
            21.0646566,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân CLB Pickleball Vĩnh Tuy',
            N'Sân CLB Pickleball Vĩnh Tuy, Ngõ 256 Phố Dương Văn Bé, Thôn Đoài, Phường Vĩnh Tuy, Thành phố Hà Nội, 11622, Việt Nam',
            N'Phường Vĩnh Tuy',
            N'Hà Nội',
            105.8721816,
            20.993965,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'CLB Pickleball Ho Xuan Huong',
            N'CLB Pickleball Ho Xuan Huong, Bà Huyện Thanh Quan, Khu phố 2, Phường Xuân Hòa, Thành phố Hồ Chí Minh, 72421, Việt Nam',
            N'Phường Xuân Hòa',
            N'TP.HCM',
            106.6875875,
            10.7775068,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Lý Sơn',
            N'Sân Pickleball Lý Sơn, Đường Nguyễn Gia Bồng, Gia Quất Hạ, Tổ dân phố 42, Phường Bồ Đề, Thành phố Hà Nội, 11813, Việt Nam',
            N'Phường Bồ Đề',
            N'Hà Nội',
            105.8808972,
            21.0612877,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Bình Minh Pickleball',
            N'Bình Minh Pickleball, Phố Nguyễn Huy Thảo, Thanh Am, Phường Việt Hưng, Mai Lâm, Thành phố Hà Nội, 11806, Việt Nam',
            N'Phường Việt Hưng',
            N'Hà Nội',
            105.8957098,
            21.0723965,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Tùng Lâm',
            N'Sân Pickleball Tùng Lâm, Ngõ 20 Phố Nguyễn Mậu Tài, Khu đô thị 31ha, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9395766,
            21.0164573,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Heypick Kim Giang',
            N'Sân Pickleball Heypick Kim Giang, Ngõ 292 đường Kim Giang, Kim Văn, Kẻ Lủ, Định Công, Phường Định Công, Thành phố Hà Nội, 11717, Việt Nam',
            N'Phường Định Công',
            N'Hà Nội',
            105.8226432,
            20.9759599,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Gecko Pickleball',
            N'Gecko Pickleball, Đường Nam Đuống, Tổ dân phố 43, Phường Việt Hưng, Mai Lâm, Thành phố Hà Nội, 11806, Việt Nam',
            N'Phường Việt Hưng',
            N'Hà Nội',
            105.8964041,
            21.0758424,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Tương Mai',
            N'Sân Pickleball Tương Mai, Ngõ 104 Phố Nguyễn An Ninh, Tương Mai, Phường Tương Mai, Thành phố Hà Nội, 11715, Việt Nam',
            N'Phường Tương Mai',
            N'Hà Nội',
            105.8469027,
            20.9914871,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sammy Pickleball Park',
            N'Sammy Pickleball Park, Ngõ 264 Đường Ngọc Thụy, Tổ dân phố 36, Phường Bồ Đề, Thành phố Hà Nội, 11813, Việt Nam',
            N'Phường Bồ Đề',
            N'Hà Nội',
            105.870101,
            21.0517052,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball HVNH',
            N'Sân Pickleball HVNH, Phố Nguyễn Ngọc Doãn, Tổ dân phố 6, Phường Kim Liên, Thành phố Hà Nội, 11520, Việt Nam',
            N'Phường Kim Liên',
            N'Hà Nội',
            105.829708,
            21.0098243,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Khánh Duy',
            N'Sân Pickleball Khánh Duy, Ngõ 749 Đường Tam Trinh, Phường Hoàng Mai, Văn Điển, Thành phố Hà Nội, 11720, Việt Nam',
            N'Phường Hoàng Mai',
            N'Hà Nội',
            105.8604793,
            20.9760584,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Công viên Bắc Linh Đàm',
            N'Sân Pickleball Công viên Bắc Linh Đàm, Phố Nguyễn Hữu Thọ, Kẻ Lủ, Định Công, Phường Định Công, Thành phố Hà Nội, 11717, Việt Nam',
            N'Phường Định Công',
            N'Hà Nội',
            105.8281281,
            20.9680555,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Pickleball 38 Cổ Linh',
            N'Pickleball 38 Cổ Linh, Ngõ 36 Đường Cổ Linh, Tổ dân phố Tư Đình 2, Phường Long Biên, Thành phố Hà Nội, 11814, Việt Nam',
            N'Phường Long Biên',
            N'Hà Nội',
            105.8872205,
            21.0286752,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân DC Pickleball Hub',
            N'Sân DC Pickleball Hub, Phố Trần Nguyên Đán, Khu đô thị Định Công, Phương Liệt, Phường Phương Liệt, Thành phố Hà Nội, 11412, Việt Nam',
            N'Phường Phương Liệt',
            N'Hà Nội',
            105.8315953,
            20.9871612,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Đoàn 15',
            N'Sân Pickleball Đoàn 15, Ngách 18/46 Phố Định Công Thượng, Định Công Thượng, Kẻ Lủ, Định Công, Phường Định Công, Thành phố Hà Nội, 11717, Việt Nam',
            N'Phường Định Công',
            N'Hà Nội',
            105.821942,
            20.979884,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Water Tower Pickleball',
            N'Water Tower Pickleball, Ngõ 481 Đường Ngọc Lâm, Tổ dân phố 20, Phường Bồ Đề, Thành phố Hà Nội, 11813, Việt Nam',
            N'Phường Bồ Đề',
            N'Hà Nội',
            105.8811344,
            21.0514473,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Bien Ho Pickleball Court 1',
            N'Bien Ho Pickleball Court 1, Đường Biển Hồ, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.94389,
            20.9987943,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Đền Lừ',
            N'Sân Pickleball Đền Lừ, KĐT Đền Lừ II, Khu Đô Thị Đền Lừ II, Kẻ Mơ, Phường Tương Mai, Thành phố Hà Nội, 11715, Việt Nam',
            N'Phường Tương Mai',
            N'Hà Nội',
            105.8571741,
            20.985089,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball 122 Định Công',
            N'Sân Pickleball 122 Định Công, Ngõ 142 Phố Định Công, Phương Liệt, Phường Phương Liệt, Thành phố Hà Nội, 11412, Việt Nam',
            N'Phường Phương Liệt',
            N'Hà Nội',
            105.8368506,
            20.9847325,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Gamuda',
            N'Sân Pickleball Gamuda, Đường 2.1 Gamuda Garden, Gamuda Garden, Tổ dân phố 32, Phường Hoàng Mai, Văn Điển, Thành phố Hà Nội, 11720, Việt Nam',
            N'Phường Hoàng Mai',
            N'Hà Nội',
            105.8802682,
            20.9742713,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball 175 Định Công',
            N'Sân Pickleball 175 Định Công, Ngõ 175 Phố Định Công, Định Công, Phường Định Công, Thành phố Hà Nội, 11717, Việt Nam',
            N'Phường Định Công',
            N'Hà Nội',
            105.8363309,
            20.9824326,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'S1 Pickleball Court 1',
            N'S1 Pickleball Court 1, Ngõ 5 đường D, An Đào, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9439793,
            20.9968281,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Hồ Định Công 1',
            N'Sân Pickleball Hồ Định Công 1, Ngõ 99 Phố Định Công Hạ, Xóm Trại (Định Công Hạ), Kẻ Lủ, Định Công, Phường Định Công, Thành phố Hà Nội, 11717, Việt Nam',
            N'Phường Định Công',
            N'Hà Nội',
            105.8288288,
            20.975278,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Hồ Định Công 2',
            N'Sân Pickleball Hồ Định Công 2, Đường Ven Hồ Định Công, Xóm Trại (Định Công Hạ), Kẻ Lủ, Định Công, Phường Định Công, Thành phố Hà Nội, 11717, Việt Nam',
            N'Phường Định Công',
            N'Hà Nội',
            105.828208,
            20.9748701,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball 161 Trần Hòa',
            N'Sân Pickleball 161 Trần Hòa, Hẻm 99/110/79 Phố Định Công Hạ, Xóm Trại (Định Công Hạ), Kẻ Lủ, Định Công, Phường Định Công, Thành phố Hà Nội, 11717, Việt Nam',
            N'Phường Định Công',
            N'Hà Nội',
            105.8272263,
            20.9758654,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball VICEM',
            N'Sân Pickleball VICEM, Ngõ 1 Phố Phan Đình Giót, Phương Liệt, Phường Phương Liệt, Thành phố Hà Nội, 11412, Việt Nam',
            N'Phường Phương Liệt',
            N'Hà Nội',
            105.8396391,
            20.9893957,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball TayDo',
            N'Sân Pickleball TayDo, Ngõ 48 Phố Hưng Thịnh, Khu tái định cư X2A, Phường Yên Sở, 1 Yên Mỹ, Thành phố Hà Nội, 11707, Việt Nam',
            N'Phường Yên Sở',
            N'Hà Nội',
            105.86542,
            20.9603689,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Pickleball House',
            N'Pickleball House, Đường Cự Khối, Xuân Đỗ Hạ, Tổ dân phố Xuân Đỗ Thượng, Phường Long Biên, Thành phố Hà Nội, 11814, Việt Nam',
            N'Phường Long Biên',
            N'Hà Nội',
            105.906625,
            21.0129321,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Ánh Dương',
            N'Sân Pickleball Ánh Dương, Ngõ 229 Đường Bá Bạc, Phường Tùng Thiện, Thành phố Hà Nội, 12722, Việt Nam',
            N'Phường Tùng Thiện',
            N'Hà Nội',
            105.4400971,
            21.1068307,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'KIM CHI Pickleball',
            N'KIM CHI Pickleball, Ngách 16/77 Phố Định Công Hạ, Định Công Thượng, Kẻ Lủ, Định Công, Phường Định Công, Thành phố Hà Nội, 11717, Việt Nam',
            N'Phường Định Công',
            N'Hà Nội',
            105.8277455,
            20.9839002,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Xứ Đoài - Dương Văn Bé',
            N'Sân Pickleball Xứ Đoài - Dương Văn Bé, Ngõ 179 Phố Dương Văn Bé, Vĩnh Hưng, Phường Vĩnh Hưng, Thành phố Hà Nội, 11712, Việt Nam',
            N'Phường Vĩnh Hưng',
            N'Hà Nội',
            105.8749782,
            20.9947515,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'1991 Pickleball Tùng Linh',
            N'1991 Pickleball Tùng Linh, Ngõ 34 đường Số 2, xóm ngõ Cả, Xã Thượng Phúc, Thành phố Hà Nội, 13635, Việt Nam',
            N'Xã Thượng Phúc',
            N'Hà Nội',
            105.8708467,
            20.8356325,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Pickleball 426',
            N'Pickleball 426, 16/15, Hẻm 24 Bình Lợi, Khu phố 49, Phường Bình Lợi Trung, Thành phố Hồ Chí Minh, 72329, Việt Nam',
            N'Phường Bình Lợi Trung',
            N'TP.HCM',
            106.7076697,
            10.8267553,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Liber Pickleball',
            N'Liber Pickleball, Hẻm 235/50 Đặng Thùy Trâm, Khu phố 39, Phường Bình Lợi Trung, Thành phố Hồ Chí Minh, 72329, Việt Nam',
            N'Phường Bình Lợi Trung',
            N'TP.HCM',
            106.6972319,
            10.8324082,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân pickleball UEL',
            N'Sân pickleball UEL, Lương Văn Can, Khu đô thị Đại học Quốc gia Thành phố Hồ Chí Minh, Phường Linh Xuân, Thành phố Hồ Chí Minh, 71309, Việt Nam',
            N'Phường Linh Xuân',
            N'TP.HCM',
            106.7774861,
            10.8728567,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Pickleball coffee',
            N'Pickleball coffee, Đường C12, Khu phố 3, Phường Tân Bình, Thành phố Hồ Chí Minh, 72123, Việt Nam',
            N'Phường Tân Bình',
            N'TP.HCM',
            106.6423271,
            10.8085693,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Lan Anh Pickleball',
            N'Lan Anh Pickleball, Hẻm 285/36 Cách mạng tháng 8, Khu phố 1, Phường Hòa Hưng, Thành phố Hồ Chí Minh, 72523, Việt Nam',
            N'Phường Hòa Hưng',
            N'TP.HCM',
            106.6780456,
            10.778715,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'BOSS Pickleball',
            N'BOSS Pickleball, Nguyễn Xiển, Phường Long Bình, Thành phố Hồ Chí Minh, 71217, Việt Nam',
            N'Phường Long Bình',
            N'TP.HCM',
            106.8293668,
            10.8433413,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Thành Thái',
            N'Sân Pickleball Thành Thái, Hẻm 3/5 Thành Thái, Khu phố 4, Phường Diên Hồng, Thành phố Hồ Chí Minh, 72521, Việt Nam',
            N'Phường Diên Hồng',
            N'TP.HCM',
            106.6655597,
            10.768478,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'SS Arena Pickleball Vũng Tàu 2',
            N'SS Arena Pickleball Vũng Tàu 2, 226A, Lưu Chí Hiếu, Phường Rạch Dừa, Thành phố Hồ Chí Minh, 78000, Việt Nam',
            N'Phường Rạch Dừa',
            N'TP.HCM',
            107.1170027,
            10.3793702,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Pickleball Hồ Biểu Chánh',
            N'Sân Pickleball Hồ Biểu Chánh, Đường 30 Tháng 4, Khu Thông Tin, Phường Tam Thắng, Thành phố Hồ Chí Minh, 78860, Việt Nam',
            N'Phường Tam Thắng',
            N'TP.HCM',
            107.0886792,
            10.3729581,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Cầu lông - Pickleball Đoan Đông',
            N'Sân Cầu lông - Pickleball Đoan Đông, Trần Hưng Đạo, Phước Tiến, Xã Hồ Tràm, Thành phố Hồ Chí Minh, 78500, Việt Nam',
            N'Xã Hồ Tràm',
            N'TP.HCM',
            107.4077672,
            10.5360037,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'72 Pickleball',
            N'72 Pickleball, Điện Biên Phủ, Phước Tiến, Xã Hồ Tràm, Thành phố Hồ Chí Minh, 78500, Việt Nam',
            N'Xã Hồ Tràm',
            N'TP.HCM',
            107.4112447,
            10.5332763,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'T-army Pickleball',
            N'T-army Pickleball, Đường An Thượng 33, Phường Ngũ Hành Sơn, Thành phố Đà Nẵng, 50510, Việt Nam',
            N'Phường Ngũ Hành Sơn',
            N'Đà Nẵng',
            108.2457791,
            16.0502098,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Padel tennos pickleball kids area',
            N'Padel tennos pickleball kids area, Đường Mỹ Đa Đông 8, Phường Ngũ Hành Sơn, Thành phố Đà Nẵng, 50510, Việt Nam',
            N'Phường Ngũ Hành Sơn',
            N'Đà Nẵng',
            108.2446585,
            16.0444018,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Hugo Pickleball',
            N'Sân Hugo Pickleball, Đường số 7, Khu nhà ở Anh Dũng III, Khu đô thị Anh Dũng IV A, Phường Hưng Đạo, Thành phố Hải Phòng, 04907, Việt Nam',
            N'Phường Hưng Đạo',
            N'Hải Phòng',
            106.6956881,
            20.8140344,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Nam Phước Pickleball',
            N'Nam Phước Pickleball, 88, Nguyễn Huệ, Khu phố Tân Xuân 1, Phường Bình Phước, Đồng Xoài, Thành phố Đồng Nai, 67111, Việt Nam',
            N'Phường Bình Phước',
            N'Bình Phước',
            106.8986556,
            11.5227285,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'DSO Pickleball Nha Trang',
            N'DSO Pickleball Nha Trang, Đường Số 94, TDP Thái Thông 1, Phường Nam Nha Trang, Nha Trang, Tỉnh Khánh Hòa, 57124, Việt Nam',
            N'Phường Nam Nha Trang',
            N'Khánh Hòa',
            109.1710985,
            12.2442951,
            N'Pickleball',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Chuyền',
            N'Sân Bóng Chuyền, Đường Phụng Châu, Phường Chương Mỹ, Phượng Nghĩa, 13400, Việt Nam',
            N'Phường Chương Mỹ',
            N'Hà Nội',
            105.7069618,
            20.9481494,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng chuyền',
            N'Sân bóng chuyền, Ngõ 67 Phố Chùa Láng, Tổ dân phố 11, Phường Láng, Thành phố Hà Nội, 11528, Việt Nam',
            N'Phường Láng',
            N'Hà Nội',
            105.8065864,
            21.0224386,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng chuyền',
            N'Sân Bóng chuyền, Ngõ 87 Phố Lê Thanh Nghị, Bách Kinh Xây, Tổ dân phố 49, Phường Bạch Mai, Thành phố Hà Nội, 11618, Việt Nam',
            N'Phường Bạch Mai',
            N'Hà Nội',
            105.8439939,
            21.0005019,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng chuyền',
            N'Sân bóng chuyền, Hẻm 51 Đường 3 Tháng 2, Phường Tân An, Thành phố Cần Thơ, 94000, Việt Nam',
            N'Phường Tân An',
            N'Cần Thơ',
            105.7644952,
            10.0275246,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng chuyền',
            N'Sân bóng chuyền, Đường đi bộ nội bộ, Yên Mẫn, Tổ dân phố Yên Chung, Phường Kinh Bắc, Kinh Bắc, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Kinh Bắc',
            N'Bắc Ninh',
            106.0608661,
            21.191311,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Chuyền Phượng Đồng',
            N'Sân Bóng Chuyền Phượng Đồng, Đường Phụng Châu, Phường Chương Mỹ, Thành phố Hà Nội, 13400, Việt Nam',
            N'Phường Chương Mỹ',
            N'Hà Nội',
            105.7081332,
            20.9413536,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Chuyền Phượng Nghĩa',
            N'Sân Bóng Chuyền Phượng Nghĩa, Đường Phụng Châu, Phụng Châu, Phường Chương Mỹ, Thành phố Hà Nội, 13400, Việt Nam',
            N'Phường Chương Mỹ',
            N'Hà Nội',
            105.7099057,
            20.950333,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng chuyền hồ Đền Lừ',
            N'Sân bóng chuyền hồ Đền Lừ, KĐT Đền Lừ II, Khu Đô Thị Đền Lừ II, Kẻ Mơ, Phường Tương Mai, Thành phố Hà Nội, 11715, Việt Nam',
            N'Phường Tương Mai',
            N'Hà Nội',
            105.8570256,
            20.984323,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng chuyền khu phố 3',
            N'Sân bóng chuyền khu phố 3, Đường Số 9, Khu phố 25, Phường Hiệp Bình, Thành phố Hồ Chí Minh, 71318, Việt Nam',
            N'Phường Hiệp Bình',
            N'TP.HCM',
            106.7193542,
            10.8217351,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Chuyền UIT',
            N'Sân Bóng Chuyền UIT, Đường đến trạm xe bus, Khu đô thị Đại học Quốc gia Thành phố Hồ Chí Minh, Phường Linh Xuân, Thành phố Hồ Chí Minh, 71309, Việt Nam',
            N'Phường Linh Xuân',
            N'TP.HCM',
            106.8030771,
            10.8691473,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng chuyền S1',
            N'Sân bóng chuyền S1, Đường Cầu Vồng 2, Vinhomes Grand Park, Phường Long Bình, Thành phố Hồ Chí Minh, 71217, Việt Nam',
            N'Phường Long Bình',
            N'TP.HCM',
            106.8310979,
            10.8381438,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng chuyền S2-S3',
            N'Sân bóng chuyền S2-S3, Cầu Vồng, Vinhomes Grand Park, Phường Long Bình, Thành phố Hồ Chí Minh, 71217, Việt Nam',
            N'Phường Long Bình',
            N'TP.HCM',
            106.8331149,
            10.8380703,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng chuyền khoa Công Nghệ',
            N'Sân bóng chuyền khoa Công Nghệ, Đường Hồ Bún Xáng, Phường Ninh Kiều, Thành phố Cần Thơ, 94000, Việt Nam',
            N'Phường Ninh Kiều',
            N'Cần Thơ',
            105.7670344,
            10.033035,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Trung tâm Đào tạo bóng chuyền Thành phố Bắc Ninh',
            N'Trung tâm Đào tạo bóng chuyền Thành phố Bắc Ninh, Đường Lê Văn Thịnh, Tổ dân phố số 1, Phường Võ Cường, Kinh Bắc, Thành phố Bắc Ninh, Việt Nam',
            N'Phường Võ Cường',
            N'Bắc Ninh',
            106.0790273,
            21.1806496,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân bóng chuyền nông trường Thái Hiệp Thành',
            N'Sân bóng chuyền nông trường Thái Hiệp Thành, Bàu Cạn, Tân Thành, Xã Long Phước, Thành phố Đồng Nai, 76213, Việt Nam',
            N'',
            N'Đồng Nai',
            107.0510657,
            10.7194684,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Chuyền Thôn Cát',
            N'Sân Bóng Chuyền Thôn Cát, Đường tỉnh 385, Xã Lạc Đạo, Thôn Nghĩa Lộ, Thôn Bùng Đông, Đại Đồng, 17609, Việt Nam',
            N'Xã Lạc Đạo',
            N'Hà Nội',
            106.0342915,
            20.9883734,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Ngoc Trai Volleyball Court',
            N'Ngoc Trai Volleyball Court, Ngọc Trai 20, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9467688,
            20.9978024,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Ngoc Trai Volleyball Court',
            N'Ngoc Trai Volleyball Court, Đường Ngọc Trai, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9469534,
            20.9979327,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Ngoc Trai Volleyball Court',
            N'Ngoc Trai Volleyball Court, Ngọc Trai 9, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9469566,
            20.996624,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Ngoc Trai Volleyball Court',
            N'Ngoc Trai Volleyball Court, Ngọc Trai 3, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9482805,
            20.9943935,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sao Bien Volleyball Court 1',
            N'Sao Bien Volleyball Court 1, Sao Biển 11, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9561616,
            20.9967398,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'S2 Volleyball Court 7',
            N'S2 Volleyball Court 7, Đại Dương 2, Sapphire 2 Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9399491,
            20.992611,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'S2 Volleyball Court 1',
            N'S2 Volleyball Court 1, Đại Dương 8, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9402392,
            20.9913344,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'S1 Volleyball Court 5',
            N'S1 Volleyball Court 5, Hải Đăng 5, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9443972,
            20.9937334,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Zenpark Volleyball Court 1',
            N'Zenpark Volleyball Court 1, Biển Hồ 2, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9436806,
            21.0006794,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'S1 Volleyball Court 1',
            N'S1 Volleyball Court 1, Hải Đăng 5, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9411828,
            20.9951424,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'S1 Volleyball Court 4',
            N'S1 Volleyball Court 4, Ngõ 5 đường D, An Đào, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9437688,
            20.9969471,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'S2 Volleyball Court 6',
            N'S2 Volleyball Court 6, Đại Dương 8, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9425531,
            20.9904616,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'S1 Volleyball Court 2',
            N'S1 Volleyball Court 2, Hải Đăng 5, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9422866,
            20.9945929,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Bien Ho Volleyball Court 2',
            N'Bien Ho Volleyball Court 2, Đường Biển Hồ, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9442249,
            20.9970832,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Bien Ho Volleyball Court 1',
            N'Bien Ho Volleyball Court 1, Đường Biển Hồ, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.944324,
            20.9970536,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'S1 Volleyball Court 7',
            N'S1 Volleyball Court 7, Đường Hải Đăng, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.940274,
            20.9943002,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'S1 Volleyball Court 6',
            N'S1 Volleyball Court 6, Đường Hải Đăng, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.940202,
            20.9943417,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'S2 Volleyball Court 4',
            N'S2 Volleyball Court 4, Đường Hải Đăng, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9432975,
            20.9918062,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'S2 Volleyball Court 5',
            N'S2 Volleyball Court 5, Đường Hải Đăng, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9432533,
            20.9917376,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'S1 Volleyball Court 3',
            N'S1 Volleyball Court 3, Hải Đăng 1, Sapphire 1 Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9436164,
            20.9944299,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Pavilion Volleyball Court 1',
            N'Pavilion Volleyball Court 1, Biển Hồ 5, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9464781,
            21.0024663,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'S2 Volleyball Court 2',
            N'S2 Volleyball Court 2, Đường Hải Đăng, Sapphire 2 Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9412488,
            20.993284,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'S2 Volleyball Court 3',
            N'S2 Volleyball Court 3, Đường Hải Đăng, Sapphire 2 Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9411705,
            20.9933288,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Hai Au Volleyball Court 1',
            N'Hai Au Volleyball Court 1, Hải Âu 6, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9537536,
            20.9908028,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'San Ho Volleyball Court 1',
            N'San Ho Volleyball Court 1, San Hô 6, Vinhomes Ocean Park, Xã Gia Lâm, Thành phố Hà Nội, 12428, Việt Nam',
            N'Xã Gia Lâm',
            N'Hà Nội',
            105.9470901,
            20.9914002,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Volleyball asphalt field',
            N'Volleyball asphalt field, Quốc lộ 4A, Thất Khê, Xã Thất Khê, Tỉnh Lạng Sơn, Việt Nam',
            N'Thất Khê',
            N'Lạng Sơn',
            106.4686062,
            22.2573787,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        ),
(
            N'Sân Bóng Chuyền Phương Bản',
            N'Sân Bóng Chuyền Phương Bản, Đường Phương Bản, Phường Chương Mỹ, Thành phố Hà Nội, 13400, Việt Nam',
            N'Phường Chương Mỹ',
            N'Hà Nội',
            105.695129,
            20.951228,
            N'Bóng Chuyền',
            0,
            NULL,
            1
        );
END;
GO

-- 5.5. Dữ liệu 3 Gói Dịch Vụ Phần Mềm Quản Lý Sân (Goi_Dich_Vu)
IF NOT EXISTS (SELECT 1 FROM Goi_Dich_Vu)
BEGIN
    INSERT INTO Goi_Dich_Vu (
        ma_goi, ten_goi, mo_ta_ngan, gia_thang, so_san_toi_da,
        co_dashboard_chu_san, co_bao_cao_doanh_thu, co_man_hinh_quay_pos, co_voucher,
        danh_sach_tinh_nang, noi_bat, thu_tu, trang_thai
    )
    VALUES
    (
        'GOI_1_CO_BAN',
        N'Gói 1 - Cơ Bản',
        N'Phù hợp cho chủ sân quy mô nhỏ từ 1 đến 2 sân cần quản lý lịch và theo dõi doanh thu.',
        199000,
        2,
        1, 1, 0, 0,
        N'["Dashboard Chủ Sân riêng biệt","Quản lý tối đa 1 đến 2 sân con","Báo cáo doanh thu theo ngày / tuần / tháng","Nhận đặt sân Online & thanh toán VietQR tự động","Hiển thị trên Bản đồ 63 tỉnh Sport247"]',
        0, 1, 1
    ),
    (
        'GOI_2_TIEU_CHUAN',
        N'Gói 2 - Tiêu Chuẩn',
        N'Lựa chọn tối ưu cho cụm sân 1 đến 6 sân kết hợp vận hành nhân viên tại quầy POS.',
        399000,
        6,
        1, 1, 1, 0,
        N'["Dashboard Chủ Sân toàn diện","Quản lý từ 1 đến 6 sân con","Báo cáo doanh thu & đối soát thu hộ chi tiết","Có Màn hình quầy POS cho nhân viên (Check-in, bán nước)","Quản lý nhân viên ca trực & kho dịch vụ"]',
        1, 2, 1
    ),
    (
        'GOI_3_TOAN_DIEN',
        N'Gói 3 - Toàn Diện',
        N'Giải pháp cao cấp không giới hạn số sân, đầy đủ quầy POS và công cụ Voucher giữ chân khách.',
        699000,
        NULL,
        1, 1, 1, 1,
        N'["Dashboard Chủ Sân & hỗ trợ đa cơ sở","Quản lý KHÔNG GIỚI HẠN số lượng sân","Báo cáo doanh thu chuyên sâu & hợp đồng lịch cố định","Có Màn hình quầy POS cho nhân viên","Thêm tính năng Voucher & mã khuyến mãi riêng theo cơ sở"]',
        0, 3, 1
    );
END;
GO

-- Gán gói mặc định (Gói 3) cho các cơ sở đối tác khởi tạo ban đầu nếu chưa gắn gói
UPDATE Co_So
SET ma_goi_dich_vu = (SELECT TOP 1 id FROM Goi_Dich_Vu WHERE ma_goi = 'GOI_3_TOAN_DIEN')
WHERE (ISNULL(da_lien_ket, 0) = 1 OR ma_chu_san IS NOT NULL) AND ma_goi_dich_vu IS NULL;
GO

-- Đồng bộ vai trò CHU_SAN cho những tài khoản đang đứng tên chủ sở hữu Cơ sở đã liên kết/gán gói
UPDATE Nguoi_Dung
SET MaVaiTro = (SELECT TOP 1 MaVaiTro FROM Vai_Tro WHERE UPPER(TenVaiTro) = 'CHU_SAN')
WHERE (MaVaiTro IS NULL OR MaVaiTro = 3)
  AND EXISTS (
      SELECT 1 FROM Co_So cs
      WHERE cs.ma_chu_san = Nguoi_Dung.id
        AND cs.trang_thai = 1
        AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_goi_dich_vu IS NOT NULL)
  )
  AND EXISTS (SELECT 1 FROM Vai_Tro WHERE UPPER(TenVaiTro) = 'CHU_SAN');
GO
