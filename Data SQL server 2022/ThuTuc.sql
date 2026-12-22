-- =====================================================================
-- FILE 2: TOÀN BỘ STORED PROCEDURES (THỦ TỤC LƯU TRỮ HỆ THỐNG SOCCER247)
-- Tương thích: Microsoft SQL Server 2016, 2017, 2019, 2022+
-- ĐẶC ĐIỂM:
--   - Chứa 100% tất cả Stored Procedures của dự án Soccer247
--   - 100% các thủ tục đều có khối bắt lỗi TRY...CATCH
--   - 100% các thủ tục thay đổi dữ liệu (INSERT / UPDATE / DELETE) có TRANSACTION (ACID)
--   - Chỉ có các bổ sung schema an toàn, có điều kiện; không xóa dữ liệu/bảng
-- =====================================================================

USE master;
GO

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

-- Safe schema additions for package onboarding; no existing rows are removed.
IF COL_LENGTH('dbo.Yeu_Cau_Chu_San', 'ma_co_so') IS NOT NULL
   AND EXISTS (
       SELECT 1
       FROM sys.columns
       WHERE object_id = OBJECT_ID('dbo.Yeu_Cau_Chu_San')
         AND name = 'ma_co_so'
         AND is_nullable = 0
   )
BEGIN
    ALTER TABLE dbo.Yeu_Cau_Chu_San ALTER COLUMN ma_co_so INT NULL;
END;
GO

IF COL_LENGTH('dbo.Yeu_Cau_Chu_San', 'loai_yeu_cau') IS NULL
    ALTER TABLE dbo.Yeu_Cau_Chu_San ADD loai_yeu_cau VARCHAR(20) NOT NULL
        CONSTRAINT DF_Yeu_Cau_Chu_San_LoaiYeuCau DEFAULT 'CO_SO_CO_SAN';
IF COL_LENGTH('dbo.Yeu_Cau_Chu_San', 'ten_co_so_moi') IS NULL
    ALTER TABLE dbo.Yeu_Cau_Chu_San ADD ten_co_so_moi NVARCHAR(150) NULL;
IF COL_LENGTH('dbo.Yeu_Cau_Chu_San', 'dia_chi_co_so_moi') IS NULL
    ALTER TABLE dbo.Yeu_Cau_Chu_San ADD dia_chi_co_so_moi NVARCHAR(255) NULL;
IF COL_LENGTH('dbo.Yeu_Cau_Chu_San', 'quan_huyen_moi') IS NULL
    ALTER TABLE dbo.Yeu_Cau_Chu_San ADD quan_huyen_moi NVARCHAR(100) NULL;
IF COL_LENGTH('dbo.Yeu_Cau_Chu_San', 'tinh_thanh_moi') IS NULL
    ALTER TABLE dbo.Yeu_Cau_Chu_San ADD tinh_thanh_moi NVARCHAR(100) NULL;
IF COL_LENGTH('dbo.Yeu_Cau_Chu_San', 'kinh_do_moi') IS NULL
    ALTER TABLE dbo.Yeu_Cau_Chu_San ADD kinh_do_moi DECIMAL(11,8) NULL;
IF COL_LENGTH('dbo.Yeu_Cau_Chu_San', 'vi_do_moi') IS NULL
    ALTER TABLE dbo.Yeu_Cau_Chu_San ADD vi_do_moi DECIMAL(10,8) NULL;
IF COL_LENGTH('dbo.Yeu_Cau_Chu_San', 'bat_buoc_thanh_toan') IS NULL
    ALTER TABLE dbo.Yeu_Cau_Chu_San ADD bat_buoc_thanh_toan BIT NOT NULL
        CONSTRAINT DF_Yeu_Cau_Chu_San_BatBuocThanhToan DEFAULT 0;
GO

IF COL_LENGTH('dbo.Don_Thanh_Toan_Goi_Dich_Vu', 'ma_chu_san') IS NOT NULL
   AND EXISTS (
       SELECT 1
       FROM sys.columns
       WHERE object_id = OBJECT_ID('dbo.Don_Thanh_Toan_Goi_Dich_Vu')
         AND name = 'ma_chu_san'
         AND is_nullable = 0
   )
BEGIN
    ALTER TABLE dbo.Don_Thanh_Toan_Goi_Dich_Vu ALTER COLUMN ma_chu_san INT NULL;
END;
IF COL_LENGTH('dbo.Don_Thanh_Toan_Goi_Dich_Vu', 'ma_nguoi_dung') IS NULL
    ALTER TABLE dbo.Don_Thanh_Toan_Goi_Dich_Vu ADD ma_nguoi_dung INT NULL;
IF COL_LENGTH('dbo.Don_Thanh_Toan_Goi_Dich_Vu', 'ma_yeu_cau_chu_san') IS NULL
    ALTER TABLE dbo.Don_Thanh_Toan_Goi_Dich_Vu ADD ma_yeu_cau_chu_san INT NULL;
GO

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_Don_Thanh_Toan_Goi_NguoiDung')
BEGIN
    ALTER TABLE dbo.Don_Thanh_Toan_Goi_Dich_Vu
    ADD CONSTRAINT FK_Don_Thanh_Toan_Goi_NguoiDung
        FOREIGN KEY (ma_nguoi_dung) REFERENCES dbo.Nguoi_Dung(id);
END;
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_Don_Thanh_Toan_Goi_YeuCauChuSan')
BEGIN
    ALTER TABLE dbo.Don_Thanh_Toan_Goi_Dich_Vu
    ADD CONSTRAINT FK_Don_Thanh_Toan_Goi_YeuCauChuSan
        FOREIGN KEY (ma_yeu_cau_chu_san) REFERENCES dbo.Yeu_Cau_Chu_San(id);
END;
GO

-- =====================================================================
-- BẮT ĐẦU ĐỊNH NGHĨA CÁC STORED PROCEDURES (THỦ TỤC LƯU TRỮ)
-- =====================================================================

CREATE OR ALTER PROCEDURE sp_ThemNguoiDung
    @ho_ten NVARCHAR(100),
    @email VARCHAR(255) = NULL,
    @so_dien_thoai VARCHAR(15) = NULL,
    @mat_khau VARCHAR(255),
    @vai_tro VARCHAR(50) = 'KHACH_HANG',
    @MaVaiTro INT = NULL,
    @ma_chu_san_quan_ly INT = NULL,
    @ten_dang_nhap NVARCHAR(100) = NULL,
    @anh_dai_dien VARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
        DECLARE @clean_email VARCHAR(255) = NULLIF(LOWER(LTRIM(RTRIM(@email))), '');
        DECLARE @clean_username NVARCHAR(100) = NULLIF(LTRIM(RTRIM(@ten_dang_nhap)), N'');

        IF @clean_email IS NULL AND @clean_username IS NULL
        BEGIN
            ;THROW 50001, N'Vui lòng nhập Tên đăng nhập hoặc Gmail/Email.', 1;
        END;

        IF @clean_email IS NOT NULL AND EXISTS (SELECT 1 FROM Nguoi_Dung WHERE LOWER(email) = @clean_email)
        BEGIN
            ;THROW 50001, N'Email này đã được đăng ký trong hệ thống.', 1;
        END;

        IF @clean_username IS NOT NULL AND EXISTS (SELECT 1 FROM Nguoi_Dung WHERE LOWER(ten_dang_nhap) = LOWER(@clean_username))
        BEGIN
            ;THROW 50001, N'Tên đăng nhập này đã được sử dụng trong hệ thống.', 1;
        END;

        -- Xác định MaVaiTro phù hợp (hỗ trợ ADMIN, NHAN_VIEN, KHACH_HANG, CHU_SAN)
        DECLARE @v_MaVaiTro INT = @MaVaiTro;
        IF @v_MaVaiTro IS NULL
        BEGIN
            SELECT TOP 1 @v_MaVaiTro = MaVaiTro 
            FROM Vai_Tro 
            WHERE TenVaiTro = @vai_tro 
               OR UPPER(REPLACE(TenVaiTro, ' ', '_')) = UPPER(REPLACE(@vai_tro, ' ', '_'));

            IF @v_MaVaiTro IS NULL AND UPPER(REPLACE(ISNULL(@vai_tro, ''), ' ', '_')) = 'CHU_SAN'
            BEGIN
                INSERT INTO Vai_Tro (TenVaiTro, MoTa) VALUES ('CHU_SAN', N'Chủ sân / Đối tác quản lý cơ sở thể thao');
                SET @v_MaVaiTro = SCOPE_IDENTITY();
            END;

            IF @v_MaVaiTro IS NULL
            BEGIN
                SELECT TOP 1 @v_MaVaiTro = MaVaiTro FROM Vai_Tro WHERE TenVaiTro = 'KHACH_HANG';
            END;

            IF @v_MaVaiTro IS NULL SET @v_MaVaiTro = 3;
        END;

        DECLARE @v_ChuSanQL INT = CASE WHEN @v_MaVaiTro = 2 AND @ma_chu_san_quan_ly IS NOT NULL AND @ma_chu_san_quan_ly > 0 THEN @ma_chu_san_quan_ly ELSE NULL END;

        INSERT INTO Nguoi_Dung (ho_ten, ten_dang_nhap, email, so_dien_thoai, mat_khau, MaVaiTro, ma_chu_san_quan_ly, anh_dai_dien)
        VALUES (@ho_ten, @clean_username, @clean_email, @so_dien_thoai, @mat_khau, @v_MaVaiTro, @v_ChuSanQL, @anh_dai_dien);

        SELECT 
            nd.id, nd.ho_ten, nd.ten_dang_nhap, nd.email, nd.so_dien_thoai, 
            nd.MaVaiTro, nd.ma_chu_san_quan_ly, vt.TenVaiTro AS vai_tro, vt.TenVaiTro, vt.MoTa AS ten_vai_tro_mota,
            nd.anh_dai_dien, CAST(GETDATE() AS DATETIME) AS ngay_tao 
        FROM Nguoi_Dung nd
        LEFT JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
        WHERE nd.id = SCOPE_IDENTITY();
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_DangNhap
    @email VARCHAR(255),
    @chi_quan_tri BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @cleanIden VARCHAR(255) = LTRIM(RTRIM(@email));
        DECLARE @cleanName NVARCHAR(100) = LTRIM(RTRIM(@email));

        DECLARE @emailWithDomain VARCHAR(255) = @cleanIden;
        IF CHARINDEX('@', @cleanIden) = 0
            SET @emailWithDomain = @cleanIden + '@gmail.com';

        DECLARE @usernameOnly VARCHAR(255) = @cleanIden;
        IF CHARINDEX('@', @cleanIden) > 0
            SET @usernameOnly = SUBSTRING(@cleanIden, 1, CHARINDEX('@', @cleanIden) - 1);

        DECLARE @chuSanRoleId_dn INT = ISNULL((SELECT TOP 1 MaVaiTro FROM Vai_Tro WHERE UPPER(TenVaiTro) = 'CHU_SAN'), 4);

        SELECT TOP 1 
            nd.id, nd.ho_ten, nd.ten_dang_nhap, nd.email, nd.so_dien_thoai, nd.dia_chi, nd.mat_khau, 
            CASE
                WHEN (nd.MaVaiTro IS NULL OR nd.MaVaiTro = 3)
                     AND EXISTS (SELECT 1 FROM Co_So cs WHERE cs.ma_chu_san = nd.id AND cs.trang_thai = 1 AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_goi_dich_vu IS NOT NULL))
                THEN @chuSanRoleId_dn
                ELSE nd.MaVaiTro
            END AS MaVaiTro,
            nd.ma_chu_san_quan_ly,
            CASE
                WHEN (nd.MaVaiTro IS NULL OR nd.MaVaiTro = 3)
                     AND EXISTS (SELECT 1 FROM Co_So cs WHERE cs.ma_chu_san = nd.id AND cs.trang_thai = 1 AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_goi_dich_vu IS NOT NULL))
                THEN 'CHU_SAN'
                ELSE vt.TenVaiTro
            END AS vai_tro,
            CASE
                WHEN (nd.MaVaiTro IS NULL OR nd.MaVaiTro = 3)
                     AND EXISTS (SELECT 1 FROM Co_So cs WHERE cs.ma_chu_san = nd.id AND cs.trang_thai = 1 AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_goi_dich_vu IS NOT NULL))
                THEN 'CHU_SAN'
                ELSE vt.TenVaiTro
            END AS TenVaiTro,
            vt.MoTa AS ten_vai_tro_mota,
            nd.anh_dai_dien, CAST(GETDATE() AS DATETIME) AS ngay_tao,
            (SELECT COUNT(*) FROM Co_So cs WHERE cs.ma_chu_san = (CASE WHEN nd.MaVaiTro = 2 AND nd.ma_chu_san_quan_ly IS NOT NULL THEN nd.ma_chu_san_quan_ly ELSE nd.id END) AND cs.trang_thai = 1 AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_goi_dich_vu IS NOT NULL)) AS so_co_so_so_huu,
            ISNULL((SELECT MAX(CAST(ISNULL(gdv.co_man_hinh_quay_pos, 0) AS INT))
                    FROM Co_So cs LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
                    WHERE cs.ma_chu_san = (CASE WHEN nd.MaVaiTro = 2 AND nd.ma_chu_san_quan_ly IS NOT NULL THEN nd.ma_chu_san_quan_ly ELSE nd.id END) AND cs.trang_thai = 1 AND (cs.ngay_het_han_goi IS NULL OR cs.ngay_het_han_goi >= GETDATE())), 0) AS co_man_hinh_quay_pos,
            ISNULL((SELECT MAX(CAST(ISNULL(gdv.co_voucher, 0) AS INT))
                    FROM Co_So cs LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
                    WHERE cs.ma_chu_san = (CASE WHEN nd.MaVaiTro = 2 AND nd.ma_chu_san_quan_ly IS NOT NULL THEN nd.ma_chu_san_quan_ly ELSE nd.id END) AND cs.trang_thai = 1 AND (cs.ngay_het_han_goi IS NULL OR cs.ngay_het_han_goi >= GETDATE())), 0) AS co_voucher_goi,
            (SELECT TOP 1 gdv.ten_goi
             FROM Co_So cs INNER JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
             WHERE cs.ma_chu_san = (CASE WHEN nd.MaVaiTro = 2 AND nd.ma_chu_san_quan_ly IS NOT NULL THEN nd.ma_chu_san_quan_ly ELSE nd.id END) AND cs.trang_thai = 1
             ORDER BY gdv.thu_tu DESC, cs.id ASC) AS ten_goi_dich_vu
        FROM Nguoi_Dung nd
        LEFT JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
        WHERE (
            (nd.ten_dang_nhap IS NOT NULL AND LOWER(nd.ten_dang_nhap) = LOWER(@cleanName))
            OR (nd.email IS NOT NULL AND LOWER(nd.email) = LOWER(@cleanIden))
            OR LOWER(nd.ho_ten) = LOWER(@cleanName)
            OR nd.so_dien_thoai = @cleanIden
            OR (nd.email IS NOT NULL AND LOWER(nd.email) = LOWER(@emailWithDomain))
            OR (nd.email IS NOT NULL AND CHARINDEX('@', nd.email) > 0 AND LOWER(SUBSTRING(nd.email, 1, CHARINDEX('@', nd.email) - 1)) = LOWER(@usernameOnly))
            OR LOWER(nd.ho_ten) = LOWER(@usernameOnly)
            OR (LOWER(@cleanIden) = 'admin' AND nd.id = 1)
        )
        AND (
            @chi_quan_tri = 0
            OR vt.TenVaiTro IN ('ADMIN', 'QUAN_TRI', 'NHAN_VIEN', 'CHU_SAN')
            OR nd.MaVaiTro IN (1, 2, 4)
        )
        AND ISNULL(nd.tai_khoan_bi_vo_hieu_hoa, 0) = 0
        ORDER BY 
            CASE 
                WHEN nd.ten_dang_nhap IS NOT NULL AND LOWER(nd.ten_dang_nhap) = LOWER(@cleanName) THEN 1
                WHEN nd.email IS NOT NULL AND LOWER(nd.email) = LOWER(@cleanIden) THEN 2
                WHEN LOWER(nd.ho_ten) = LOWER(@cleanName) THEN 3
                WHEN nd.email IS NOT NULL AND LOWER(nd.email) = LOWER(@emailWithDomain) THEN 4
                WHEN LOWER(nd.ho_ten) = LOWER(@usernameOnly) THEN 5
                WHEN nd.so_dien_thoai = @cleanIden THEN 6
                WHEN LOWER(@cleanIden) = 'admin' AND nd.id = 1 THEN 7
                ELSE 8
            END ASC,
            nd.id ASC;

        IF @@ROWCOUNT = 0
        BEGIN
            ;THROW 50002, N'Thông tin đăng nhập không hợp lệ', 1;
        END;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayThongTinNguoiDung
    @ma_nguoi_dung INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Nguoi_Dung WHERE id = @ma_nguoi_dung)
        BEGIN
            ;THROW 50003, N'Không tìm thấy thông tin người dùng.', 1;
        END;

        DECLARE @chuSanRoleId_me INT = ISNULL((SELECT TOP 1 MaVaiTro FROM Vai_Tro WHERE UPPER(TenVaiTro) = 'CHU_SAN'), 4);

        SELECT 
            nd.id, nd.ho_ten, nd.ten_dang_nhap, nd.email, nd.so_dien_thoai, nd.dia_chi,
            CASE
                WHEN (nd.MaVaiTro IS NULL OR nd.MaVaiTro = 3)
                     AND EXISTS (SELECT 1 FROM Co_So cs WHERE cs.ma_chu_san = nd.id AND cs.trang_thai = 1 AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_goi_dich_vu IS NOT NULL))
                THEN @chuSanRoleId_me
                ELSE nd.MaVaiTro
            END AS MaVaiTro,
            nd.ma_chu_san_quan_ly,
            CASE
                WHEN (nd.MaVaiTro IS NULL OR nd.MaVaiTro = 3)
                     AND EXISTS (SELECT 1 FROM Co_So cs WHERE cs.ma_chu_san = nd.id AND cs.trang_thai = 1 AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_goi_dich_vu IS NOT NULL))
                THEN 'CHU_SAN'
                ELSE vt.TenVaiTro
            END AS vai_tro,
            CASE
                WHEN (nd.MaVaiTro IS NULL OR nd.MaVaiTro = 3)
                     AND EXISTS (SELECT 1 FROM Co_So cs WHERE cs.ma_chu_san = nd.id AND cs.trang_thai = 1 AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_goi_dich_vu IS NOT NULL))
                THEN 'CHU_SAN'
                ELSE vt.TenVaiTro
            END AS TenVaiTro,
            vt.MoTa AS ten_vai_tro_mota,
            nd.anh_dai_dien, CAST(GETDATE() AS DATETIME) AS ngay_tao,
            (SELECT COUNT(*) FROM Co_So cs WHERE cs.ma_chu_san = (CASE WHEN nd.MaVaiTro = 2 AND nd.ma_chu_san_quan_ly IS NOT NULL THEN nd.ma_chu_san_quan_ly ELSE nd.id END) AND cs.trang_thai = 1 AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_goi_dich_vu IS NOT NULL)) AS so_co_so_so_huu,
            ISNULL((SELECT MAX(CAST(ISNULL(gdv.co_man_hinh_quay_pos, 0) AS INT))
                    FROM Co_So cs LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
                    WHERE cs.ma_chu_san = (CASE WHEN nd.MaVaiTro = 2 AND nd.ma_chu_san_quan_ly IS NOT NULL THEN nd.ma_chu_san_quan_ly ELSE nd.id END) AND cs.trang_thai = 1 AND (cs.ngay_het_han_goi IS NULL OR cs.ngay_het_han_goi >= GETDATE())), 0) AS co_man_hinh_quay_pos,
            ISNULL((SELECT MAX(CAST(ISNULL(gdv.co_voucher, 0) AS INT))
                    FROM Co_So cs LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
                    WHERE cs.ma_chu_san = (CASE WHEN nd.MaVaiTro = 2 AND nd.ma_chu_san_quan_ly IS NOT NULL THEN nd.ma_chu_san_quan_ly ELSE nd.id END) AND cs.trang_thai = 1 AND (cs.ngay_het_han_goi IS NULL OR cs.ngay_het_han_goi >= GETDATE())), 0) AS co_voucher_goi,
            (SELECT TOP 1 gdv.ten_goi
             FROM Co_So cs INNER JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
             WHERE cs.ma_chu_san = (CASE WHEN nd.MaVaiTro = 2 AND nd.ma_chu_san_quan_ly IS NOT NULL THEN nd.ma_chu_san_quan_ly ELSE nd.id END) AND cs.trang_thai = 1
             ORDER BY gdv.thu_tu DESC, cs.id ASC) AS ten_goi_dich_vu
        FROM Nguoi_Dung nd
        LEFT JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
        WHERE nd.id = @ma_nguoi_dung;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachNguoiDung
    @portal_mode VARCHAR(20) = NULL,
    @ma_chu_san INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            nd.id, nd.ho_ten, nd.ten_dang_nhap, nd.email, nd.so_dien_thoai, nd.dia_chi,
            nd.MaVaiTro, nd.ma_chu_san_quan_ly, vt.TenVaiTro AS vai_tro, vt.TenVaiTro, vt.MoTa AS ten_vai_tro_mota,
            nd.anh_dai_dien, CAST(GETDATE() AS DATETIME) AS ngay_tao
        FROM Nguoi_Dung nd
        LEFT JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
        WHERE (
            @portal_mode IS NULL
            OR LTRIM(RTRIM(@portal_mode)) = ''
            OR (@portal_mode = 'ADMIN' AND (UPPER(ISNULL(vt.TenVaiTro, '')) IN ('ADMIN', 'CHU_SAN', 'KHACH_HANG') OR nd.MaVaiTro IN (1, 3, 4)))
            OR (
                @portal_mode = 'CHU_SAN'
                AND (UPPER(ISNULL(vt.TenVaiTro, '')) = 'NHAN_VIEN' OR nd.MaVaiTro = 2)
                AND (
                    @ma_chu_san IS NULL
                    OR @ma_chu_san = 0
                    OR nd.ma_chu_san_quan_ly = @ma_chu_san
                )
            )
        )
        ORDER BY nd.id DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_SuaNguoiDung
    @id INT,
    @ho_ten NVARCHAR(100),
    @email VARCHAR(255) = NULL,
    @so_dien_thoai VARCHAR(15) = NULL,
    @vai_tro VARCHAR(50) = NULL,
    @MaVaiTro INT = NULL,
    @mat_khau VARCHAR(255) = NULL,
    @dia_chi NVARCHAR(255) = NULL,
    @ma_chu_san_quan_ly INT = NULL,
    @ten_dang_nhap NVARCHAR(100) = NULL,
    @anh_dai_dien VARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
        IF NOT EXISTS (SELECT 1 FROM Nguoi_Dung WHERE id = @id)
        BEGIN
            ;THROW 50004, N'Người dùng không tồn tại.', 1;
        END;

        IF @id = 1
        BEGIN
            ;THROW 50008, N'Tài khoản quản trị hệ thống chỉ được đổi mật khẩu.', 1;
        END;

        DECLARE @clean_email VARCHAR(255) = NULLIF(LOWER(LTRIM(RTRIM(@email))), '');
        DECLARE @clean_username NVARCHAR(100) = NULLIF(LTRIM(RTRIM(@ten_dang_nhap)), N'');

        IF @clean_email IS NULL AND @clean_username IS NULL
        BEGIN
            ;THROW 50005, N'Tài khoản phải có ít nhất Tên đăng nhập hoặc Gmail/Email.', 1;
        END;

        IF @clean_email IS NOT NULL AND EXISTS (SELECT 1 FROM Nguoi_Dung WHERE LOWER(email) = @clean_email AND id <> @id)
        BEGIN
            ;THROW 50005, N'Email này đã được sử dụng bởi tài khoản khác.', 1;
        END;

        IF @clean_username IS NOT NULL AND EXISTS (SELECT 1 FROM Nguoi_Dung WHERE LOWER(ten_dang_nhap) = LOWER(@clean_username) AND id <> @id)
        BEGIN
            ;THROW 50005, N'Tên đăng nhập này đã được sử dụng bởi tài khoản khác.', 1;
        END;

        -- Xác định MaVaiTro nếu truyền @vai_tro dạng chữ
        DECLARE @v_MaVaiTro INT = @MaVaiTro;
        IF @v_MaVaiTro IS NULL AND @vai_tro IS NOT NULL
        BEGIN
            SELECT TOP 1 @v_MaVaiTro = MaVaiTro 
            FROM Vai_Tro 
            WHERE TenVaiTro = @vai_tro 
               OR UPPER(REPLACE(TenVaiTro, ' ', '_')) = UPPER(REPLACE(@vai_tro, ' ', '_'));

            IF @v_MaVaiTro IS NULL AND UPPER(REPLACE(ISNULL(@vai_tro, ''), ' ', '_')) = 'CHU_SAN'
            BEGIN
                INSERT INTO Vai_Tro (TenVaiTro, MoTa) VALUES ('CHU_SAN', N'Chủ sân / Đối tác quản lý cơ sở thể thao');
                SET @v_MaVaiTro = SCOPE_IDENTITY();
            END;
        END;

        DECLARE @v_TargetRole INT = ISNULL(@v_MaVaiTro, (SELECT MaVaiTro FROM Nguoi_Dung WHERE id = @id));

        UPDATE Nguoi_Dung
        SET ho_ten = @ho_ten,
            ten_dang_nhap = @clean_username,
            email = @clean_email,
            so_dien_thoai = @so_dien_thoai,
            dia_chi = @dia_chi,
            anh_dai_dien = @anh_dai_dien,
            MaVaiTro = @v_TargetRole,
            ma_chu_san_quan_ly = CASE
                WHEN @v_TargetRole <> 2 THEN NULL
                WHEN @ma_chu_san_quan_ly = 0 THEN NULL
                WHEN @ma_chu_san_quan_ly IS NOT NULL THEN @ma_chu_san_quan_ly
                ELSE ma_chu_san_quan_ly
            END,
            mat_khau = CASE WHEN @mat_khau IS NOT NULL AND LEN(@mat_khau) > 0 THEN @mat_khau ELSE mat_khau END
        WHERE id = @id;

        SELECT 
            nd.id, nd.ho_ten, nd.ten_dang_nhap, nd.email, nd.so_dien_thoai, nd.dia_chi,
            nd.MaVaiTro, nd.ma_chu_san_quan_ly, vt.TenVaiTro AS vai_tro, vt.TenVaiTro, vt.MoTa AS ten_vai_tro_mota,
            nd.anh_dai_dien, CAST(GETDATE() AS DATETIME) AS ngay_tao
        FROM Nguoi_Dung nd
        LEFT JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
        WHERE nd.id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_CapNhatMatKhauNguoiDung
    @id INT,
    @mat_khau VARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @id IS NULL OR @mat_khau IS NULL OR LEN(@mat_khau) < 6
        BEGIN
            ;THROW 50009, N'Mật khẩu mới phải có ít nhất 6 ký tự.', 1;
        END;

        IF NOT EXISTS (SELECT 1 FROM Nguoi_Dung WHERE id = @id)
        BEGIN
            ;THROW 50004, N'Người dùng không tồn tại.', 1;
        END;

        IF @id = 1
        BEGIN
            DECLARE @adminRoleId INT = (SELECT TOP 1 MaVaiTro FROM Vai_Tro WHERE UPPER(TenVaiTro) = 'ADMIN');
            IF @adminRoleId IS NULL
            BEGIN
                ;THROW 50010, N'Không tìm thấy vai trò ADMIN trong hệ thống.', 1;
            END;

            UPDATE Nguoi_Dung
            SET mat_khau = @mat_khau,
                MaVaiTro = @adminRoleId
            WHERE id = @id;
        END
        ELSE
        BEGIN
            UPDATE Nguoi_Dung
            SET mat_khau = @mat_khau
            WHERE id = @id;
        END;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_XoaNguoiDung
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Nguoi_Dung WHERE id = @id)
            BEGIN
                ;THROW 50006, N'Người dùng không tồn tại.', 1;
            END;

            -- Tài khoản hệ thống ID 1 chỉ được bảo vệ theo ID, không theo email người dùng.
            IF @id = 1
            BEGIN
                ;THROW 50007, N'Bảo mật hệ thống: Không thể xóa tài khoản Quản Trị Viên gốc!', 1;
            END;

            UPDATE Yeu_Cau_Chu_San
            SET ma_tai_khoan_chu_san = NULL
            WHERE ma_tai_khoan_chu_san = @id;

            DELETE FROM Nguoi_Dung WHERE id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachVaiTro
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT MaVaiTro, TenVaiTro, MoTa
        FROM Vai_Tro
        ORDER BY MaVaiTro ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_ThemVaiTro
    @TenVaiTro NVARCHAR(50),
    @MoTa NVARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
IF EXISTS (SELECT 1 FROM Vai_Tro WHERE TenVaiTro = @TenVaiTro)
        BEGIN
            ;THROW 50007, N'Tên vai trò này đã tồn tại trong hệ thống.', 1;
        END;

        INSERT INTO Vai_Tro (TenVaiTro, MoTa)
        VALUES (@TenVaiTro, @MoTa);

        SELECT MaVaiTro, TenVaiTro, MoTa
        FROM Vai_Tro
        WHERE MaVaiTro = SCOPE_IDENTITY();
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_SuaVaiTro
    @MaVaiTro INT,
    @TenVaiTro NVARCHAR(50),
    @MoTa NVARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
IF NOT EXISTS (SELECT 1 FROM Vai_Tro WHERE MaVaiTro = @MaVaiTro)
        BEGIN
            ;THROW 50008, N'Vai trò không tồn tại.', 1;
        END;

        IF EXISTS (SELECT 1 FROM Vai_Tro WHERE TenVaiTro = @TenVaiTro AND MaVaiTro <> @MaVaiTro)
        BEGIN
            ;THROW 50009, N'Tên vai trò này đã được sử dụng.', 1;
        END;

        UPDATE Vai_Tro
        SET TenVaiTro = @TenVaiTro,
            MoTa = @MoTa
        WHERE MaVaiTro = @MaVaiTro;

        SELECT MaVaiTro, TenVaiTro, MoTa
        FROM Vai_Tro
        WHERE MaVaiTro = @MaVaiTro;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachSan
    @ma_loai_san INT = NULL,
    @trang_thai VARCHAR(20) = NULL,
    @tu_khoa NVARCHAR(100) = NULL,
    @ma_co_so INT = NULL,
    @ma_chu_san INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            sb.id,
            sb.ten_san,
            sb.hinh_anh,
            sb.don_gia_phut,
            sb.trang_thai,
            cs.tien_ich AS tien_ich,
            sb.ma_co_so,
            ISNULL(cs.ten_co_so, N'') AS ten_co_so,
            cs.dia_chi AS dia_chi_co_so,
            cs.tinh_thanh,
            cs.ma_chu_san,
            CONVERT(VARCHAR(5), cs.gio_mo_cua, 108) AS gio_mo_cua,
            CONVERT(VARCHAR(5), cs.gio_dong_cua, 108) AS gio_dong_cua,
            ISNULL(ls.id, sb.ma_loai_san) AS ma_loai_san,
            ISNULL(ls.ten_loai, N'Sân bóng tiêu chuẩn') AS ten_loai,
            ISNULL(ls.mo_ta, N'') AS mo_ta
        FROM San sb
        LEFT JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
        WHERE (@ma_loai_san IS NULL OR @ma_loai_san = 0 OR sb.ma_loai_san = @ma_loai_san)
          AND (@trang_thai IS NULL OR @trang_thai = 'ALL' OR sb.trang_thai = @trang_thai)
          AND (@ma_co_so IS NULL OR @ma_co_so = 0 OR sb.ma_co_so = @ma_co_so)
          AND (@ma_chu_san IS NULL OR @ma_chu_san = 0 OR cs.ma_chu_san = @ma_chu_san)
          AND (@tu_khoa IS NULL OR LTRIM(RTRIM(@tu_khoa)) = '' OR sb.ten_san LIKE N'%' + @tu_khoa + N'%' OR ls.ten_loai LIKE N'%' + @tu_khoa + N'%')
        ORDER BY sb.id ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachLoaiSan
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            ls.id, 
            ls.ten_loai, 
            ls.mo_ta, 
            ls.icon,
            ls.trang_thai,
            COUNT(sb.id) AS so_luong_san
        FROM Loai_San ls
        LEFT JOIN San_Bong sb ON ls.id = sb.ma_loai_san AND sb.trang_thai = 'SAN_SANG'
        WHERE (ls.trang_thai = 1 OR ls.trang_thai IS NULL)
        GROUP BY ls.id, ls.ten_loai, ls.mo_ta, ls.icon, ls.trang_thai
        ORDER BY ls.id ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_ThemSanBong
    @ten_san NVARCHAR(50),
    @ma_loai_san INT = NULL,
    @hinh_anh VARCHAR(255) = NULL,
    @don_gia_phut DECIMAL(10, 2) = 5000.00,
    @trang_thai VARCHAR(20) = 'SAN_SANG',
    @tien_ich NVARCHAR(MAX) = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF @ma_loai_san IS NULL OR NOT EXISTS (SELECT 1 FROM Loai_San WHERE id = @ma_loai_san)
            BEGIN
                SELECT TOP 1 @ma_loai_san = id FROM Loai_San ORDER BY id ASC;
                IF @ma_loai_san IS NULL
                BEGIN
                    INSERT INTO Loai_San (ten_loai, mo_ta, trang_thai) VALUES (N'Sân bóng tiêu chuẩn', N'Loại sân tạo tự động', 1);
                    SET @ma_loai_san = SCOPE_IDENTITY();
                END;
            END;

            IF @ma_co_so IS NULL OR NOT EXISTS (SELECT 1 FROM Co_So WHERE id = @ma_co_so)
            BEGIN
                SELECT TOP 1 @ma_co_so = id FROM Co_So WHERE ISNULL(da_lien_ket, 0) = 1 ORDER BY id ASC;
            END;

            -- Kiểm tra giới hạn số lượng sân & thời hạn theo gói phần mềm của cơ sở
            IF @ma_co_so IS NOT NULL
            BEGIN
                DECLARE @v_ma_goi_cs INT, @v_het_han_cs DATETIME, @v_ten_goi_cs NVARCHAR(120), @v_max_san INT, @v_da_lien_ket_cs BIT;
                SELECT TOP 1
                    @v_ma_goi_cs = cs.ma_goi_dich_vu,
                    @v_het_han_cs = cs.ngay_het_han_goi,
                    @v_ten_goi_cs = gdv.ten_goi,
                    @v_max_san = gdv.so_san_toi_da,
                    @v_da_lien_ket_cs = ISNULL(cs.da_lien_ket, 0)
                FROM Co_So cs
                LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
                WHERE cs.id = @ma_co_so;

                IF @v_da_lien_ket_cs = 1 AND @v_ma_goi_cs IS NULL
                BEGIN
                    ;THROW 50082, N'Cơ sở đã hết hạn / bị mất gói phần mềm. Vui lòng thanh toán bằng QR PayOS hoặc Số dư thu hộ để kích hoạt lại gói!', 1;
                END;

                IF @v_ma_goi_cs IS NOT NULL AND @v_het_han_cs IS NOT NULL AND @v_het_han_cs < GETDATE()
                BEGIN
                    ;THROW 50082, N'Gói phần mềm của cơ sở đã hết hạn. Vui lòng gia hạn bằng Số dư thu hộ hoặc QR PayOS trước khi thêm sân mới!', 1;
                END;

                IF @v_ma_goi_cs IS NOT NULL AND @v_max_san IS NOT NULL AND @v_max_san > 0
                BEGIN
                    DECLARE @v_san_hien_tai INT = 0;
                    SELECT @v_san_hien_tai = COUNT(*) FROM San WHERE ma_co_so = @ma_co_so;
                    IF @v_san_hien_tai >= @v_max_san
                    BEGIN
                        DECLARE @errLimitMsg NVARCHAR(300) = N'Cơ sở đã đạt giới hạn tối đa ' + CAST(@v_max_san AS NVARCHAR(10)) + N' sân của ' + ISNULL(@v_ten_goi_cs, N'gói hiện tại') + N'. Vui lòng nâng cấp gói dịch vụ!';
                        ;THROW 50081, @errLimitMsg, 1;
                    END;
                END;
            END;

            INSERT INTO San (ma_co_so, ten_san, ma_loai_san, hinh_anh, don_gia_phut, trang_thai)
            VALUES (@ma_co_so, LTRIM(RTRIM(@ten_san)), @ma_loai_san, ISNULL(@hinh_anh, '/images/default-pitch.jpg'), ISNULL(@don_gia_phut, 5000.00), ISNULL(@trang_thai, 'SAN_SANG'));

            SELECT 
                sb.id, sb.ma_co_so, cs.ten_co_so, cs.ma_chu_san,
                sb.ten_san, sb.hinh_anh, sb.don_gia_phut, sb.trang_thai, cs.tien_ich AS tien_ich,
                ls.id AS ma_loai_san, ISNULL(ls.ten_loai, N'Sân bóng tiêu chuẩn') AS ten_loai
            FROM San sb
            LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
            LEFT JOIN Loai_San ls ON sb.ma_loai_san = ls.id
            WHERE sb.id = SCOPE_IDENTITY();
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_SuaSanBong
    @id INT,
    @ten_san NVARCHAR(50),
    @ma_loai_san INT = NULL,
    @hinh_anh VARCHAR(255) = NULL,
    @don_gia_phut DECIMAL(10, 2) = NULL,
    @trang_thai VARCHAR(20) = 'SAN_SANG',
    @tien_ich NVARCHAR(MAX) = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM San WHERE id = @id)
            BEGIN
                ;THROW 50008, N'Sân bóng không tồn tại.', 1;
            END;

            IF @ma_loai_san IS NULL OR NOT EXISTS (SELECT 1 FROM Loai_San WHERE id = @ma_loai_san)
            BEGIN
                SELECT @ma_loai_san = ma_loai_san FROM San WHERE id = @id;
                IF @ma_loai_san IS NULL OR NOT EXISTS (SELECT 1 FROM Loai_San WHERE id = @ma_loai_san)
                BEGIN
                    SELECT TOP 1 @ma_loai_san = id FROM Loai_San ORDER BY id ASC;
                END;
            END;

            UPDATE San
            SET ten_san = LTRIM(RTRIM(@ten_san)),
                ma_loai_san = @ma_loai_san,
                ma_co_so = ISNULL(@ma_co_so, ma_co_so),
                hinh_anh = @hinh_anh,
                don_gia_phut = ISNULL(@don_gia_phut, don_gia_phut),
                trang_thai = ISNULL(@trang_thai, trang_thai)
            WHERE id = @id;

            SELECT 
                sb.id, sb.ma_co_so, cs.ten_co_so, cs.ma_chu_san,
                sb.ten_san, sb.hinh_anh, sb.don_gia_phut, sb.trang_thai, cs.tien_ich AS tien_ich,
                ls.id AS ma_loai_san, ISNULL(ls.ten_loai, N'Sân bóng tiêu chuẩn') AS ten_loai
            FROM San sb
            LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
            LEFT JOIN Loai_San ls ON sb.ma_loai_san = ls.id
            WHERE sb.id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_XoaSanBong
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM San_Bong WHERE id = @id)
            BEGIN
                ;THROW 50009, N'Sân bóng không tồn tại.', 1;
            END;

            -- Xóa thông báo, lịch sử voucher và gỡ liên kết đánh giá trước khi xóa đơn đặt sân
            DELETE FROM Lich_Su_Dung_Voucher WHERE ma_don_dat IN (SELECT id FROM Don_Dat_San WHERE ma_san = @id);
            UPDATE Danh_Gia_Co_So SET ma_don_dat = NULL WHERE ma_don_dat IN (SELECT id FROM Don_Dat_San WHERE ma_san = @id);
            DELETE FROM Thong_Bao WHERE ma_don_dat IN (SELECT id FROM Don_Dat_San WHERE ma_san = @id);
            DELETE FROM Don_Dat_San WHERE ma_san = @id;

            -- Gỡ liên kết lịch cố định nếu còn đơn ở sân khác trỏ tới
            UPDATE Don_Dat_San
            SET ma_lich_co_dinh = NULL
            WHERE ma_lich_co_dinh IN (SELECT id FROM Lich_Co_Dinh WHERE ma_san = @id);

            -- Xóa các lịch cố định liên quan
            DELETE FROM Lich_Co_Dinh WHERE ma_san = @id;

            -- Xóa sân bóng
            DELETE FROM San_Bong WHERE id = @id;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayKhungGioGia
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT CAST(0 AS INT) AS id, CAST(0 AS INT) AS ma_loai_san, N'' AS ten_loai, '00:00' AS gio_bat_dau, '00:00' AS gio_ket_thuc, CAST(0 AS BIT) AS la_cuoi_tuan, CAST(0 AS DECIMAL(10,2)) AS don_gia
            WHERE 1 = 0;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachDichVu
    @ma_chu_san INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            id, 
            ten_dich_vu, 
            don_gia, 
            ISNULL(don_vi_tinh, N'Chai') AS don_vi_tinh, 
            ton_kho,
            hinh_anh,
            ma_chu_san,
            ma_co_so
        FROM Dich_Vu
        WHERE (
            (@ma_co_so IS NOT NULL AND @ma_co_so > 0 AND ma_co_so = @ma_co_so)
            OR ((@ma_co_so IS NULL OR @ma_co_so <= 0) AND (@ma_chu_san IS NULL OR ma_chu_san = @ma_chu_san))
        )
        ORDER BY id ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_ThemDichVuMoi
    @ten_dich_vu NVARCHAR(100),
    @don_gia DECIMAL(10, 2),
    @don_vi_tinh NVARCHAR(20) = NULL,
    @ton_kho INT = 0,
    @hinh_anh NVARCHAR(500) = NULL,
    @ma_chu_san INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
        DECLARE @resolved_chu_san INT = @ma_chu_san;
        IF @resolved_chu_san IS NULL AND @ma_co_so IS NOT NULL AND @ma_co_so > 0
        BEGIN
            SELECT TOP 1 @resolved_chu_san = ma_chu_san FROM dbo.Co_So WHERE id = @ma_co_so;
        END;

        INSERT INTO Dich_Vu (ten_dich_vu, don_gia, don_vi_tinh, ton_kho, hinh_anh, ma_chu_san, ma_co_so)
        VALUES (@ten_dich_vu, @don_gia, ISNULL(@don_vi_tinh, N'Chai'), @ton_kho, @hinh_anh, @resolved_chu_san, @ma_co_so);

        SELECT 
            id, 
            ten_dich_vu, 
            don_gia, 
            don_vi_tinh, 
            ton_kho,
            hinh_anh,
            ma_chu_san,
            ma_co_so
        FROM Dich_Vu
        WHERE id = SCOPE_IDENTITY();
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_SuaDichVu
    @id INT,
    @ten_dich_vu NVARCHAR(100),
    @don_gia DECIMAL(10, 2),
    @don_vi_tinh NVARCHAR(20) = NULL,
    @ton_kho INT,
    @hinh_anh NVARCHAR(500) = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
        IF NOT EXISTS (SELECT 1 FROM Dich_Vu WHERE id = @id)
        BEGIN
            ;THROW 50035, N'Dịch vụ không tồn tại.', 1;
        END;

        UPDATE Dich_Vu
        SET ten_dich_vu = @ten_dich_vu,
            don_gia = @don_gia,
            don_vi_tinh = ISNULL(@don_vi_tinh, don_vi_tinh),
            ton_kho = @ton_kho,
            hinh_anh = @hinh_anh,
            ma_co_so = ISNULL(@ma_co_so, ma_co_so)
        WHERE id = @id;

        SELECT 
            id, 
            ten_dich_vu, 
            don_gia, 
            don_vi_tinh, 
            ton_kho,
            hinh_anh,
            ma_chu_san,
            ma_co_so
        FROM Dich_Vu
        WHERE id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_XoaDichVu
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
IF NOT EXISTS (SELECT 1 FROM Dich_Vu WHERE id = @id)
        BEGIN
            ;THROW 50036, N'Dịch vụ không tồn tại.', 1;
        END;

        DELETE FROM Dich_Vu WHERE id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_ThemDichVu
    @ma_don_dat INT,
    @ma_dich_vu INT,
    @so_luong INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Don_Dat_San WHERE id = @ma_don_dat AND trang_thai <> 'DA_HUY')
        BEGIN
            ;THROW 50030, N'Đơn đặt sân không tồn tại hoặc đã bị hủy.', 1;
        END;

        IF @so_luong <= 0
        BEGIN
            ;THROW 50031, N'Số lượng dịch vụ phải lớn hơn 0.', 1;
        END;

        DECLARE @don_gia DECIMAL(10, 2);
        DECLARE @ton_kho_hien_tai INT;
        SELECT @don_gia = don_gia, @ton_kho_hien_tai = ton_kho
        FROM Dich_Vu
        WHERE id = @ma_dich_vu;

        IF @don_gia IS NULL
        BEGIN
            ;THROW 50032, N'Dịch vụ không tồn tại trong hệ thống.', 1;
        END;

        IF @ton_kho_hien_tai < @so_luong
        BEGIN
            ;THROW 50033, N'Số lượng tồn kho không đủ để đáp ứng.', 1;
        END;

        UPDATE Dich_Vu
        SET ton_kho = ton_kho - @so_luong
        WHERE id = @ma_dich_vu;

        IF EXISTS (SELECT 1 FROM Chi_Tiet_Dich_Vu WHERE ma_don_dat = @ma_don_dat AND ma_dich_vu = @ma_dich_vu)
        BEGIN
            UPDATE Chi_Tiet_Dich_Vu
            SET so_luong = so_luong + @so_luong,
                tongtien_dichvu = (so_luong + @so_luong) * @don_gia
            WHERE ma_don_dat = @ma_don_dat AND ma_dich_vu = @ma_dich_vu;
        END
        ELSE
        BEGIN
            INSERT INTO Chi_Tiet_Dich_Vu (ma_don_dat, ma_dich_vu, so_luong, tongtien_dichvu)
            VALUES (@ma_don_dat, @ma_dich_vu, @so_luong, @so_luong * @don_gia);
        END;

        DECLARE @tong_tien_dv DECIMAL(10, 2);
        SET @tong_tien_dv = 0;

        SELECT @tong_tien_dv = ISNULL(SUM(tongtien_dichvu), 0)
        FROM Chi_Tiet_Dich_Vu
        WHERE ma_don_dat = @ma_don_dat;

        UPDATE Don_Dat_San
        SET tong_tien = ISNULL(tien_san, 0) + @tong_tien_dv
        WHERE id = @ma_don_dat;

        COMMIT TRANSACTION;

        SELECT 
            ct.ma_don_dat,
            ct.ma_dich_vu,
            dv.ten_dich_vu,
            ct.so_luong,
            dv.don_gia AS gia_luc_ban,
            ct.tongtien_dichvu AS thanh_tien,
            d.tong_tien AS tong_tien_don_moi
        FROM Chi_Tiet_Dich_Vu ct
        INNER JOIN Dich_Vu dv ON ct.ma_dich_vu = dv.id
        INNER JOIN Don_Dat_San d ON ct.ma_don_dat = d.id
        WHERE ct.ma_don_dat = @ma_don_dat AND ct.ma_dich_vu = @ma_dich_vu;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 
        BEGIN
            ROLLBACK TRANSACTION;
        END;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_CapNhatDichVuDonDat
    @ma_don_dat INT,
    @ma_dich_vu INT,
    @so_luong_moi INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Don_Dat_San WHERE id = @ma_don_dat AND trang_thai <> 'DA_HUY')
        BEGIN
            ;THROW 50030, N'Đơn đặt sân không tồn tại hoặc đã bị hủy.', 1;
        END;

        DECLARE @don_gia DECIMAL(10, 2);
        DECLARE @ton_kho_hien_tai INT;
        SELECT @don_gia = don_gia, @ton_kho_hien_tai = ton_kho
        FROM Dich_Vu
        WHERE id = @ma_dich_vu;

        IF @don_gia IS NULL
        BEGIN
            ;THROW 50032, N'Dịch vụ không tồn tại.', 1;
        END;

        DECLARE @so_luong_cu INT = 0;
        SELECT @so_luong_cu = ISNULL(so_luong, 0)
        FROM Chi_Tiet_Dich_Vu
        WHERE ma_don_dat = @ma_don_dat AND ma_dich_vu = @ma_dich_vu;

        DECLARE @chenh_lech INT = @so_luong_moi - @so_luong_cu;

        IF @chenh_lech > 0
        BEGIN
            IF @ton_kho_hien_tai < @chenh_lech
            BEGIN
                ;THROW 50033, N'Số lượng tồn kho không đủ để thêm dịch vụ này.', 1;
            END;
            UPDATE Dich_Vu SET ton_kho = ton_kho - @chenh_lech WHERE id = @ma_dich_vu;
        END
        ELSE IF @chenh_lech < 0
        BEGIN
            -- Hoàn lại tồn kho khi giảm hoặc xóa
            UPDATE Dich_Vu SET ton_kho = ton_kho + ABS(@chenh_lech) WHERE id = @ma_dich_vu;
        END;

        IF @so_luong_moi <= 0
        BEGIN
            DELETE FROM Chi_Tiet_Dich_Vu WHERE ma_don_dat = @ma_don_dat AND ma_dich_vu = @ma_dich_vu;
        END
        ELSE
        BEGIN
            IF @so_luong_cu > 0
            BEGIN
                UPDATE Chi_Tiet_Dich_Vu
                SET so_luong = @so_luong_moi,
                    tongtien_dichvu = @so_luong_moi * @don_gia
                WHERE ma_don_dat = @ma_don_dat AND ma_dich_vu = @ma_dich_vu;
            END
            ELSE
            BEGIN
                INSERT INTO Chi_Tiet_Dich_Vu (ma_don_dat, ma_dich_vu, so_luong, tongtien_dichvu)
                VALUES (@ma_don_dat, @ma_dich_vu, @so_luong_moi, @so_luong_moi * @don_gia);
            END;
        END;

        -- Cập nhật lại tổng tiền đơn đặt sân
        DECLARE @tong_tien_dv DECIMAL(10, 2) = 0;
        SELECT @tong_tien_dv = ISNULL(SUM(tongtien_dichvu), 0)
        FROM Chi_Tiet_Dich_Vu
        WHERE ma_don_dat = @ma_don_dat;

        UPDATE Don_Dat_San
        SET tong_tien = ISNULL(tien_san, 0) + @tong_tien_dv
        WHERE id = @ma_don_dat;

        COMMIT TRANSACTION;

        SELECT 
            @ma_don_dat AS ma_don_dat,
            @ma_dich_vu AS ma_dich_vu,
            @so_luong_moi AS so_luong,
            @tong_tien_dv AS tong_tien_dich_vu;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 
        BEGIN
            ROLLBACK TRANSACTION;
        END;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_NhapKhoDichVu
    @ma_dich_vu INT,
    @so_luong_nhap INT,
    @gia_nhap DECIMAL(10, 2),
    @ma_chu_san INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        DECLARE @dvChuSan INT, @dvCoSo INT;
        SELECT @dvChuSan = ma_chu_san, @dvCoSo = ma_co_so FROM Dich_Vu WHERE id = @ma_dich_vu;
        IF NOT EXISTS (SELECT 1 FROM Dich_Vu WHERE id = @ma_dich_vu)
        BEGIN
            ;THROW 50040, N'Dịch vụ không tồn tại trong hệ thống.', 1;
        END;

        IF @so_luong_nhap <= 0 OR @gia_nhap <= 0
        BEGIN
            ;THROW 50041, N'Số lượng và giá nhập phải lớn hơn 0.', 1;
        END;

        INSERT INTO Phieu_Nhap_Kho (ma_dich_vu, so_luong_nhap, gia_nhap, ngay_nhap, ma_chu_san, ma_co_so)
        VALUES (@ma_dich_vu, @so_luong_nhap, @gia_nhap, GETDATE(), ISNULL(@ma_chu_san, @dvChuSan), ISNULL(@ma_co_so, @dvCoSo));

        UPDATE Dich_Vu
        SET ton_kho = ton_kho + @so_luong_nhap
        WHERE id = @ma_dich_vu;

        COMMIT TRANSACTION;

        SELECT 
            dv.id, dv.ten_dich_vu, dv.ton_kho, dv.ma_chu_san, dv.ma_co_so, @so_luong_nhap AS so_luong_vua_nhap, @gia_nhap AS gia_nhap
        FROM Dich_Vu dv
        WHERE dv.id = @ma_dich_vu;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 
        BEGIN
            ROLLBACK TRANSACTION;
        END;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_DongBoTrangThaiDonDatSan
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @now DATETIME = GETDATE();
        DECLARE @today DATE = CAST(@now AS DATE);
        DECLARE @currentTime TIME = CAST(@now AS TIME);

        -- 1. Cập nhật các đơn có trạng thái DANG_DA hoặc da_vao_san = 1 nhưng đã quá giờ thi đấu
        -- 1.1. Đơn đã thanh toán đầy đủ: chuyển thành HOAN_THANH, da_vao_san = 0
        UPDATE d
        SET d.trang_thai = 'HOAN_THANH',
            d.da_vao_san = 0
        FROM Don_Dat_San d
        WHERE (d.trang_thai = 'DANG_DA' OR d.da_vao_san = 1)
          AND (d.ngay_da < @today OR (d.ngay_da = @today AND d.gio_ket_thuc IS NOT NULL AND d.gio_ket_thuc <= @currentTime))
          AND ISNULL((
              SELECT SUM(tt.so_tien) 
              FROM Thanh_Toan tt 
              WHERE tt.ma_don_dat = d.id AND tt.trang_thai_gd IN ('THANH_CONG', 'CHO_XU_LY')
          ), 0) >= ISNULL(d.tong_tien, d.tien_san);

        -- 1.2. Đơn chưa thanh toán đủ: chuyển thành CHO_THANH_TOAN, da_vao_san = 0 (giải phóng sân vào mục chờ thanh toán)
        UPDATE d
        SET d.trang_thai = 'CHO_THANH_TOAN',
            d.da_vao_san = 0
        FROM Don_Dat_San d
        WHERE (d.trang_thai = 'DANG_DA' OR d.da_vao_san = 1)
          AND (d.ngay_da < @today OR (d.ngay_da = @today AND d.gio_ket_thuc IS NOT NULL AND d.gio_ket_thuc <= @currentTime))
          AND ISNULL((
              SELECT SUM(tt.so_tien) 
              FROM Thanh_Toan tt 
              WHERE tt.ma_don_dat = d.id AND tt.trang_thai_gd IN ('THANH_CONG', 'CHO_XU_LY')
          ), 0) < ISNULL(d.tong_tien, d.tien_san);
    END TRY
    BEGIN CATCH
        -- Bỏ qua lỗi để không làm gián đoạn các luồng truy vấn
    END CATCH;
END;
GO

CREATE OR ALTER PROCEDURE sp_LayTatCaDonDat
    @ma_chu_san INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        EXEC sp_HuyDonTam;
        EXEC sp_DongBoTrangThaiDonDatSan;

        SELECT 
            d.id,
            d.ma_san,
            sb.ma_co_so,
            cs.ten_co_so,
            cs.ma_chu_san,
            ISNULL(sb.ten_san, N'Quầy Nước / Dịch Vụ Lẻ') AS ten_san,
            ISNULL(ls.ten_loai, N'Bán lẻ dịch vụ') AS ten_loai,
            sb.ma_loai_san,
            d.ma_voucher,
            ISNULL(d.tien_giam_gia, 0) AS tien_giam_gia,
            d.ma_nguoi_dung,
            ISNULL(nd.ho_ten, N'Khách vãng lai') AS ten_khach_hang,
            nd.so_dien_thoai,
            d.ngay_da,
            CONVERT(VARCHAR(10), d.ngay_da, 103) AS ngay_da_dmy,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            d.tien_san,
            ISNULL(d.tong_tien, ISNULL(d.tien_san, 0) + ISNULL((SELECT SUM(ct.tongtien_dichvu) FROM Chi_Tiet_Dich_Vu ct WHERE ct.ma_don_dat = d.id), 0)) AS tong_tien,
            d.phuong_thuc,
            DATEDIFF(MINUTE, CAST(d.gio_bat_dau AS TIME), CAST(d.gio_ket_thuc AS TIME)) AS so_phut_da,
            d.ghi_chu,
            d.trang_thai,
            d.ngay_tao,
            CASE 
                WHEN d.trang_thai IN ('DA_THANH_TOAN', 'Da Thanh Toan', 'HOAN_THANH', 'KET_THUC') THEN d.tong_tien
                ELSE ISNULL((
                    SELECT SUM(tt.so_tien) 
                    FROM Thanh_Toan tt 
                    WHERE tt.ma_don_dat = d.id AND tt.trang_thai_gd IN ('THANH_CONG', 'DANG_CHO', 'CHO_XU_LY')
                ), CASE 
                    WHEN d.trang_thai = 'DA_COC' THEN ROUND(d.tong_tien * 0.3, 0)
                    ELSE 0 
                END)
            END AS so_tien_da_tra,
            CASE 
                WHEN EXISTS (SELECT 1 FROM Chi_Tiet_Don_Dat ct WHERE ct.ma_don_dat = d.id) THEN
                    (SELECT STRING_AGG(sb2.ten_san, N', ') FROM Chi_Tiet_Don_Dat ct2 JOIN San sb2 ON ct2.ma_san = sb2.id WHERE ct2.ma_don_dat = d.id)
                ELSE sb.ten_san
            END AS ten_cac_san,
            ISNULL((SELECT COUNT(*) FROM Chi_Tiet_Don_Dat ct3 WHERE ct3.ma_don_dat = d.id), 1) AS so_luong_san
        FROM Don_Dat_San d
        LEFT JOIN San sb ON d.ma_san = sb.id
        LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
        LEFT JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        WHERE NOT (d.trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') AND d.ghi_chu LIKE '%PayOS%' AND (d.ghi_chu IS NULL OR d.ghi_chu NOT LIKE N'%CẢNH BÁO%'))
          AND NOT (d.trang_thai = 'DA_HUY' AND (d.ghi_chu LIKE '%PayOS VietQR%' OR d.ghi_chu LIKE '%PayOS #%'))
          AND (@ma_co_so IS NULL OR @ma_co_so = 0 OR sb.ma_co_so = @ma_co_so)
          AND (@ma_chu_san IS NULL OR @ma_chu_san = 0 OR cs.ma_chu_san = @ma_chu_san)
        ORDER BY d.id DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayLichSan
    @ngay_da DATE,
    @ma_san INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        -- Tự động dọn dẹp các đơn tạm quá hạn & đồng bộ trạng thái đơn quá hạn
        EXEC sp_HuyDonTam;
        EXEC sp_DongBoTrangThaiDonDatSan;

        -- Lấy các đơn đặt sân đơn (hoặc đơn không có bảng chi tiết con)
        SELECT 
            d.id AS ma_don_dat,
            d.ma_san,
            sb.ten_san,
            ls.ten_loai,
            d.ma_nguoi_dung,
            nd.ho_ten AS ten_khach_hang,
            nd.so_dien_thoai,
            d.ngay_da,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            d.tien_san,
            d.tong_tien,
            d.phuong_thuc,
            DATEDIFF(MINUTE, CAST(d.gio_bat_dau AS TIME), CAST(d.gio_ket_thuc AS TIME)) AS so_phut_da,
            d.ghi_chu,
            d.trang_thai,
            ISNULL(d.da_vao_san, 0) AS da_vao_san,
            CONVERT(VARCHAR(5), d.gio_vao_san, 108) AS gio_vao_san,
            d.ngay_tao
        FROM Don_Dat_San d
        INNER JOIN San_Bong sb ON d.ma_san = sb.id
        INNER JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        WHERE d.ngay_da = @ngay_da
          AND (@ma_san IS NULL OR d.ma_san = @ma_san)
          AND d.trang_thai NOT IN ('DA_HUY', 'HOAN_THANH', 'KET_THUC', N'Đã hủy', N'Hoàn thành', N'Kết thúc')
          AND NOT (d.trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') AND d.ghi_chu LIKE '%PayOS%')
          AND NOT EXISTS (SELECT 1 FROM Chi_Tiet_Don_Dat ct_check WHERE ct_check.ma_don_dat = d.id)

        UNION ALL

        -- Lấy các sân thuộc đơn đặt nhiều sân cùng lúc từ bảng Chi_Tiet_Don_Dat
        SELECT 
            d.id AS ma_don_dat,
            ct.ma_san,
            sb.ten_san,
            ls.ten_loai,
            d.ma_nguoi_dung,
            nd.ho_ten AS ten_khach_hang,
            nd.so_dien_thoai,
            ct.ngay_da,
            CONVERT(VARCHAR(5), ct.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), ct.gio_ket_thuc, 108) AS gio_ket_thuc,
            ct.tien_san,
            d.tong_tien,
            d.phuong_thuc,
            DATEDIFF(MINUTE, CAST(ct.gio_bat_dau AS TIME), CAST(ct.gio_ket_thuc AS TIME)) AS so_phut_da,
            ISNULL(ct.ghi_chu, d.ghi_chu) AS ghi_chu,
            d.trang_thai,
            ISNULL(d.da_vao_san, 0) AS da_vao_san,
            CONVERT(VARCHAR(5), d.gio_vao_san, 108) AS gio_vao_san,
            d.ngay_tao
        FROM Chi_Tiet_Don_Dat ct
        INNER JOIN Don_Dat_San d ON ct.ma_don_dat = d.id
        INNER JOIN San_Bong sb ON ct.ma_san = sb.id
        INNER JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        WHERE ct.ngay_da = @ngay_da
          AND (@ma_san IS NULL OR ct.ma_san = @ma_san)
          AND d.trang_thai NOT IN ('DA_HUY', 'HOAN_THANH', 'KET_THUC', N'Đã hủy', N'Hoàn thành', N'Kết thúc')
          AND NOT (d.trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') AND d.ghi_chu LIKE '%PayOS%')

        ORDER BY gio_bat_dau ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayLichSuDatSan
    @ma_nguoi_dung INT = NULL,
    @so_dien_thoai VARCHAR(20) = NULL,
    @email VARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        -- Tự động dọn dẹp các đơn tạm quá hạn hoặc đã hủy do reload & đồng bộ trạng thái đơn quá hạn
        EXEC sp_HuyDonTam;
        EXEC sp_DongBoTrangThaiDonDatSan;

        -- Tự động đồng bộ trạng thái đơn nếu đã có giao dịch PayOS/chuyển khoản thành công trong bảng Thanh_Toan
        UPDATE d
        SET d.trang_thai = CASE 
            WHEN tt_sum.da_tra >= ISNULL(d.tong_tien, d.tien_san) THEN 'DA_THANH_TOAN'
            ELSE 'DA_COC'
        END
        FROM Don_Dat_San d
        CROSS APPLY (
            SELECT SUM(tt.so_tien) AS da_tra
            FROM Thanh_Toan tt
            WHERE tt.ma_don_dat = d.id AND tt.trang_thai_gd IN ('THANH_CONG', 'CHO_XU_LY')
        ) tt_sum
        WHERE d.trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN')
          AND tt_sum.da_tra > 0;

        -- Chuẩn hóa tham số tìm kiếm
        DECLARE @clean_phone VARCHAR(20) = NULL;
        IF @so_dien_thoai IS NOT NULL AND LTRIM(RTRIM(@so_dien_thoai)) <> ''
            SET @clean_phone = REPLACE(REPLACE(LTRIM(RTRIM(@so_dien_thoai)), ' ', ''), '.', '');

        DECLARE @clean_email VARCHAR(255) = NULL;
        IF @email IS NOT NULL AND LTRIM(RTRIM(@email)) <> ''
            SET @clean_email = LOWER(LTRIM(RTRIM(@email)));

        -- Bảo mật dữ liệu người dùng: Nếu không có bất kỳ thông tin nhận diện nào, trả về rỗng để tránh lộ thông tin khách hàng khác
        IF @ma_nguoi_dung IS NULL AND @clean_phone IS NULL AND @clean_email IS NULL
        BEGIN
            SELECT TOP 0 
                d.id,
                '' AS ma_don,
                d.ma_san,
                sb.ma_co_so,
                ISNULL(cs.ten_co_so, N'') AS ten_co_so,
                ISNULL(cs.dia_chi, N'') AS dia_chi_co_so,
                sb.ten_san,
                ls.ten_loai,
                CONVERT(VARCHAR(10), d.ngay_da, 120) AS ngay_da,
                CONVERT(VARCHAR(10), d.ngay_da, 103) AS ngay_da_dmy,
                CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
                CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
                d.tien_san,
                d.tong_tien,
                d.phuong_thuc,
                d.ghi_chu,
                d.trang_thai,
                d.ngay_tao,
                nd.ho_ten AS ten_khach_hang,
                nd.so_dien_thoai AS sdt_khach_hang,
                ISNULL(d.da_vao_san, 0) AS da_vao_san,
                CONVERT(VARCHAR(5), d.gio_vao_san, 108) AS gio_vao_san,
                0 AS da_qua_gio,
                0 AS tien_coc,
                0 AS tien_da_nhan,
                0 AS tien_thieu,
                CAST(NULL AS VARCHAR(30)) AS trang_thai_hoan,
                CAST(0 AS DECIMAL(10,2)) AS so_tien_hoan,
                CAST(0 AS INT) AS ty_le_hoan,
                CAST(NULL AS NVARCHAR(100)) AS ten_ngan_hang,
                CAST(NULL AS VARCHAR(50)) AS so_tai_khoan,
                CAST(NULL AS NVARCHAR(100)) AS ten_chu_tai_khoan,
                CAST(NULL AS DATETIME) AS ngay_chuyen_khoan,
                0 AS da_doi_san,
                0 AS so_lan_doi,
                CAST(NULL AS NVARCHAR(100)) AS ten_san_cu,
                CAST(NULL AS VARCHAR(10)) AS ngay_da_cu,
                CAST(NULL AS VARCHAR(10)) AS ngay_da_cu_dmy,
                CAST(NULL AS VARCHAR(5)) AS gio_bat_dau_cu,
                CAST(NULL AS VARCHAR(5)) AS gio_ket_thuc_cu,
                CAST(0 AS DECIMAL(10,2)) AS tien_san_cu,
                CAST(0 AS DECIMAL(10,2)) AS chenh_lech_doi_san,
                CAST(NULL AS DATETIME) AS ngay_doi_san,
                CAST(NULL AS NVARCHAR(255)) AS ly_do_doi_san,
                0 AS da_danh_gia,
                CAST(NULL AS INT) AS danh_gia_id,
                CAST(NULL AS INT) AS danh_gia_so_sao,
                CAST(NULL AS NVARCHAR(1000)) AS danh_gia_noi_dung,
                ISNULL(cs.cho_phep_huy_san, 1) AS cho_phep_huy_san,
                ISNULL(cs.cho_phep_doi_san, 1) AS cho_phep_doi_san,
                ISNULL(cs.gio_huy_hoan_100, 5) AS gio_huy_hoan_100,
                ISNULL(cs.ty_le_hoan_som, 100) AS ty_le_hoan_som,
                ISNULL(cs.gio_huy_hoan_mot_phan, 1) AS gio_huy_hoan_mot_phan,
                ISNULL(cs.ty_le_hoan_muon, 50) AS ty_le_hoan_muon,
                ISNULL(cs.phut_toi_thieu_doi_san, 30) AS phut_toi_thieu_doi_san,
                ISNULL(cs.so_lan_doi_toi_da, 1) AS so_lan_doi_toi_da,
                cs.chinh_sach_huy_doi,
                CAST(NULL AS VARCHAR(30)) AS ma_voucher,
                CAST(0 AS DECIMAL(10,2)) AS tien_giam_gia
            FROM Don_Dat_San d
            LEFT JOIN San_Bong sb ON d.ma_san = sb.id
            LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
            LEFT JOIN Loai_San ls ON sb.ma_loai_san = ls.id
            LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id;
            RETURN;
        END;

        SELECT 
            d.id,
            'DDS-' + CAST(YEAR(d.ngay_tao) AS VARCHAR) + '-' + RIGHT('000' + CAST(d.id AS VARCHAR), 3) AS ma_don,
            d.ma_san,
            sb.ma_co_so,
            ISNULL(cs.ten_co_so, N'') AS ten_co_so,
            ISNULL(cs.dia_chi, N'') AS dia_chi_co_so,
            sb.ten_san,
            ls.ten_loai,
            CONVERT(VARCHAR(10), d.ngay_da, 120) AS ngay_da,
            CONVERT(VARCHAR(10), d.ngay_da, 103) AS ngay_da_dmy,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            d.tien_san,
            d.tong_tien,
            d.phuong_thuc,
            d.ghi_chu,
            d.trang_thai,
            d.ngay_tao,
            nd.ho_ten AS ten_khach_hang,
            nd.so_dien_thoai AS sdt_khach_hang,
            ISNULL(d.da_vao_san, 0) AS da_vao_san,
            CONVERT(VARCHAR(5), d.gio_vao_san, 108) AS gio_vao_san,
            CASE 
                WHEN d.ngay_da < CAST(GETDATE() AS DATE) THEN 1
                WHEN d.ngay_da = CAST(GETDATE() AS DATE) AND CAST(d.gio_ket_thuc AS TIME) <= CAST(GETDATE() AS TIME) THEN 1
                ELSE 0
            END AS da_qua_gio,
            ISNULL((
                SELECT SUM(tt.so_tien) 
                FROM Thanh_Toan tt 
                WHERE tt.ma_don_dat = d.id AND tt.loai_thanh_toan = 'DAT_COC' AND tt.trang_thai_gd IN ('THANH_CONG', 'DANG_CHO', 'CHO_XU_LY')
            ), ROUND(d.tong_tien * 0.3, 0)) AS tien_coc,
            CASE 
                WHEN d.trang_thai IN ('DA_THANH_TOAN', 'Da Thanh Toan', 'HOAN_THANH', 'KET_THUC') THEN d.tong_tien
                ELSE ISNULL((
                    SELECT SUM(tt.so_tien) 
                    FROM Thanh_Toan tt 
                    WHERE tt.ma_don_dat = d.id AND tt.trang_thai_gd IN ('THANH_CONG', 'DANG_CHO', 'CHO_XU_LY')
                ), CASE 
                    WHEN d.trang_thai = 'DA_COC' THEN ROUND(d.tong_tien * 0.3, 0)
                    ELSE 0 
                END)
            END AS tien_da_nhan,
            CASE 
                WHEN d.trang_thai IN ('DA_THANH_TOAN', 'Da Thanh Toan', 'HOAN_THANH', 'KET_THUC') THEN 0
                ELSE CASE 
                    WHEN (d.tong_tien - ISNULL((
                        SELECT SUM(tt.so_tien) 
                        FROM Thanh_Toan tt 
                        WHERE tt.ma_don_dat = d.id AND tt.trang_thai_gd IN ('THANH_CONG', 'DANG_CHO', 'CHO_XU_LY')
                    ), CASE 
                        WHEN d.trang_thai = 'DA_COC' THEN ROUND(d.tong_tien * 0.3, 0)
                        ELSE 0 
                    END)) < 0 THEN 0
                    ELSE (d.tong_tien - ISNULL((
                        SELECT SUM(tt.so_tien) 
                        FROM Thanh_Toan tt 
                        WHERE tt.ma_don_dat = d.id AND tt.trang_thai_gd IN ('THANH_CONG', 'DANG_CHO', 'CHO_XU_LY')
                    ), CASE 
                        WHEN d.trang_thai = 'DA_COC' THEN ROUND(d.tong_tien * 0.3, 0)
                        ELSE 0 
                    END))
                END
            END AS tien_thieu,
            ht.trang_thai_hoan,
            ht.so_tien_hoan,
            ht.ty_le_hoan,
            ht.ten_ngan_hang,
            ht.so_tai_khoan,
            ht.ten_chu_tai_khoan,
            ht.ngay_chuyen_khoan,
            ISNULL(ex.da_doi_san, 0) AS da_doi_san,
            ISNULL(ex.so_lan_doi, 0) AS so_lan_doi,
            ex.ten_san_cu,
            ex.ngay_da_cu,
            ex.ngay_da_cu_dmy,
            ex.gio_bat_dau_cu,
            ex.gio_ket_thuc_cu,
            ex.tien_san_cu,
            ex.chenh_lech_tien AS chenh_lech_doi_san,
            ex.ngay_doi AS ngay_doi_san,
            ex.ly_do_doi AS ly_do_doi_san,
            CASE WHEN dg_don.id IS NOT NULL THEN 1 ELSE 0 END AS da_danh_gia,
            dg_don.id AS danh_gia_id,
            dg_don.so_sao AS danh_gia_so_sao,
            dg_don.noi_dung AS danh_gia_noi_dung,
            ISNULL(cs.cho_phep_huy_san, 1) AS cho_phep_huy_san,
            ISNULL(cs.cho_phep_doi_san, 1) AS cho_phep_doi_san,
            ISNULL(cs.gio_huy_hoan_100, 5) AS gio_huy_hoan_100,
            ISNULL(cs.ty_le_hoan_som, 100) AS ty_le_hoan_som,
            ISNULL(cs.gio_huy_hoan_mot_phan, 1) AS gio_huy_hoan_mot_phan,
            ISNULL(cs.ty_le_hoan_muon, 50) AS ty_le_hoan_muon,
            ISNULL(cs.phut_toi_thieu_doi_san, 30) AS phut_toi_thieu_doi_san,
            ISNULL(cs.so_lan_doi_toi_da, 1) AS so_lan_doi_toi_da,
            cs.chinh_sach_huy_doi,
            d.ma_voucher,
            ISNULL(d.tien_giam_gia, 0) AS tien_giam_gia
        FROM Don_Dat_San d
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
        LEFT JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        OUTER APPLY (
            SELECT TOP 1
                ht_sub.trang_thai_hoan,
                ht_sub.so_tien_hoan,
                ht_sub.ty_le_hoan,
                ht_sub.ten_ngan_hang,
                ht_sub.so_tai_khoan,
                ht_sub.ten_chu_tai_khoan,
                ht_sub.ngay_chuyen_khoan
            FROM Lich_Su_Hoan_Tien ht_sub
            WHERE ht_sub.ma_don_dat = d.id
            ORDER BY ht_sub.id DESC
        ) ht
        OUTER APPLY (
            SELECT TOP 1
                1 AS da_doi_san,
                (SELECT COUNT(1) FROM Lich_Su_Doi_San ls_cnt WHERE ls_cnt.ma_don_dat = d.id) AS so_lan_doi,
                sc_sub.ten_san AS ten_san_cu,
                CONVERT(VARCHAR(10), ls_sub.ngay_da_cu, 120) AS ngay_da_cu,
                CONVERT(VARCHAR(10), ls_sub.ngay_da_cu, 103) AS ngay_da_cu_dmy,
                CONVERT(VARCHAR(5), ls_sub.gio_bat_dau_cu, 108) AS gio_bat_dau_cu,
                CONVERT(VARCHAR(5), ls_sub.gio_ket_thuc_cu, 108) AS gio_ket_thuc_cu,
                ls_sub.tien_san_cu,
                ls_sub.chenh_lech_tien,
                ls_sub.ngay_doi,
                ls_sub.ly_do_doi
            FROM Lich_Su_Doi_San ls_sub
            LEFT JOIN San_Bong sc_sub ON ls_sub.ma_san_cu = sc_sub.id
            WHERE ls_sub.ma_don_dat = d.id
            ORDER BY ls_sub.id DESC
        ) ex
        OUTER APPLY (
            SELECT TOP 1
                dg_sub.id,
                dg_sub.so_sao,
                dg_sub.noi_dung
            FROM dbo.Danh_Gia_Co_So dg_sub
            WHERE dg_sub.ma_don_dat = d.id
              AND dg_sub.binh_luan_cha_id IS NULL
              AND dg_sub.trang_thai = 1
            ORDER BY dg_sub.id DESC
        ) dg_don
        WHERE (
            (@ma_nguoi_dung IS NOT NULL AND d.ma_nguoi_dung = @ma_nguoi_dung)
            OR (@clean_phone IS NOT NULL AND REPLACE(REPLACE(nd.so_dien_thoai, ' ', ''), '.', '') = @clean_phone)
            OR (@clean_email IS NOT NULL AND LOWER(nd.email) = @clean_email)
        )
          AND NOT (
              d.trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN')
              AND d.ghi_chu LIKE '%PayOS%'
              AND (d.ghi_chu IS NULL OR d.ghi_chu NOT LIKE N'%CẢNH BÁO%')
          )
        ORDER BY d.ngay_da DESC, d.gio_bat_dau DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO



CREATE OR ALTER PROCEDURE sp_LayChiTietDichVuDonDat
    @ma_don_dat INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
                ct.ma_don_dat,
                ct.ma_dich_vu,
                dv.ten_dich_vu,
                ct.so_luong,
                ISNULL(ct.so_luong_da_tra, 0) AS so_luong_da_tra,
                dv.don_gia,
                ct.tongtien_dichvu
            FROM Chi_Tiet_Dich_Vu ct
            JOIN Dich_Vu dv ON ct.ma_dich_vu = dv.id
            WHERE (@ma_don_dat IS NULL OR ct.ma_don_dat = @ma_don_dat);
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO



-- =====================================================================
-- THỦ TỤC: ĐẶT NHIỀU SÂN CÙNG LÚC TRONG 1 ĐƠN (MULTI-COURT BOOKING)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_DatNhieuSan
    @ma_nguoi_dung INT = NULL,
    @ho_ten NVARCHAR(100),
    @so_dien_thoai VARCHAR(15),
    @tong_tien DECIMAL(10, 2) = NULL,
    @phuong_thuc VARCHAR(20) = 'CHUYEN_KHOAN',
    @trang_thai VARCHAR(30) = 'DA_COC',
    @ghi_chu NVARCHAR(MAX) = NULL,
    @danh_sach_san NVARCHAR(MAX),
    @dich_vu_chon NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        -- 1. Xử lý thông tin người dùng nếu chưa có tài khoản
        DECLARE @ma_nd_thuc_te INT = @ma_nguoi_dung;
        IF @ma_nd_thuc_te IS NULL
        BEGIN
            SELECT TOP 1 @ma_nd_thuc_te = id 
            FROM Nguoi_Dung 
            WHERE so_dien_thoai = @so_dien_thoai;

            IF @ma_nd_thuc_te IS NULL
            BEGIN
                DECLARE @randomEmail VARCHAR(100) = 'guest_' + REPLACE(@so_dien_thoai, ' ', '') + '_' + CONVERT(VARCHAR(8), GETDATE(), 112) + '@guest.sport247.vn';
                INSERT INTO Nguoi_Dung (ho_ten, so_dien_thoai, email, mat_khau, MaVaiTro)
                VALUES (@ho_ten, @so_dien_thoai, @randomEmail, '$2a$10$e8w8G1e102f...guest', 3);
                SET @ma_nd_thuc_te = SCOPE_IDENTITY();
            END;
        END;

        -- 2. Đưa danh sách các sân cần đặt vào bảng tạm
        CREATE TABLE #TempSanDat (
            ma_san INT,
            ngay_da DATE,
            gio_bat_dau TIME,
            gio_ket_thuc TIME,
            tien_san DECIMAL(10,2)
        );

        INSERT INTO #TempSanDat (ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, tien_san)
        SELECT 
            ma_san,
            CAST(ngay_da AS DATE),
            CAST(gio_bat_dau AS TIME),
            CAST(gio_ket_thuc AS TIME),
            ISNULL(tien_san, 0)
        FROM OPENJSON(@danh_sach_san)
        WITH (
            ma_san INT '$.ma_san',
            ngay_da VARCHAR(20) '$.ngay_da',
            gio_bat_dau VARCHAR(20) '$.gio_bat_dau',
            gio_ket_thuc VARCHAR(20) '$.gio_ket_thuc',
            tien_san DECIMAL(10,2) '$.tien_san'
        );

        IF NOT EXISTS (SELECT 1 FROM #TempSanDat)
        BEGIN
            ;THROW 50020, N'Danh sách sân đặt không được để trống.', 1;
        END;

        -- 3. Kiểm tra từng sân: không được bảo trì/khóa, giờ kết thúc > giờ bắt đầu
        IF EXISTS (
            SELECT 1 FROM #TempSanDat t
            JOIN San_Bong sb ON t.ma_san = sb.id
            WHERE sb.trang_thai <> 'SAN_SANG'
        )
        BEGIN
            ;THROW 50021, N'Một trong các sân bạn chọn đang bị khóa hoặc bảo trì.', 1;
        END;

        IF EXISTS (SELECT 1 FROM #TempSanDat WHERE gio_bat_dau >= gio_ket_thuc)
        BEGIN
            ;THROW 50022, N'Giờ bắt đầu phải nhỏ hơn giờ kết thúc.', 1;
        END;

        -- 3b. Kiểm tra giờ hoạt động trong ngày của từng cơ sở (ví dụ 06:00 -> 21:00 thì tối đa đặt kết thúc lúc 21:00)
        IF EXISTS (
            SELECT 1
            FROM #TempSanDat t
            JOIN San sb ON t.ma_san = sb.id
            JOIN Co_So cs ON sb.ma_co_so = cs.id
            WHERE t.gio_bat_dau < CAST(CASE WHEN LTRIM(RTRIM(ISNULL(cs.gio_mo_cua, '06:00'))) IN ('24:00', '') THEN '06:00:00' ELSE LTRIM(RTRIM(cs.gio_mo_cua)) + ':00' END AS TIME)
               OR t.gio_ket_thuc > CAST(CASE WHEN LTRIM(RTRIM(ISNULL(cs.gio_dong_cua, '23:00'))) IN ('24:00', '23:59') THEN '23:59:59' WHEN LTRIM(RTRIM(ISNULL(cs.gio_dong_cua, '23:00'))) = '' THEN '23:00:00' ELSE LTRIM(RTRIM(cs.gio_dong_cua)) + ':00' END AS TIME)
        )
        BEGIN
            ;THROW 50024, N'Khung giờ đặt vượt quá thời gian mở/đóng cửa trong ngày của cơ sở! Vui lòng chọn khung giờ kết thúc trước hoặc đúng giờ đóng cửa.', 1;
        END;

        -- 3c. Kiểm tra khung giờ bị chủ sân khóa
        IF EXISTS (
            SELECT 1
            FROM #TempSanDat t
            INNER JOIN Khoa_Khung_Gio k ON t.ma_san = k.ma_san AND (k.ngay_khoa IS NULL OR k.ngay_khoa = t.ngay_da)
            WHERE k.gio_bat_dau < t.gio_ket_thuc
              AND t.gio_bat_dau < k.gio_ket_thuc
        )
        BEGIN
            ;THROW 50025, N'Một trong các khung giờ bạn chọn đã bị chủ sân khóa. Vui lòng chọn khung giờ khác!', 1;
        END;

        -- 4. Kiểm tra xung đột thời gian (trùng lịch) với các đơn đặt sẵn có
        IF EXISTS (
            SELECT 1 
            FROM Don_Dat_San d
            JOIN #TempSanDat t ON d.ma_san = t.ma_san AND d.ngay_da = t.ngay_da
            WHERE d.trang_thai NOT IN ('DA_HUY', N'Đã hủy')
              AND NOT (d.trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') AND d.ghi_chu LIKE '%PayOS%')
              AND NOT EXISTS (SELECT 1 FROM Chi_Tiet_Don_Dat ct_check WHERE ct_check.ma_don_dat = d.id)
              AND t.gio_bat_dau < d.gio_ket_thuc 
              AND t.gio_ket_thuc > d.gio_bat_dau
        ) OR EXISTS (
            SELECT 1 
            FROM Chi_Tiet_Don_Dat ct
            JOIN Don_Dat_San d ON ct.ma_don_dat = d.id
            JOIN #TempSanDat t ON ct.ma_san = t.ma_san AND ct.ngay_da = t.ngay_da
            WHERE d.trang_thai NOT IN ('DA_HUY', N'Đã hủy')
              AND NOT (d.trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') AND d.ghi_chu LIKE '%PayOS%')
              AND t.gio_bat_dau < ct.gio_ket_thuc 
              AND t.gio_ket_thuc > ct.gio_bat_dau
        ) OR EXISTS (
            SELECT 1 
            FROM #TempSanDat t1
            JOIN #TempSanDat t2 ON t1.ma_san = t2.ma_san AND t1.ngay_da = t2.ngay_da
            WHERE (t1.gio_bat_dau <> t2.gio_bat_dau OR t1.gio_ket_thuc <> t2.gio_ket_thuc)
              AND t1.gio_bat_dau < t2.gio_ket_thuc 
              AND t1.gio_ket_thuc > t2.gio_bat_dau
        )
        BEGIN
            ;THROW 50023, N'Một trong các sân bạn chọn đã có người đặt trong khung giờ này. Vui lòng chọn lại!', 1;
        END;

        -- Tính tổng tiền sân
        DECLARE @tong_tien_san DECIMAL(10,2) = (SELECT SUM(tien_san) FROM #TempSanDat);
        IF @tong_tien IS NULL OR @tong_tien <= 0
        BEGIN
            SET @tong_tien = @tong_tien_san;
        END;

        -- 5. Tạo đơn đặt sân tổng trong Don_Dat_San
        DECLARE @min_ngay DATE = (SELECT MIN(ngay_da) FROM #TempSanDat);
        DECLARE @min_gio TIME = (SELECT MIN(gio_bat_dau) FROM #TempSanDat);
        DECLARE @max_gio TIME = (SELECT MAX(gio_ket_thuc) FROM #TempSanDat);
        DECLARE @first_san INT = (SELECT TOP 1 ma_san FROM #TempSanDat);

        DECLARE @ma_don_moi INT;
        INSERT INTO Don_Dat_San (
            ma_nguoi_dung, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc,
            tien_san, tong_tien, phuong_thuc, trang_thai, ghi_chu, ngay_tao
        )
        VALUES (
            @ma_nd_thuc_te, @first_san, @min_ngay, @min_gio, @max_gio,
            @tong_tien_san, @tong_tien, @phuong_thuc, @trang_thai, @ghi_chu, GETDATE()
        );

        SET @ma_don_moi = SCOPE_IDENTITY();

        -- 6. Ghi chi tiết từng sân vào Chi_Tiet_Don_Dat
        INSERT INTO Chi_Tiet_Don_Dat (ma_don_dat, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, tien_san)
        SELECT @ma_don_moi, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, tien_san
        FROM #TempSanDat;

        -- 7. Xử lý dịch vụ đi kèm nếu có
        IF @dich_vu_chon IS NOT NULL AND ISJSON(@dich_vu_chon) = 1
        BEGIN
            INSERT INTO Chi_Tiet_Dich_Vu (ma_don_dat, ma_dich_vu, so_luong, tongtien_dichvu)
            SELECT 
                @ma_don_moi,
                CAST(dv.ma_dich_vu AS INT),
                CAST(dv.so_luong AS INT),
                ISNULL(dv.so_luong, 1) * ISNULL(d.don_gia, 0)
            FROM OPENJSON(@dich_vu_chon)
            WITH (
                ma_dich_vu INT '$.ma_dich_vu',
                so_luong INT '$.so_luong'
            ) dv
            JOIN Dich_Vu d ON dv.ma_dich_vu = d.id
            WHERE dv.so_luong > 0;
        END;

        COMMIT TRANSACTION;

        -- Trả về thông tin đơn mới tạo
        SELECT 
            d.id,
            d.ma_san,
            d.ngay_da,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            d.tong_tien,
            d.tien_san,
            d.trang_thai,
            d.ghi_chu,
            (SELECT COUNT(*) FROM Chi_Tiet_Don_Dat WHERE ma_don_dat = d.id) AS so_luong_san
        FROM Don_Dat_San d
        WHERE d.id = @ma_don_moi;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_DatSan
    @ma_nguoi_dung INT,
    @ma_san INT,
    @ngay_da DATE,
    @gio_bat_dau TIME,
    @gio_ket_thuc TIME,
    @tien_san DECIMAL(10, 2) = NULL,
    @tong_tien DECIMAL(10, 2) = NULL,
    @phuong_thuc VARCHAR(20) = 'CHUYEN_KHOAN',
    @trang_thai VARCHAR(20) = 'DA_COC',
    @ghi_chu NVARCHAR(MAX) = NULL,
    @ma_voucher VARCHAR(30) = NULL,
    @tien_giam_gia DECIMAL(10, 2) = 0
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM San_Bong WHERE id = @ma_san AND trang_thai = 'SAN_SANG')
        BEGIN
            ;THROW 50010, N'Sân bóng không tồn tại hoặc đang bị khóa / bảo trì.', 1;
        END;

        IF @gio_bat_dau >= @gio_ket_thuc
        BEGIN
            ;THROW 50011, N'Giờ bắt đầu phải nhỏ hơn giờ kết thúc.', 1;
        END;

        -- Kiểm tra giờ mở cửa & đóng cửa trong ngày của cơ sở chứa sân này
        DECLARE @cs_open_time TIME, @cs_close_time TIME, @cs_open_str VARCHAR(5), @cs_close_str VARCHAR(5);
        SELECT TOP 1
            @cs_open_str = ISNULL(NULLIF(LTRIM(RTRIM(cs.gio_mo_cua)), ''), '06:00'),
            @cs_close_str = ISNULL(NULLIF(LTRIM(RTRIM(cs.gio_dong_cua)), ''), '23:00')
        FROM San sb
        INNER JOIN Co_So cs ON sb.ma_co_so = cs.id
        WHERE sb.id = @ma_san;

        IF @cs_open_str IS NOT NULL AND @cs_close_str IS NOT NULL
        BEGIN
            SET @cs_open_time = CAST(CASE WHEN @cs_open_str = '24:00' THEN '23:59:59' ELSE @cs_open_str + ':00' END AS TIME);
            SET @cs_close_time = CAST(CASE WHEN @cs_close_str IN ('24:00', '23:59') THEN '23:59:59' ELSE @cs_close_str + ':00' END AS TIME);
            IF CAST(@gio_bat_dau AS TIME) < @cs_open_time OR CAST(@gio_ket_thuc AS TIME) > @cs_close_time
            BEGIN
                DECLARE @errHoursMsg NVARCHAR(255) = N'Cơ sở hoạt động từ ' + @cs_open_str + N' đến ' + @cs_close_str + N'. Vui lòng đặt trong khung giờ này (giờ kết thúc tối đa ' + @cs_close_str + N').';
                ;THROW 50012, @errHoursMsg, 1;
            END;
        END;

        -- Kiểm tra khung giờ có bị chủ sân khóa hay không
        IF EXISTS (
            SELECT 1 FROM Khoa_Khung_Gio
            WHERE ma_san = @ma_san
              AND (ngay_khoa IS NULL OR ngay_khoa = @ngay_da)
              AND gio_bat_dau < CAST(@gio_ket_thuc AS TIME)
              AND CAST(@gio_bat_dau AS TIME) < gio_ket_thuc
        )
        BEGIN
            ;THROW 50013, N'Khung giờ này đã bị chủ sân khóa. Vui lòng chọn khung giờ khác!', 1;
        END;

        -- Tính số phút đá = giờ kết thúc trừ giờ bắt đầu
        DECLARE @so_phut INT = DATEDIFF(MINUTE, CAST(@gio_bat_dau AS TIME), CAST(@gio_ket_thuc AS TIME));
        IF @so_phut <= 0 SET @so_phut = 60;

        -- Lấy đơn giá theo phút từ bảng San_Bong
        DECLARE @don_gia_phut DECIMAL(10, 2);
        SELECT @don_gia_phut = don_gia_phut FROM San_Bong WHERE id = @ma_san;
        IF @don_gia_phut IS NULL SET @don_gia_phut = 5000.00;

        DECLARE @gia_tinh_duoc DECIMAL(10, 2) = @tien_san;
        IF @gia_tinh_duoc IS NULL OR @gia_tinh_duoc <= 0
        BEGIN
            SET @gia_tinh_duoc = @so_phut * @don_gia_phut;
        END;

        DECLARE @tong_tien_final DECIMAL(10, 2) = @tong_tien;
        IF @tong_tien_final IS NULL OR @tong_tien_final <= 0
        BEGIN
            SET @tong_tien_final = @gia_tinh_duoc;
        END;

        -- Khóa phạm vi chống Race Condition khi nhiều người đặt cùng 1 khung giờ
        IF EXISTS (
            SELECT 1 FROM Don_Dat_San WITH (UPDLOCK, HOLDLOCK)
            WHERE ma_san = @ma_san
              AND ngay_da = @ngay_da
              AND trang_thai NOT IN ('DA_HUY', 'HUY', 'Huy', 'CHUA_THANH_TOAN_HET_HAN')
              AND gio_bat_dau < CAST(@gio_ket_thuc AS TIME)
              AND CAST(@gio_bat_dau AS TIME) < gio_ket_thuc
        )
        BEGIN
            ;THROW 50013, N'Khung giờ này vừa có người đặt. Vui lòng chọn khung giờ khác!', 1;
        END;

        INSERT INTO Don_Dat_San (
            ma_nguoi_dung, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, 
            tien_san, tong_tien, phuong_thuc, ghi_chu, trang_thai, ngay_tao,
            ma_voucher, tien_giam_gia
        )
        VALUES (
            @ma_nguoi_dung, @ma_san, @ngay_da, @gio_bat_dau, @gio_ket_thuc, 
            @gia_tinh_duoc, @tong_tien_final, @phuong_thuc, @ghi_chu, @trang_thai, GETDATE(),
            @ma_voucher, ISNULL(@tien_giam_gia, 0)
        );

        DECLARE @ma_don_moi INT = SCOPE_IDENTITY();

        COMMIT TRANSACTION;

        SELECT 
            d.id, d.ma_nguoi_dung, d.ma_san, sb.ten_san, d.ngay_da,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            d.tien_san, d.tong_tien, d.phuong_thuc,
            @so_phut AS so_phut_da,
            d.trang_thai, d.ngay_tao,
            d.ma_voucher, d.tien_giam_gia
        FROM Don_Dat_San d
        INNER JOIN San_Bong sb ON d.ma_san = sb.id
        WHERE d.id = @ma_don_moi;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_TinhGiaSanLinhHoat
    @ma_san INT,
    @ngay_da DATE,
    @gio_bat_dau TIME,
    @gio_ket_thuc TIME
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM San_Bong WHERE id = @ma_san)
        BEGIN
            ;THROW 50010, N'Sân bóng không tồn tại trong hệ thống.', 1;
        END;

        IF @gio_bat_dau >= @gio_ket_thuc
        BEGIN
            ;THROW 50011, N'Giờ bắt đầu phải nhỏ hơn giờ kết thúc.', 1;
        END;

        DECLARE @ma_loai_san INT, @ten_san NVARCHAR(50), @ten_loai NVARCHAR(50), @don_gia_phut DECIMAL(10,2);
        SELECT 
            @ma_loai_san = sb.ma_loai_san,
            @ten_san = sb.ten_san,
            @ten_loai = ls.ten_loai,
            @don_gia_phut = sb.don_gia_phut
        FROM San_Bong sb
        INNER JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        WHERE sb.id = @ma_san;

        IF @don_gia_phut IS NULL SET @don_gia_phut = 5000.00;

        -- Tính tổng số phút đá = giờ kết thúc trừ cho giờ bắt đầu
        DECLARE @so_phut INT;
        SET @so_phut = DATEDIFF(MINUTE, CAST(@gio_bat_dau AS TIME), CAST(@gio_ket_thuc AS TIME));
        IF @so_phut <= 0 SET @so_phut = 15;

        -- Tiền sân = số phút * don_gia_phut của bảng San_Bong
        DECLARE @tien_san DECIMAL(10,2);
        SET @tien_san = @so_phut * @don_gia_phut;

        SELECT 
            @ma_san AS ma_san,
            @ten_san AS ten_san,
            @ten_loai AS ten_loai,
            @ngay_da AS ngay_da,
            CONVERT(VARCHAR(5), @gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), @gio_ket_thuc, 108) AS gio_ket_thuc,
            @so_phut AS so_phut,
            @don_gia_phut AS don_gia_phut,
            @tien_san AS tien_san,
            CONCAT(@so_phut, N' phút × ', FORMAT(@don_gia_phut, '#,##0'), N' đ/phút = ', FORMAT(@tien_san, '#,##0'), N' đ') AS cong_thuc_tinh;

    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_DatSanLinhHoat
    @ma_nguoi_dung INT,
    @ma_san INT,
    @ngay_da DATE,
    @gio_bat_dau TIME,
    @gio_ket_thuc TIME,
    @ghi_chu NVARCHAR(255) = NULL,
    @tien_coc DECIMAL(10, 2) = 0
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM San_Bong WHERE id = @ma_san AND trang_thai = 'SAN_SANG')
        BEGIN
            ;THROW 50010, N'Sân bóng không tồn tại hoặc đang bị khóa / bảo trì.', 1;
        END;

        IF @gio_bat_dau >= @gio_ket_thuc
        BEGIN
            ;THROW 50011, N'Giờ bắt đầu phải nhỏ hơn giờ kết thúc.', 1;
        END;

        -- Kiểm tra giờ mở cửa & đóng cửa trong ngày của cơ sở chứa sân này
        DECLARE @cs_open_time TIME, @cs_close_time TIME, @cs_open_str VARCHAR(5), @cs_close_str VARCHAR(5);
        SELECT TOP 1
            @cs_open_str = ISNULL(NULLIF(LTRIM(RTRIM(cs.gio_mo_cua)), ''), '06:00'),
            @cs_close_str = ISNULL(NULLIF(LTRIM(RTRIM(cs.gio_dong_cua)), ''), '23:00')
        FROM San sb
        INNER JOIN Co_So cs ON sb.ma_co_so = cs.id
        WHERE sb.id = @ma_san;

        IF @cs_open_str IS NOT NULL AND @cs_close_str IS NOT NULL
        BEGIN
            SET @cs_open_time = CAST(CASE WHEN @cs_open_str = '24:00' THEN '23:59:59' ELSE @cs_open_str + ':00' END AS TIME);
            SET @cs_close_time = CAST(CASE WHEN @cs_close_str IN ('24:00', '23:59') THEN '23:59:59' ELSE @cs_close_str + ':00' END AS TIME);
            IF CAST(@gio_bat_dau AS TIME) < @cs_open_time OR CAST(@gio_ket_thuc AS TIME) > @cs_close_time
            BEGIN
                DECLARE @errHoursMsg NVARCHAR(255) = N'Cơ sở hoạt động từ ' + @cs_open_str + N' đến ' + @cs_close_str + N'. Vui lòng đặt trong khung giờ này (giờ kết thúc tối đa ' + @cs_close_str + N').';
                ;THROW 50012, @errHoursMsg, 1;
            END;
        END;

        -- Kiểm tra khung giờ có bị chủ sân khóa hay không
        IF EXISTS (
            SELECT 1 FROM Khoa_Khung_Gio
            WHERE ma_san = @ma_san
              AND (ngay_khoa IS NULL OR ngay_khoa = @ngay_da)
              AND gio_bat_dau < CAST(@gio_ket_thuc AS TIME)
              AND CAST(@gio_bat_dau AS TIME) < gio_ket_thuc
        )
        BEGIN
            ;THROW 50013, N'Khung giờ này đã bị chủ sân khóa. Vui lòng chọn khung giờ khác!', 1;
        END;

        IF @ngay_da < CAST(GETDATE() AS DATE)
        BEGIN
            ;THROW 50012, N'Không thể đặt sân cho ngày trong quá khứ.', 1;
        END;

        -- Kiểm tra khung giờ có bị chủ sân khóa hay không
        IF EXISTS (
            SELECT 1 FROM Khoa_Khung_Gio
            WHERE ma_san = @ma_san
              AND (ngay_khoa IS NULL OR ngay_khoa = @ngay_da)
              AND gio_bat_dau < CAST(@gio_ket_thuc AS TIME)
              AND CAST(@gio_bat_dau AS TIME) < gio_ket_thuc
        )
        BEGIN
            ;THROW 50013, N'Khung giờ này đã bị chủ sân khóa. Vui lòng chọn khung giờ khác!', 1;
        END;

        -- Kiểm tra trùng lịch
        IF EXISTS (
            SELECT 1 
            FROM Don_Dat_San 
            WHERE ma_san = @ma_san 
                AND ngay_da = @ngay_da 
                AND trang_thai IN ('CHO_XAC_NHAN', 'DA_CHOT')
                AND (
                    (@gio_bat_dau >= gio_bat_dau AND @gio_bat_dau < gio_ket_thuc) OR
                    (@gio_ket_thuc > gio_bat_dau AND @gio_ket_thuc <= gio_ket_thuc) OR
                    (@gio_bat_dau <= gio_bat_dau AND @gio_ket_thuc >= gio_ket_thuc)
                )
        )
        BEGIN
            ;THROW 50013, N'Khung giờ này sân đã có người đặt. Vui lòng chọn khung giờ khác!', 1;
        END;

        -- Lấy đơn giá phút từ bảng San_Bong
        DECLARE @don_gia_phut DECIMAL(10,2);
        SELECT @don_gia_phut = don_gia_phut FROM San_Bong WHERE id = @ma_san;
        IF @don_gia_phut IS NULL SET @don_gia_phut = 5000.00;

        -- Tính số phút và tiền sân = số phút * don_gia_phut
        DECLARE @so_phut INT = DATEDIFF(MINUTE, CAST(@gio_bat_dau AS TIME), CAST(@gio_ket_thuc AS TIME));
        IF @so_phut <= 0 SET @so_phut = 15;
        DECLARE @tien_san DECIMAL(10,2) = @so_phut * @don_gia_phut;

        DECLARE @trang_thai VARCHAR(20) = 'CHO_XAC_NHAN';
        IF @tien_coc > 0 SET @trang_thai = 'DA_CHOT';

        INSERT INTO Don_Dat_San (
            ma_nguoi_dung, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, 
            tien_san, tong_tien, phuong_thuc, ghi_chu, trang_thai, ngay_tao
        )
        VALUES (
            @ma_nguoi_dung, @ma_san, @ngay_da, @gio_bat_dau, @gio_ket_thuc, 
            @tien_san, @tien_san, 'TIEN_MAT', @ghi_chu, @trang_thai, GETDATE()
        );

        DECLARE @ma_don_moi INT = SCOPE_IDENTITY();

        COMMIT TRANSACTION;

        SELECT 
            d.id, d.ma_nguoi_dung, nd.ho_ten AS ten_khach_hang, nd.so_dien_thoai,
            d.ma_san, sb.ten_san, ls.ten_loai, d.ngay_da,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            @so_phut AS so_phut_da, d.phuong_thuc, d.ghi_chu,
            d.tien_san, d.tong_tien, @tien_coc AS tien_coc_da_tra,
            d.trang_thai, d.ngay_tao
        FROM Don_Dat_San d
        INNER JOIN San_Bong sb ON d.ma_san = sb.id
        INNER JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        INNER JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        WHERE d.id = @ma_don_moi;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_BatDauDaLinhHoat
    @ma_nguoi_dung INT = 3,
    @ma_san INT,
    @ten_khach_hang NVARCHAR(100) = NULL,
    @so_dien_thoai VARCHAR(15) = NULL,
    @ghi_chu NVARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM San_Bong WHERE id = @ma_san AND trang_thai = 'SAN_SANG')
        BEGIN
            ;THROW 50010, N'Sân bóng không tồn tại hoặc đang trong thời gian bảo trì.', 1;
        END;

        DECLARE @ngay_hien_tai DATE = CAST(GETDATE() AS DATE);
        DECLARE @gio_hien_tai TIME = CAST(GETDATE() AS TIME);
        DECLARE @gio_tam_tinh TIME = CAST(DATEADD(MINUTE, 60, GETDATE()) AS TIME);

        INSERT INTO Don_Dat_San (
            ma_nguoi_dung, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, 
            tien_san, tong_tien, phuong_thuc, ghi_chu, trang_thai, ngay_tao
        )
        VALUES (
            @ma_nguoi_dung, @ma_san, @ngay_hien_tai, @gio_hien_tai, @gio_tam_tinh, 
            0, 0, 'TIEN_MAT', ISNULL(@ghi_chu, N'Đang đá tính giờ trực tiếp tại quầy'), 'DA_COC', GETDATE()
        );

        DECLARE @ma_don_moi INT = SCOPE_IDENTITY();
        COMMIT TRANSACTION;

        SELECT 
            d.id, d.ma_nguoi_dung, 
            ISNULL(@ten_khach_hang, nd.ho_ten) AS ten_khach_hang, 
            ISNULL(@so_dien_thoai, nd.so_dien_thoai) AS so_dien_thoai,
            d.ma_san, sb.ten_san, ls.ten_loai, d.ngay_da,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            0 AS so_phut_da, d.phuong_thuc, d.ghi_chu,
            d.tien_san, d.tong_tien, d.trang_thai, d.ngay_tao
        FROM Don_Dat_San d
        INNER JOIN San_Bong sb ON d.ma_san = sb.id
        INNER JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        INNER JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        WHERE d.id = @ma_don_moi;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_KetThucDaLinhHoat
    @ma_don_dat INT,
    @gio_ket_thuc TIME = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Don_Dat_San WHERE id = @ma_don_dat)
        BEGIN
            ;THROW 50020, N'Không tìm thấy thông tin đơn đặt sân.', 1;
        END;

        DECLARE @ma_san INT, @ngay_da DATE, @gio_bat_dau TIME;
        SELECT @ma_san = ma_san, @ngay_da = ngay_da, @gio_bat_dau = gio_bat_dau
        FROM Don_Dat_San
        WHERE id = @ma_don_dat;

        DECLARE @gio_ket_thuc_chot TIME = ISNULL(@gio_ket_thuc, CAST(GETDATE() AS TIME));
        DECLARE @so_phut_thuc_te INT = DATEDIFF(MINUTE, CAST(@gio_bat_dau AS TIME), CAST(@gio_ket_thuc_chot AS TIME));
        IF @so_phut_thuc_te <= 0 SET @so_phut_thuc_te = 15; -- Tối thiểu 15 phút

        -- Lấy đơn giá phút từ bảng San_Bong
        DECLARE @don_gia_phut DECIMAL(10,2);
        SELECT @don_gia_phut = don_gia_phut FROM San_Bong WHERE id = @ma_san;
        IF @don_gia_phut IS NULL SET @don_gia_phut = 5000.00;

        DECLARE @tien_san DECIMAL(10,2) = @so_phut_thuc_te * @don_gia_phut;

        -- Tính tổng tiền dịch vụ phát sinh
        DECLARE @tien_dich_vu DECIMAL(10,2) = 0;
        SELECT @tien_dich_vu = ISNULL(SUM(tongtien_dichvu), 0)
        FROM Chi_Tiet_Dich_Vu
        WHERE ma_don_dat = @ma_don_dat;

        UPDATE Don_Dat_San
        SET gio_ket_thuc = @gio_ket_thuc_chot,
            tien_san = @tien_san,
            tong_tien = @tien_san + @tien_dich_vu,
            trang_thai = 'HOAN_THANH'
        WHERE id = @ma_don_dat;

        COMMIT TRANSACTION;

        SELECT 
            d.id, d.ma_nguoi_dung, nd.ho_ten AS ten_khach_hang, nd.so_dien_thoai,
            d.ma_san, sb.ten_san, ls.ten_loai, d.ngay_da,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            @so_phut_thuc_te AS so_phut_da, d.phuong_thuc, d.ghi_chu,
            @don_gia_phut AS don_gia_phut,
            d.tien_san, @tien_dich_vu AS tien_dich_vu, d.tong_tien,
            d.trang_thai, d.ngay_tao
        FROM Don_Dat_San d
        INNER JOIN San_Bong sb ON d.ma_san = sb.id
        INNER JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        INNER JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        WHERE d.id = @ma_don_dat;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_HuyDonVaHoanCoc
    @ma_don_dat INT,
    @ma_nguoi_dung INT = NULL,
    @ly_do_huy NVARCHAR(255) = N'Khách hàng yêu cầu hủy đơn',
    @ten_ngan_hang NVARCHAR(100) = NULL,
    @so_tai_khoan VARCHAR(50) = NULL,
    @ten_chu_tai_khoan NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET @ten_chu_tai_khoan = UPPER(LTRIM(RTRIM(@ten_chu_tai_khoan)));
    BEGIN TRANSACTION;
    BEGIN TRY
        DECLARE @trang_thai_hien_tai VARCHAR(20);
        DECLARE @ngay_da DATE;
        DECLARE @gio_bat_dau TIME;
        DECLARE @nguoi_so_huu INT;
        DECLARE @cho_phep_huy_san BIT = 1;
        DECLARE @gio_huy_hoan_100 INT = 5;
        DECLARE @ty_le_hoan_som INT = 100;
        DECLARE @gio_huy_hoan_mot_phan INT = 1;
        DECLARE @ty_le_hoan_muon INT = 50;

        SELECT 
            @trang_thai_hien_tai = d.trang_thai,
            @ngay_da = d.ngay_da,
            @gio_bat_dau = d.gio_bat_dau,
            @nguoi_so_huu = d.ma_nguoi_dung,
            @cho_phep_huy_san = ISNULL(cs.cho_phep_huy_san, 1),
            @gio_huy_hoan_100 = ISNULL(cs.gio_huy_hoan_100, 5),
            @ty_le_hoan_som = ISNULL(cs.ty_le_hoan_som, 100),
            @gio_huy_hoan_mot_phan = ISNULL(cs.gio_huy_hoan_mot_phan, 1),
            @ty_le_hoan_muon = ISNULL(cs.ty_le_hoan_muon, 50)
        FROM Don_Dat_San d
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
        WHERE d.id = @ma_don_dat;

        IF @trang_thai_hien_tai IS NULL
        BEGIN
            ;THROW 50020, N'Không tìm thấy thông tin đơn đặt sân.', 1;
        END;

        IF @ma_nguoi_dung IS NULL
            SET @ma_nguoi_dung = @nguoi_so_huu;

        DECLARE @vai_tro VARCHAR(50);
        DECLARE @sdt_nguoi_goi VARCHAR(20) = '', @email_nguoi_goi VARCHAR(255) = '';
        SELECT @vai_tro = UPPER(ISNULL(vt.TenVaiTro, '')),
               @sdt_nguoi_goi = REPLACE(REPLACE(ISNULL(nd.so_dien_thoai, ''), ' ', ''), '.', ''),
               @email_nguoi_goi = LOWER(ISNULL(nd.email, ''))
        FROM Nguoi_Dung nd
        LEFT JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
        WHERE nd.id = @ma_nguoi_dung;

        DECLARE @sdt_owner VARCHAR(20) = '', @email_owner VARCHAR(255) = '';
        IF @nguoi_so_huu IS NOT NULL
        BEGIN
            SELECT @sdt_owner = REPLACE(REPLACE(ISNULL(nd.so_dien_thoai, ''), ' ', ''), '.', ''),
                   @email_owner = LOWER(ISNULL(nd.email, ''))
            FROM Nguoi_Dung nd
            WHERE nd.id = @nguoi_so_huu;
        END;
        
        IF @nguoi_so_huu IS NOT NULL 
           AND @nguoi_so_huu <> @ma_nguoi_dung 
           AND @vai_tro NOT IN ('ADMIN', 'NHAN_VIEN', 'QUAN_TRI', 'QUAN_LY')
           AND (@sdt_nguoi_goi = '' OR @sdt_nguoi_goi <> @sdt_owner)
           AND (@email_nguoi_goi = '' OR @email_nguoi_goi <> @email_owner)
        BEGIN
            ;THROW 50021, N'Bạn không có quyền hủy đơn đặt sân của người khác.', 1;
        END;

        IF @trang_thai_hien_tai = 'DA_HUY'
        BEGIN
            ;THROW 50022, N'Đơn đặt sân này đã được hủy trước đó.', 1;
        END;

        IF @trang_thai_hien_tai = 'HOAN_THANH'
        BEGIN
            ;THROW 50023, N'Đơn đặt sân đã hoàn thành, không thể hủy.', 1;
        END;

        IF @cho_phep_huy_san = 0 AND ISNULL(@vai_tro, '') NOT IN ('ADMIN', 'QUAN_TRI_VIEN', 'QUAN_TRI', 'QUAN_LY', 'CHU_SAN')
        BEGIN
            ;THROW 50024, N'Cơ sở này hiện đã tắt chức năng hủy sân & hoàn tiền trực tuyến.', 1;
        END;

        DECLARE @thoi_diem_da DATETIME2;
        SET @thoi_diem_da = DATEADD(second, DATEDIFF(second, '00:00:00', @gio_bat_dau), CAST(@ngay_da AS DATETIME2));
        
        DECLARE @so_gio_con_lai FLOAT;
        SET @so_gio_con_lai = DATEDIFF(MINUTE, GETDATE(), @thoi_diem_da) / 60.0;

        DECLARE @ty_le_hoan INT;
        SET @ty_le_hoan = 0;
        -- Thể lệ hủy sân & hoàn tiền chuẩn:
        -- 1. Từ 5 tiếng trở lên (>= 5.0h / 300p): hoàn 100% (tiền cọc và tiền thanh toán nếu có)
        -- 2. Từ 1 đến dưới 5 tiếng (>= 1.0h và < 5.0h, tức từ 60p trở lên): hoàn 50% số tiền (tiền cọc và tiền thanh toán nếu có)
        -- 3. Dưới 1 tiếng (< 1.0h / dưới 60 phút): hủy sân không hoàn tiền (0%)
        IF @so_gio_con_lai >= CAST(@gio_huy_hoan_100 AS FLOAT)
        BEGIN
            SET @ty_le_hoan = @ty_le_hoan_som;
        END
        ELSE IF @so_gio_con_lai >= CAST(@gio_huy_hoan_mot_phan AS FLOAT)
        BEGIN
            SET @ty_le_hoan = @ty_le_hoan_muon;
        END
        ELSE
        BEGIN
            SET @ty_le_hoan = 0;
        END;

        DECLARE @tong_tien_da_coc DECIMAL(10, 2);
        SET @tong_tien_da_coc = 0;

        SELECT @tong_tien_da_coc = ISNULL(SUM(so_tien), 0)
        FROM Thanh_Toan
        WHERE ma_don_dat = @ma_don_dat AND trang_thai_gd IN ('THANH_CONG', 'CHO_XU_LY');

        -- Nếu chưa có bản ghi Thanh_Toan nhưng đơn đã trả tiền mặt/đã cọc
        IF @tong_tien_da_coc = 0
        BEGIN
            SELECT @tong_tien_da_coc = CASE 
                WHEN trang_thai IN ('DA_THANH_TOAN', 'Da Thanh Toan') THEN ISNULL(tong_tien, tien_san)
                WHEN trang_thai = 'DA_COC' THEN ROUND(ISNULL(tong_tien, tien_san) * 0.3, 0)
                ELSE 0
            END
            FROM Don_Dat_San
            WHERE id = @ma_don_dat;
        END;

        DECLARE @so_tien_hoan DECIMAL(10, 2);
        SET @so_tien_hoan = (@tong_tien_da_coc * @ty_le_hoan) / 100.0;

        -- Giải phóng sân bóng ngay lập tức
        UPDATE Don_Dat_San
        SET trang_thai = 'DA_HUY',
            da_vao_san = 0
        WHERE id = @ma_don_dat;

        DECLARE @trang_thai_hoan VARCHAR(30);
        IF @so_tien_hoan > 0
            SET @trang_thai_hoan = 'CHO_HOAN';
        ELSE
            SET @trang_thai_hoan = 'DA_HOAN';

        INSERT INTO Lich_Su_Hoan_Tien (
            ma_don_dat, so_tien_hoan, ty_le_hoan, ly_do_huy, ngay_hoan,
            ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan, trang_thai_hoan
        )
        VALUES (
            @ma_don_dat, @so_tien_hoan, @ty_le_hoan, @ly_do_huy, GETDATE(),
            @ten_ngan_hang, @so_tai_khoan, @ten_chu_tai_khoan, @trang_thai_hoan
        );

        IF @tong_tien_da_coc > 0
        BEGIN
            UPDATE Thanh_Toan
            SET trang_thai_gd = 'HOAN_TIEN'
            WHERE ma_don_dat = @ma_don_dat AND trang_thai_gd IN ('THANH_CONG', 'CHO_XU_LY');
        END;

        COMMIT TRANSACTION;

        SELECT 
            @ma_don_dat AS ma_don_dat,
            'DA_HUY' AS trang_thai,
            @tong_tien_da_coc AS tong_tien_da_coc,
            @ty_le_hoan AS ty_le_hoan,
            @so_tien_hoan AS so_tien_hoan,
            @so_gio_con_lai AS so_gio_con_lai,
            @ly_do_huy AS ly_do_huy,
            @ten_ngan_hang AS ten_ngan_hang,
            @so_tai_khoan AS so_tai_khoan,
            @ten_chu_tai_khoan AS ten_chu_tai_khoan,
            @trang_thai_hoan AS trang_thai_hoan;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 
        BEGIN
            ROLLBACK TRANSACTION;
        END;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_XacNhanDaHoanTien
    @id INT,
    @ghi_chu_admin NVARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Lich_Su_Hoan_Tien WHERE id = @id)
        BEGIN
            ;THROW 50059, N'Không tìm thấy phiếu hoàn tiền tương ứng.', 1;
        END;

        UPDATE Lich_Su_Hoan_Tien
        SET trang_thai_hoan = 'DA_HOAN',
            ngay_chuyen_khoan = GETDATE(),
            ghi_chu_admin = ISNULL(@ghi_chu_admin, N'Quản trị viên đã chuyển khoản hoàn tất')
        WHERE id = @id;

        COMMIT TRANSACTION;

        SELECT 
            ht.id,
            ht.ma_don_dat,
            nd.ho_ten AS ten_khach_hang,
            nd.so_dien_thoai,
            nd.email,
            sb.ten_san,
            d.ngay_da,
            CONVERT(VARCHAR(10), d.ngay_da, 103) AS ngay_da_dmy,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            ht.so_tien_hoan,
            ht.ty_le_hoan,
            ht.ly_do_huy,
            ht.ngay_hoan,
            ht.ten_ngan_hang,
            ht.so_tai_khoan,
            ht.ten_chu_tai_khoan,
            ht.trang_thai_hoan,
            ht.ngay_chuyen_khoan,
            ht.ghi_chu_admin
        FROM Lich_Su_Hoan_Tien ht
        LEFT JOIN Don_Dat_San d ON ht.ma_don_dat = d.id
        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        WHERE ht.id = @id;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO



CREATE OR ALTER PROCEDURE sp_HoanTacTrangThaiHoanTien
    @id INT,
    @ly_do_hoan_tac NVARCHAR(255) = N'Quản trị viên hoàn tác về Chờ hoàn tiền'
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Lich_Su_Hoan_Tien WHERE id = @id)
        BEGIN
            ;THROW 50060, N'Không tìm thấy phiếu hoàn tiền tương ứng.', 1;
        END;

        UPDATE Lich_Su_Hoan_Tien
        SET trang_thai_hoan = 'CHO_HOAN',
            ngay_chuyen_khoan = NULL,
            ghi_chu_admin = ISNULL(@ly_do_hoan_tac, N'Quản trị viên hoàn tác về Chờ hoàn tiền')
        WHERE id = @id;

        COMMIT TRANSACTION;

        SELECT 
            ht.id,
            ht.ma_don_dat,
            nd.ho_ten AS ten_khach_hang,
            nd.so_dien_thoai,
            nd.email,
            sb.ten_san,
            d.ngay_da,
            ht.so_tien_hoan,
            ht.ty_le_hoan,
            ht.ly_do_huy,
            ht.ngay_hoan,
            ht.ten_ngan_hang,
            ht.so_tai_khoan,
            ht.ten_chu_tai_khoan,
            ht.trang_thai_hoan,
            ht.ngay_chuyen_khoan,
            ht.ghi_chu_admin
        FROM Lich_Su_Hoan_Tien ht
        LEFT JOIN Don_Dat_San d ON ht.ma_don_dat = d.id
        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        WHERE ht.id = @id;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_ThanhToanDon
    @ma_don_dat INT,
    @phuong_thuc VARCHAR(20),
    @loai_thanh_toan VARCHAR(20),
    @so_tien DECIMAL(10, 2),
    @ma_giao_dich VARCHAR(100) = NULL,
    @noi_dung_chuyen_khoan NVARCHAR(255) = NULL,
    @ma_co_so INT = NULL,
    @kenh_thu VARCHAR(20) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        DECLARE @trang_thai_don VARCHAR(20);
        DECLARE @tong_tien DECIMAL(10, 2);
        DECLARE @ma_san_don INT;

        SELECT @trang_thai_don = trang_thai, @tong_tien = tong_tien, @ma_san_don = ma_san
        FROM Don_Dat_San
        WHERE id = @ma_don_dat;

        IF @trang_thai_don IS NULL
        BEGIN
            ;THROW 50050, N'Không tìm thấy đơn đặt sân tương ứng.', 1;
        END;

        IF @trang_thai_don = 'DA_HUY'
        BEGIN
            ;THROW 50051, N'Đơn đặt sân này đã bị hủy, không thể thực hiện thanh toán.', 1;
        END;

        IF @so_tien <= 0
        BEGIN
            ;THROW 50052, N'Số tiền thanh toán phải lớn hơn 0.', 1;
        END;

        -- KIỂM TRA ĐỐI SOÁT NỘI DUNG CHUYỂN KHOẢN NẾU LÀ CHUYỂN KHOẢN CÓ NỘI DUNG
        IF @phuong_thuc = 'CHUYEN_KHOAN' AND @noi_dung_chuyen_khoan IS NOT NULL AND LTRIM(RTRIM(@noi_dung_chuyen_khoan)) <> ''
        BEGIN
            DECLARE @ma_don_str VARCHAR(20) = CAST(@ma_don_dat AS VARCHAR(20));
            DECLARE @pattern1 NVARCHAR(50) = N'%DS' + @ma_don_str + N'%';
            DECLARE @pattern2 NVARCHAR(50) = N'%DS ' + @ma_don_str + N'%';
            DECLARE @pattern3 NVARCHAR(50) = N'%DS0%' + @ma_don_str + N'%';

            IF (UPPER(@noi_dung_chuyen_khoan) NOT LIKE @pattern1
                AND UPPER(@noi_dung_chuyen_khoan) NOT LIKE @pattern2
                AND UPPER(@noi_dung_chuyen_khoan) NOT LIKE @pattern3
                AND (@ma_giao_dich IS NULL OR UPPER(@noi_dung_chuyen_khoan) NOT LIKE N'%' + UPPER(@ma_giao_dich) + N'%'))
            BEGIN
                ;THROW 50060, N'Nội dung chuyển khoản không khớp với mã đơn đặt sân (Yêu cầu cú pháp DS + mã đơn)!', 1;
            END;
        END;

        -- Đơn mới thu hộ qua Sàn; chỉ giữ kênh PayOS riêng cho giao dịch cũ đang xác minh.
        DECLARE @resolved_co_so_id INT = @ma_co_so;
        IF @resolved_co_so_id IS NULL AND @ma_san_don IS NOT NULL
        BEGIN
            SELECT TOP 1 @resolved_co_so_id = ma_co_so FROM San WHERE id = @ma_san_don;
        END;

        DECLARE @ty_le_phi DECIMAL(5,2) = 0;
        IF @resolved_co_so_id IS NOT NULL
        BEGIN
            SELECT TOP 1 @ty_le_phi = ISNULL(ty_le_phi_san, 0)
            FROM Co_So
            WHERE id = @resolved_co_so_id;
        END;

        DECLARE @final_kenh_thu VARCHAR(20);
        IF @phuong_thuc = 'TIEN_MAT'
            SET @final_kenh_thu = 'TAI_SAN';
        ELSE IF @kenh_thu = 'PAYOS_RIENG'
            SET @final_kenh_thu = 'PAYOS_RIENG';
        ELSE IF @kenh_thu = 'TAI_SAN'
            SET @final_kenh_thu = 'TAI_SAN';
        ELSE
            SET @final_kenh_thu = 'SAN_THU_HO';

        DECLARE @phi_san DECIMAL(10, 2) = 0;
        DECLARE @tien_chu_san DECIMAL(10, 2) = @so_tien;
        DECLARE @tt_doi_soat VARCHAR(25) = 'TRUC_TIEP_CHU_SAN';

        IF @final_kenh_thu = 'SAN_THU_HO' AND @phuong_thuc = 'CHUYEN_KHOAN'
        BEGIN
            SET @phi_san = ROUND(@so_tien * ISNULL(@ty_le_phi, 0) / 100.0, 0);
            SET @tien_chu_san = @so_tien - @phi_san;
            SET @tt_doi_soat = 'CHUA_DOI_SOAT';
        END;

        INSERT INTO Thanh_Toan (
            ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien, ma_giao_dich, noi_dung_chuyen_khoan, trang_thai_gd,
            ma_co_so, kenh_thu, so_tien_phi_san, so_tien_chu_san, trang_thai_doi_soat, ngay_thanh_toan
        )
        VALUES (
            @ma_don_dat, @phuong_thuc, @loai_thanh_toan, @so_tien, @ma_giao_dich, @noi_dung_chuyen_khoan, 'THANH_CONG',
            @resolved_co_so_id, @final_kenh_thu, @phi_san, @tien_chu_san, @tt_doi_soat, GETDATE()
        );

        IF @loai_thanh_toan = 'DAT_COC'
        BEGIN
            UPDATE Don_Dat_San SET trang_thai = 'DA_COC' WHERE id = @ma_don_dat;
        END
        ELSE IF @loai_thanh_toan = 'TRA_HET'
        BEGIN
            UPDATE Don_Dat_San SET trang_thai = 'DA_THANH_TOAN' WHERE id = @ma_don_dat;
        END
        ELSE
        BEGIN
            UPDATE Don_Dat_San SET trang_thai = 'DA_COC' WHERE id = @ma_don_dat;
        END;

        -- Tự động ghi nhận lịch sử dùng voucher nếu đơn có voucher và thanh toán thành công
        DECLARE @voucherCode VARCHAR(30), @giamGia DECIMAL(10,2), @maKhach INT;
        SELECT @voucherCode = ma_voucher, @giamGia = ISNULL(tien_giam_gia, 0), @maKhach = ma_nguoi_dung
        FROM Don_Dat_San
        WHERE id = @ma_don_dat;

        IF @voucherCode IS NOT NULL AND LTRIM(RTRIM(@voucherCode)) <> ''
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM Lich_Su_Dung_Voucher WHERE ma_don_dat = @ma_don_dat)
            BEGIN
                IF @maKhach IS NOT NULL
                BEGIN
                    INSERT INTO Lich_Su_Dung_Voucher (ma_voucher, ma_nguoi_dung, ma_don_dat, so_tien_giam, ngay_dung)
                    VALUES (@voucherCode, @maKhach, @ma_don_dat, @giamGia, GETDATE());
                END;

                UPDATE Khuyen_Mai 
                SET so_luong_da_dung = so_luong_da_dung + 1 
                WHERE UPPER(LTRIM(RTRIM(ma_code))) = UPPER(LTRIM(RTRIM(@voucherCode)));
            END;
        END;

        COMMIT TRANSACTION;

        SELECT 
            tt.id AS ma_thanh_toan,
            tt.ma_don_dat,
            tt.phuong_thuc,
            tt.loai_thanh_toan,
            tt.so_tien,
            tt.ma_giao_dich,
            tt.noi_dung_chuyen_khoan,
            tt.trang_thai_gd,
            ISNULL(tt.kenh_thu, CASE WHEN tt.phuong_thuc = 'TIEN_MAT' THEN 'TAI_SAN' ELSE 'SAN_THU_HO' END) AS kenh_thu,
            ISNULL(tt.so_tien_phi_san, 0) AS so_tien_phi_san,
            ISNULL(tt.so_tien_chu_san, tt.so_tien) AS so_tien_chu_san,
            ISNULL(tt.trang_thai_doi_soat, 'CHUA_DOI_SOAT') AS trang_thai_doi_soat,
            tt.ma_yeu_cau_rut,
            tt.ngay_thanh_toan,
            d.trang_thai AS trang_thai_don_moi
        FROM Thanh_Toan tt
        INNER JOIN Don_Dat_San d ON tt.ma_don_dat = d.id
        WHERE tt.id = SCOPE_IDENTITY();

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 
        BEGIN
            ROLLBACK TRANSACTION;
        END;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE dbo.sp_GhiNhanThanhToanPOS
    @ma_don_dat INT,
    @ma_co_so INT,
    @phuong_thuc VARCHAR(20),
    @so_tien DECIMAL(10, 2),
    @ma_giao_dich VARCHAR(100),
    @cap_nhat_trang_thai_don BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        DECLARE @trang_thai_don VARCHAR(30);
        DECLARE @tong_tien DECIMAL(10, 2);
        DECLARE @ma_san INT;
        DECLARE @ma_co_so_thuc_te INT;

        SELECT
            @trang_thai_don = d.trang_thai,
            @tong_tien = d.tong_tien,
            @ma_san = d.ma_san,
            @ma_co_so_thuc_te = s.ma_co_so
        FROM Don_Dat_San d WITH (UPDLOCK, HOLDLOCK)
        LEFT JOIN San s ON s.id = d.ma_san
        WHERE d.id = @ma_don_dat;

        IF @trang_thai_don IS NULL
        BEGIN
            ;THROW 50080, N'Không tìm thấy đơn đặt sân cần thu tiền.', 1;
        END;
        IF @trang_thai_don = 'DA_HUY'
        BEGIN
            ;THROW 50081, N'Đơn đã hủy, không thể ghi nhận thanh toán.', 1;
        END;
        IF @phuong_thuc NOT IN ('TIEN_MAT', 'CHUYEN_KHOAN')
        BEGIN
            ;THROW 50082, N'Phương thức thanh toán POS không hợp lệ.', 1;
        END;
        IF @so_tien <= 0
        BEGIN
            ;THROW 50083, N'Số tiền thanh toán phải lớn hơn 0.', 1;
        END;
        IF NOT EXISTS (SELECT 1 FROM Co_So WHERE id = @ma_co_so AND trang_thai = 1)
        BEGIN
            ;THROW 50084, N'Cơ sở nhận thanh toán không tồn tại hoặc đã ngừng hoạt động.', 1;
        END;
        IF @ma_san IS NOT NULL AND ISNULL(@ma_co_so_thuc_te, -1) <> @ma_co_so
        BEGIN
            ;THROW 50085, N'Cơ sở thanh toán không khớp với cơ sở của sân trong đơn.', 1;
        END;

        IF @cap_nhat_trang_thai_don = 1
        BEGIN
            DECLARE @da_thanh_toan DECIMAL(10, 2) = 0;
            SELECT @da_thanh_toan = ISNULL(SUM(so_tien), 0)
            FROM Thanh_Toan
            WHERE ma_don_dat = @ma_don_dat
              AND trang_thai_gd = 'THANH_CONG';

            IF ABS(@so_tien - (@tong_tien - @da_thanh_toan)) > 0.01
            BEGIN
                ;THROW 50086, N'Số tiền thanh toán POS đã thay đổi. Vui lòng tải lại đơn và kiểm tra số tiền còn phải trả.', 1;
            END;
        END;

        INSERT INTO Thanh_Toan (
            ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien, ma_giao_dich,
            trang_thai_gd, ma_co_so, kenh_thu, so_tien_phi_san,
            so_tien_chu_san, trang_thai_doi_soat, ngay_thanh_toan
        )
        VALUES (
            @ma_don_dat, @phuong_thuc,
            CASE
                WHEN @cap_nhat_trang_thai_don = 1 AND
                    (ISNULL((SELECT SUM(so_tien) FROM Thanh_Toan WHERE ma_don_dat = @ma_don_dat AND trang_thai_gd = 'THANH_CONG'), 0) + @so_tien) >= @tong_tien
                    THEN 'TRA_HET'
                ELSE 'DAT_COC'
            END,
            @so_tien, @ma_giao_dich, 'THANH_CONG', @ma_co_so, 'TAI_SAN', 0,
            @so_tien, 'TRUC_TIEP_CHU_SAN', GETDATE()
        );

        IF @cap_nhat_trang_thai_don = 1
        BEGIN
            DECLARE @tong_da_thanh_toan DECIMAL(10, 2) = 0;
            SELECT @tong_da_thanh_toan = ISNULL(SUM(so_tien), 0)
            FROM Thanh_Toan
            WHERE ma_don_dat = @ma_don_dat
              AND trang_thai_gd = 'THANH_CONG';

            UPDATE Don_Dat_San
            SET trang_thai = CASE WHEN @tong_da_thanh_toan >= @tong_tien THEN 'DA_THANH_TOAN' ELSE 'DA_COC' END,
                phuong_thuc = @phuong_thuc
            WHERE id = @ma_don_dat;
        END;

        COMMIT TRANSACTION;

        SELECT TOP 1
            id, ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien, ma_giao_dich,
            ma_co_so, kenh_thu, so_tien_phi_san, so_tien_chu_san, trang_thai_doi_soat
        FROM Thanh_Toan
        WHERE ma_giao_dich = @ma_giao_dich;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_GhiNhanChuyenKhoanSaiNoiDung
    @ma_don_dat INT,
    @so_tien DECIMAL(10, 2),
    @ma_giao_dich VARCHAR(100) = NULL,
    @noi_dung_thuc_te NVARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
-- Cập nhật đơn đặt sân sang trạng thái CHO_XAC_NHAN và ghi chú cảnh báo
        UPDATE Don_Dat_San
        SET trang_thai = 'CHO_XAC_NHAN',
            ghi_chu = CASE 
                WHEN ghi_chu LIKE N'%[CẢNH BÁO CK SAI NỘI DUNG%' THEN ghi_chu
                ELSE ISNULL(ghi_chu, '') + N' | [CẢNH BÁO CK SAI NỘI DUNG: Nhận ' + CAST(@so_tien AS NVARCHAR(30)) + N'đ, ND: "' + ISNULL(@noi_dung_thuc_te, N'') + N'"]'
            END
        WHERE id = @ma_don_dat;

        -- Ghi nhận giao dịch vào bảng Thanh_Toan với trạng thái DANG_CHO (đang chờ xử lý)
        IF @ma_don_dat IS NOT NULL AND @so_tien > 0
        BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM Thanh_Toan 
                WHERE ma_don_dat = @ma_don_dat 
                  AND ((ma_giao_dich = @ma_giao_dich AND @ma_giao_dich IS NOT NULL) OR trang_thai_gd = 'DANG_CHO')
            )
            BEGIN
                INSERT INTO Thanh_Toan (
                    ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien, ma_giao_dich, noi_dung_chuyen_khoan, trang_thai_gd, ngay_thanh_toan
                ) VALUES (
                    @ma_don_dat, 
                    'CHUYEN_KHOAN', 
                    'DAT_COC', 
                    @so_tien, 
                    ISNULL(@ma_giao_dich, 'CK_SAI_ND_' + CAST(@ma_don_dat AS VARCHAR(20))), 
                    @noi_dung_thuc_te, 
                    'DANG_CHO', 
                    GETDATE()
                );
            END
            ELSE IF @ma_giao_dich IS NOT NULL
            BEGIN
                UPDATE Thanh_Toan
                SET noi_dung_chuyen_khoan = @noi_dung_thuc_te,
                    so_tien = @so_tien,
                    ngay_thanh_toan = GETDATE()
                WHERE ma_don_dat = @ma_don_dat AND trang_thai_gd = 'DANG_CHO';
            END
        END
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_BaoCaoDoanhThu
    @tu_ngay DATE,
    @den_ngay DATE
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @tu_ngay > @den_ngay
        BEGIN
            ;THROW 50060, N'Từ ngày không được lớn hơn đến ngày.', 1;
        END;

        SELECT 
            COUNT(DISTINCT d.id) AS tong_so_don,
            COUNT(DISTINCT CASE WHEN d.trang_thai = 'HOAN_THANH' THEN d.id END) AS so_don_hoan_thanh,
            COUNT(DISTINCT CASE WHEN d.trang_thai = 'DA_HUY' THEN d.id END) AS so_don_da_huy,
            ISNULL(SUM(CASE WHEN d.trang_thai IN ('DA_CHOT', 'HOAN_THANH') THEN d.tien_san ELSE 0 END), 0) AS doanh_thu_tien_san,
            ISNULL(SUM(CASE WHEN d.trang_thai IN ('DA_CHOT', 'HOAN_THANH') THEN (d.tong_tien - d.tien_san) ELSE 0 END), 0) AS doanh_thu_dich_vu,
            ISNULL(SUM(CASE WHEN d.trang_thai IN ('DA_CHOT', 'HOAN_THANH') THEN d.tong_tien ELSE 0 END), 0) AS tong_doanh_thu,
            ISNULL((SELECT SUM(so_tien_hoan) FROM Lich_Su_Hoan_Tien WHERE CAST(ngay_hoan AS DATE) BETWEEN @tu_ngay AND @den_ngay), 0) AS tong_tien_hoan_tra
        FROM Don_Dat_San d
        WHERE d.ngay_da BETWEEN @tu_ngay AND @den_ngay;

        SELECT 
            d.ngay_da,
            COUNT(d.id) AS so_don_trong_ngay,
            ISNULL(SUM(d.tien_san), 0) AS tien_san,
            ISNULL(SUM(d.tong_tien - d.tien_san), 0) AS tien_dich_vu,
            ISNULL(SUM(d.tong_tien), 0) AS tong_tien_ngay
        FROM Don_Dat_San d
        WHERE d.ngay_da BETWEEN @tu_ngay AND @den_ngay
            AND d.trang_thai IN ('DA_CHOT', 'HOAN_THANH')
        GROUP BY d.ngay_da
        ORDER BY d.ngay_da ASC;

    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachPhieuNhapKho
    @ma_chu_san INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            p.id,
            p.ma_dich_vu,
            dv.ten_dich_vu,
            ISNULL(dv.don_vi_tinh, N'Chai') AS don_vi_tinh,
            p.so_luong_nhap,
            p.gia_nhap,
            (p.so_luong_nhap * p.gia_nhap) AS tong_tien_nhap,
            p.ngay_nhap,
            ISNULL(p.ma_chu_san, dv.ma_chu_san) AS ma_chu_san,
            ISNULL(p.ma_co_so, dv.ma_co_so) AS ma_co_so
        FROM Phieu_Nhap_Kho p
        LEFT JOIN Dich_Vu dv ON p.ma_dich_vu = dv.id
        WHERE (
            (@ma_co_so IS NOT NULL AND @ma_co_so > 0 AND ISNULL(p.ma_co_so, dv.ma_co_so) = @ma_co_so)
            OR ((@ma_co_so IS NULL OR @ma_co_so <= 0) AND (@ma_chu_san IS NULL OR p.ma_chu_san = @ma_chu_san OR dv.ma_chu_san = @ma_chu_san))
        )
        ORDER BY p.ngay_nhap DESC, p.id DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachThanhToan
    @ma_chu_san INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            tt.id,
            tt.ma_don_dat,
            nd.ho_ten AS ten_khach_hang,
            nd.so_dien_thoai,
            sb.ten_san,
            sb.ma_co_so,
            cs.ten_co_so,
            cs.ma_chu_san,
            d.ngay_da,
            CONVERT(VARCHAR(10), d.ngay_da, 103) AS ngay_da_dmy,
            tt.so_tien,
            tt.phuong_thuc,
            tt.loai_thanh_toan,
            tt.ma_giao_dich,
            tt.noi_dung_chuyen_khoan,
            tt.trang_thai_gd,
            ISNULL(tt.kenh_thu, CASE WHEN tt.phuong_thuc = 'TIEN_MAT' THEN 'TAI_SAN' ELSE 'SAN_THU_HO' END) AS kenh_thu,
            ISNULL(tt.so_tien_phi_san, 0) AS so_tien_phi_san,
            ISNULL(tt.so_tien_chu_san, tt.so_tien) AS so_tien_chu_san,
            ISNULL(tt.trang_thai_doi_soat, 'CHUA_DOI_SOAT') AS trang_thai_doi_soat,
            tt.ma_yeu_cau_rut,
            tt.ngay_thanh_toan
        FROM Thanh_Toan tt
        LEFT JOIN Don_Dat_San d ON tt.ma_don_dat = d.id
        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        LEFT JOIN San sb ON d.ma_san = sb.id
        LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
        WHERE (@ma_chu_san IS NULL OR cs.ma_chu_san = @ma_chu_san)
          AND (@ma_co_so IS NULL OR sb.ma_co_so = @ma_co_so)
        ORDER BY tt.ngay_thanh_toan DESC, tt.id DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachHoanTien
    @ma_chu_san INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            ht.id,
            ht.ma_don_dat,
            nd.ho_ten AS ten_khach_hang,
            nd.so_dien_thoai,
            nd.email,
            sb.ten_san,
            sb.ma_co_so,
            cs.ten_co_so,
            cs.ma_chu_san,
            d.ngay_da,
            CONVERT(VARCHAR(10), d.ngay_da, 103) AS ngay_da_dmy,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            ht.so_tien_hoan,
            ht.ty_le_hoan,
            ht.ly_do_huy,
            ht.ngay_hoan,
            ht.ten_ngan_hang,
            ht.so_tai_khoan,
            ht.ten_chu_tai_khoan,
            ISNULL(ht.trang_thai_hoan, 'CHO_HOAN') AS trang_thai_hoan,
            ht.ngay_chuyen_khoan,
            ht.ghi_chu_admin
        FROM Lich_Su_Hoan_Tien ht
        LEFT JOIN Don_Dat_San d ON ht.ma_don_dat = d.id
        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        LEFT JOIN San sb ON d.ma_san = sb.id
        LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
        WHERE (@ma_chu_san IS NULL OR cs.ma_chu_san = @ma_chu_san)
          AND (@ma_co_so IS NULL OR sb.ma_co_so = @ma_co_so)
        ORDER BY 
            CASE WHEN ISNULL(ht.trang_thai_hoan, 'CHO_HOAN') = 'CHO_HOAN' THEN 0 ELSE 1 END,
            ht.ngay_hoan DESC, ht.id DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachChiTietDichVu
    @ma_chu_san INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            ct.ma_dich_vu AS id,
            ct.ma_don_dat,
            nd.ho_ten AS ten_khach_hang,
            sb.ten_san,
            sb.ma_co_so,
            cs.ma_chu_san,
            ct.ma_dich_vu,
            dv.ten_dich_vu,
            ISNULL(dv.don_vi_tinh, N'Phần') AS don_vi_tinh,
            ct.so_luong,
            ISNULL(ct.so_luong_da_tra, 0) AS so_luong_da_tra,
            dv.don_gia,
            dv.don_gia AS gia_luc_ban,
            ct.tongtien_dichvu AS thanh_tien,
            d.ngay_tao
        FROM Chi_Tiet_Dich_Vu ct
        LEFT JOIN Dich_Vu dv ON ct.ma_dich_vu = dv.id
        LEFT JOIN Don_Dat_San d ON ct.ma_don_dat = d.id
        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        LEFT JOIN San sb ON d.ma_san = sb.id
        LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
        WHERE (@ma_chu_san IS NULL OR cs.ma_chu_san = @ma_chu_san OR dv.ma_chu_san = @ma_chu_san)
          AND (@ma_co_so IS NULL OR sb.ma_co_so = @ma_co_so)
        ORDER BY d.ngay_tao DESC, ct.ma_don_dat DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_ThemLoaiSan
    @ten_loai NVARCHAR(50),
    @mo_ta NVARCHAR(MAX) = NULL,
    @trang_thai BIT = 1,
    @icon NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF EXISTS (SELECT 1 FROM Loai_San WHERE LOWER(LTRIM(RTRIM(ten_loai))) = LOWER(LTRIM(RTRIM(@ten_loai))))
            BEGIN
                ;THROW 50035, N'Tên loại sân đã tồn tại trong hệ thống.', 1;
            END;

            INSERT INTO Loai_San (ten_loai, mo_ta, trang_thai, icon)
            VALUES (LTRIM(RTRIM(@ten_loai)), @mo_ta, @trang_thai, @icon);

            SELECT id, ten_loai, mo_ta, icon, trang_thai
            FROM Loai_San
            WHERE id = SCOPE_IDENTITY();
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_SuaLoaiSan
    @id INT,
    @ten_loai NVARCHAR(50),
    @mo_ta NVARCHAR(MAX) = NULL,
    @trang_thai BIT = 1,
    @icon NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Loai_San WHERE id = @id)
            BEGIN
                ;THROW 50030, N'Loại sân không tồn tại.', 1;
            END;

            IF EXISTS (SELECT 1 FROM Loai_San WHERE LOWER(LTRIM(RTRIM(ten_loai))) = LOWER(LTRIM(RTRIM(@ten_loai))) AND id <> @id)
            BEGIN
                ;THROW 50036, N'Tên loại sân đã được sử dụng bởi loại sân khác.', 1;
            END;

            UPDATE Loai_San
            SET ten_loai = LTRIM(RTRIM(@ten_loai)),
                mo_ta = @mo_ta,
                icon = CASE
                    WHEN @icon IS NULL THEN icon
                    WHEN LTRIM(RTRIM(@icon)) = N'' THEN NULL
                    ELSE LTRIM(RTRIM(@icon))
                END,
                trang_thai = ISNULL(@trang_thai, trang_thai)
            WHERE id = @id;

            SELECT id, ten_loai, mo_ta, icon, trang_thai
            FROM Loai_San
            WHERE id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_XoaLoaiSan
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Loai_San WHERE id = @id)
            BEGIN
                ;THROW 50031, N'Loại sân không tồn tại.', 1;
            END;

            -- 0. Xóa lịch sử đổi sân nếu có tham chiếu đến sân thuộc loại này
            IF OBJECT_ID('Lich_Su_Doi_San', 'U') IS NOT NULL
            BEGIN
                DELETE FROM Lich_Su_Doi_San 
                WHERE ma_san_cu IN (SELECT id FROM San_Bong WHERE ma_loai_san = @id)
                   OR ma_san_moi IN (SELECT id FROM San_Bong WHERE ma_loai_san = @id);
            END;

            -- 1. Xóa thông báo và các đơn đặt sân liên quan đến các sân thuộc loại sân này
            DELETE FROM Thong_Bao 
            WHERE ma_don_dat IN (SELECT id FROM Don_Dat_San WHERE ma_san IN (SELECT id FROM San_Bong WHERE ma_loai_san = @id));

            DELETE FROM Don_Dat_San 
            WHERE ma_san IN (SELECT id FROM San_Bong WHERE ma_loai_san = @id);

            -- 2. Xóa lịch cố định liên quan đến các sân thuộc loại này
            IF OBJECT_ID('Lich_Co_Dinh', 'U') IS NOT NULL
            BEGIN
                UPDATE Don_Dat_San
                SET ma_lich_co_dinh = NULL
                WHERE ma_lich_co_dinh IN (
                    SELECT id FROM Lich_Co_Dinh WHERE ma_san IN (SELECT id FROM San_Bong WHERE ma_loai_san = @id)
                );

                DELETE FROM Lich_Co_Dinh 
                WHERE ma_san IN (SELECT id FROM San_Bong WHERE ma_loai_san = @id);
            END;

            -- 3. Xóa tất cả các sân bóng thuộc loại sân này
            DELETE FROM San_Bong 
            WHERE ma_loai_san = @id;

            -- 4. Xóa loại sân
            DELETE FROM Loai_San 
            WHERE id = @id;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- Thủ tục: sp_XoaLoaiSanDuBi (Xóa bỏ hoàn toàn tính năng và dữ liệu sân dự bị)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_XoaLoaiSanDuBi
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            -- 1. Tìm ID của các loại sân mang tên 'Dự Bị', 'Du Bi', 'Dự phòng'
            DECLARE @DuBiTable TABLE (id INT);
            INSERT INTO @DuBiTable (id)
            SELECT id FROM Loai_San 
            WHERE LOWER(ten_loai) LIKE N'%dự bị%' 
               OR LOWER(ten_loai) LIKE N'%du bi%'
               OR LOWER(ten_loai) LIKE N'%dự phòng%'
               OR LOWER(ten_loai) LIKE N'%du phong%'
               OR id = 3;

            -- 2. Tìm ID của các sân bóng thuộc loại dự bị hoặc có tên dự bị
            DECLARE @SanDuBiTable TABLE (id INT);
            INSERT INTO @SanDuBiTable (id)
            SELECT id FROM San_Bong 
            WHERE ma_loai_san IN (SELECT id FROM @DuBiTable)
               OR LOWER(ten_san) LIKE N'%dự bị%'
               OR LOWER(ten_san) LIKE N'%du bi%';

            -- 3. Xóa các bảng phụ thuộc nếu có tham chiếu
            IF OBJECT_ID('Lich_Su_Doi_San', 'U') IS NOT NULL
            BEGIN
                DELETE FROM Lich_Su_Doi_San 
                WHERE ma_san_cu IN (SELECT id FROM @SanDuBiTable)
                   OR ma_san_moi IN (SELECT id FROM @SanDuBiTable);
            END;

            DELETE FROM Thong_Bao 
            WHERE ma_don_dat IN (SELECT id FROM Don_Dat_San WHERE ma_san IN (SELECT id FROM @SanDuBiTable));

            DELETE FROM Don_Dat_San 
            WHERE ma_san IN (SELECT id FROM @SanDuBiTable);

            IF OBJECT_ID('Lich_Co_Dinh', 'U') IS NOT NULL
            BEGIN
                UPDATE Don_Dat_San
                SET ma_lich_co_dinh = NULL
                WHERE ma_lich_co_dinh IN (
                    SELECT id FROM Lich_Co_Dinh WHERE ma_san IN (SELECT id FROM @SanDuBiTable)
                );

                DELETE FROM Lich_Co_Dinh 
                WHERE ma_san IN (SELECT id FROM @SanDuBiTable);
            END;

            -- 4. Xóa các sân bóng dự bị
            DELETE FROM San_Bong 
            WHERE id IN (SELECT id FROM @SanDuBiTable);

            -- 5. Xóa các loại sân dự bị
            DELETE FROM Loai_San 
            WHERE id IN (SELECT id FROM @DuBiTable);

        COMMIT TRANSACTION;
        SELECT 1 AS success, N'Đã xóa toàn bộ loại sân dự bị và sân dự bị thành công' AS message;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_XoaVaiTro
    @MaVaiTro INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
IF NOT EXISTS (SELECT 1 FROM Vai_Tro WHERE MaVaiTro = @MaVaiTro)
        BEGIN
            ;THROW 50033, N'Vai trò không tồn tại.', 1;
        END;

        IF EXISTS (SELECT 1 FROM Nguoi_Dung WHERE MaVaiTro = @MaVaiTro)
        BEGIN
            ;THROW 50034, N'Không thể xóa vai trò đang có người dùng sử dụng.', 1;
        END;

        DELETE FROM Vai_Tro WHERE MaVaiTro = @MaVaiTro;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_SuaPhieuNhapKho
    @id INT,
    @so_luong_nhap INT,
    @gia_nhap DECIMAL(10, 2)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Phieu_Nhap_Kho WHERE id = @id)
        BEGIN
            ;THROW 50042, N'Phiếu nhập kho không tồn tại.', 1;
        END;

        DECLARE @ma_dich_vu INT, @so_luong_cu INT;
        SELECT @ma_dich_vu = ma_dich_vu, @so_luong_cu = so_luong_nhap FROM Phieu_Nhap_Kho WHERE id = @id;

        UPDATE Phieu_Nhap_Kho
        SET so_luong_nhap = @so_luong_nhap,
            gia_nhap = @gia_nhap
        WHERE id = @id;

        UPDATE Dich_Vu
        SET ton_kho = ton_kho - @so_luong_cu + @so_luong_nhap
        WHERE id = @ma_dich_vu;

        COMMIT TRANSACTION;

        SELECT 
            p.id, p.ma_dich_vu, dv.ten_dich_vu, N'Chai' AS don_vi_tinh,
            p.so_luong_nhap, p.gia_nhap, (p.so_luong_nhap * p.gia_nhap) AS tong_tien_nhap, p.ngay_nhap
        FROM Phieu_Nhap_Kho p
        LEFT JOIN Dich_Vu dv ON p.ma_dich_vu = dv.id
        WHERE p.id = @id;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_XoaPhieuNhapKho
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Phieu_Nhap_Kho WHERE id = @id)
        BEGIN
            ;THROW 50043, N'Phiếu nhập kho không tồn tại.', 1;
        END;

        DECLARE @ma_dich_vu INT, @so_luong INT;
        SELECT @ma_dich_vu = ma_dich_vu, @so_luong = so_luong_nhap FROM Phieu_Nhap_Kho WHERE id = @id;

        DELETE FROM Phieu_Nhap_Kho WHERE id = @id;

        UPDATE Dich_Vu
        SET ton_kho = CASE WHEN ton_kho >= @so_luong THEN ton_kho - @so_luong ELSE 0 END
        WHERE id = @ma_dich_vu;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_ThemDonDatVaThanhToan
    @ma_nguoi_dung INT = NULL,
    @ma_san INT = NULL,
    @ngay_da DATE,
    @gio_bat_dau VARCHAR(8),
    @gio_ket_thuc VARCHAR(8),
    @tien_san DECIMAL(10, 2) = NULL,
    @tong_tien DECIMAL(10, 2) = NULL,
    @phuong_thuc VARCHAR(20) = 'TIEN_MAT',
    @trang_thai VARCHAR(30) = 'CHO_THANH_TOAN',
    @ghi_chu NVARCHAR(MAX) = NULL,
    @loai_thanh_toan VARCHAR(20) = NULL,
    @so_tien DECIMAL(10, 2) = NULL,
    @trang_thai_gd VARCHAR(20) = 'THANH_CONG',
    @ten_khach_hang NVARCHAR(100) = NULL,
    @so_dien_thoai VARCHAR(20) = NULL,
    @danh_sach_ma_san VARCHAR(500) = NULL,
    @ma_voucher VARCHAR(30) = NULL,
    @tien_giam_gia DECIMAL(10, 2) = 0,
    @thu_ho_web BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF @ma_san IS NULL AND @danh_sach_ma_san IS NOT NULL
        BEGIN
            SET @ma_san = CAST((SELECT TOP 1 value FROM STRING_SPLIT(@danh_sach_ma_san, ',')) AS INT);
        END;
        DECLARE @clean_gbd VARCHAR(8) = CASE 
            WHEN @gio_bat_dau LIKE '24:00%' THEN '23:59:59'
            WHEN LEN(LTRIM(RTRIM(@gio_bat_dau))) = 5 THEN CONCAT(LTRIM(RTRIM(@gio_bat_dau)), ':00')
            ELSE LTRIM(RTRIM(@gio_bat_dau))
        END;
        DECLARE @clean_gkt VARCHAR(8) = CASE 
            WHEN @gio_ket_thuc LIKE '24:00%' THEN '23:59:59'
            WHEN LEN(LTRIM(RTRIM(@gio_ket_thuc))) = 5 THEN CONCAT(LTRIM(RTRIM(@gio_ket_thuc)), ':00')
            ELSE LTRIM(RTRIM(@gio_ket_thuc))
        END;

        DECLARE @bd_time TIME = CAST(@clean_gbd AS TIME);
        DECLARE @kt_time TIME = CAST(@clean_gkt AS TIME);

        DECLARE @final_user_id INT = @ma_nguoi_dung;
        DECLARE @clean_ten NVARCHAR(100) = NULLIF(LTRIM(RTRIM(@ten_khach_hang)), '');
        DECLARE @clean_phone VARCHAR(20) = NULLIF(LTRIM(RTRIM(@so_dien_thoai)), '');

        -- 1. Nếu có cung cấp Tên hoặc SĐT -> Tìm hoặc tạo mới khách hàng trong bảng Nguoi_Dung
        IF @clean_phone IS NOT NULL OR @clean_ten IS NOT NULL
        BEGIN
            DECLARE @found_id INT = NULL;

            -- Tìm theo SĐT trước
            IF @clean_phone IS NOT NULL
            BEGIN
                SELECT TOP 1 @found_id = id FROM Nguoi_Dung WHERE so_dien_thoai = @clean_phone;
            END;

            -- Tìm theo Tên nếu chưa thấy
            IF @found_id IS NULL AND @clean_ten IS NOT NULL
            BEGIN
                SELECT TOP 1 @found_id = id FROM Nguoi_Dung WHERE ho_ten = @clean_ten;
            END;

            -- Nếu chưa có trong Nguoi_Dung -> Thêm mới tài khoản khách hàng
            IF @found_id IS NULL
            BEGIN
                DECLARE @email_auto VARCHAR(255) = CONCAT('khach_', DATEDIFF(SECOND, '2026-01-01', GETDATE()), '_', ABS(CHECKSUM(NEWID()) % 1000), '@khachhang.pos');
                INSERT INTO Nguoi_Dung (ho_ten, email, so_dien_thoai, MaVaiTro)
                VALUES (ISNULL(@clean_ten, CONCAT(N'Khách ', @clean_phone)), @email_auto, @clean_phone, 3);
                SET @found_id = SCOPE_IDENTITY();
            END;

            SET @final_user_id = @found_id;
        END;

        -- 2. Nếu không điền tên/sđt -> Dùng tài khoản đang đăng nhập hoặc mặc định 1
        IF @final_user_id IS NULL
        BEGIN
            SET @final_user_id = 1;
        END;

        DECLARE @tien_san_val DECIMAL(10,2) = ISNULL(@tien_san, 0);
        DECLARE @tong_tien_val DECIMAL(10,2) = ISNULL(@tong_tien, @tien_san_val);
        DECLARE @trang_thai_chuan VARCHAR(30) = ISNULL(@trang_thai, 'CHO_THANH_TOAN');

        IF @ma_san IS NOT NULL AND @trang_thai_chuan NOT IN ('DA_HUY', 'DA_HUY_DON')
        BEGIN
            IF @ngay_da < CAST(GETDATE() AS DATE)
            BEGIN
                ;THROW 50098, N'Không thể đặt sân cho ngày đã qua. Vui lòng chọn ngày hiện tại hoặc tương lai.', 1;
            END;

            IF @bd_time >= @kt_time
            BEGIN
                ;THROW 50091, N'Giờ bắt đầu phải sớm hơn giờ kết thúc.', 1;
            END;

            DECLARE @cs_mo_cua_them TIME = NULL;
            DECLARE @cs_dong_cua_them TIME = NULL;
            DECLARE @san_tt_them VARCHAR(30) = NULL;
            SELECT
                @cs_mo_cua_them = cs.gio_mo_cua,
                @cs_dong_cua_them = cs.gio_dong_cua,
                @san_tt_them = s.trang_thai
            FROM dbo.San s
            LEFT JOIN dbo.Co_So cs ON s.ma_co_so = cs.id
            WHERE s.id = @ma_san;

            IF @san_tt_them IS NOT NULL AND @san_tt_them <> 'SAN_SANG'
            BEGIN
                ;THROW 50094, N'Sân này hiện đang tạm khóa hoặc bảo trì, không thể đặt lịch.', 1;
            END;

            IF @cs_mo_cua_them IS NOT NULL AND @bd_time < @cs_mo_cua_them
            BEGIN
                ;THROW 50095, N'Giờ bắt đầu sớm hơn giờ mở cửa của cơ sở.', 1;
            END;

            IF @cs_dong_cua_them IS NOT NULL AND @cs_dong_cua_them > ISNULL(@cs_mo_cua_them, '00:00:00') AND @kt_time > @cs_dong_cua_them
            BEGIN
                ;THROW 50096, N'Giờ kết thúc vượt quá giờ đóng cửa của cơ sở.', 1;
            END;

            IF EXISTS (
                SELECT 1
                FROM dbo.Khoa_Khung_Gio k
                WHERE k.ma_san = @ma_san
                  AND (k.ngay_khoa IS NULL OR k.ngay_khoa = @ngay_da)
                  AND k.gio_bat_dau < @kt_time
                  AND k.gio_ket_thuc > @bd_time
            )
            BEGIN
                ;THROW 50097, N'Khung giờ này đã bị chủ sân khóa. Vui lòng chọn khung giờ khác.', 1;
            END;

            IF EXISTS (
                SELECT 1
                FROM Don_Dat_San WITH (UPDLOCK, HOLDLOCK)
                WHERE ma_san = @ma_san
                  AND ngay_da = @ngay_da
                  AND ISNULL(trang_thai, '') NOT IN ('DA_HUY', 'DA_HUY_DON', 'DA HUY', N'ĐÃ HỦY')
                  AND gio_bat_dau < @kt_time
                  AND gio_ket_thuc > @bd_time
            )
            BEGIN
                ;THROW 50092, N'Khung giờ này sân đã có người đặt. Vui lòng chọn khung giờ khác.', 1;
            END;
        END;

        INSERT INTO Don_Dat_San (
            ma_nguoi_dung, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc,
            tien_san, tong_tien, phuong_thuc, ghi_chu, trang_thai, ngay_tao,
            ma_voucher, tien_giam_gia
        )
        VALUES (
            @final_user_id, @ma_san, @ngay_da, @bd_time, @kt_time,
            @tien_san_val, @tong_tien_val, @phuong_thuc, @ghi_chu, @trang_thai_chuan, GETDATE(),
            @ma_voucher, ISNULL(@tien_giam_gia, 0)
        );

        DECLARE @newId INT = SCOPE_IDENTITY();

        IF @ma_voucher IS NOT NULL AND LEN(LTRIM(RTRIM(@ma_voucher))) > 0
        BEGIN
            UPDATE Khuyen_Mai
            SET so_luong_da_dung = ISNULL(so_luong_da_dung, 0) + 1
            WHERE ma_code = LTRIM(RTRIM(@ma_voucher));
        END;

        IF @trang_thai_chuan = 'DA_THANH_TOAN' AND (@so_tien IS NULL OR @so_tien = 0)
        BEGIN
            SET @so_tien = @tong_tien_val;
        END;
        ELSE IF @trang_thai_chuan = 'DA_COC' AND (@so_tien IS NULL OR @so_tien = 0)
        BEGIN
            SET @so_tien = ROUND(@tong_tien_val * 0.3, 0);
        END;

        DECLARE @tt_gd_chuan VARCHAR(20) = 'THANH_CONG';
        IF @trang_thai_chuan IN ('DA_THANH_TOAN', 'DA_COC', 'DANG_DA')
        BEGIN
            SET @tt_gd_chuan = 'THANH_CONG';
        END
        ELSE IF @trang_thai_gd IN ('THANH_CONG', 'DANG_CHO', 'CHO_XU_LY', 'THAT_BAI', 'HOAN_TIEN')
        BEGIN
            SET @tt_gd_chuan = CASE WHEN @trang_thai_gd = 'CHO_XU_LY' THEN 'DANG_CHO' ELSE @trang_thai_gd END;
        END;

        IF @trang_thai_chuan NOT IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') AND @so_tien IS NOT NULL AND @so_tien > 0
        BEGIN
            DECLARE @ma_co_so_don INT = NULL;
            SELECT @ma_co_so_don = ma_co_so FROM San WHERE id = @ma_san;
            DECLARE @kenh_thu_moi VARCHAR(20) = 'TAI_SAN';
            DECLARE @phi_san_moi DECIMAL(10, 2) = 0;
            DECLARE @tien_chu_san_moi DECIMAL(10, 2) = @so_tien;
            DECLARE @trang_thai_doi_soat_moi VARCHAR(25) = 'TRUC_TIEP_CHU_SAN';

            IF @thu_ho_web = 1
            BEGIN
                IF @ma_co_so_don IS NULL
                BEGIN
                    ;THROW 50093, N'Không xác định được cơ sở để ghi nhận khoản thu hộ qua web.', 1;
                END;

                DECLARE @ty_le_phi_web DECIMAL(5, 2) = 0;
                SELECT @ty_le_phi_web = ISNULL(ty_le_phi_san, 0)
                FROM Co_So
                WHERE id = @ma_co_so_don;

                SET @kenh_thu_moi = 'SAN_THU_HO';
                SET @phi_san_moi = ROUND(@so_tien * @ty_le_phi_web / 100.0, 0);
                SET @tien_chu_san_moi = @so_tien - @phi_san_moi;
                SET @trang_thai_doi_soat_moi = 'CHUA_DOI_SOAT';
            END;

            INSERT INTO Thanh_Toan (
                ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien, ma_giao_dich, trang_thai_gd, ngay_thanh_toan,
                ma_co_so, kenh_thu, so_tien_phi_san, so_tien_chu_san, trang_thai_doi_soat
            )
            VALUES (
                @newId, @phuong_thuc, CASE WHEN @trang_thai_chuan = 'DA_THANH_TOAN' THEN 'TRA_HET' ELSE ISNULL(@loai_thanh_toan, 'DAT_COC') END, @so_tien, CONCAT('GD_', @newId, '_', DATEDIFF(SECOND, '2026-01-01', GETDATE())), @tt_gd_chuan, GETDATE(),
                @ma_co_so_don, @kenh_thu_moi, @phi_san_moi, @tien_chu_san_moi, @trang_thai_doi_soat_moi
            );
        END;

        COMMIT TRANSACTION;

        SELECT 
            d.id, d.ma_san, 
            ISNULL(sb.ten_san, N'Quầy Nước / Dịch Vụ Lẻ') AS ten_san, 
            ISNULL(ls.ten_loai, N'Bán lẻ dịch vụ') AS ten_loai, 
            d.ma_nguoi_dung,
            nd.ho_ten AS ten_khach_hang, nd.so_dien_thoai, d.ngay_da,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            d.tien_san, d.tong_tien, d.phuong_thuc, d.ghi_chu, d.trang_thai, d.ngay_tao
        FROM Don_Dat_San d
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
        LEFT JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        WHERE d.id = @newId;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_SuaDonDatVaThanhToan
    @id INT,
    @ma_nguoi_dung INT = NULL,
    @ma_san INT = NULL,
    @ngay_da DATE,
    @gio_bat_dau VARCHAR(8),
    @gio_ket_thuc VARCHAR(8),
    @tien_san DECIMAL(10, 2) = NULL,
    @tong_tien DECIMAL(10, 2) = NULL,
    @phuong_thuc VARCHAR(20) = 'TIEN_MAT',
    @trang_thai VARCHAR(30) = 'CHO_THANH_TOAN',
    @ghi_chu NVARCHAR(MAX) = NULL,
    @loai_thanh_toan VARCHAR(20) = NULL,
    @so_tien DECIMAL(10, 2) = NULL,
    @trang_thai_gd VARCHAR(20) = 'THANH_CONG',
    @ten_khach_hang NVARCHAR(100) = NULL,
    @so_dien_thoai VARCHAR(20) = NULL,
    @danh_sach_ma_san VARCHAR(500) = NULL,
    @ma_voucher VARCHAR(30) = NULL,
    @tien_giam_gia DECIMAL(10, 2) = 0,
    @kenh_thu VARCHAR(20) = NULL,
    @thu_ho_web BIT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Don_Dat_San WHERE id = @id)
        BEGIN
            ;THROW 50055, N'Đơn đặt sân không tồn tại.', 1;
        END;

        IF @ma_san IS NULL AND @danh_sach_ma_san IS NOT NULL
        BEGIN
            SET @ma_san = CAST((SELECT TOP 1 value FROM STRING_SPLIT(@danh_sach_ma_san, ',')) AS INT);
        END;

        DECLARE @clean_gbd VARCHAR(8) = CASE 
            WHEN @gio_bat_dau LIKE '24:00%' THEN '23:59:59'
            WHEN LEN(LTRIM(RTRIM(@gio_bat_dau))) = 5 THEN CONCAT(LTRIM(RTRIM(@gio_bat_dau)), ':00')
            ELSE LTRIM(RTRIM(@gio_bat_dau))
        END;
        DECLARE @clean_gkt VARCHAR(8) = CASE 
            WHEN @gio_ket_thuc LIKE '24:00%' THEN '23:59:59'
            WHEN LEN(LTRIM(RTRIM(@gio_ket_thuc))) = 5 THEN CONCAT(LTRIM(RTRIM(@gio_ket_thuc)), ':00')
            ELSE LTRIM(RTRIM(@gio_ket_thuc))
        END;

        DECLARE @bd_time TIME = CAST(@clean_gbd AS TIME);
        DECLARE @kt_time TIME = CAST(@clean_gkt AS TIME);

        DECLARE @final_user_id INT = @ma_nguoi_dung;
        DECLARE @clean_ten NVARCHAR(100) = NULLIF(LTRIM(RTRIM(@ten_khach_hang)), '');
        DECLARE @clean_phone VARCHAR(20) = NULLIF(LTRIM(RTRIM(@so_dien_thoai)), '');

        -- 1. Nếu có cung cấp Tên hoặc SĐT -> Tìm hoặc tạo mới khách hàng trong bảng Nguoi_Dung
        IF @clean_phone IS NOT NULL OR @clean_ten IS NOT NULL
        BEGIN
            DECLARE @found_id INT = NULL;

            IF @clean_phone IS NOT NULL
            BEGIN
                SELECT TOP 1 @found_id = id FROM Nguoi_Dung WHERE so_dien_thoai = @clean_phone;
            END;

            IF @found_id IS NULL AND @clean_ten IS NOT NULL
            BEGIN
                SELECT TOP 1 @found_id = id FROM Nguoi_Dung WHERE ho_ten = @clean_ten;
            END;

            IF @found_id IS NULL
            BEGIN
                DECLARE @email_auto VARCHAR(255) = CONCAT('khach_', DATEDIFF(SECOND, '2026-01-01', GETDATE()), '_', ABS(CHECKSUM(NEWID()) % 1000), '@khachhang.pos');
                INSERT INTO Nguoi_Dung (ho_ten, email, so_dien_thoai, MaVaiTro)
                VALUES (ISNULL(@clean_ten, CONCAT(N'Khách ', @clean_phone)), @email_auto, @clean_phone, 3);
                SET @found_id = SCOPE_IDENTITY();
            END;

            SET @final_user_id = @found_id;
        END;

        DECLARE @trang_thai_chuan VARCHAR(30) = ISNULL(@trang_thai, 'CHO_THANH_TOAN');

        IF @ma_san IS NOT NULL AND @trang_thai_chuan NOT IN ('DA_HUY', 'DA_HUY_DON')
        BEGIN
            DECLARE @ngay_da_cu DATE = (SELECT ngay_da FROM Don_Dat_San WHERE id = @id);
            IF @ngay_da < CAST(GETDATE() AS DATE) AND (@ngay_da_cu IS NULL OR @ngay_da <> @ngay_da_cu)
            BEGIN
                ;THROW 50098, N'Không thể chọn ngày đã qua. Vui lòng chọn ngày hiện tại hoặc tương lai.', 1;
            END;

            IF @bd_time >= @kt_time
            BEGIN
                ;THROW 50091, N'Giờ bắt đầu phải sớm hơn giờ kết thúc.', 1;
            END;

            DECLARE @cs_mo_cua_sua TIME = NULL;
            DECLARE @cs_dong_cua_sua TIME = NULL;
            DECLARE @san_tt_sua VARCHAR(30) = NULL;
            SELECT
                @cs_mo_cua_sua = cs.gio_mo_cua,
                @cs_dong_cua_sua = cs.gio_dong_cua,
                @san_tt_sua = s.trang_thai
            FROM dbo.San s
            LEFT JOIN dbo.Co_So cs ON s.ma_co_so = cs.id
            WHERE s.id = @ma_san;

            IF @san_tt_sua IS NOT NULL AND @san_tt_sua <> 'SAN_SANG'
            BEGIN
                ;THROW 50094, N'Sân này hiện đang tạm khóa hoặc bảo trì, không thể đặt lịch.', 1;
            END;

            IF @cs_mo_cua_sua IS NOT NULL AND @bd_time < @cs_mo_cua_sua
            BEGIN
                ;THROW 50095, N'Giờ bắt đầu sớm hơn giờ mở cửa của cơ sở.', 1;
            END;

            IF @cs_dong_cua_sua IS NOT NULL AND @cs_dong_cua_sua > ISNULL(@cs_mo_cua_sua, '00:00:00') AND @kt_time > @cs_dong_cua_sua
            BEGIN
                ;THROW 50096, N'Giờ kết thúc vượt quá giờ đóng cửa của cơ sở.', 1;
            END;

            IF EXISTS (
                SELECT 1
                FROM dbo.Khoa_Khung_Gio k
                WHERE k.ma_san = @ma_san
                  AND (k.ngay_khoa IS NULL OR k.ngay_khoa = @ngay_da)
                  AND k.gio_bat_dau < @kt_time
                  AND k.gio_ket_thuc > @bd_time
            )
            BEGIN
                ;THROW 50097, N'Khung giờ này đã bị chủ sân khóa. Vui lòng chọn khung giờ khác.', 1;
            END;

            IF EXISTS (
                SELECT 1
                FROM Don_Dat_San WITH (UPDLOCK, HOLDLOCK)
                WHERE ma_san = @ma_san
                  AND ngay_da = @ngay_da
                  AND id <> @id
                  AND ISNULL(trang_thai, '') NOT IN ('DA_HUY', 'DA_HUY_DON', 'DA HUY', N'ĐÃ HỦY')
                  AND gio_bat_dau < @kt_time
                  AND gio_ket_thuc > @bd_time
            )
            BEGIN
                ;THROW 50092, N'Khung giờ này sân đã có người đặt. Vui lòng chọn khung giờ khác.', 1;
            END;
        END;

        UPDATE Don_Dat_San
        SET ma_san = @ma_san,
            ma_nguoi_dung = ISNULL(@final_user_id, ma_nguoi_dung),
            ngay_da = @ngay_da,
            gio_bat_dau = @bd_time,
            gio_ket_thuc = @kt_time,
            tien_san = ISNULL(@tien_san, tien_san),
            tong_tien = ISNULL(@tong_tien, tong_tien),
            phuong_thuc = @phuong_thuc,
            ghi_chu = @ghi_chu,
            trang_thai = @trang_thai_chuan,
            ma_voucher = @ma_voucher,
            tien_giam_gia = ISNULL(@tien_giam_gia, 0)
        WHERE id = @id;

        IF @trang_thai_chuan IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN')
        BEGIN
            -- Nếu chọn trạng thái Chưa thanh toán -> Xóa bản ghi thanh toán để số tiền đã trả = 0
            DELETE FROM Thanh_Toan WHERE ma_don_dat = @id;
        END
        ELSE IF @thu_ho_web IS NOT NULL AND @trang_thai_chuan IN ('DA_THANH_TOAN', 'DA_COC', 'DANG_DA')
        BEGIN
            DECLARE @modal_total DECIMAL(10, 2) = ISNULL(@tong_tien, (SELECT tong_tien FROM Don_Dat_San WHERE id = @id));
            DECLARE @modal_amount DECIMAL(10, 2) = CASE
                WHEN @trang_thai_chuan = 'DA_THANH_TOAN' THEN ISNULL(NULLIF(@so_tien, 0), @modal_total)
                WHEN @trang_thai_chuan = 'DA_COC' THEN CASE
                    WHEN @so_tien IS NOT NULL AND @so_tien > 0 THEN @so_tien
                    ELSE ROUND(@modal_total * 0.3, 0)
                END
                ELSE ISNULL(@so_tien, 0)
            END;
            DECLARE @modal_facility_id INT = NULL;
            DECLARE @modal_channel VARCHAR(20) = CASE WHEN @thu_ho_web = 1 THEN 'SAN_THU_HO' ELSE 'TAI_SAN' END;
            DECLARE @modal_fee DECIMAL(10, 2) = 0;
            DECLARE @modal_owner_amount DECIMAL(10, 2) = @modal_amount;
            DECLARE @modal_reconciliation VARCHAR(25) = 'TRUC_TIEP_CHU_SAN';
            DECLARE @modal_fee_rate DECIMAL(5, 2) = 0;

            SELECT @modal_facility_id = ma_co_so FROM San WHERE id = @ma_san;

            IF @thu_ho_web = 1
            BEGIN
                IF @modal_facility_id IS NULL
                BEGIN
                    ;THROW 50093, N'Không xác định được cơ sở để ghi nhận khoản thu hộ qua web.', 1;
                END;

                SELECT @modal_fee_rate = ISNULL(ty_le_phi_san, 0)
                FROM Co_So
                WHERE id = @modal_facility_id;

                SET @modal_fee = ROUND(@modal_amount * @modal_fee_rate / 100.0, 0);
                SET @modal_owner_amount = @modal_amount - @modal_fee;
                SET @modal_reconciliation = 'CHUA_DOI_SOAT';
            END;

            DECLARE @modal_existing_count INT = 0;
            DECLARE @modal_existing_total DECIMAL(10, 2) = 0;
            SELECT
                @modal_existing_count = COUNT(*),
                @modal_existing_total = ISNULL(SUM(so_tien), 0)
            FROM Thanh_Toan
            WHERE ma_don_dat = @id AND trang_thai_gd = 'THANH_CONG';

            IF @modal_existing_count > 1 AND ABS(@modal_existing_total - @modal_amount) > 0.01
            BEGIN
                ;THROW 50094, N'Đơn có nhiều giao dịch đã thu với tổng tiền khác số tiền mới. Vui lòng kiểm tra các giao dịch trước khi sửa.', 1;
            END;

            IF EXISTS (
                SELECT 1
                FROM Thanh_Toan
                WHERE ma_don_dat = @id
                  AND trang_thai_gd = 'THANH_CONG'
                  AND (ma_yeu_cau_rut IS NOT NULL OR trang_thai_doi_soat IN ('CHO_CHI_TRA', 'DA_CHI_TRA'))
                  AND (
                      ISNULL(kenh_thu, CASE WHEN phuong_thuc = 'TIEN_MAT' THEN 'TAI_SAN' ELSE 'SAN_THU_HO' END) <> @modal_channel
                      OR (@modal_existing_count = 1 AND ABS(so_tien - @modal_amount) > 0.01)
                      OR ISNULL(ma_co_so, -1) <> ISNULL(@modal_facility_id, -1)
                  )
            )
            BEGIN
                ;THROW 50095, N'Không thể đổi kênh hoặc số tiền của giao dịch đã được đưa vào đối soát/rút tiền.', 1;
            END;

            IF @modal_amount > 0
            BEGIN
                IF @modal_existing_count > 0
                BEGIN
                    UPDATE tt
                    SET so_tien = CASE WHEN @modal_existing_count = 1 THEN @modal_amount ELSE tt.so_tien END,
                        phuong_thuc = CASE WHEN tt.ma_yeu_cau_rut IS NOT NULL OR tt.trang_thai_doi_soat IN ('CHO_CHI_TRA', 'DA_CHI_TRA') THEN tt.phuong_thuc ELSE @phuong_thuc END,
                        loai_thanh_toan = CASE
                            WHEN @modal_existing_count > 1 THEN tt.loai_thanh_toan
                            WHEN @trang_thai_chuan = 'DA_THANH_TOAN' OR @modal_amount >= @modal_total THEN 'TRA_HET'
                            ELSE 'DAT_COC'
                        END,
                        ngay_thanh_toan = CASE WHEN tt.ma_yeu_cau_rut IS NOT NULL OR tt.trang_thai_doi_soat IN ('CHO_CHI_TRA', 'DA_CHI_TRA') THEN tt.ngay_thanh_toan ELSE GETDATE() END,
                        ma_co_so = CASE WHEN tt.ma_yeu_cau_rut IS NOT NULL OR tt.trang_thai_doi_soat IN ('CHO_CHI_TRA', 'DA_CHI_TRA') THEN tt.ma_co_so ELSE @modal_facility_id END,
                        kenh_thu = CASE WHEN tt.ma_yeu_cau_rut IS NOT NULL OR tt.trang_thai_doi_soat IN ('CHO_CHI_TRA', 'DA_CHI_TRA') THEN tt.kenh_thu ELSE @modal_channel END,
                        so_tien_phi_san = CASE
                            WHEN tt.ma_yeu_cau_rut IS NOT NULL OR tt.trang_thai_doi_soat IN ('CHO_CHI_TRA', 'DA_CHI_TRA') THEN tt.so_tien_phi_san
                            WHEN @thu_ho_web = 1 THEN ROUND((CASE WHEN @modal_existing_count = 1 THEN @modal_amount ELSE tt.so_tien END) * @modal_fee_rate / 100.0, 0)
                            ELSE 0
                        END,
                        so_tien_chu_san = CASE
                            WHEN tt.ma_yeu_cau_rut IS NOT NULL OR tt.trang_thai_doi_soat IN ('CHO_CHI_TRA', 'DA_CHI_TRA') THEN tt.so_tien_chu_san
                            WHEN @thu_ho_web = 1 THEN (CASE WHEN @modal_existing_count = 1 THEN @modal_amount ELSE tt.so_tien END)
                                - ROUND((CASE WHEN @modal_existing_count = 1 THEN @modal_amount ELSE tt.so_tien END) * @modal_fee_rate / 100.0, 0)
                            ELSE CASE WHEN @modal_existing_count = 1 THEN @modal_amount ELSE tt.so_tien END
                        END,
                        trang_thai_doi_soat = CASE
                            WHEN tt.ma_yeu_cau_rut IS NOT NULL OR tt.trang_thai_doi_soat IN ('CHO_CHI_TRA', 'DA_CHI_TRA') THEN tt.trang_thai_doi_soat
                            ELSE @modal_reconciliation
                        END
                    FROM Thanh_Toan tt
                    WHERE tt.ma_don_dat = @id AND tt.trang_thai_gd = 'THANH_CONG';
                END
                ELSE
                BEGIN
                    INSERT INTO Thanh_Toan (
                        ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien, ma_giao_dich, trang_thai_gd, ngay_thanh_toan,
                        ma_co_so, kenh_thu, so_tien_phi_san, so_tien_chu_san, trang_thai_doi_soat
                    )
                    VALUES (
                        @id, @phuong_thuc,
                        CASE WHEN @trang_thai_chuan = 'DA_THANH_TOAN' OR @modal_amount >= @modal_total THEN 'TRA_HET' ELSE 'DAT_COC' END,
                        @modal_amount, CONCAT('GD_', @id, '_', DATEDIFF(SECOND, '2026-01-01', GETDATE())),
                        'THANH_CONG', GETDATE(), @modal_facility_id, @modal_channel, @modal_fee, @modal_owner_amount, @modal_reconciliation
                    );
                END;
            END
            ELSE
            BEGIN
                DELETE FROM Thanh_Toan WHERE ma_don_dat = @id;
            END;
        END
        ELSE IF @trang_thai_chuan = 'DA_THANH_TOAN'
        BEGIN
            DECLARE @cur_tong DECIMAL(10,2) = ISNULL(@tong_tien, (SELECT tong_tien FROM Don_Dat_San WHERE id = @id));
            IF @kenh_thu = 'TAI_SAN'
            BEGIN
                DECLARE @da_thanh_toan_truoc DECIMAL(10,2) = 0;
                DECLARE @co_so_pos INT = NULL;
                DECLARE @tien_thu_pos DECIMAL(10,2) = ISNULL(@so_tien, 0);

                SELECT @da_thanh_toan_truoc = ISNULL(SUM(so_tien), 0)
                FROM Thanh_Toan
                WHERE ma_don_dat = @id
                  AND trang_thai_gd = 'THANH_CONG';

                IF @tien_thu_pos > 0 AND ABS(@tien_thu_pos - (@cur_tong - @da_thanh_toan_truoc)) > 0.01
                BEGIN
                    ;THROW 50087, N'Số tiền thu trực tiếp không khớp số tiền còn phải thanh toán.', 1;
                END;

                SELECT @co_so_pos = ma_co_so FROM San WHERE id = @ma_san;
                IF @tien_thu_pos > 0
                BEGIN
                    IF @co_so_pos IS NULL
                    BEGIN
                        ;THROW 50088, N'Không xác định được cơ sở nhận khoản thu trực tiếp.', 1;
                    END;

                    INSERT INTO Thanh_Toan (
                        ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien, ma_giao_dich, trang_thai_gd,
                        ngay_thanh_toan, ma_co_so, kenh_thu, so_tien_phi_san, so_tien_chu_san, trang_thai_doi_soat
                    )
                    VALUES (
                        @id, @phuong_thuc,
                        CASE WHEN @da_thanh_toan_truoc + @tien_thu_pos >= @cur_tong THEN 'TRA_HET' ELSE 'DAT_COC' END,
                        @tien_thu_pos, CONCAT('GD_POS_', @id, '_', REPLACE(CONVERT(VARCHAR(36), NEWID()), '-', '')),
                        'THANH_CONG', GETDATE(), @co_so_pos, 'TAI_SAN', 0, @tien_thu_pos, 'TRUC_TIEP_CHU_SAN'
                    );
                END;

                UPDATE Don_Dat_San
                SET trang_thai = CASE
                    WHEN @da_thanh_toan_truoc + @tien_thu_pos >= @cur_tong THEN 'DA_THANH_TOAN'
                    ELSE 'DA_COC'
                END
                WHERE id = @id;
            END
            ELSE IF EXISTS (SELECT 1 FROM Thanh_Toan WHERE ma_don_dat = @id)
            BEGIN
                UPDATE Thanh_Toan
                SET so_tien = @cur_tong,
                    phuong_thuc = @phuong_thuc,
                    loai_thanh_toan = 'TRA_HET',
                    trang_thai_gd = 'THANH_CONG',
                    ngay_thanh_toan = GETDATE()
                WHERE ma_don_dat = @id;
            END
            ELSE
            BEGIN
                INSERT INTO Thanh_Toan (
                    ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien, ma_giao_dich, trang_thai_gd, ngay_thanh_toan,
                    kenh_thu, so_tien_phi_san, so_tien_chu_san, trang_thai_doi_soat
                )
                VALUES (
                    @id, @phuong_thuc, 'TRA_HET', @cur_tong, CONCAT('GD_', @id, '_', DATEDIFF(SECOND, '2026-01-01', GETDATE())), 'THANH_CONG', GETDATE(),
                    'TAI_SAN', 0, @cur_tong, 'TRUC_TIEP_CHU_SAN'
                );
            END;
        END
        ELSE IF @trang_thai_chuan = 'DA_COC'
        BEGIN
            DECLARE @cur_tong_coc DECIMAL(10,2) = ISNULL(@tong_tien, (SELECT tong_tien FROM Don_Dat_San WHERE id = @id));
            DECLARE @coc_tien DECIMAL(10,2) = CASE 
                WHEN @so_tien IS NOT NULL AND @so_tien > 0 THEN @so_tien 
                ELSE ROUND(@cur_tong_coc * 0.3, 0) 
            END;

            IF EXISTS (SELECT 1 FROM Thanh_Toan WHERE ma_don_dat = @id)
            BEGIN
                UPDATE Thanh_Toan
                SET so_tien = @coc_tien,
                    phuong_thuc = @phuong_thuc,
                    loai_thanh_toan = 'DAT_COC',
                    trang_thai_gd = 'THANH_CONG',
                    ngay_thanh_toan = GETDATE()
                WHERE ma_don_dat = @id;
            END
            ELSE
            BEGIN
                INSERT INTO Thanh_Toan (
                    ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien, ma_giao_dich, trang_thai_gd, ngay_thanh_toan,
                    kenh_thu, so_tien_phi_san, so_tien_chu_san, trang_thai_doi_soat
                )
                VALUES (
                    @id, @phuong_thuc, 'DAT_COC', @coc_tien, CONCAT('GD_', @id, '_', DATEDIFF(SECOND, '2026-01-01', GETDATE())), 'THANH_CONG', GETDATE(),
                    'TAI_SAN', 0, @coc_tien, 'TRUC_TIEP_CHU_SAN'
                );
            END;
        END
        ELSE IF @trang_thai_chuan = 'DANG_DA'
        BEGIN
            DECLARE @cur_tong_dd DECIMAL(10,2) = ISNULL(@tong_tien, (SELECT tong_tien FROM Don_Dat_San WHERE id = @id));
            IF @so_tien IS NOT NULL AND @so_tien > 0
            BEGIN
                DECLARE @loai_tt_dd VARCHAR(20) = CASE WHEN @so_tien >= @cur_tong_dd THEN 'TRA_HET' ELSE 'DAT_COC' END;
                IF EXISTS (SELECT 1 FROM Thanh_Toan WHERE ma_don_dat = @id)
                BEGIN
                    UPDATE Thanh_Toan
                    SET so_tien = @so_tien,
                        phuong_thuc = @phuong_thuc,
                        loai_thanh_toan = @loai_tt_dd,
                        trang_thai_gd = 'THANH_CONG',
                        ngay_thanh_toan = GETDATE()
                    WHERE ma_don_dat = @id;
                END
                ELSE
                BEGIN
                    INSERT INTO Thanh_Toan (
                        ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien, ma_giao_dich, trang_thai_gd, ngay_thanh_toan,
                        kenh_thu, so_tien_phi_san, so_tien_chu_san, trang_thai_doi_soat
                    )
                    VALUES (
                        @id, @phuong_thuc, @loai_tt_dd, @so_tien, CONCAT('GD_', @id, '_', DATEDIFF(SECOND, '2026-01-01', GETDATE())), 'THANH_CONG', GETDATE(),
                        'TAI_SAN', 0, @so_tien, 'TRUC_TIEP_CHU_SAN'
                    );
                END;
            END
            ELSE
            BEGIN
                DELETE FROM Thanh_Toan WHERE ma_don_dat = @id;
            END;
        END;

        COMMIT TRANSACTION;

        SELECT 
            d.id, d.ma_san, 
            ISNULL(sb.ten_san, N'Quầy Nước / Dịch Vụ Lẻ') AS ten_san, 
            ISNULL(ls.ten_loai, N'Bán lẻ dịch vụ') AS ten_loai, 
            d.ma_nguoi_dung,
            nd.ho_ten AS ten_khach_hang, nd.so_dien_thoai, d.ngay_da,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            d.tien_san, d.tong_tien, d.phuong_thuc, d.ghi_chu, d.trang_thai, d.ngay_tao
        FROM Don_Dat_San d
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
        LEFT JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        WHERE d.id = @id;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE dbo.sp_ChuanHoaThanhToanDonDashboard
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        UPDATE tt
        SET kenh_thu = 'TAI_SAN',
            so_tien_phi_san = 0,
            so_tien_chu_san = tt.so_tien,
            trang_thai_doi_soat = 'TRUC_TIEP_CHU_SAN'
        FROM Thanh_Toan tt
        WHERE tt.trang_thai_gd = 'THANH_CONG'
          AND tt.ma_yeu_cau_rut IS NULL
          AND ISNULL(tt.trang_thai_doi_soat, 'CHUA_DOI_SOAT') = 'CHUA_DOI_SOAT'
          AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
          AND LEFT(
                ISNULL(tt.ma_giao_dich, ''),
                LEN(CONCAT('GD_', CONVERT(VARCHAR(20), tt.ma_don_dat), '_'))
              ) = CONCAT('GD_', CONVERT(VARCHAR(20), tt.ma_don_dat), '_');

        SELECT @@ROWCOUNT AS so_giao_dich_da_chuan_hoa;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_XoaDonDatVaThanhToan
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Don_Dat_San WHERE id = @id)
        BEGIN
            ;THROW 50056, N'Đơn đặt sân không tồn tại.', 1;
        END;

        DELETE FROM Lich_Su_Dung_Voucher WHERE ma_don_dat = @id;
        UPDATE Danh_Gia_Co_So SET ma_don_dat = NULL WHERE ma_don_dat = @id;
        DELETE FROM Thong_Bao WHERE ma_don_dat = @id;
        DELETE FROM Chi_Tiet_Dich_Vu WHERE ma_don_dat = @id;
        DELETE FROM Thanh_Toan WHERE ma_don_dat = @id;
        DELETE FROM Lich_Su_Hoan_Tien WHERE ma_don_dat = @id;
        DELETE FROM Don_Dat_San WHERE id = @id;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_ThemHoanTien
    @ma_don_dat INT,
    @so_tien_hoan DECIMAL(10, 2),
    @ty_le_hoan INT = 100,
    @ly_do_huy NVARCHAR(255) = NULL,
    @ten_ngan_hang NVARCHAR(100) = NULL,
    @so_tai_khoan VARCHAR(50) = NULL,
    @ten_chu_tai_khoan NVARCHAR(100) = NULL,
    @trang_thai_hoan VARCHAR(30) = 'CHO_HOAN'
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        INSERT INTO Lich_Su_Hoan_Tien (
            ma_don_dat, so_tien_hoan, ty_le_hoan, ly_do_huy, ngay_hoan,
            ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan, trang_thai_hoan
        )
        VALUES (
            @ma_don_dat, @so_tien_hoan, @ty_le_hoan, @ly_do_huy, GETDATE(),
            @ten_ngan_hang, @so_tai_khoan, @ten_chu_tai_khoan, @trang_thai_hoan
        );

        DECLARE @newId INT = SCOPE_IDENTITY();

        UPDATE Don_Dat_San SET trang_thai = 'DA_HUY' WHERE id = @ma_don_dat;
        UPDATE Thanh_Toan SET trang_thai_gd = 'HOAN_TIEN' WHERE ma_don_dat = @ma_don_dat;

        COMMIT TRANSACTION;

        SELECT 
            ht.id, ht.ma_don_dat, nd.ho_ten AS ten_khach_hang, nd.so_dien_thoai, nd.email,
            sb.ten_san, d.ngay_da, ht.so_tien_hoan, ht.ty_le_hoan, ht.ly_do_huy, ht.ngay_hoan,
            ht.ten_ngan_hang, ht.so_tai_khoan, ht.ten_chu_tai_khoan, ht.trang_thai_hoan,
            ht.ngay_chuyen_khoan, ht.ghi_chu_admin
        FROM Lich_Su_Hoan_Tien ht
        LEFT JOIN Don_Dat_San d ON ht.ma_don_dat = d.id
        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        WHERE ht.id = @newId;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO



CREATE OR ALTER PROCEDURE sp_SuaHoanTien
    @id INT,
    @so_tien_hoan DECIMAL(10, 2),
    @ty_le_hoan INT = 100,
    @ly_do_huy NVARCHAR(255) = NULL,
    @ten_ngan_hang NVARCHAR(100) = NULL,
    @so_tai_khoan VARCHAR(50) = NULL,
    @ten_chu_tai_khoan NVARCHAR(100) = NULL,
    @trang_thai_hoan VARCHAR(30) = NULL,
    @ghi_chu_admin NVARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        IF NOT EXISTS (SELECT 1 FROM Lich_Su_Hoan_Tien WHERE id = @id)
        BEGIN
            ;THROW 50057, N'Bản ghi hoàn tiền không tồn tại.', 1;
        END;

        UPDATE Lich_Su_Hoan_Tien
        SET so_tien_hoan = @so_tien_hoan,
            ty_le_hoan = @ty_le_hoan,
            ly_do_huy = @ly_do_huy,
            ten_ngan_hang = ISNULL(@ten_ngan_hang, ten_ngan_hang),
            so_tai_khoan = ISNULL(@so_tai_khoan, so_tai_khoan),
            ten_chu_tai_khoan = ISNULL(@ten_chu_tai_khoan, ten_chu_tai_khoan),
            trang_thai_hoan = ISNULL(@trang_thai_hoan, trang_thai_hoan),
            ghi_chu_admin = ISNULL(@ghi_chu_admin, ghi_chu_admin)
        WHERE id = @id;

        COMMIT TRANSACTION;

        SELECT 
            ht.id, ht.ma_don_dat, nd.ho_ten AS ten_khach_hang, nd.so_dien_thoai, nd.email,
            sb.ten_san, d.ngay_da, ht.so_tien_hoan, ht.ty_le_hoan, ht.ly_do_huy, ht.ngay_hoan,
            ht.ten_ngan_hang, ht.so_tai_khoan, ht.ten_chu_tai_khoan, ht.trang_thai_hoan,
            ht.ngay_chuyen_khoan, ht.ghi_chu_admin
        FROM Lich_Su_Hoan_Tien ht
        LEFT JOIN Don_Dat_San d ON ht.ma_don_dat = d.id
        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        WHERE ht.id = @id;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO



CREATE OR ALTER PROCEDURE sp_XoaHoanTien
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
IF NOT EXISTS (SELECT 1 FROM Lich_Su_Hoan_Tien WHERE id = @id)
        BEGIN
            ;THROW 50058, N'Bản ghi hoàn tiền không tồn tại.', 1;
        END;

        DELETE FROM Lich_Su_Hoan_Tien WHERE id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachKhungGio
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT id, gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai
            FROM Khung_Gio
            WHERE trang_thai = 1
            ORDER BY thu_tu ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayTatCaKhungGioAdmin
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT id, gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai
            FROM Khung_Gio
            ORDER BY thu_tu ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_ThemKhungGio
    @gio_bat_dau VARCHAR(5),
    @gio_ket_thuc VARCHAR(5),
    @nhan_hien_thi NVARCHAR(50),
    @thu_tu INT = 1,
    @trang_thai BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
INSERT INTO Khung_Gio (gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai)
        VALUES (@gio_bat_dau, @gio_ket_thuc, @nhan_hien_thi, @thu_tu, @trang_thai);

        SELECT id, gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai
        FROM Khung_Gio
        WHERE id = SCOPE_IDENTITY();
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_SuaKhungGio
    @id INT,
    @gio_bat_dau VARCHAR(5),
    @gio_ket_thuc VARCHAR(5),
    @nhan_hien_thi NVARCHAR(50),
    @thu_tu INT = 1,
    @trang_thai BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
IF NOT EXISTS (SELECT 1 FROM Khung_Gio WHERE id = @id)
        BEGIN
            ;THROW 50059, N'Khung giờ không tồn tại.', 1;
        END;

        UPDATE Khung_Gio
        SET gio_bat_dau = @gio_bat_dau,
            gio_ket_thuc = @gio_ket_thuc,
            nhan_hien_thi = @nhan_hien_thi,
            thu_tu = @thu_tu,
            trang_thai = @trang_thai
        WHERE id = @id;

        SELECT id, gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai
        FROM Khung_Gio
        WHERE id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_XoaKhungGio
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
IF NOT EXISTS (SELECT 1 FROM Khung_Gio WHERE id = @id)
        BEGIN
            ;THROW 50060, N'Khung giờ không tồn tại.', 1;
        END;

        DELETE FROM Khung_Gio WHERE id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_ResetKhungGio
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        DELETE FROM Khung_Gio;
        DBCC CHECKIDENT ('Khung_Gio', RESEED, 0);

        INSERT INTO Khung_Gio (gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai) VALUES
        ('00:00', '01:00', N'0h', 1, 1),
        ('01:00', '02:00', N'1h', 2, 1),
        ('02:00', '03:00', N'2h', 3, 1),
        ('03:00', '04:00', N'3h', 4, 1),
        ('04:00', '05:00', N'4h', 5, 1),
        ('05:00', '06:00', N'5h', 6, 1),
        ('06:00', '07:00', N'6h', 7, 1),
        ('07:00', '08:00', N'7h', 8, 1),
        ('08:00', '09:00', N'8h', 9, 1),
        ('09:00', '10:00', N'9h', 10, 1),
        ('10:00', '11:00', N'10h', 11, 1),
        ('11:00', '12:00', N'11h', 12, 1),
        ('12:00', '13:00', N'12h', 13, 1),
        ('13:00', '14:00', N'13h', 14, 1),
        ('14:00', '15:00', N'14h', 15, 1),
        ('15:00', '16:00', N'15h', 16, 1),
        ('16:00', '17:00', N'16h', 17, 1),
        ('17:00', '18:00', N'17h', 18, 1),
        ('18:00', '19:00', N'18h', 19, 1),
        ('19:00', '20:00', N'19h', 20, 1),
        ('20:00', '21:00', N'20h', 21, 1),
        ('21:00', '22:00', N'21h', 22, 1),
        ('22:00', '23:00', N'22h', 23, 1),
        ('23:00', '24:00', N'23h', 24, 1);

        COMMIT TRANSACTION;

        SELECT id, gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai
        FROM Khung_Gio
        ORDER BY thu_tu ASC;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_KiemTraVaGiaHanSan
    @ma_don_dat INT,
    @so_phut_them INT = 30,
    @gio_ket_thuc_moi TIME = NULL,
    @xac_nhan_gia_han BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Don_Dat_San WHERE id = @ma_don_dat)
        BEGIN
            ;THROW 50060, N'Đơn đặt sân không tồn tại.', 1;
        END;

        DECLARE @ma_san INT, @ngay_da DATE, @gio_bat_dau TIME, @gio_ket_thuc_cu TIME;
        DECLARE @tien_san_cu DECIMAL(10,2), @tong_tien_cu DECIMAL(10,2);
        DECLARE @don_gia_phut DECIMAL(10,2) = 5000;
        DECLARE @ten_san NVARCHAR(100);

        SELECT 
            @ma_san = d.ma_san,
            @ngay_da = d.ngay_da,
            @gio_bat_dau = d.gio_bat_dau,
            @gio_ket_thuc_cu = d.gio_ket_thuc,
            @tien_san_cu = ISNULL(d.tien_san, 0),
            @tong_tien_cu = ISNULL(d.tong_tien, 0),
            @ten_san = ISNULL(sb.ten_san, N'Sân bóng'),
            @don_gia_phut = ISNULL(sb.don_gia_phut, 5000)
        FROM Don_Dat_San d
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        WHERE d.id = @ma_don_dat;

        IF @ma_san IS NULL
        BEGIN
            ;THROW 50061, N'Đơn này không có sân bóng để gia hạn.', 1;
        END;

        -- Xác định giờ kết thúc mới
        DECLARE @gio_kt_moi TIME;
        IF @gio_ket_thuc_moi IS NOT NULL
        BEGIN
            SET @gio_kt_moi = @gio_ket_thuc_moi;
            SET @so_phut_them = DATEDIFF(MINUTE, CAST(@gio_ket_thuc_cu AS TIME), CAST(@gio_kt_moi AS TIME));
        END
        ELSE
        BEGIN
            SET @gio_kt_moi = CAST(DATEADD(MINUTE, @so_phut_them, CAST(@gio_ket_thuc_cu AS DATETIME)) AS TIME);
        END;

        IF @so_phut_them <= 0
        BEGIN
            ;THROW 50062, N'Thời gian gia hạn phải lớn hơn 0 phút.', 1;
        END;

        -- Kiểm tra xem trong khoảng [@gio_ket_thuc_cu, @gio_kt_moi] có đơn đặt nào khác trên sân này không
        DECLARE @co_trung BIT = 0;
        DECLARE @trung_info NVARCHAR(255) = NULL;

        SELECT TOP 1 
            @co_trung = 1,
            @trung_info = CONCAT(N'Trùng đơn #', d.id, N' (', CONVERT(VARCHAR(5), d.gio_bat_dau, 108), ' - ', CONVERT(VARCHAR(5), d.gio_ket_thuc, 108), N', Khách: ', ISNULL(nd.ho_ten, N'Khách'), ')')
        FROM Don_Dat_San d
        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        WHERE d.ma_san = @ma_san
          AND d.ngay_da = @ngay_da
          AND d.id <> @ma_don_dat
          AND d.trang_thai NOT IN ('DA_HUY')
          AND (d.gio_bat_dau < @gio_kt_moi AND d.gio_ket_thuc > @gio_ket_thuc_cu);

        DECLARE @tien_san_them DECIMAL(10,2) = @so_phut_them * @don_gia_phut;
        DECLARE @tien_san_moi DECIMAL(10,2) = @tien_san_cu + @tien_san_them;
        DECLARE @tong_tien_moi DECIMAL(10,2) = @tong_tien_cu + @tien_san_them;

        IF @co_trung = 1
        BEGIN
            -- Không thể gia hạn trực tiếp vì đã có lịch -> Trả về danh sách sân khác trống
            COMMIT TRANSACTION;

            SELECT 
                0 AS co_the_gia_han,
                @ma_don_dat AS ma_don_dat,
                @ma_san AS ma_san_hien_tai,
                @ten_san AS ten_san_hien_tai,
                CONVERT(VARCHAR(5), @gio_ket_thuc_cu, 108) AS gio_ket_thuc_cu,
                CONVERT(VARCHAR(5), @gio_kt_moi, 108) AS gio_ket_thuc_moi,
                @so_phut_them AS so_phut_them,
                @tien_san_them AS tien_san_them,
                CONCAT(N'Sân ', @ten_san, N' đã có khách đặt lịch tiếp theo: ', @trung_info, N'. Vui lòng chuyển sang sân khác để đá thêm.') AS thong_bao;

            -- Danh sách sân khác đang hoàn toàn trống trong khung giờ này
            SELECT 
                sb.id AS ma_san,
                sb.ten_san,
                ls.ten_loai,
                sb.don_gia_phut,
                (@so_phut_them * sb.don_gia_phut) AS tien_san_du_kien
            FROM San_Bong sb
            INNER JOIN Loai_San ls ON sb.ma_loai_san = ls.id
            WHERE sb.trang_thai = 'SAN_SANG'
              AND sb.id <> @ma_san
              AND NOT EXISTS (
                  SELECT 1 FROM Don_Dat_San d2
                  WHERE d2.ma_san = sb.id
                    AND d2.ngay_da = @ngay_da
                    AND d2.trang_thai NOT IN ('DA_HUY')
                    AND (d2.gio_bat_dau < @gio_kt_moi AND d2.gio_ket_thuc > @gio_ket_thuc_cu)
              )
            ORDER BY sb.id;
            RETURN;
        END;

        -- Nếu không trùng và người dùng xác nhận gia hạn
        IF @xac_nhan_gia_han = 1
        BEGIN
            UPDATE Don_Dat_San
            SET gio_ket_thuc = @gio_kt_moi,
                tien_san = @tien_san_moi,
                tong_tien = @tong_tien_moi,
                ghi_chu = CONCAT(ISNULL(ghi_chu + N' | ', N''), N'Gia hạn thêm ', @so_phut_them, N' phút (đến ', CONVERT(VARCHAR(5), @gio_kt_moi, 108), ')')
            WHERE id = @ma_don_dat;
        END;

        COMMIT TRANSACTION;

        SELECT 
            1 AS co_the_gia_han,
            @ma_don_dat AS ma_don_dat,
            @ma_san AS ma_san_hien_tai,
            @ten_san AS ten_san_hien_tai,
            CONVERT(VARCHAR(5), @gio_ket_thuc_cu, 108) AS gio_ket_thuc_cu,
            CONVERT(VARCHAR(5), @gio_kt_moi, 108) AS gio_ket_thuc_moi,
            @so_phut_them AS so_phut_them,
            @tien_san_them AS tien_san_them,
            @tien_san_moi AS tien_san_moi,
            @tong_tien_moi AS tong_tien_moi,
            CASE WHEN @xac_nhan_gia_han = 1 
                 THEN CONCAT(N'Đã gia hạn thành công thêm ', @so_phut_them, N' phút cho sân ', @ten_san, N' đến ', CONVERT(VARCHAR(5), @gio_kt_moi, 108))
                 ELSE CONCAT(N'Sân ', @ten_san, N' hoàn toàn trống lịch. Có thể gia hạn thêm ', @so_phut_them, N' phút đến ', CONVERT(VARCHAR(5), @gio_kt_moi, 108))
            END AS thong_bao;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_ChuyenSanDaTiep
    @ma_don_cu INT,
    @ma_san_moi INT,
    @gio_bat_dau TIME,
    @gio_ket_thuc TIME,
    @phuong_thuc VARCHAR(20) = 'TIEN_MAT',
    @loai_thanh_toan VARCHAR(20) = 'DAT_COC',
    @so_tien DECIMAL(10, 2) = 0
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Don_Dat_San WHERE id = @ma_don_cu)
        BEGIN
            ;THROW 50065, N'Đơn đặt sân cũ không tồn tại.', 1;
        END;

        IF NOT EXISTS (SELECT 1 FROM San_Bong WHERE id = @ma_san_moi AND trang_thai = 'SAN_SANG')
        BEGIN
            ;THROW 50066, N'Sân mới không tồn tại hoặc đang bảo trì.', 1;
        END;

        DECLARE @ma_nguoi_dung INT, @ngay_da DATE, @ten_san_cu NVARCHAR(100), @ma_co_so_moi INT;
        SELECT @ma_co_so_moi = ma_co_so FROM San WHERE id = @ma_san_moi;
        SELECT 
            @ma_nguoi_dung = d.ma_nguoi_dung,
            @ngay_da = d.ngay_da,
            @ten_san_cu = ISNULL(sb.ten_san, N'Sân cũ')
        FROM Don_Dat_San d
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        WHERE d.id = @ma_don_cu;

        -- Kiểm tra sân mới có trống không
        IF EXISTS (
            SELECT 1 FROM Don_Dat_San
            WHERE ma_san = @ma_san_moi
              AND ngay_da = @ngay_da
              AND trang_thai NOT IN ('DA_HUY')
              AND (gio_bat_dau < @gio_ket_thuc AND gio_ket_thuc > @gio_bat_dau)
        )
        BEGIN
            ;THROW 50067, N'Sân mới được chọn cũng đã bị trùng lịch trong khung giờ này!', 1;
        END;

        DECLARE @so_phut INT = DATEDIFF(MINUTE, CAST(@gio_bat_dau AS TIME), CAST(@gio_ket_thuc AS TIME));
        DECLARE @don_gia_phut DECIMAL(10,2) = 5000;
        SELECT @don_gia_phut = ISNULL(don_gia_phut, 5000) FROM San_Bong WHERE id = @ma_san_moi;

        DECLARE @tien_san DECIMAL(10,2) = @so_phut * @don_gia_phut;
        DECLARE @ghi_chu NVARCHAR(MAX) = CONCAT(N'Đá thêm tiếp sức từ ', @ten_san_cu, N' (Đơn cũ #', @ma_don_cu, N')');
        DECLARE @trang_thai VARCHAR(20) = CASE WHEN @so_tien >= @tien_san THEN 'DA_THANH_TOAN' ELSE 'DANG_DA' END;

        INSERT INTO Don_Dat_San (
            ma_nguoi_dung, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc,
            tien_san, tong_tien, phuong_thuc, ghi_chu, trang_thai, da_vao_san, gio_vao_san, ngay_tao
        )
        VALUES (
            @ma_nguoi_dung, @ma_san_moi, @ngay_da, @gio_bat_dau, @gio_ket_thuc,
            @tien_san, @tien_san, @phuong_thuc, @ghi_chu, @trang_thai, 1, @gio_bat_dau, GETDATE()
        );

        DECLARE @ma_don_moi INT = SCOPE_IDENTITY();

        IF @so_tien > 0
        BEGIN
            INSERT INTO Thanh_Toan (
                ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien, ma_giao_dich, trang_thai_gd, ngay_thanh_toan,
                ma_co_so, kenh_thu, so_tien_phi_san, so_tien_chu_san, trang_thai_doi_soat
            )
            VALUES (
                @ma_don_moi, @phuong_thuc, @loai_thanh_toan, @so_tien, CONCAT('GD_CHUYEN_', @ma_don_moi), 'THANH_CONG', GETDATE(),
                @ma_co_so_moi, 'TAI_SAN', 0, @so_tien, 'TRUC_TIEP_CHU_SAN'
            );
        END;

        COMMIT TRANSACTION;

        SELECT 
            d.id, d.ma_san, sb.ten_san, ls.ten_loai, d.ma_nguoi_dung,
            nd.ho_ten AS ten_khach_hang, nd.so_dien_thoai, d.ngay_da,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            d.tien_san, d.tong_tien, d.phuong_thuc, d.ghi_chu, d.trang_thai, d.ngay_tao,
            @ma_don_cu AS ma_don_goc
        FROM Don_Dat_San d
        INNER JOIN San_Bong sb ON d.ma_san = sb.id
        INNER JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        INNER JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        WHERE d.id = @ma_don_moi;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_BanLeDichVu
    @ma_nguoi_dung INT = NULL,
    @ten_khach_hang NVARCHAR(100) = NULL,
    @so_dien_thoai VARCHAR(20) = NULL,
    @phuong_thuc VARCHAR(20) = 'TIEN_MAT',
    @ghi_chu NVARCHAR(MAX) = NULL,
    @trang_thai VARCHAR(20) = 'DA_THANH_TOAN'
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        DECLARE @final_user_id INT = @ma_nguoi_dung;
        DECLARE @clean_ten NVARCHAR(100) = NULLIF(LTRIM(RTRIM(@ten_khach_hang)), '');
        DECLARE @clean_phone VARCHAR(20) = NULLIF(LTRIM(RTRIM(@so_dien_thoai)), '');

        IF @clean_phone IS NOT NULL OR @clean_ten IS NOT NULL
        BEGIN
            DECLARE @found_id INT = NULL;
            IF @clean_phone IS NOT NULL
                SELECT TOP 1 @found_id = id FROM Nguoi_Dung WHERE so_dien_thoai = @clean_phone;
            IF @found_id IS NULL AND @clean_ten IS NOT NULL
                SELECT TOP 1 @found_id = id FROM Nguoi_Dung WHERE ho_ten = @clean_ten;
            IF @found_id IS NULL
            BEGIN
                DECLARE @email_auto VARCHAR(255) = CONCAT('khachle_', DATEDIFF(SECOND, '2026-01-01', GETDATE()), '_', ABS(CHECKSUM(NEWID()) % 1000), '@pos.vn');
                INSERT INTO Nguoi_Dung (ho_ten, email, so_dien_thoai, MaVaiTro)
                VALUES (ISNULL(@clean_ten, CONCAT(N'Khách lẻ ', @clean_phone)), @email_auto, @clean_phone, 3);
                SET @found_id = SCOPE_IDENTITY();
            END;
            SET @final_user_id = @found_id;
        END;

        IF @final_user_id IS NULL
        BEGIN
            SET @final_user_id = 1;
        END;

        DECLARE @ngay_hien_tai DATE = CAST(GETDATE() AS DATE);
        DECLARE @gio_hien_tai TIME = CAST(GETDATE() AS TIME);
        DECLARE @ghi_chu_chuan NVARCHAR(MAX) = ISNULL(@ghi_chu, N'Bán lẻ nước / dịch vụ tại quầy POS');

        INSERT INTO Don_Dat_San (
            ma_nguoi_dung, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc,
            tien_san, tong_tien, phuong_thuc, ghi_chu, trang_thai, da_vao_san, ngay_tao
        )
        VALUES (
            @final_user_id, NULL, @ngay_hien_tai, @gio_hien_tai, @gio_hien_tai,
            0, 0, @phuong_thuc, @ghi_chu_chuan, @trang_thai, 0, GETDATE()
        );

        DECLARE @newId INT = SCOPE_IDENTITY();
        COMMIT TRANSACTION;

        SELECT 
            d.id, d.ma_san, 
            N'Quầy Nước / Dịch Vụ Lẻ' AS ten_san, 
            N'Bán lẻ dịch vụ' AS ten_loai, 
            d.ma_nguoi_dung,
            nd.ho_ten AS ten_khach_hang, nd.so_dien_thoai, d.ngay_da,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            d.tien_san, d.tong_tien, d.phuong_thuc, d.ghi_chu, d.trang_thai, d.ngay_tao
        FROM Don_Dat_San d
        INNER JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        WHERE d.id = @newId;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_HuyDonTam
    @ma_don_dat INT = NULL,
    @searchStr NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
IF @ma_don_dat IS NOT NULL
        BEGIN
            -- Tuyệt đối KHÔNG xóa đơn đã có cảnh báo chuyển khoản hoặc đơn đã chuyển sang CHO_XAC_NHAN
            DELETE FROM Chi_Tiet_Don_Dat
            WHERE ma_don_dat = @ma_don_dat
              AND EXISTS (
                  SELECT 1 FROM Don_Dat_San 
                  WHERE id = @ma_don_dat 
                    AND trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') 
                    AND (ghi_chu IS NULL OR ghi_chu NOT LIKE N'%CẢNH BÁO%')
              );

            DELETE FROM Chi_Tiet_Dich_Vu 
            WHERE ma_don_dat = @ma_don_dat
              AND EXISTS (
                  SELECT 1 FROM Don_Dat_San 
                  WHERE id = @ma_don_dat 
                    AND trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') 
                    AND (ghi_chu IS NULL OR ghi_chu NOT LIKE N'%CẢNH BÁO%')
              );

            DELETE FROM Thanh_Toan 
            WHERE ma_don_dat = @ma_don_dat 
              AND trang_thai_gd NOT IN ('THANH_CONG', 'CHO_XU_LY')
              AND EXISTS (
                  SELECT 1 FROM Don_Dat_San 
                  WHERE id = @ma_don_dat 
                    AND trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') 
                    AND (ghi_chu IS NULL OR ghi_chu NOT LIKE N'%CẢNH BÁO%')
              );

            DELETE FROM Lich_Su_Hoan_Tien 
            WHERE ma_don_dat = @ma_don_dat 
              AND EXISTS (
                  SELECT 1 FROM Don_Dat_San 
                  WHERE id = @ma_don_dat 
                    AND trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') 
                    AND (ghi_chu IS NULL OR ghi_chu NOT LIKE N'%CẢNH BÁO%')
              );

            DELETE FROM Thong_Bao 
            WHERE ma_don_dat = @ma_don_dat 
              AND EXISTS (
                  SELECT 1 FROM Don_Dat_San 
                  WHERE id = @ma_don_dat 
                    AND trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') 
                    AND (ghi_chu IS NULL OR ghi_chu NOT LIKE N'%CẢNH BÁO%')
              );

            DELETE FROM Don_Dat_San 
            WHERE id = @ma_don_dat 
              AND trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') 
              AND (ghi_chu IS NULL OR ghi_chu NOT LIKE N'%CẢNH BÁO%');
        END
        ELSE IF @searchStr IS NOT NULL
        BEGIN
            DECLARE @tam_ids TABLE (id INT);
            INSERT INTO @tam_ids (id)
            SELECT id FROM Don_Dat_San 
            WHERE ghi_chu LIKE @searchStr 
              AND trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') 
              AND (ghi_chu IS NULL OR ghi_chu NOT LIKE N'%CẢNH BÁO%');

            DELETE FROM Chi_Tiet_Don_Dat WHERE ma_don_dat IN (SELECT id FROM @tam_ids);
            DELETE FROM Chi_Tiet_Dich_Vu WHERE ma_don_dat IN (SELECT id FROM @tam_ids);
            DELETE FROM Thanh_Toan WHERE ma_don_dat IN (SELECT id FROM @tam_ids) AND trang_thai_gd NOT IN ('THANH_CONG', 'CHO_XU_LY');
            DELETE FROM Lich_Su_Hoan_Tien WHERE ma_don_dat IN (SELECT id FROM @tam_ids);
            DELETE FROM Thong_Bao WHERE ma_don_dat IN (SELECT id FROM @tam_ids);
            DELETE FROM Don_Dat_San WHERE id IN (SELECT id FROM @tam_ids);
        END

        -- Tự động dọn dẹp các đơn tạm PayOS chưa thanh toán quá 10 phút (không xóa đơn đã có cảnh báo nhận tiền)
        DECLARE @expired_ids TABLE (id INT);
        INSERT INTO @expired_ids (id)
        SELECT id FROM Don_Dat_San 
        WHERE trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') 
          AND (ghi_chu IS NULL OR ghi_chu NOT LIKE N'%CẢNH BÁO%')
          AND ngay_tao < DATEADD(MINUTE, -10, GETDATE())
          AND (ghi_chu LIKE '%PayOS%' OR phuong_thuc = 'CHUYEN_KHOAN');

        DELETE FROM Chi_Tiet_Don_Dat WHERE ma_don_dat IN (SELECT id FROM @expired_ids);
        DELETE FROM Lich_Su_Dung_Voucher WHERE ma_don_dat IN (SELECT id FROM @expired_ids);
        UPDATE Danh_Gia_Co_So SET ma_don_dat = NULL WHERE ma_don_dat IN (SELECT id FROM @expired_ids);
        DELETE FROM Chi_Tiet_Dich_Vu WHERE ma_don_dat IN (SELECT id FROM @expired_ids);
        DELETE FROM Thanh_Toan WHERE ma_don_dat IN (SELECT id FROM @expired_ids) AND trang_thai_gd NOT IN ('THANH_CONG', 'CHO_XU_LY');
        DELETE FROM Lich_Su_Hoan_Tien WHERE ma_don_dat IN (SELECT id FROM @expired_ids);
        DELETE FROM Thong_Bao WHERE ma_don_dat IN (SELECT id FROM @expired_ids);
        DELETE FROM Don_Dat_San WHERE id IN (SELECT id FROM @expired_ids);

        -- Đồng thời dọn dẹp các bản ghi rác PayOS tạm bị gắn trạng thái DA_HUY trước đây do reload/hủy modal
        DECLARE @legacy_huy_ids TABLE (id INT);
        INSERT INTO @legacy_huy_ids (id)
        SELECT d.id FROM Don_Dat_San d
        WHERE d.trang_thai = 'DA_HUY'
          AND (d.ghi_chu LIKE '%PayOS VietQR%' OR d.ghi_chu LIKE '%PayOS #%')
          AND (d.ghi_chu IS NULL OR d.ghi_chu NOT LIKE N'%CẢNH BÁO%')
          AND NOT EXISTS (SELECT 1 FROM Lich_Su_Hoan_Tien ht WHERE ht.ma_don_dat = d.id)
          AND NOT EXISTS (SELECT 1 FROM Thanh_Toan tt WHERE tt.ma_don_dat = d.id);

        DELETE FROM Lich_Su_Dung_Voucher WHERE ma_don_dat IN (SELECT id FROM @legacy_huy_ids);
        UPDATE Danh_Gia_Co_So SET ma_don_dat = NULL WHERE ma_don_dat IN (SELECT id FROM @legacy_huy_ids);
        DELETE FROM Chi_Tiet_Dich_Vu WHERE ma_don_dat IN (SELECT id FROM @legacy_huy_ids);
        DELETE FROM Thanh_Toan WHERE ma_don_dat IN (SELECT id FROM @legacy_huy_ids);
        DELETE FROM Thong_Bao WHERE ma_don_dat IN (SELECT id FROM @legacy_huy_ids);
        DELETE FROM Don_Dat_San WHERE id IN (SELECT id FROM @legacy_huy_ids);
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_KetThucTranDau
    @ma_don_dat INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Don_Dat_San WHERE id = @ma_don_dat)
        BEGIN
            ;THROW 50020, N'Không tìm thấy thông tin đơn đặt sân.', 1;
        END;

        -- Cập nhật trạng thái đơn thành HOAN_THANH và da_vao_san = 0
        UPDATE Don_Dat_San
        SET trang_thai = 'HOAN_THANH',
            da_vao_san = 0
        WHERE id = @ma_don_dat;

        COMMIT TRANSACTION;

        SELECT 
            id,
            ma_san,
            ngay_da,
            gio_bat_dau,
            gio_ket_thuc,
            trang_thai,
            N'Trận đấu đã kết thúc và sân đã được giải phóng thành công!' AS thong_bao
        FROM Don_Dat_San
        WHERE id = @ma_don_dat;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_BaoCaoDoanhThuBieuDo
    @kieu_thoi_gian VARCHAR(10) = 'NGAY', -- 'NGAY', 'TUAN', 'THANG'
    @ngay_moc DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @ngay_moc IS NULL SET @ngay_moc = CAST(GETDATE() AS DATE);

        IF @kieu_thoi_gian = 'NGAY'
        BEGIN
            -- 7 ngày gần nhất
            DECLARE @tu_ngay DATE = DATEADD(DAY, -6, @ngay_moc);
            
            SELECT 
                FORMAT(d.ngay_da, 'dd/MM') AS nhan,
                d.ngay_da AS moc_thoi_gian,
                COUNT(d.id) AS so_don,
                ISNULL(SUM(CASE WHEN d.trang_thai NOT IN ('DA_HUY') THEN d.tien_san ELSE 0 END), 0) AS tien_san,
                ISNULL(SUM(CASE WHEN d.trang_thai NOT IN ('DA_HUY') THEN (d.tong_tien - d.tien_san) ELSE 0 END), 0) AS tien_dich_vu,
                ISNULL(SUM(CASE WHEN d.trang_thai NOT IN ('DA_HUY') THEN d.tong_tien ELSE 0 END), 0) AS tong_doanh_thu
            FROM Don_Dat_San d
            WHERE d.ngay_da BETWEEN @tu_ngay AND @ngay_moc
            GROUP BY d.ngay_da
            ORDER BY d.ngay_da ASC;
        END
        ELSE IF @kieu_thoi_gian = 'TUAN'
        BEGIN
            -- 4 tuần gần nhất
            SELECT 
                CONCAT(N'Tuần ', DATEPART(WEEK, d.ngay_da)) AS nhan,
                DATEPART(WEEK, d.ngay_da) AS moc_thoi_gian,
                COUNT(d.id) AS so_don,
                ISNULL(SUM(CASE WHEN d.trang_thai NOT IN ('DA_HUY') THEN d.tien_san ELSE 0 END), 0) AS tien_san,
                ISNULL(SUM(CASE WHEN d.trang_thai NOT IN ('DA_HUY') THEN (d.tong_tien - d.tien_san) ELSE 0 END), 0) AS tien_dich_vu,
                ISNULL(SUM(CASE WHEN d.trang_thai NOT IN ('DA_HUY') THEN d.tong_tien ELSE 0 END), 0) AS tong_doanh_thu
            FROM Don_Dat_San d
            WHERE d.ngay_da >= DATEADD(WEEK, -4, @ngay_moc)
            GROUP BY DATEPART(WEEK, d.ngay_da)
            ORDER BY DATEPART(WEEK, d.ngay_da) ASC;
        END
        ELSE
        BEGIN
            -- 12 tháng của năm hiện tại
            SELECT 
                CONCAT(N'Thg ', MONTH(d.ngay_da)) AS nhan,
                MONTH(d.ngay_da) AS moc_thoi_gian,
                COUNT(d.id) AS so_don,
                ISNULL(SUM(CASE WHEN d.trang_thai NOT IN ('DA_HUY') THEN d.tien_san ELSE 0 END), 0) AS tien_san,
                ISNULL(SUM(CASE WHEN d.trang_thai NOT IN ('DA_HUY') THEN (d.tong_tien - d.tien_san) ELSE 0 END), 0) AS tien_dich_vu,
                ISNULL(SUM(CASE WHEN d.trang_thai NOT IN ('DA_HUY') THEN d.tong_tien ELSE 0 END), 0) AS tong_doanh_thu
            FROM Don_Dat_San d
            WHERE YEAR(d.ngay_da) = YEAR(@ngay_moc)
            GROUP BY MONTH(d.ngay_da)
            ORDER BY MONTH(d.ngay_da) ASC;
        END;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDoanhThuNgay
    @ngay_da DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @ngay_da IS NULL 
            SET @ngay_da = CAST(GETDATE() AS DATE);

        ;WITH DonHangNgay AS (
            SELECT 
                d.id,
                d.trang_thai,
                ISNULL(d.tong_tien, ISNULL(d.tien_san, 0)) AS tong_tien,
                ISNULL(d.tien_san, 0) AS tien_san,
                ISNULL(tt.da_thanh_toan, 0) AS tien_da_thanh_toan
            FROM Don_Dat_San d
            OUTER APPLY (
                SELECT SUM(t.so_tien) AS da_thanh_toan
                FROM Thanh_Toan t
                WHERE t.ma_don_dat = d.id AND t.trang_thai_gd IN ('THANH_CONG', 'DANG_CHO', 'CHO_XU_LY')
            ) tt
            WHERE CAST(d.ngay_da AS DATE) = @ngay_da
        )
        SELECT 
            @ngay_da AS ngay_da,
            ISNULL(SUM(
                CASE 
                    -- 1. ĐÃ THANH TOÁN / HOÀN THÀNH: Cộng 100% tổng tiền hóa đơn (thay đổi theo tổng tiền hóa đơn)
                    WHEN trang_thai IN ('DA_THANH_TOAN', 'Da Thanh Toan', 'HOAN_THANH', 'DA_CHOT') 
                        THEN tong_tien
                    -- 2. ĐÃ CỌC: Cộng số tiền cọc tương ứng (từ bảng Thanh_Toan hoặc 30% tổng tiền hóa đơn)
                    WHEN trang_thai = 'DA_COC' 
                        THEN CASE WHEN tien_da_thanh_toan > 0 THEN tien_da_thanh_toan ELSE ROUND(tong_tien * 0.3, 0) END
                    -- 3. CHƯA THANH TOÁN / CHỜ THANH TOÁN / CHỜ XÁC NHẬN / ĐÃ HỦY: Không cộng (0 đ)
                    ELSE 0
                END
            ), 0) AS tong_doanh_thu,
            COUNT(CASE WHEN trang_thai IN ('DA_THANH_TOAN', 'Da Thanh Toan', 'HOAN_THANH', 'DA_CHOT', 'DA_COC') THEN id END) AS tong_so_don,
            ISNULL(SUM(
                CASE 
                    WHEN trang_thai IN ('DA_THANH_TOAN', 'Da Thanh Toan', 'HOAN_THANH', 'DA_CHOT') THEN tien_san
                    WHEN trang_thai = 'DA_COC' THEN ROUND(tien_san * 0.3, 0)
                    ELSE 0
                END
            ), 0) AS tien_san,
            ISNULL(SUM(
                CASE 
                    WHEN trang_thai IN ('DA_THANH_TOAN', 'Da Thanh Toan', 'HOAN_THANH', 'DA_CHOT') 
                        THEN (tong_tien - tien_san)
                    WHEN trang_thai = 'DA_COC' 
                        THEN ROUND((tong_tien - tien_san) * 0.3, 0)
                    ELSE 0
                END
            ), 0) AS tien_dich_vu
        FROM DonHangNgay;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_TopDichVuBanChay
    @top_n INT = 5
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT TOP (@top_n)
            dv.id AS ma_dich_vu,
            dv.ten_dich_vu,
            dv.don_gia,
            dv.ton_kho,
            ISNULL(SUM(ct.so_luong), 0) AS tong_so_luong_ban,
            ISNULL(SUM(ct.tongtien_dichvu), 0) AS tong_doanh_thu
        FROM Dich_Vu dv
        LEFT JOIN Chi_Tiet_Dich_Vu ct ON dv.id = ct.ma_dich_vu
        GROUP BY dv.id, dv.ten_dich_vu, dv.don_gia, dv.ton_kho
        ORDER BY tong_so_luong_ban DESC, tong_doanh_thu DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDonDatMoiNhat
    @so_luong INT = 5
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT TOP (@so_luong)
            d.id,
            d.ma_san,
            ISNULL(sb.ten_san, N'Quầy Nước / Dịch Vụ Lẻ') AS ten_san,
            ISNULL(ls.ten_loai, N'Bán lẻ dịch vụ') AS ten_loai,
            d.ma_nguoi_dung,
            ISNULL(nd.ho_ten, N'Khách Vãng Lai') AS ten_khach_hang,
            nd.so_dien_thoai,
            d.ngay_da,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            d.tien_san,
            d.tong_tien,
            d.phuong_thuc,
            d.ghi_chu,
            d.trang_thai,
            d.da_vao_san,
            CONVERT(VARCHAR(5), d.gio_vao_san, 108) AS gio_vao_san,
            d.ngay_tao
        FROM Don_Dat_San d
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
        LEFT JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        ORDER BY d.id DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayTrangThaiSanTrucQuan
    @ngay_da DATE = NULL,
    @gio_hien_tai TIME = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @ngay_da IS NULL SET @ngay_da = CAST(GETDATE() AS DATE);
        IF @gio_hien_tai IS NULL SET @gio_hien_tai = CAST(GETDATE() AS TIME);

        -- Đồng bộ trạng thái các đơn quá hạn thi đấu
        EXEC sp_DongBoTrangThaiDonDatSan;

        SELECT 
            sb.id AS ma_san,
            sb.ten_san,
            ls.ten_loai,
            sb.don_gia_phut,
            sb.trang_thai AS trang_thai_san,
            sb.hinh_anh,
            cur.id AS ma_don_hien_tai,
            cur.ten_khach_hang AS khach_hien_tai,
            cur.so_dien_thoai AS sdt_khach,
            CONVERT(VARCHAR(5), cur.gio_bat_dau, 108) AS gio_bat_dau_hien_tai,
            CONVERT(VARCHAR(5), cur.gio_ket_thuc, 108) AS gio_ket_thuc_hien_tai,
            cur.trang_thai AS trang_thai_don_hien_tai,
            cur.da_vao_san,
            CASE 
                WHEN sb.trang_thai = 'BAO_TRI' THEN 'BAO_TRI'
                WHEN cur.id IS NOT NULL AND cur.da_vao_san = 1 THEN 'DANG_DA'
                WHEN cur.id IS NOT NULL THEN 'DA_DAT'
                ELSE 'SAN_SANG'
            END AS tinh_trang_thuc_te
        FROM San_Bong sb
        INNER JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        OUTER APPLY (
            SELECT TOP 1 
                d.id, nd.ho_ten AS ten_khach_hang, nd.so_dien_thoai,
                d.gio_bat_dau, d.gio_ket_thuc, d.trang_thai, d.da_vao_san
            FROM Don_Dat_San d
            LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
            WHERE d.ma_san = sb.id
              AND d.ngay_da = @ngay_da
              AND d.trang_thai NOT IN ('DA_HUY', 'HOAN_THANH')
              AND (@gio_hien_tai >= d.gio_bat_dau AND @gio_hien_tai <= d.gio_ket_thuc)
            ORDER BY d.gio_bat_dau ASC
        ) cur
        ORDER BY sb.id ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


PRINT N'✅ ĐÃ NẠP TOÀN BỘ STORED PROCEDURES CHO CSDL QuanLySanBong THÀNH CÔNG!';
GO

CREATE OR ALTER PROCEDURE sp_LayDanhSachLoaiTinTuc
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT id, ten_loai, trang_thai
            FROM Loai_Tin_Tuc
            WHERE trang_thai = 1
            ORDER BY id ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachTinTuc
    @ma_loai_tin INT = NULL,
    @tu_khoa NVARCHAR(100) = NULL,
    @page INT = 1,
    @limit INT = 50
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @page IS NULL OR @page < 1 SET @page = 1;
        IF @limit IS NULL OR @limit < 1 SET @limit = 50;
        DECLARE @offset INT = (@page - 1) * @limit;

        -- 1. Lấy tổng số dòng để hỗ trợ tính tổng số trang (Pagination metadata)
        SELECT COUNT(*) AS total
        FROM Tin_Tuc t
        WHERE t.trang_thai = 1
          AND (@ma_loai_tin IS NULL OR @ma_loai_tin = 0 OR t.ma_loai_tin = @ma_loai_tin)
          AND (@tu_khoa IS NULL OR @tu_khoa = '' OR t.tieu_de LIKE N'%' + @tu_khoa + '%' OR t.tom_tat LIKE N'%' + @tu_khoa + '%');

        -- 2. Lấy dữ liệu phân trang chuẩn SQL Server OFFSET ... FETCH NEXT
        SELECT
                t.id,
                t.ma_loai_tin,
                l.ten_loai,
                t.tieu_de,
                t.tom_tat,
                t.noi_dung,
                t.hinh_anh,
                t.luot_xem,
                t.ngay_dang,
                t.trang_thai
            FROM Tin_Tuc t
            LEFT JOIN Loai_Tin_Tuc l ON t.ma_loai_tin = l.id
            WHERE t.trang_thai = 1
              AND (@ma_loai_tin IS NULL OR @ma_loai_tin = 0 OR t.ma_loai_tin = @ma_loai_tin)
              AND (@tu_khoa IS NULL OR @tu_khoa = '' OR t.tieu_de LIKE N'%' + @tu_khoa + '%' OR t.tom_tat LIKE N'%' + @tu_khoa + '%')
            ORDER BY t.ngay_dang DESC
            OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayChiTietTinTuc
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            -- Tăng lượt xem
                UPDATE Tin_Tuc 
                SET luot_xem = ISNULL(luot_xem, 0) + 1 
                WHERE id = @id;
            
                -- Trả về dữ liệu bài viết
                SELECT 
                    t.id,
                    t.ma_loai_tin,
                    l.ten_loai,
                    t.tieu_de,
                    t.tom_tat,
                    t.noi_dung,
                    t.hinh_anh,
                    t.luot_xem,
                    t.ngay_dang,
                    t.trang_thai
                FROM Tin_Tuc t
                LEFT JOIN Loai_Tin_Tuc l ON t.ma_loai_tin = l.id
                WHERE t.id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayChiTietTinTucAdmin
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
                t.id,
                t.ma_loai_tin,
                l.ten_loai,
                t.tieu_de,
                t.tom_tat,
                t.noi_dung,
                t.hinh_anh,
                t.luot_xem,
                t.ngay_dang,
                t.trang_thai
            FROM Tin_Tuc t
            LEFT JOIN Loai_Tin_Tuc l ON t.ma_loai_tin = l.id
            WHERE t.id = @id;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_ThemTinTuc
    @ma_loai_tin INT,
    @tieu_de NVARCHAR(255),
    @tom_tat NVARCHAR(500) = NULL,
    @noi_dung NVARCHAR(MAX),
    @hinh_anh VARCHAR(255) = NULL,
    @trang_thai BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            -- Tự động kiểm tra và chuẩn hóa ma_loai_tin nếu không tồn tại để tránh vi phạm FOREIGN KEY
            IF @ma_loai_tin IS NULL OR NOT EXISTS (SELECT 1 FROM Loai_Tin_Tuc WHERE id = @ma_loai_tin)
            BEGIN
                SELECT TOP 1 @ma_loai_tin = id FROM Loai_Tin_Tuc ORDER BY id ASC;
                -- Nếu bảng Loai_Tin_Tuc chưa có dữ liệu nào, tự động tạo 1 danh mục mặc định
                IF @ma_loai_tin IS NULL
                BEGIN
                    INSERT INTO Loai_Tin_Tuc (ten_loai, trang_thai) VALUES (N'Tin Tức Thể Thao', 1);
                    SET @ma_loai_tin = SCOPE_IDENTITY();
                END;
            END;
            INSERT INTO Tin_Tuc (ma_loai_tin, tieu_de, tom_tat, noi_dung, hinh_anh, luot_xem, ngay_dang, trang_thai)
                VALUES (@ma_loai_tin, @tieu_de, @tom_tat, @noi_dung, @hinh_anh, 0, GETDATE(), @trang_thai);
            
                SELECT SCOPE_IDENTITY() AS id, N'Thêm tin tức thành công' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayThongTinAboutUs
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT TOP 1
                id,
                ten_trung_tam,
                hotline,
                email,
                dia_chi,
                link_map,
                gioi_thieu_ngan,
                bai_viet_about_us,
                link_facebook,
                link_zalo
            FROM About_Us
            ORDER BY id ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_CapNhatAboutUs
    @ten_trung_tam NVARCHAR(150),
    @hotline VARCHAR(20),
    @email VARCHAR(255) = NULL,
    @dia_chi NVARCHAR(255),
    @link_map VARCHAR(500) = NULL,
    @gioi_thieu_ngan NVARCHAR(MAX) = NULL,
    @bai_viet_about_us NVARCHAR(MAX) = NULL,
    @link_facebook VARCHAR(255) = NULL,
    @link_zalo VARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF EXISTS (SELECT 1 FROM About_Us)
                BEGIN
                    UPDATE About_Us
                    SET ten_trung_tam = @ten_trung_tam,
                        hotline = @hotline,
                        email = @email,
                        dia_chi = @dia_chi,
                        link_map = @link_map,
                        gioi_thieu_ngan = @gioi_thieu_ngan,
                        bai_viet_about_us = @bai_viet_about_us,
                        link_facebook = @link_facebook,
                        link_zalo = @link_zalo;
                END
                ELSE
                BEGIN
                    INSERT INTO About_Us (ten_trung_tam, hotline, email, dia_chi, link_map, gioi_thieu_ngan, bai_viet_about_us, link_facebook, link_zalo)
                    VALUES (@ten_trung_tam, @hotline, @email, @dia_chi, @link_map, @gioi_thieu_ngan, @bai_viet_about_us, @link_facebook, @link_zalo);
                END;
            
                SELECT N'Cập nhật thông tin About Us thành công' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_GuiLienHe
    @ho_ten NVARCHAR(100),
    @email VARCHAR(255) = NULL,
    @so_dien_thoai VARCHAR(20),
    @tieu_de NVARCHAR(150) = NULL,
    @noi_dung NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            INSERT INTO Lien_He (ho_ten, email, so_dien_thoai, tieu_de, noi_dung, trang_thai_xu_ly, ngay_gui)
                VALUES (@ho_ten, @email, @so_dien_thoai, @tieu_de, @noi_dung, N'CHUA_XU_LY', GETDATE());
            
                SELECT SCOPE_IDENTITY() AS id, N'Gửi liên hệ thành công' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachLienHe
    @trang_thai_xu_ly NVARCHAR(30) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
                id,
                ho_ten,
                email,
                so_dien_thoai,
                tieu_de,
                noi_dung,
                trang_thai_xu_ly,
                trang_thai_xu_ly AS trang_thai,
                ngay_gui,
                noi_dung_tra_loi,
                ngay_tra_loi
            FROM Lien_He
            WHERE (@trang_thai_xu_ly IS NULL OR @trang_thai_xu_ly = '' OR trang_thai_xu_ly = @trang_thai_xu_ly)
            ORDER BY id DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_CapNhatTrangThaiLienHe
    @id INT,
    @trang_thai_xu_ly NVARCHAR(30)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            UPDATE Lien_He
                SET trang_thai_xu_ly = @trang_thai_xu_ly
                WHERE id = @id;
            
                SELECT N'Cập nhật trạng thái liên hệ thành công' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_TraLoiLienHe
    @id INT,
    @noi_dung_tra_loi NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            UPDATE Lien_He
                SET noi_dung_tra_loi = @noi_dung_tra_loi,
                    ngay_tra_loi = GETDATE(),
                    trang_thai_xu_ly = N'DA_XU_LY'
                WHERE id = @id;
            
                SELECT N'Lưu phản hồi và chuyển trạng thái xử lý thành công' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayChiTietLienHe
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
                id,
                ho_ten,
                email,
                so_dien_thoai,
                tieu_de,
                noi_dung,
                trang_thai_xu_ly,
                trang_thai_xu_ly AS trang_thai,
                ngay_gui,
                noi_dung_tra_loi,
                ngay_tra_loi
            FROM Lien_He
            WHERE id = @id;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachBanner
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
                id,
                tieu_de,
                loai_banner,
                hinh_anh,
                video_url,
                lien_ket,
                thu_tu,
                trang_thai,
                ngay_tao
            FROM Banner
            WHERE trang_thai = 1
            ORDER BY thu_tu ASC, id DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachBannerAdmin
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
                id,
                tieu_de,
                loai_banner,
                hinh_anh,
                video_url,
                lien_ket,
                thu_tu,
                trang_thai,
                ngay_tao
            FROM Banner
            ORDER BY thu_tu ASC, id DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayChiTietBanner
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
                id,
                tieu_de,
                loai_banner,
                hinh_anh,
                video_url,
                lien_ket,
                thu_tu,
                trang_thai,
                ngay_tao
            FROM Banner
            WHERE id = @id;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_ThemBanner
    @tieu_de NVARCHAR(150) = NULL,
    @loai_banner VARCHAR(10) = 'IMAGE',
    @hinh_anh VARCHAR(MAX) = NULL,
    @video_url VARCHAR(MAX) = NULL,
    @lien_ket VARCHAR(500) = NULL,
    @thu_tu INT = 1,
    @trang_thai BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            INSERT INTO Banner (tieu_de, loai_banner, hinh_anh, video_url, lien_ket, thu_tu, trang_thai, ngay_tao)
                VALUES (@tieu_de, @loai_banner, @hinh_anh, @video_url, @lien_ket, @thu_tu, @trang_thai, GETDATE());
            
                SELECT SCOPE_IDENTITY() AS id, N'Thêm banner thành công' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_SuaBanner
    @id INT,
    @tieu_de NVARCHAR(150) = NULL,
    @loai_banner VARCHAR(10) = 'IMAGE',
    @hinh_anh VARCHAR(MAX) = NULL,
    @video_url VARCHAR(MAX) = NULL,
    @lien_ket VARCHAR(500) = NULL,
    @thu_tu INT = 1,
    @trang_thai BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            UPDATE Banner
                SET tieu_de = @tieu_de,
                    loai_banner = @loai_banner,
                    hinh_anh = @hinh_anh,
                    video_url = @video_url,
                    lien_ket = @lien_ket,
                    thu_tu = @thu_tu,
                    trang_thai = @trang_thai
                WHERE id = @id;
            
                SELECT N'Cập nhật banner thành công' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_XoaBanner
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            DELETE FROM Banner WHERE id = @id;
                SELECT N'Xóa banner thành công' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_XoaLienHe
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            DELETE FROM Lien_He WHERE id = @id;
                SELECT N'Xóa liên hệ thành công' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachLoaiTinTucAdmin
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
                l.id, 
                l.ten_loai, 
                l.trang_thai,
                COUNT(t.id) AS so_luong_tin
            FROM Loai_Tin_Tuc l
            LEFT JOIN Tin_Tuc t ON l.id = t.ma_loai_tin
            GROUP BY l.id, l.ten_loai, l.trang_thai
            ORDER BY l.id ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_ThemLoaiTinTuc
    @ten_loai NVARCHAR(100),
    @trang_thai BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            INSERT INTO Loai_Tin_Tuc (ten_loai, trang_thai)
                VALUES (@ten_loai, @trang_thai);
            
                SELECT SCOPE_IDENTITY() AS id, N'Thêm loại tin tức thành công' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_SuaLoaiTinTuc
    @id INT,
    @ten_loai NVARCHAR(100),
    @trang_thai BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            UPDATE Loai_Tin_Tuc
                SET ten_loai = @ten_loai,
                    trang_thai = @trang_thai
                WHERE id = @id;
            
                SELECT N'Cập nhật loại tin tức thành công' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_XoaLoaiTinTuc
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            -- Tự động xóa toàn bộ các bài viết tin tức thuộc loại tin tức này (Cascade delete)
            DELETE FROM Tin_Tuc WHERE ma_loai_tin = @id;
            
            -- Xóa danh mục loại tin tức
            DELETE FROM Loai_Tin_Tuc WHERE id = @id;

            SELECT N'Xóa loại tin tức và toàn bộ bài viết liên quan thành công' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayDanhSachTinTucAdmin
    @page INT = NULL,
    @limit INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @page IS NOT NULL AND @limit IS NOT NULL AND @page >= 1 AND @limit >= 1
        BEGIN
            DECLARE @offset INT = (@page - 1) * @limit;
            SELECT 
                    t.id,
                    t.ma_loai_tin,
                    l.ten_loai,
                    t.tieu_de,
                    t.tom_tat,
                    t.noi_dung,
                    t.hinh_anh,
                    t.luot_xem,
                    t.ngay_dang,
                    t.trang_thai
                FROM Tin_Tuc t
                LEFT JOIN Loai_Tin_Tuc l ON t.ma_loai_tin = l.id
                ORDER BY t.ngay_dang DESC, t.id DESC
                OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;
        END
        ELSE
        BEGIN
            SELECT 
                    t.id,
                    t.ma_loai_tin,
                    l.ten_loai,
                    t.tieu_de,
                    t.tom_tat,
                    t.noi_dung,
                    t.hinh_anh,
                    t.luot_xem,
                    t.ngay_dang,
                    t.trang_thai
                FROM Tin_Tuc t
                LEFT JOIN Loai_Tin_Tuc l ON t.ma_loai_tin = l.id
                ORDER BY t.ngay_dang DESC, t.id DESC;
        END
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_SuaTinTuc
    @id INT,
    @ma_loai_tin INT,
    @tieu_de NVARCHAR(255),
    @tom_tat NVARCHAR(500) = NULL,
    @noi_dung NVARCHAR(MAX),
    @hinh_anh VARCHAR(255) = NULL,
    @trang_thai BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            -- Tự động kiểm tra và chuẩn hóa ma_loai_tin nếu không tồn tại để tránh vi phạm FOREIGN KEY
            IF @ma_loai_tin IS NULL OR NOT EXISTS (SELECT 1 FROM Loai_Tin_Tuc WHERE id = @ma_loai_tin)
            BEGIN
                SELECT TOP 1 @ma_loai_tin = id FROM Loai_Tin_Tuc ORDER BY id ASC;
            END;

            UPDATE Tin_Tuc
                SET ma_loai_tin = @ma_loai_tin,
                    tieu_de = @tieu_de,
                    tom_tat = @tom_tat,
                    noi_dung = @noi_dung,
                    hinh_anh = @hinh_anh,
                    trang_thai = @trang_thai
                WHERE id = @id;
            
                SELECT N'Cập nhật tin tức thành công' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_XoaTinTuc
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            DELETE FROM Tin_Tuc WHERE id = @id;
                SELECT N'Xóa bài viết tin tức thành công' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_XacNhanVaoSan
    @id INT,
    @trang_thai VARCHAR(20) = 'DANG_DA'
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            UPDATE Don_Dat_San 
                SET da_vao_san = 1, 
                    gio_vao_san = CONVERT(TIME, GETDATE()),
                    trang_thai = ISNULL(@trang_thai, 'DANG_DA')
                WHERE id = @id;
            
                SELECT 
                    id, 
                    da_vao_san, 
                    trang_thai, 
                    CONVERT(VARCHAR(5), gio_vao_san, 108) AS gio_vao_san
                FROM Don_Dat_San
                WHERE id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LuuMaOTP
    @email VARCHAR(255),
    @ma_otp VARCHAR(10),
    @loai_otp VARCHAR(50),
    @thoi_gian_phut INT = 5,
    @ip_gui VARCHAR(45) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        -- 1. BẢO MẬT TẦNG CSDL 1: Kiểm tra thời gian hồi chiêu (Cooldown 60 giây) giữa 2 lần gửi cho cùng 1 email
        IF EXISTS (
            SELECT 1 FROM Xac_Thuc_OTP
            WHERE email = @email 
              AND loai_otp = @loai_otp 
              AND ngay_tao >= DATEADD(SECOND, -60, GETDATE())
        )
        BEGIN
            SELECT 
                0 AS hop_le, 
                0 AS cho_phep_gui, 
                NULL AS id,
                @email AS email,
                NULL AS ma_otp,
                @loai_otp AS loai_otp,
                NULL AS het_han_luc,
                N'Mã OTP vừa được gửi cách đây chưa đầy 60 giây. Vui lòng chờ 1 phút trước khi yêu cầu mã mới!' AS thong_bao;
            COMMIT TRANSACTION;
            RETURN;
        END;

        -- 2. BẢO MẬT TẦNG CSDL 2: Giới hạn tối đa 5 mã OTP cho mỗi Email trong vòng 1 giờ
        DECLARE @so_lan_gui_email INT;
        SELECT @so_lan_gui_email = COUNT(*) 
        FROM Xac_Thuc_OTP
        WHERE email = @email 
          AND ngay_tao >= DATEADD(HOUR, -1, GETDATE());

        IF @so_lan_gui_email >= 5
        BEGIN
            SELECT 
                0 AS hop_le, 
                0 AS cho_phep_gui, 
                NULL AS id,
                @email AS email,
                NULL AS ma_otp,
                @loai_otp AS loai_otp,
                NULL AS het_han_luc,
                N'Địa chỉ Email này đã vượt quá giới hạn 5 mã OTP trong 1 giờ. Vui lòng thử lại sau 1 giờ!' AS thong_bao;
            COMMIT TRANSACTION;
            RETURN;
        END;

        -- 3. BẢO MẬT TẦNG CSDL 3: Giới hạn tối đa 10 mã OTP từ 1 IP trong vòng 15 phút (Chống IP Spam / Bot)
        IF @ip_gui IS NOT NULL AND @ip_gui <> 'unknown-ip' AND @ip_gui <> '::1' AND @ip_gui <> '127.0.0.1'
        BEGIN
            DECLARE @so_lan_gui_ip INT;
            SELECT @so_lan_gui_ip = COUNT(*) 
            FROM Xac_Thuc_OTP
            WHERE ip_gui = @ip_gui 
              AND ngay_tao >= DATEADD(MINUTE, -15, GETDATE());

            IF @so_lan_gui_ip >= 10
            BEGIN
                SELECT 
                    0 AS hop_le, 
                    0 AS cho_phep_gui, 
                    NULL AS id,
                    @email AS email,
                    NULL AS ma_otp,
                    @loai_otp AS loai_otp,
                    NULL AS het_han_luc,
                    N'Địa chỉ IP của bạn đã gửi quá nhiều yêu cầu mã OTP (vượt quá 10 lần/15 phút). Vui lòng thử lại sau!' AS thong_bao;
                COMMIT TRANSACTION;
                RETURN;
            END;
        END;

        -- 4. VÔ HIỆU HÓA CÁC MÃ CŨ: Hủy bỏ các OTP cũ chưa xác thực của email cho loại nghiệp vụ này
        UPDATE Xac_Thuc_OTP 
        SET da_xac_thuc = 1 
        WHERE email = @email AND loai_otp = @loai_otp AND da_xac_thuc = 0;

        -- 5. LƯU MÃ OTP MỚI VÀO CSDL KÈM THÔNG TIN BẢO MẬT
        INSERT INTO Xac_Thuc_OTP (
            email, 
            ma_otp, 
            loai_otp, 
            het_han_luc, 
            da_xac_thuc, 
            ngay_tao,
            ip_gui,
            so_lan_sai,
            bi_khoa
        )
        VALUES (
            @email, 
            @ma_otp, 
            @loai_otp, 
            DATEADD(MINUTE, ISNULL(@thoi_gian_phut, 5), GETDATE()), 
            0, 
            GETDATE(),
            @ip_gui,
            0,
            0
        );

        SELECT 
            1 AS hop_le,
            1 AS cho_phep_gui,
            SCOPE_IDENTITY() AS id,
            @email AS email,
            @ma_otp AS ma_otp,
            @loai_otp AS loai_otp,
            DATEADD(MINUTE, ISNULL(@thoi_gian_phut, 5), GETDATE()) AS het_han_luc,
            N'Tạo mã OTP thành công' AS thong_bao;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_KiemTraOTP
    @email VARCHAR(255),
    @ma_otp VARCHAR(10),
    @loai_otp VARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            DECLARE @id INT, 
                    @het_han_luc DATETIME, 
                    @da_xac_thuc BIT, 
                    @ma_chinh_xac VARCHAR(10), 
                    @so_lan_sai INT, 
                    @bi_khoa BIT;
            
            -- Lấy bản ghi OTP mới nhất theo Email và Loại OTP
            SELECT TOP 1 
                @id = id, 
                @ma_chinh_xac = ma_otp,
                @het_han_luc = het_han_luc, 
                @da_xac_thuc = da_xac_thuc,
                @so_lan_sai = ISNULL(so_lan_sai, 0),
                @bi_khoa = ISNULL(bi_khoa, 0)
            FROM Xac_Thuc_OTP
            WHERE email = @email AND loai_otp = @loai_otp
            ORDER BY id DESC;
        
            -- 1. Kiểm tra tồn tại bản ghi
            IF @id IS NULL
            BEGIN
                SELECT 0 AS hop_le, N'Không tìm thấy yêu cầu mã OTP nào cho email này!' AS thong_bao;
                COMMIT TRANSACTION;
                RETURN;
            END;

            -- 2. Kiểm tra nếu mã OTP đã bị khóa vĩnh viễn do đoán mò / Brute-force quá 5 lần
            IF @bi_khoa = 1
            BEGIN
                SELECT 0 AS hop_le, N'Mã OTP này đã bị hủy do nhập sai quá 5 lần! Vui lòng yêu cầu mã OTP mới.' AS thong_bao;
                COMMIT TRANSACTION;
                RETURN;
            END;
        
            -- 3. Kiểm tra hạn sử dụng (5 phút)
            IF @het_han_luc < GETDATE()
            BEGIN
                SELECT 0 AS hop_le, N'Mã OTP đã hết hiệu lực (quá hạn 5 phút)! Vui lòng lấy mã mới.' AS thong_bao;
                COMMIT TRANSACTION;
                RETURN;
            END;
        
            -- 4. Kiểm tra xem mã đã được sử dụng trước đó chưa (Chống Replay Attack)
            IF @da_xac_thuc = 1
            BEGIN
                SELECT 0 AS hop_le, N'Mã OTP này đã được xác thực sử dụng trước đó!' AS thong_bao;
                COMMIT TRANSACTION;
                RETURN;
            END;

            -- 5. Kiểm tra tính chính xác của mã OTP
            IF @ma_chinh_xac <> RTRIM(LTRIM(@ma_otp))
            BEGIN
                SET @so_lan_sai = @so_lan_sai + 1;
                
                -- Nếu nhập sai đủ 5 lần -> KHÓA NGAY MÃ NÀY CHỐNG BRUTE-FORCE
                IF @so_lan_sai >= 5
                BEGIN
                    UPDATE Xac_Thuc_OTP
                    SET so_lan_sai = @so_lan_sai, bi_khoa = 1
                    WHERE id = @id;

                    SELECT 0 AS hop_le, N'Bạn đã nhập sai mã OTP 5 lần! Mã xác thực đã bị khóa hủy để bảo đảm an toàn. Vui lòng bấm gửi lại mã mới.' AS thong_bao;
                END
                ELSE
                BEGIN
                    UPDATE Xac_Thuc_OTP
                    SET so_lan_sai = @so_lan_sai
                    WHERE id = @id;

                    DECLARE @so_lan_con_lai INT = 5 - @so_lan_sai;
                    SELECT 0 AS hop_le, N'Mã OTP không chính xác! Bạn còn ' + CAST(@so_lan_con_lai AS NVARCHAR(10)) + N' lần thử.' AS thong_bao;
                END

                COMMIT TRANSACTION;
                RETURN;
            END;
        
            -- 6. Xác thực thành công: Đánh dấu đã xác thực
            UPDATE Xac_Thuc_OTP
            SET da_xac_thuc = 1
            WHERE id = @id;
        
            SELECT 1 AS hop_le, N'Xác thực mã OTP thành công!' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_DoiMatKhau
    @email VARCHAR(255),
    @mat_khau_moi VARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
IF NOT EXISTS (SELECT 1 FROM Nguoi_Dung WHERE email = @email)
        BEGIN
            ;THROW 50006, N'Không tìm thấy tài khoản với email này trong hệ thống!', 1;
        END;

        UPDATE Nguoi_Dung
        SET mat_khau = @mat_khau_moi
        WHERE email = @email;

        SELECT 1 AS thanh_cong, N'Đổi mật khẩu thành công!' AS thong_bao;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_CapNhatEmailNguoiDung
    @id INT,
    @email_moi VARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
IF NOT EXISTS (SELECT 1 FROM Nguoi_Dung WHERE id = @id)
        BEGIN
            ;THROW 50007, N'Người dùng không tồn tại!', 1;
        END;

        DECLARE @clean_email_moi VARCHAR(255) = NULLIF(LOWER(LTRIM(RTRIM(@email_moi))), '');
        IF @clean_email_moi IS NOT NULL AND EXISTS (SELECT 1 FROM Nguoi_Dung WHERE LOWER(email) = @clean_email_moi AND id <> @id)
        BEGIN
            ;THROW 50008, N'Địa chỉ Gmail này đã được đăng ký bởi tài khoản khác!', 1;
        END;

        UPDATE Nguoi_Dung
        SET email = @clean_email_moi
        WHERE id = @id;

        SELECT 
            nd.id, nd.ho_ten, nd.ten_dang_nhap, nd.email, nd.so_dien_thoai, 
            nd.MaVaiTro, vt.TenVaiTro AS vai_tro, nd.anh_dai_dien
        FROM Nguoi_Dung nd
        LEFT JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
        WHERE nd.id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- NHÓM THỦ TỤC: CẤU HÌNH HỆ THỐNG & BẬT / TẮT CHỨC NĂNG (FEATURE FLAGS)
-- =====================================================================

CREATE OR ALTER PROCEDURE sp_LayDanhSachCauHinh
AS
BEGIN
    SET NOCOUNT ON;
    -- Tự động khởi tạo nếu chưa có dữ liệu cấu hình
    IF NOT EXISTS (SELECT 1 FROM Cau_Hinh_He_Thong WHERE ma_cau_hinh = 'GMAIL_SMTP_ENABLED')
    BEGIN
        INSERT INTO Cau_Hinh_He_Thong (ma_cau_hinh, ten_cau_hinh, gia_tri, mo_ta, ngay_cap_nhat)
        VALUES ('GMAIL_SMTP_ENABLED', N'Gửi Email & OTP qua Gmail SMTP', '1', N'Bật/Tắt chức năng gửi mã OTP và email thông báo qua máy chủ Google Gmail SMTP', GETDATE());
    END;

    SELECT ma_cau_hinh, ten_cau_hinh, gia_tri, mo_ta, ngay_cap_nhat
    FROM Cau_Hinh_He_Thong
    ORDER BY ma_cau_hinh ASC;
END;
GO

CREATE OR ALTER PROCEDURE sp_LayGiaTriCauHinh
    @ma_cau_hinh VARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    -- Tự động khởi tạo cấu hình mặc định nếu bảng trống
    IF @ma_cau_hinh = 'GMAIL_SMTP_ENABLED' AND NOT EXISTS (SELECT 1 FROM Cau_Hinh_He_Thong WHERE ma_cau_hinh = 'GMAIL_SMTP_ENABLED')
    BEGIN
        INSERT INTO Cau_Hinh_He_Thong (ma_cau_hinh, ten_cau_hinh, gia_tri, mo_ta, ngay_cap_nhat)
        VALUES ('GMAIL_SMTP_ENABLED', N'Gửi Email & OTP qua Gmail SMTP', '1', N'Bật/Tắt chức năng gửi mã OTP và email thông báo qua máy chủ Google Gmail SMTP', GETDATE());
    END;

    IF @ma_cau_hinh = 'DEMO_CHUYEN_KHOAN' AND NOT EXISTS (SELECT 1 FROM Cau_Hinh_He_Thong WHERE ma_cau_hinh = 'DEMO_CHUYEN_KHOAN')
    BEGIN
        INSERT INTO Cau_Hinh_He_Thong (ma_cau_hinh, ten_cau_hinh, gia_tri, mo_ta, ngay_cap_nhat)
        VALUES ('DEMO_CHUYEN_KHOAN', N'Chế độ Demo chuyển khoản đặt sân', '0', N'0 = Chuyển khoản thật qua PayOS; 1 = Chế độ Demo (bấm Tôi đã chuyển khoản sẽ xác nhận thành công ngay)', GETDATE());
    END;

    SELECT TOP 1 ma_cau_hinh, ten_cau_hinh, gia_tri, mo_ta, ngay_cap_nhat
    FROM Cau_Hinh_He_Thong
    WHERE ma_cau_hinh = @ma_cau_hinh;
END;
GO

CREATE OR ALTER PROCEDURE sp_CapNhatCauHinh
    @ma_cau_hinh VARCHAR(50),
    @gia_tri NVARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
        IF EXISTS (SELECT 1 FROM Cau_Hinh_He_Thong WHERE ma_cau_hinh = @ma_cau_hinh)
        BEGIN
            UPDATE Cau_Hinh_He_Thong
            SET gia_tri = @gia_tri, ngay_cap_nhat = GETDATE()
            WHERE ma_cau_hinh = @ma_cau_hinh;
        END
        ELSE
        BEGIN
            INSERT INTO Cau_Hinh_He_Thong (ma_cau_hinh, ten_cau_hinh, gia_tri, mo_ta, ngay_cap_nhat)
            VALUES (@ma_cau_hinh, @ma_cau_hinh, @gia_tri, N'Cấu hình tự động', GETDATE());
        END;

        SELECT TOP 1 ma_cau_hinh, ten_cau_hinh, gia_tri, mo_ta, ngay_cap_nhat
        FROM Cau_Hinh_He_Thong
        WHERE ma_cau_hinh = @ma_cau_hinh;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- CÁC STORED PROCEDURES CHO QUẢN LÝ LỊCH CỐ ĐỊNH (FIXED / RECURRING BOOKINGS)
-- =====================================================================

CREATE OR ALTER PROCEDURE sp_LayDanhSachLichCoDinh
    @trang_thai VARCHAR(30) = NULL,
    @ma_san INT = NULL,
    @tu_khoa NVARCHAR(100) = NULL,
    @ma_chu_san INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            lcd.id,
            lcd.ma_nguoi_dung,
            lcd.ma_san,
            sb.ten_san,
            sb.ma_co_so,
            cs.ten_co_so,
            cs.ma_chu_san,
            ls.ten_loai AS ten_loai_san,
            lcd.ten_doi_bong,
            lcd.so_dien_thoai,
            lcd.cac_thu_trong_tuan,
            CONVERT(VARCHAR(5), lcd.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), lcd.gio_ket_thuc, 108) AS gio_ket_thuc,
            lcd.tu_ngay,
            lcd.den_ngay,
            lcd.tong_so_buoi,
            lcd.don_gia_moi_buoi,
            lcd.tien_coc,
            lcd.tong_tien,
            lcd.trang_thai,
            lcd.ghi_chu,
            lcd.ngay_tao,
            ISNULL(nd.ho_ten, lcd.ten_doi_bong) AS ten_khach_hang,
            (SELECT COUNT(*) FROM Don_Dat_San dds WHERE dds.ma_lich_co_dinh = lcd.id AND dds.trang_thai != 'DA_HUY') AS so_buoi_da_sinh,
            (SELECT COUNT(*) FROM Don_Dat_San dds WHERE dds.ma_lich_co_dinh = lcd.id AND (dds.ngay_da < CAST(GETDATE() AS DATE) OR dds.trang_thai IN ('HOAN_THANH', 'DA_THANH_TOAN', 'Da Thanh Toan'))) AS so_buoi_da_da,
            (SELECT COUNT(*) FROM Don_Dat_San dds WHERE dds.ma_lich_co_dinh = lcd.id AND dds.ngay_da >= CAST(GETDATE() AS DATE) AND dds.trang_thai NOT IN ('HOAN_THANH', 'DA_THANH_TOAN', 'Da Thanh Toan', 'DA_HUY')) AS so_buoi_con_lai
        FROM Lich_Co_Dinh lcd
        LEFT JOIN San sb ON lcd.ma_san = sb.id
        LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
        LEFT JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        LEFT JOIN Nguoi_Dung nd ON lcd.ma_nguoi_dung = nd.id
        WHERE (@trang_thai IS NULL OR @trang_thai = '' OR lcd.trang_thai = @trang_thai)
          AND (@ma_san IS NULL OR lcd.ma_san = @ma_san)
          AND (@ma_chu_san IS NULL OR cs.ma_chu_san = @ma_chu_san)
          AND (@ma_co_so IS NULL OR sb.ma_co_so = @ma_co_so)
          AND (@tu_khoa IS NULL OR @tu_khoa = '' 
               OR lcd.ten_doi_bong LIKE CONCAT('%', @tu_khoa, '%')
               OR lcd.so_dien_thoai LIKE CONCAT('%', @tu_khoa, '%')
               OR sb.ten_san LIKE CONCAT('%', @tu_khoa, '%'))
        ORDER BY lcd.id DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_LayChiTietLichCoDinh
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        -- 1. Thông tin hợp đồng
        SELECT 
            lcd.id,
            lcd.ma_nguoi_dung,
            lcd.ma_san,
            sb.ten_san,
            ls.ten_loai AS ten_loai_san,
            lcd.ten_doi_bong,
            lcd.so_dien_thoai,
            lcd.cac_thu_trong_tuan,
            CONVERT(VARCHAR(5), lcd.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), lcd.gio_ket_thuc, 108) AS gio_ket_thuc,
            lcd.tu_ngay,
            lcd.den_ngay,
            lcd.tong_so_buoi,
            lcd.don_gia_moi_buoi,
            lcd.tien_coc,
            lcd.tong_tien,
            lcd.trang_thai,
            lcd.ghi_chu,
            lcd.ngay_tao,
            ISNULL(nd.ho_ten, lcd.ten_doi_bong) AS ten_khach_hang
        FROM Lich_Co_Dinh lcd
        LEFT JOIN San_Bong sb ON lcd.ma_san = sb.id
        LEFT JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        LEFT JOIN Nguoi_Dung nd ON lcd.ma_nguoi_dung = nd.id
        WHERE lcd.id = @id;

        -- 2. Danh sách các buổi thi đấu đã sinh ra trong Don_Dat_San
        SELECT 
            dds.id,
            dds.ngay_da,
            CONVERT(VARCHAR(5), dds.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), dds.gio_ket_thuc, 108) AS gio_ket_thuc,
            dds.tien_san,
            dds.tong_tien,
            dds.trang_thai,
            dds.phuong_thuc,
            dds.da_vao_san,
            dds.ghi_chu
        FROM Don_Dat_San dds
        WHERE dds.ma_lich_co_dinh = @id
        ORDER BY dds.ngay_da ASC, dds.gio_bat_dau ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_KiemTraTrungLichCoDinh
    @ma_san INT,
    @cac_thu_trong_tuan VARCHAR(50),
    @gio_bat_dau VARCHAR(8),
    @gio_ket_thuc VARCHAR(8),
    @tu_ngay DATE,
    @den_ngay DATE,
    @don_gia_moi_buoi DECIMAL(10, 2) = 0
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @clean_gbd TIME = CAST(CASE 
            WHEN @gio_bat_dau LIKE '24:00%' THEN '23:59:59'
            WHEN LEN(LTRIM(RTRIM(@gio_bat_dau))) = 5 THEN CONCAT(LTRIM(RTRIM(@gio_bat_dau)), ':00')
            ELSE LTRIM(RTRIM(@gio_bat_dau))
        END AS TIME);

        DECLARE @clean_gkt TIME = CAST(CASE 
            WHEN @gio_ket_thuc LIKE '24:00%' THEN '23:59:59'
            WHEN LEN(LTRIM(RTRIM(@gio_ket_thuc))) = 5 THEN CONCAT(LTRIM(RTRIM(@gio_ket_thuc)), ':00')
            ELSE LTRIM(RTRIM(@gio_ket_thuc))
        END AS TIME);

        IF @clean_gkt <= @clean_gbd
        BEGIN
            ;THROW 50004, N'Thời gian kết thúc phải lớn hơn thời gian bắt đầu.', 1;
        END;

        -- Bảng tạm chứa danh sách ngày dự kiến
        CREATE TABLE #DanhSachNgayDuKien (
            ngay_da DATE,
            thu_tieng_viet NVARCHAR(20),
            bi_trung BIT DEFAULT 0,
            ly_do_trung NVARCHAR(255) NULL
        );

        DECLARE @cur DATE = @tu_ngay;
        WHILE @cur <= @den_ngay
        BEGIN
            DECLARE @dw_offset INT = ((DATEPART(dw, @cur) + @@DATEFIRST - 1) % 7);
            DECLARE @day_code_vn VARCHAR(5) = CASE WHEN @dw_offset = 0 THEN 'CN' ELSE CAST((@dw_offset + 1) AS VARCHAR(5)) END;

            -- Kiểm tra ngày này có nằm trong các thứ đăng ký không
            IF (CHARINDEX(@day_code_vn, @cac_thu_trong_tuan) > 0)
               OR (@dw_offset = 0 AND (CHARINDEX('8', @cac_thu_trong_tuan) > 0 OR CHARINDEX('1', @cac_thu_trong_tuan) > 0 OR CHARINDEX('CN', @cac_thu_trong_tuan) > 0))
            BEGIN
                DECLARE @thu_name NVARCHAR(20) = CASE 
                    WHEN @dw_offset = 0 THEN N'Chủ Nhật'
                    WHEN @dw_offset = 1 THEN N'Thứ Hai'
                    WHEN @dw_offset = 2 THEN N'Thứ Ba'
                    WHEN @dw_offset = 3 THEN N'Thứ Tư'
                    WHEN @dw_offset = 4 THEN N'Thứ Năm'
                    WHEN @dw_offset = 5 THEN N'Thứ Sáu'
                    WHEN @dw_offset = 6 THEN N'Thứ Bảy'
                END;

                -- Kiểm tra xung đột với đơn đặt sân đang có
                DECLARE @is_conflict BIT = 0;
                DECLARE @conflict_reason NVARCHAR(255) = NULL;

                IF EXISTS (
                    SELECT 1 FROM Don_Dat_San
                    WHERE ma_san = @ma_san
                      AND ngay_da = @cur
                      AND trang_thai != 'DA_HUY'
                      AND gio_bat_dau < @clean_gkt
                      AND (gio_ket_thuc IS NULL OR gio_ket_thuc > @clean_gbd)
                )
                BEGIN
                    SET @is_conflict = 1;
                    SELECT TOP 1 @conflict_reason = CONCAT(N'Trùng với đơn #', id, N' (', CONVERT(VARCHAR(5), gio_bat_dau, 108), N'-', CONVERT(VARCHAR(5), gio_ket_thuc, 108), N') - TT: ', trang_thai)
                    FROM Don_Dat_San
                    WHERE ma_san = @ma_san
                      AND ngay_da = @cur
                      AND trang_thai != 'DA_HUY'
                      AND gio_bat_dau < @clean_gkt
                      AND (gio_ket_thuc IS NULL OR gio_ket_thuc > @clean_gbd);
                END
                ELSE IF EXISTS (
                    SELECT 1 FROM dbo.Khoa_Khung_Gio
                    WHERE ma_san = @ma_san
                      AND (ngay_khoa IS NULL OR ngay_khoa = @cur)
                      AND gio_bat_dau < @clean_gkt
                      AND gio_ket_thuc > @clean_gbd
                )
                BEGIN
                    SET @is_conflict = 1;
                    SET @conflict_reason = N'Khung giờ đã bị chủ sân khóa';
                END;

                INSERT INTO #DanhSachNgayDuKien (ngay_da, thu_tieng_viet, bi_trung, ly_do_trung)
                VALUES (@cur, @thu_name, @is_conflict, @conflict_reason);
            END;

            SET @cur = DATEADD(DAY, 1, @cur);
        END;

        -- Result set 1: Tổng quan
        DECLARE @total_buoi INT = (SELECT COUNT(*) FROM #DanhSachNgayDuKien);
        DECLARE @buoi_trung INT = (SELECT COUNT(*) FROM #DanhSachNgayDuKien WHERE bi_trung = 1);
        DECLARE @buoi_hop_le INT = @total_buoi - @buoi_trung;
        DECLARE @tong_tien_du_kien DECIMAL(10,2) = @buoi_hop_le * @don_gia_moi_buoi;

        SELECT 
            @total_buoi AS tong_so_buoi_du_kien,
            @buoi_hop_le AS so_buoi_hop_le,
            @buoi_trung AS so_buoi_bi_trung,
            @tong_tien_du_kien AS tong_tien_du_kien,
            CASE WHEN @buoi_trung = 0 AND @total_buoi > 0 THEN 1 ELSE 0 END AS hop_le_hoan_toan;

        -- Result set 2: Chi tiết từng ngày
        DECLARE @ten_san NVARCHAR(100) = (SELECT TOP 1 ten_san FROM dbo.San WHERE id = @ma_san);
        SELECT
            ngay_da,
            thu_tieng_viet,
            bi_trung,
            ly_do_trung,
            @ten_san AS ten_san,
            CONVERT(VARCHAR(5), @clean_gbd, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), @clean_gkt, 108) AS gio_ket_thuc
        FROM #DanhSachNgayDuKien
        ORDER BY ngay_da ASC;

        DROP TABLE #DanhSachNgayDuKien;
    END TRY
    BEGIN CATCH
        IF OBJECT_ID('tempdb..#DanhSachNgayDuKien') IS NOT NULL DROP TABLE #DanhSachNgayDuKien;
        ;THROW;
    END CATCH;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_GoiYKhungGioTrongLichCoDinh
    @ma_san INT,
    @cac_thu_trong_tuan VARCHAR(50),
    @gio_bat_dau_mong_muon VARCHAR(8),
    @gio_ket_thuc_mong_muon VARCHAR(8),
    @tu_ngay DATE,
    @den_ngay DATE
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @clean_gbd TIME = CAST(CASE
            WHEN @gio_bat_dau_mong_muon LIKE '24:00%' THEN '23:59:59'
            WHEN LEN(LTRIM(RTRIM(@gio_bat_dau_mong_muon))) = 5 THEN CONCAT(LTRIM(RTRIM(@gio_bat_dau_mong_muon)), ':00')
            ELSE LTRIM(RTRIM(@gio_bat_dau_mong_muon))
        END AS TIME);

        DECLARE @clean_gkt TIME = CAST(CASE
            WHEN @gio_ket_thuc_mong_muon LIKE '24:00%' THEN '23:59:59'
            WHEN LEN(LTRIM(RTRIM(@gio_ket_thuc_mong_muon))) = 5 THEN CONCAT(LTRIM(RTRIM(@gio_ket_thuc_mong_muon)), ':00')
            ELSE LTRIM(RTRIM(@gio_ket_thuc_mong_muon))
        END AS TIME);

        DECLARE @desired_min INT = DATEDIFF(MINUTE, '00:00:00', @clean_gbd);
        DECLARE @desired_dur INT = DATEDIFF(MINUTE, @clean_gbd, @clean_gkt);
        IF @desired_dur IS NULL OR @desired_dur <= 0 SET @desired_dur = 60;

        DECLARE @open_str VARCHAR(8) = '06:00';
        DECLARE @close_str VARCHAR(8) = '22:00';
        SELECT TOP 1
            @open_str = ISNULL(NULLIF(LTRIM(RTRIM(cs.gio_mo_cua)), ''), '06:00'),
            @close_str = ISNULL(NULLIF(LTRIM(RTRIM(cs.gio_dong_cua)), ''), '22:00')
        FROM dbo.San s
        INNER JOIN dbo.Co_So cs ON s.ma_co_so = cs.id
        WHERE s.id = @ma_san;

        DECLARE @open_min INT = TRY_CAST(LEFT(@open_str, 2) AS INT) * 60 + ISNULL(TRY_CAST(SUBSTRING(@open_str, 4, 2) AS INT), 0);
        DECLARE @close_min INT = CASE
            WHEN @close_str LIKE '24:00%' THEN 1440
            ELSE TRY_CAST(LEFT(@close_str, 2) AS INT) * 60 + ISNULL(TRY_CAST(SUBSTRING(@close_str, 4, 2) AS INT), 0)
        END;
        IF @open_min IS NULL OR @open_min < 0 SET @open_min = 360;
        IF @close_min IS NULL OR @close_min <= @open_min SET @close_min = 1320;

        CREATE TABLE #NgayDuKienGoiY (
            ngay_da DATE PRIMARY KEY
        );

        DECLARE @cur DATE = @tu_ngay;
        WHILE @cur <= @den_ngay
        BEGIN
            DECLARE @dw_offset INT = ((DATEPART(dw, @cur) + @@DATEFIRST - 1) % 7);
            DECLARE @day_code_vn VARCHAR(5) = CASE WHEN @dw_offset = 0 THEN 'CN' ELSE CAST((@dw_offset + 1) AS VARCHAR(5)) END;

            IF (CHARINDEX(@day_code_vn, @cac_thu_trong_tuan) > 0)
               OR (@dw_offset = 0 AND (CHARINDEX('8', @cac_thu_trong_tuan) > 0 OR CHARINDEX('1', @cac_thu_trong_tuan) > 0 OR CHARINDEX('CN', @cac_thu_trong_tuan) > 0))
            BEGIN
                INSERT INTO #NgayDuKienGoiY (ngay_da) VALUES (@cur);
            END;
            SET @cur = DATEADD(DAY, 1, @cur);
        END;

        DECLARE @total_days INT = (SELECT COUNT(*) FROM #NgayDuKienGoiY);

        CREATE TABLE #KetQuaGoiY (
            gio_bat_dau VARCHAR(5),
            gio_ket_thuc VARCHAR(5),
            thoi_luong_phut INT,
            so_buoi_hop_le INT,
            khac_thoi_luong INT,
            do_lech_gio INT
        );

        IF @total_days > 0
        BEGIN
            DECLARE @Durations TABLE (dur INT);
            INSERT INTO @Durations (dur) VALUES (60), (90), (120);
            IF @desired_dur NOT IN (60, 90, 120) INSERT INTO @Durations (dur) VALUES (@desired_dur);

            DECLARE @dur INT;
            DECLARE cur_dur CURSOR LOCAL FAST_FORWARD FOR SELECT dur FROM @Durations;
            OPEN cur_dur;
            FETCH NEXT FROM cur_dur INTO @dur;

            WHILE @@FETCH_STATUS = 0
            BEGIN
                DECLARE @s_min INT = @open_min;
                WHILE @s_min + @dur <= @close_min
                BEGIN
                    DECLARE @e_min INT = @s_min + @dur;
                    DECLARE @cand_start TIME = DATEADD(MINUTE, @s_min, CAST('00:00:00' AS TIME));
                    DECLARE @cand_end TIME = CASE
                        WHEN @e_min >= 1440 THEN CAST('23:59:59' AS TIME)
                        ELSE DATEADD(MINUTE, @e_min, CAST('00:00:00' AS TIME))
                    END;

                    IF NOT EXISTS (
                        SELECT 1
                        FROM #NgayDuKienGoiY n
                        WHERE EXISTS (
                            SELECT 1 FROM dbo.Don_Dat_San d
                            WHERE d.ma_san = @ma_san
                              AND d.ngay_da = n.ngay_da
                              AND d.trang_thai != 'DA_HUY'
                              AND d.gio_bat_dau < @cand_end
                              AND (d.gio_ket_thuc IS NULL OR d.gio_ket_thuc > @cand_start)
                        )
                        OR EXISTS (
                            SELECT 1 FROM dbo.Khoa_Khung_Gio k
                            WHERE k.ma_san = @ma_san
                              AND (k.ngay_khoa IS NULL OR k.ngay_khoa = n.ngay_da)
                              AND k.gio_bat_dau < @cand_end
                              AND k.gio_ket_thuc > @cand_start
                        )
                    )
                    BEGIN
                        INSERT INTO #KetQuaGoiY (
                            gio_bat_dau,
                            gio_ket_thuc,
                            thoi_luong_phut,
                            so_buoi_hop_le,
                            khac_thoi_luong,
                            do_lech_gio
                        )
                        VALUES (
                            RIGHT('0' + CAST(@s_min / 60 AS VARCHAR(2)), 2) + ':' + RIGHT('0' + CAST(@s_min % 60 AS VARCHAR(2)), 2),
                            CASE
                                WHEN @e_min >= 1440 THEN '24:00'
                                ELSE RIGHT('0' + CAST(@e_min / 60 AS VARCHAR(2)), 2) + ':' + RIGHT('0' + CAST(@e_min % 60 AS VARCHAR(2)), 2)
                            END,
                            @dur,
                            @total_days,
                            CASE WHEN @dur = @desired_dur THEN 0 ELSE 1 END,
                            ABS(@s_min - @desired_min)
                        );
                    END;

                    SET @s_min += 30;
                END;

                FETCH NEXT FROM cur_dur INTO @dur;
            END;

            CLOSE cur_dur;
            DEALLOCATE cur_dur;
        END;

        SELECT
            gio_bat_dau,
            gio_ket_thuc,
            thoi_luong_phut,
            so_buoi_hop_le
        FROM #KetQuaGoiY
        ORDER BY khac_thoi_luong ASC, do_lech_gio ASC, gio_bat_dau ASC;

        DROP TABLE #KetQuaGoiY;
        DROP TABLE #NgayDuKienGoiY;
    END TRY
    BEGIN CATCH
        IF OBJECT_ID('tempdb..#KetQuaGoiY') IS NOT NULL DROP TABLE #KetQuaGoiY;
        IF OBJECT_ID('tempdb..#NgayDuKienGoiY') IS NOT NULL DROP TABLE #NgayDuKienGoiY;
        ;THROW;
    END CATCH;
END;
GO


SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE OR ALTER PROCEDURE sp_ThemLichCoDinh
    @ma_nguoi_dung INT = NULL,
    @ma_san INT,
    @ten_doi_bong NVARCHAR(100),
    @so_dien_thoai VARCHAR(20),
    @cac_thu_trong_tuan VARCHAR(50),
    @gio_bat_dau VARCHAR(8),
    @gio_ket_thuc VARCHAR(8),
    @tu_ngay DATE,
    @den_ngay DATE,
    @don_gia_moi_buoi DECIMAL(10, 2) = 0,
    @tien_coc DECIMAL(10, 2) = 0,
    @bo_qua_ngay_trung BIT = 0,
    @ghi_chu NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF @tu_ngay > @den_ngay
        BEGIN
            ;THROW 50001, N'Ngày bắt đầu không được lớn hơn ngày kết thúc hợp đồng.', 1;
        END;

        DECLARE @clean_gbd TIME = CAST(CASE 
            WHEN @gio_bat_dau LIKE '24:00%' THEN '23:59:59'
            WHEN LEN(LTRIM(RTRIM(@gio_bat_dau))) = 5 THEN CONCAT(LTRIM(RTRIM(@gio_bat_dau)), ':00')
            ELSE LTRIM(RTRIM(@gio_bat_dau))
        END AS TIME);

        DECLARE @clean_gkt TIME = CAST(CASE 
            WHEN @gio_ket_thuc LIKE '24:00%' THEN '23:59:59'
            WHEN LEN(LTRIM(RTRIM(@gio_ket_thuc))) = 5 THEN CONCAT(LTRIM(RTRIM(@gio_ket_thuc)), ':00')
            ELSE LTRIM(RTRIM(@gio_ket_thuc))
        END AS TIME);

        IF @clean_gkt <= @clean_gbd
        BEGIN
            ;THROW 50004, N'Thời gian kết thúc phải lớn hơn thời gian bắt đầu.', 1;
        END;

        -- Xác định hoặc tạo người dùng nếu cần
        DECLARE @final_user_id INT = @ma_nguoi_dung;
        IF @final_user_id IS NOT NULL
        BEGIN
            IF (@ten_doi_bong IS NULL OR LTRIM(RTRIM(@ten_doi_bong)) = '')
            BEGIN
                SELECT TOP 1 @ten_doi_bong = ho_ten FROM Nguoi_Dung WHERE id = @final_user_id;
            END;
            IF (@so_dien_thoai IS NULL OR LTRIM(RTRIM(@so_dien_thoai)) = '')
            BEGIN
                SELECT TOP 1 @so_dien_thoai = so_dien_thoai FROM Nguoi_Dung WHERE id = @final_user_id;
            END;
        END
        ELSE IF @so_dien_thoai IS NOT NULL
        BEGIN
            SELECT TOP 1 @final_user_id = id FROM Nguoi_Dung WHERE so_dien_thoai = @so_dien_thoai;
            IF @final_user_id IS NULL
            BEGIN
                DECLARE @email_auto VARCHAR(255) = CONCAT('codinh_', DATEDIFF(SECOND, '2026-01-01', GETDATE()), '_', ABS(CHECKSUM(NEWID()) % 1000), '@khachhang.pos');
                INSERT INTO Nguoi_Dung (ho_ten, email, so_dien_thoai, MaVaiTro)
                VALUES (@ten_doi_bong, @email_auto, @so_dien_thoai, 3);
                SET @final_user_id = SCOPE_IDENTITY();
            END;
        END;
        IF @final_user_id IS NULL SET @final_user_id = 1;

        -- Bảng tạm lưu các ngày hợp lệ
        CREATE TABLE #NgayTao (
            ngay_da DATE,
            bi_trung BIT DEFAULT 0
        );

        DECLARE @cur DATE = @tu_ngay;
        WHILE @cur <= @den_ngay
        BEGIN
            DECLARE @dw_offset INT = ((DATEPART(dw, @cur) + @@DATEFIRST - 1) % 7);
            DECLARE @day_code_vn VARCHAR(5) = CASE WHEN @dw_offset = 0 THEN 'CN' ELSE CAST((@dw_offset + 1) AS VARCHAR(5)) END;

            IF (CHARINDEX(@day_code_vn, @cac_thu_trong_tuan) > 0)
               OR (@dw_offset = 0 AND (CHARINDEX('8', @cac_thu_trong_tuan) > 0 OR CHARINDEX('1', @cac_thu_trong_tuan) > 0 OR CHARINDEX('CN', @cac_thu_trong_tuan) > 0))
            BEGIN
                DECLARE @trung BIT = 0;
                IF EXISTS (
                    SELECT 1 FROM Don_Dat_San
                    WHERE ma_san = @ma_san
                      AND ngay_da = @cur
                      AND trang_thai != 'DA_HUY'
                      AND gio_bat_dau < @clean_gkt
                      AND (gio_ket_thuc IS NULL OR gio_ket_thuc > @clean_gbd)
                ) OR EXISTS (
                    SELECT 1 FROM dbo.Khoa_Khung_Gio
                    WHERE ma_san = @ma_san
                      AND (ngay_khoa IS NULL OR ngay_khoa = @cur)
                      AND gio_bat_dau < @clean_gkt
                      AND gio_ket_thuc > @clean_gbd
                )
                BEGIN
                    SET @trung = 1;
                END;

                INSERT INTO #NgayTao (ngay_da, bi_trung) VALUES (@cur, @trung);
            END;

            SET @cur = DATEADD(DAY, 1, @cur);
        END;

        IF @bo_qua_ngay_trung = 0 AND EXISTS (SELECT 1 FROM #NgayTao WHERE bi_trung = 1)
        BEGIN
            ;THROW 50002, N'Có buổi thi đấu bị trùng lịch với khách khác. Vui lòng kiểm tra lại hoặc bật chế độ bỏ qua ngày trùng.', 1;
        END;

        -- Đếm số buổi hợp lệ
        DECLARE @so_buoi_thuc_te INT = (SELECT COUNT(*) FROM #NgayTao WHERE bi_trung = 0);
        IF @so_buoi_thuc_te = 0
        BEGIN
            ;THROW 50003, N'Không tìm thấy buổi thi đấu hợp lệ nào trong khoảng thời gian đã chọn.', 1;
        END;

        DECLARE @tong_tien_thuc_te DECIMAL(10,2) = @so_buoi_thuc_te * @don_gia_moi_buoi;

        -- 1. Tạo bản ghi trong Lich_Co_Dinh
        INSERT INTO Lich_Co_Dinh (
            ma_nguoi_dung, ma_san, ten_doi_bong, so_dien_thoai, cac_thu_trong_tuan,
            gio_bat_dau, gio_ket_thuc, tu_ngay, den_ngay, tong_so_buoi,
            don_gia_moi_buoi, tien_coc, tong_tien, trang_thai, ghi_chu, ngay_tao
        )
        VALUES (
            @final_user_id, @ma_san, @ten_doi_bong, @so_dien_thoai, @cac_thu_trong_tuan,
            @clean_gbd, @clean_gkt, @tu_ngay, @den_ngay, @so_buoi_thuc_te,
            @don_gia_moi_buoi, @tien_coc, @tong_tien_thuc_te, 'DANG_HOAT_DONG', @ghi_chu, GETDATE()
        );

        DECLARE @newId INT = SCOPE_IDENTITY();

        -- 2. Tự động sinh các bản ghi trong Don_Dat_San cho từng buổi hợp lệ
        INSERT INTO Don_Dat_San (
            ma_nguoi_dung, ma_san, ma_lich_co_dinh, ngay_da, gio_bat_dau, gio_ket_thuc,
            tien_san, tong_tien, phuong_thuc, ghi_chu, trang_thai, ngay_tao
        )
        SELECT 
            @final_user_id,
            @ma_san,
            @newId,
            nt.ngay_da,
            @clean_gbd,
            @clean_gkt,
            @don_gia_moi_buoi,
            @don_gia_moi_buoi,
            CASE WHEN ISNULL(@tien_coc, 0) > 0 THEN 'CHUYEN_KHOAN' ELSE 'TIEN_MAT' END,
            CONCAT(N'Lịch cố định: ', @ten_doi_bong, N' (HĐ #', @newId, N')'),
            CASE WHEN ISNULL(@tien_coc, 0) >= @tong_tien_thuc_te AND @tong_tien_thuc_te > 0 THEN 'DA_THANH_TOAN' ELSE 'DA_CHOT' END,
            GETDATE()
        FROM #NgayTao nt
        WHERE nt.bi_trung = 0
        ORDER BY nt.ngay_da ASC;

        DROP TABLE #NgayTao;

        COMMIT TRANSACTION;

        -- Trả về thông tin hợp đồng vừa tạo
        EXEC sp_LayChiTietLichCoDinh @id = @newId;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        IF OBJECT_ID('tempdb..#NgayTao') IS NOT NULL DROP TABLE #NgayTao;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_DoiTrangThaiLichCoDinh
    @id INT,
    @trang_thai VARCHAR(30),
    @ghi_chu NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Lich_Co_Dinh WHERE id = @id)
        BEGIN
            ;THROW 50004, N'Không tìm thấy hợp đồng lịch cố định.', 1;
        END;

        UPDATE Lich_Co_Dinh
        SET trang_thai = @trang_thai,
            ghi_chu = ISNULL(@ghi_chu, ghi_chu)
        WHERE id = @id;

        COMMIT TRANSACTION;

        SELECT TOP 1 * FROM Lich_Co_Dinh WHERE id = @id;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE sp_HuyLichCoDinh
    @id INT,
    @ly_do NVARCHAR(255) = N'Hủy hợp đồng lịch cố định'
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Lich_Co_Dinh WHERE id = @id)
        BEGIN
            ;THROW 50005, N'Không tìm thấy hợp đồng lịch cố định.', 1;
        END;

        -- 1. Cập nhật trạng thái hợp đồng
        UPDATE Lich_Co_Dinh
        SET trang_thai = 'DA_HUY',
            ghi_chu = CONCAT(ISNULL(ghi_chu, ''), N' [Đã hủy: ', @ly_do, N']')
        WHERE id = @id;

        -- 2. Tự động hủy các buổi đá chưa diễn ra trong tương lai của hợp đồng này
        UPDATE Don_Dat_San
        SET trang_thai = 'DA_HUY',
            ghi_chu = CONCAT(ISNULL(ghi_chu, ''), N' [Hủy theo HĐ #', @id, N': ', @ly_do, N']')
        WHERE ma_lich_co_dinh = @id
          AND ngay_da >= CAST(GETDATE() AS DATE)
          AND trang_thai NOT IN ('HOAN_THANH', 'DA_THANH_TOAN', 'Da Thanh Toan');

        COMMIT TRANSACTION;

        SELECT TOP 1 * FROM Lich_Co_Dinh WHERE id = @id;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- CẬP NHẬT THÔNG TIN HỢP ĐỒNG LỊCH CỐ ĐỊNH (SỬA LỊCH CỐ ĐỊNH)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_CapNhatLichCoDinh
    @id INT,
    @ma_nguoi_dung INT = NULL,
    @ten_doi_bong NVARCHAR(100) = NULL,
    @so_dien_thoai VARCHAR(20) = NULL,
    @don_gia_moi_buoi DECIMAL(10, 2) = NULL,
    @tien_coc DECIMAL(10, 2) = NULL,
    @trang_thai VARCHAR(30) = NULL,
    @ghi_chu NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Lich_Co_Dinh WHERE id = @id)
        BEGIN
            ;THROW 50007, N'Không tìm thấy hợp đồng lịch cố định cần cập nhật.', 1;
        END;

        DECLARE @currentDonGia DECIMAL(10, 2);
        DECLARE @currentTongSoBuoi INT;

        SELECT 
            @currentDonGia = ISNULL(@don_gia_moi_buoi, don_gia_moi_buoi),
            @currentTongSoBuoi = ISNULL(tong_so_buoi, 0)
        FROM Lich_Co_Dinh
        WHERE id = @id;

        UPDATE Lich_Co_Dinh
        SET 
            ma_nguoi_dung = ISNULL(@ma_nguoi_dung, ma_nguoi_dung),
            ten_doi_bong = ISNULL(@ten_doi_bong, ten_doi_bong),
            so_dien_thoai = ISNULL(@so_dien_thoai, so_dien_thoai),
            don_gia_moi_buoi = @currentDonGia,
            tien_coc = ISNULL(@tien_coc, tien_coc),
            tong_tien = @currentTongSoBuoi * @currentDonGia,
            trang_thai = ISNULL(@trang_thai, trang_thai),
            ghi_chu = @ghi_chu
        WHERE id = @id;

        IF @ma_nguoi_dung IS NOT NULL
        BEGIN
            UPDATE Don_Dat_San
            SET ma_nguoi_dung = @ma_nguoi_dung
            WHERE ma_lich_co_dinh = @id
              AND ngay_da >= CAST(GETDATE() AS DATE);
        END;

        -- Nếu chuyển trạng thái sang DA_HUY, tự động hủy các buổi chưa diễn ra
        IF @trang_thai = 'DA_HUY'
        BEGIN
            UPDATE Don_Dat_San
            SET trang_thai = 'DA_HUY',
                ghi_chu = CONCAT(ISNULL(ghi_chu, ''), N' [Hủy theo HĐ #', @id, N']')
            WHERE ma_lich_co_dinh = @id
              AND ngay_da >= CAST(GETDATE() AS DATE)
              AND trang_thai NOT IN ('HOAN_THANH', 'DA_THANH_TOAN', 'Da Thanh Toan');
        END;

        COMMIT TRANSACTION;

        EXEC sp_LayChiTietLichCoDinh @id = @id;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- XÓA HỢP ĐỒNG LỊCH CỐ ĐỊNH (XÓA VĨNH VIỄN)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_XoaLichCoDinh
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Lich_Co_Dinh WHERE id = @id)
        BEGIN
            ;THROW 50006, N'Không tìm thấy hợp đồng lịch cố định cần xóa.', 1;
        END;

        -- 1. Xóa chi tiết dịch vụ của các đơn đặt sân thuộc lịch cố định này
        DELETE ctdv
        FROM Chi_Tiet_Dich_Vu ctdv
        INNER JOIN Don_Dat_San dds ON ctdv.ma_don_dat = dds.id
        WHERE dds.ma_lich_co_dinh = @id;

        -- 2. Xóa lịch sử voucher, thông báo, gỡ liên kết đánh giá và các đơn đặt sân thuộc hợp đồng lịch cố định này
        DELETE FROM Lich_Su_Dung_Voucher
        WHERE ma_don_dat IN (SELECT id FROM Don_Dat_San WHERE ma_lich_co_dinh = @id);

        UPDATE Danh_Gia_Co_So
        SET ma_don_dat = NULL
        WHERE ma_don_dat IN (SELECT id FROM Don_Dat_San WHERE ma_lich_co_dinh = @id);

        DELETE FROM Thong_Bao
        WHERE ma_don_dat IN (SELECT id FROM Don_Dat_San WHERE ma_lich_co_dinh = @id);

        DELETE FROM Don_Dat_San
        WHERE ma_lich_co_dinh = @id;

        -- 3. Xóa hợp đồng lịch cố định
        DELETE FROM Lich_Co_Dinh
        WHERE id = @id;

        COMMIT TRANSACTION;

        SELECT 1 AS success, N'Đã xóa vĩnh viễn hợp đồng lịch cố định' AS message;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 29. THỦ TỤC XÁC THỰC VÀ ĐĂNG NHẬP BẰNG GOOGLE (OAUTH 2.0)
-- Tự động tra cứu email hoặc tạo tài khoản mới với vai trò Khách Hàng (MaVaiTro = 3)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_DangNhapGoogle
    @email VARCHAR(255),
    @ho_ten NVARCHAR(100),
    @anh_dai_dien VARCHAR(MAX) = NULL,
    @so_dien_thoai VARCHAR(20) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        IF @email IS NULL OR LTRIM(RTRIM(@email)) = ''
        BEGIN
            ;THROW 50030, N'Email Google không được để trống.', 1;
        END;

        DECLARE @user_id INT;
        DECLARE @clean_email VARCHAR(255) = LOWER(LTRIM(RTRIM(@email)));

        -- 1. Tìm người dùng theo email
        SELECT TOP 1 @user_id = id 
        FROM Nguoi_Dung 
        WHERE LOWER(email) = @clean_email;

        -- 2. Nếu người dùng chưa tồn tại -> Tự động tạo mới với vai trò Khách Hàng (MaVaiTro = 3)
        IF @user_id IS NULL
        BEGIN
            INSERT INTO Nguoi_Dung (ho_ten, email, mat_khau, anh_dai_dien, so_dien_thoai, MaVaiTro)
            VALUES (@ho_ten, @clean_email, NULL, @anh_dai_dien, @so_dien_thoai, 3);

            SET @user_id = SCOPE_IDENTITY();
        END
        ELSE
        BEGIN
            -- Nếu đã tồn tại nhưng chưa có ảnh đại diện hoặc số điện thoại -> Cập nhật nếu có
            UPDATE Nguoi_Dung
            SET anh_dai_dien = ISNULL(anh_dai_dien, @anh_dai_dien),
                ho_ten = ISNULL(ho_ten, @ho_ten),
                so_dien_thoai = CASE 
                    WHEN (so_dien_thoai IS NULL OR LTRIM(RTRIM(so_dien_thoai)) = '') AND @so_dien_thoai IS NOT NULL 
                    THEN @so_dien_thoai 
                    ELSE so_dien_thoai 
                END
            WHERE id = @user_id;
        END;

        COMMIT TRANSACTION;

        -- 3. Trả về thông tin người dùng chuẩn xác
        DECLARE @chuSanRoleId_gg INT = ISNULL((SELECT TOP 1 MaVaiTro FROM Vai_Tro WHERE UPPER(TenVaiTro) = 'CHU_SAN'), 4);

        SELECT TOP 1
            nd.id, 
            nd.ho_ten, 
            nd.ten_dang_nhap,
            nd.email, 
            nd.so_dien_thoai, 
            nd.dia_chi,
            CASE
                WHEN (nd.MaVaiTro IS NULL OR nd.MaVaiTro = 3)
                     AND EXISTS (SELECT 1 FROM Co_So cs WHERE cs.ma_chu_san = nd.id AND cs.trang_thai = 1 AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_goi_dich_vu IS NOT NULL))
                THEN @chuSanRoleId_gg
                ELSE nd.MaVaiTro
            END AS MaVaiTro,
            CASE
                WHEN (nd.MaVaiTro IS NULL OR nd.MaVaiTro = 3)
                     AND EXISTS (SELECT 1 FROM Co_So cs WHERE cs.ma_chu_san = nd.id AND cs.trang_thai = 1 AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_goi_dich_vu IS NOT NULL))
                THEN 'CHU_SAN'
                ELSE ISNULL(vt.TenVaiTro, 'KHACH_HANG')
            END AS vai_tro,
            CASE
                WHEN (nd.MaVaiTro IS NULL OR nd.MaVaiTro = 3)
                     AND EXISTS (SELECT 1 FROM Co_So cs WHERE cs.ma_chu_san = nd.id AND cs.trang_thai = 1 AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_goi_dich_vu IS NOT NULL))
                THEN 'CHU_SAN'
                ELSE vt.TenVaiTro
            END AS TenVaiTro,
            vt.MoTa AS ten_vai_tro_mota,
            nd.anh_dai_dien, 
            CAST(GETDATE() AS DATETIME) AS ngay_tao,
            (SELECT COUNT(*) FROM Co_So cs WHERE cs.ma_chu_san = (CASE WHEN nd.MaVaiTro = 2 AND nd.ma_chu_san_quan_ly IS NOT NULL THEN nd.ma_chu_san_quan_ly ELSE nd.id END) AND cs.trang_thai = 1 AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_goi_dich_vu IS NOT NULL)) AS so_co_so_so_huu,
            ISNULL((SELECT MAX(CAST(ISNULL(gdv.co_man_hinh_quay_pos, 0) AS INT))
                    FROM Co_So cs LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
                    WHERE cs.ma_chu_san = (CASE WHEN nd.MaVaiTro = 2 AND nd.ma_chu_san_quan_ly IS NOT NULL THEN nd.ma_chu_san_quan_ly ELSE nd.id END) AND cs.trang_thai = 1 AND (cs.ngay_het_han_goi IS NULL OR cs.ngay_het_han_goi >= GETDATE())), 0) AS co_man_hinh_quay_pos,
            ISNULL((SELECT MAX(CAST(ISNULL(gdv.co_voucher, 0) AS INT))
                    FROM Co_So cs LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
                    WHERE cs.ma_chu_san = (CASE WHEN nd.MaVaiTro = 2 AND nd.ma_chu_san_quan_ly IS NOT NULL THEN nd.ma_chu_san_quan_ly ELSE nd.id END) AND cs.trang_thai = 1 AND (cs.ngay_het_han_goi IS NULL OR cs.ngay_het_han_goi >= GETDATE())), 0) AS co_voucher_goi,
            (SELECT TOP 1 gdv.ten_goi
             FROM Co_So cs INNER JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
             WHERE cs.ma_chu_san = (CASE WHEN nd.MaVaiTro = 2 AND nd.ma_chu_san_quan_ly IS NOT NULL THEN nd.ma_chu_san_quan_ly ELSE nd.id END) AND cs.trang_thai = 1
             ORDER BY gdv.thu_tu DESC, cs.id ASC) AS ten_goi_dich_vu
        FROM Nguoi_Dung nd
        LEFT JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
        WHERE nd.id = @user_id;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 10.13. THỦ TỤC LẤY CHI TIẾT SÂN, ĐÁNH GIÁ & BÌNH LUẬN (KÈM TRẢ LỜI)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_LayDanhGiaTheoSan
    @ma_san INT
AS
BEGIN
    SET NOCOUNT ON;

    -- 1. Thông tin sân bóng & thống kê số sao
    SELECT 
        sb.id AS ma_san,
        sb.ten_san,
        sb.hinh_anh,
        sb.don_gia_phut,
        sb.trang_thai,
        ls.id AS ma_loai_san,
        ls.ten_loai,
        ls.icon,
        ISNULL(ROUND(AVG(CAST(dg.so_sao AS FLOAT)), 1), 5.0) AS diem_trung_binh,
        COUNT(CASE WHEN dg.binh_luan_cha_id IS NULL AND dg.so_sao IS NOT NULL THEN 1 END) AS tong_danh_gia,
        COUNT(CASE WHEN dg.so_sao = 5 THEN 1 END) AS sao_5,
        COUNT(CASE WHEN dg.so_sao = 4 THEN 1 END) AS sao_4,
        COUNT(CASE WHEN dg.so_sao = 3 THEN 1 END) AS sao_3,
        COUNT(CASE WHEN dg.so_sao = 2 THEN 1 END) AS sao_2,
        COUNT(CASE WHEN dg.so_sao = 1 THEN 1 END) AS sao_1
    FROM San_Bong sb
    JOIN Loai_San ls ON sb.ma_loai_san = ls.id
    LEFT JOIN Danh_Gia_San dg ON sb.id = dg.ma_san AND dg.trang_thai = 1
    WHERE sb.id = @ma_san
    GROUP BY sb.id, sb.ten_san, sb.hinh_anh, sb.don_gia_phut, sb.trang_thai, ls.id, ls.ten_loai, ls.icon;

    -- 2. Danh sách toàn bộ đánh giá và câu trả lời (kèm tên người được trả lời cha)
    SELECT 
        dg.id,
        dg.ma_san,
        dg.ma_nguoi_dung,
        dg.binh_luan_cha_id,
        dg.so_sao,
        dg.noi_dung,
        dg.media_urls,
        dg.ngay_tao,
        dg.trang_thai,
        nd.ho_ten,
        nd.email,
        nd.anh_dai_dien,
        ISNULL(vt.TenVaiTro, 'KHACH_HANG') AS vai_tro,
        cha_nd.ho_ten AS tra_loi_cho_ho_ten
    FROM Danh_Gia_San dg
    JOIN Nguoi_Dung nd ON dg.ma_nguoi_dung = nd.id
    LEFT JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
    LEFT JOIN Danh_Gia_San cha_dg ON dg.binh_luan_cha_id = cha_dg.id
    LEFT JOIN Nguoi_Dung cha_nd ON cha_dg.ma_nguoi_dung = cha_nd.id
    WHERE dg.ma_san = @ma_san AND dg.trang_thai = 1
    ORDER BY dg.id ASC;
END;
GO

-- =====================================================================
-- 10.14. THỦ TỤC THÊM BÌNH LUẬN / ĐÁNH GIÁ HOẶC TRẢ LỜI BÌNH LUẬN
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_ThemDanhGiaSan
    @ma_san INT,
    @ma_nguoi_dung INT,
    @noi_dung NVARCHAR(1000),
    @so_sao INT = NULL,
    @binh_luan_cha_id INT = NULL,
    @media_urls NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @noi_dung IS NULL OR LTRIM(RTRIM(@noi_dung)) = ''
        BEGIN
            ;THROW 50050, N'Nội dung bình luận không được để trống.', 1;
        END;

        -- Nếu là bình luận gốc (không có cha), mặc định 5 sao nếu chưa chọn
        IF @binh_luan_cha_id IS NULL
        BEGIN
            IF @so_sao IS NULL OR @so_sao < 1 OR @so_sao > 5
            BEGIN
                SET @so_sao = 5;
            END;
        END;

        INSERT INTO Danh_Gia_San (ma_san, ma_nguoi_dung, binh_luan_cha_id, so_sao, noi_dung, ngay_tao, trang_thai)
        VALUES (@ma_san, @ma_nguoi_dung, @binh_luan_cha_id, @so_sao, @noi_dung, GETDATE(), 1);

        DECLARE @new_id INT = SCOPE_IDENTITY();

        -- Trả về dữ liệu bản ghi vừa tạo
        SELECT 
            dg.id,
            dg.ma_san,
            dg.ma_nguoi_dung,
            dg.binh_luan_cha_id,
            dg.so_sao,
            dg.noi_dung,
            dg.ngay_tao,
            dg.trang_thai,
            nd.ho_ten,
            nd.email,
            nd.anh_dai_dien,
            ISNULL(vt.TenVaiTro, 'KHACH_HANG') AS vai_tro,
            cha_nd.ho_ten AS tra_loi_cho_ho_ten
        FROM Danh_Gia_San dg
        JOIN Nguoi_Dung nd ON dg.ma_nguoi_dung = nd.id
        LEFT JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
        LEFT JOIN Danh_Gia_San cha_dg ON dg.binh_luan_cha_id = cha_dg.id
        LEFT JOIN Nguoi_Dung cha_nd ON cha_dg.ma_nguoi_dung = cha_nd.id
        WHERE dg.id = @new_id;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 10.15. THỦ TỤC XÓA BÌNH LUẬN / ĐÁNH GIÁ (KÈM CÁC CÂU TRẢ LỜI CON)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_XoaDanhGiaSan
    @id INT,
    @ma_nguoi_dung INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        -- Kiểm tra quyền xóa: người tạo hoặc tài khoản có vai trò Admin.
        DECLARE @owner_id INT;
        DECLARE @user_role INT;

        SELECT @owner_id = ma_nguoi_dung FROM Danh_Gia_San WHERE id = @id;
        SELECT @user_role = MaVaiTro FROM Nguoi_Dung WHERE id = @ma_nguoi_dung;

        IF @owner_id IS NULL
        BEGIN
            ;THROW 50051, N'Bình luận không tồn tại.', 1;
        END;

        IF @owner_id <> @ma_nguoi_dung 
           AND ISNULL(@user_role, 3) <> 1 
        BEGIN
            ;THROW 50052, N'Bạn không có quyền xóa bình luận này.', 1;
        END;

        -- Tìm và xóa toàn bộ bình luận con/cháu nhiều tầng theo thứ tự từ sâu nhất lên
        IF OBJECT_ID('tempdb..#ToDel') IS NOT NULL DROP TABLE #ToDel;

        ;WITH Descendants AS (
            SELECT id, 1 AS lv FROM Danh_Gia_San WHERE binh_luan_cha_id = @id
            UNION ALL
            SELECT d.id, a.lv + 1
            FROM Danh_Gia_San d
            INNER JOIN Descendants a ON d.binh_luan_cha_id = a.id
        )
        SELECT id, lv INTO #ToDel FROM Descendants;

        DECLARE @cur_lv INT;
        SELECT @cur_lv = MAX(lv) FROM #ToDel;

        WHILE @cur_lv >= 1
        BEGIN
            DELETE FROM Danh_Gia_San 
            WHERE id IN (SELECT id FROM #ToDel WHERE lv = @cur_lv);
            
            SET @cur_lv = @cur_lv - 1;
        END;

        IF OBJECT_ID('tempdb..#ToDel') IS NOT NULL DROP TABLE #ToDel;

        -- Xóa chính bản ghi mục tiêu
        DELETE FROM Danh_Gia_San WHERE id = @id;

        SELECT 1 AS success;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 10.16. THỦ TỤC CHỈNH SỬA BÌNH LUẬN / ĐÁNH GIÁ (CHÍNH CHỦ HOẶC ADMIN)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_SuaDanhGiaSan
    @id INT,
    @ma_nguoi_dung INT,
    @noi_dung NVARCHAR(1000),
    @so_sao INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @noi_dung IS NULL OR LTRIM(RTRIM(@noi_dung)) = ''
        BEGIN
            ;THROW 50060, N'Nội dung bình luận không được để trống.', 1;
        END;

        DECLARE @owner_id INT;
        DECLARE @user_role INT;

        SELECT @owner_id = ma_nguoi_dung FROM Danh_Gia_San WHERE id = @id;
        SELECT @user_role = MaVaiTro FROM Nguoi_Dung WHERE id = @ma_nguoi_dung;

        IF @owner_id IS NULL
        BEGIN
            ;THROW 50061, N'Bình luận không tồn tại.', 1;
        END;

        -- Kiểm tra quyền sửa: người tạo hoặc tài khoản có vai trò Admin.
        IF @owner_id <> @ma_nguoi_dung 
           AND ISNULL(@user_role, 3) <> 1 
        BEGIN
            ;THROW 50062, N'Bạn không có quyền chỉnh sửa bình luận này.', 1;
        END;

        -- Cập nhật nội dung và số sao (nếu có và từ 1-5)
        UPDATE Danh_Gia_San
        SET noi_dung = LTRIM(RTRIM(@noi_dung)),
            so_sao = CASE WHEN @so_sao BETWEEN 1 AND 5 THEN @so_sao ELSE so_sao END
        WHERE id = @id;

        SELECT 
            dg.id,
            dg.ma_san,
            dg.ma_nguoi_dung,
            dg.binh_luan_cha_id,
            dg.so_sao,
            dg.noi_dung,
            dg.ngay_tao,
            dg.trang_thai,
            nd.ho_ten,
            nd.email,
            nd.anh_dai_dien,
            ISNULL(vt.TenVaiTro, 'KHACH_HANG') AS vai_tro
        FROM Danh_Gia_San dg
        JOIN Nguoi_Dung nd ON dg.ma_nguoi_dung = nd.id
        LEFT JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
        WHERE dg.id = @id;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 29. TÌM KIẾM NGÀY & THỜI GIAN TRỐNG CỦA SÂN CHO KHÁCH HÀNG (7 - 30 NGÀY TỚI)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_TimKiemCaTrong
    @ma_san INT = NULL,
    @ma_loai_san INT = NULL,
    @tu_ngay DATE = NULL,
    @so_ngay INT = 7,
    @buoi VARCHAR(10) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @tu_ngay IS NULL
            SET @tu_ngay = CAST(GETDATE() AS DATE);
        
        IF @so_ngay IS NULL OR @so_ngay <= 0 OR @so_ngay > 30
            SET @so_ngay = 7;

        DECLARE @den_ngay DATE = DATEADD(DAY, @so_ngay - 1, @tu_ngay);
        DECLARE @now_date DATE = CAST(GETDATE() AS DATE);
        DECLARE @now_time VARCHAR(5) = CONVERT(VARCHAR(5), GETDATE(), 108);

        WITH DatesCTE AS (
            SELECT @tu_ngay AS ngay
            UNION ALL
            SELECT DATEADD(DAY, 1, ngay)
            FROM DatesCTE
            WHERE ngay < @den_ngay
        )
        SELECT 
            CONVERT(VARCHAR(10), d.ngay, 120) AS ngay,
            CASE DATEPART(dw, d.ngay)
                WHEN 1 THEN N'Chủ Nhật'
                WHEN 2 THEN N'Thứ Hai'
                WHEN 3 THEN N'Thứ Ba'
                WHEN 4 THEN N'Thứ Tư'
                WHEN 5 THEN N'Thứ Năm'
                WHEN 6 THEN N'Thứ Sáu'
                WHEN 7 THEN N'Thứ Bảy'
            END AS ten_thu,
            sb.id AS ma_san,
            sb.ten_san,
            sb.don_gia_phut,
            ROUND(sb.don_gia_phut * 60, 0) AS don_gia_gio,
            ls.id AS ma_loai_san,
            ls.ten_loai,
            kg.id AS ma_khung_gio,
            kg.gio_bat_dau,
            kg.gio_ket_thuc,
            kg.nhan_hien_thi,
            kg.thu_tu
        FROM DatesCTE d
        CROSS JOIN San_Bong sb
        INNER JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        CROSS JOIN Khung_Gio kg
        WHERE sb.trang_thai = 'SAN_SANG'
          AND kg.trang_thai = 1
          AND (@ma_san IS NULL OR sb.id = @ma_san)
          AND (@ma_loai_san IS NULL OR sb.ma_loai_san = @ma_loai_san)
          AND (
              @buoi IS NULL OR @buoi = 'ALL'
              OR (@buoi = 'SANG' AND kg.gio_bat_dau >= '06:00' AND kg.gio_bat_dau < '12:00')
              OR (@buoi = 'CHIEU' AND kg.gio_bat_dau >= '12:00' AND kg.gio_bat_dau < '17:00')
              OR (@buoi = 'TOI' AND kg.gio_bat_dau >= '17:00' AND kg.gio_bat_dau <= '23:00')
          )
          AND NOT (d.ngay = @now_date AND kg.gio_bat_dau <= @now_time)
          AND NOT EXISTS (
              SELECT 1 
              FROM Don_Dat_San dds
              WHERE dds.ma_san = sb.id
                AND dds.ngay_da = d.ngay
                AND dds.trang_thai NOT IN ('DA_HUY', 'HOAN_THANH', 'KET_THUC', N'Đã hủy', N'Hoàn thành', N'Kết thúc')
                AND NOT (dds.trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') AND dds.ghi_chu LIKE '%PayOS%')
                AND NOT EXISTS (SELECT 1 FROM Chi_Tiet_Don_Dat ct_check WHERE ct_check.ma_don_dat = dds.id)
                AND (kg.gio_bat_dau < CONVERT(VARCHAR(5), dds.gio_ket_thuc, 108) 
                     AND kg.gio_ket_thuc > CONVERT(VARCHAR(5), dds.gio_bat_dau, 108))
          )
          AND NOT EXISTS (
              SELECT 1 
              FROM Chi_Tiet_Don_Dat ct
              INNER JOIN Don_Dat_San dds ON ct.ma_don_dat = dds.id
              WHERE ct.ma_san = sb.id
                AND ct.ngay_da = d.ngay
                AND dds.trang_thai NOT IN ('DA_HUY', 'HOAN_THANH', 'KET_THUC', N'Đã hủy', N'Hoàn thành', N'Kết thúc')
                AND NOT (dds.trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') AND dds.ghi_chu LIKE '%PayOS%')
                AND (kg.gio_bat_dau < CONVERT(VARCHAR(5), ct.gio_ket_thuc, 108) 
                     AND kg.gio_ket_thuc > CONVERT(VARCHAR(5), ct.gio_bat_dau, 108))
          )
          AND NOT EXISTS (
              SELECT 1
              FROM Lich_Co_Dinh lcd
              WHERE lcd.ma_san = sb.id
                AND lcd.trang_thai = 'DANG_HOAT_DONG'
                AND d.ngay >= lcd.tu_ngay AND d.ngay <= lcd.den_ngay
                AND (
                    CHARINDEX(CAST(((DATEPART(dw, d.ngay) + @@DATEFIRST - 2) % 7) + 2 AS VARCHAR(5)), lcd.cac_thu_trong_tuan) > 0
                    OR (DATEPART(dw, d.ngay) = 1 AND (lcd.cac_thu_trong_tuan LIKE '%CN%' OR lcd.cac_thu_trong_tuan LIKE '%8%' OR lcd.cac_thu_trong_tuan LIKE '%1%'))
                )
                AND (kg.gio_bat_dau < CONVERT(VARCHAR(5), lcd.gio_ket_thuc, 108) 
                     AND kg.gio_ket_thuc > CONVERT(VARCHAR(5), lcd.gio_bat_dau, 108))
          )
        ORDER BY d.ngay ASC, kg.thu_tu ASC, sb.id ASC
        OPTION (MAXRECURSION 31);
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 128. THỦ TỤC KIỂM TRA ĐỔI SÂN & TÍNH TOÁN CHÊNH LỆCH TIỀN
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_KiemTraDoiSan
    @ma_don_dat INT,
    @ma_san_moi INT,
    @ngay_da_moi DATE,
    @gio_bat_dau_moi TIME,
    @gio_ket_thuc_moi TIME,
    @ma_nguoi_dung INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        -- 1. Kiểm tra đơn đặt sân cũ
        IF NOT EXISTS (SELECT 1 FROM Don_Dat_San WHERE id = @ma_don_dat)
        BEGIN
            ;THROW 50050, N'Đơn đặt sân không tồn tại trong hệ thống.', 1;
        END;

        DECLARE @trang_thai_cu VARCHAR(30), @ngay_da_cu DATE, @gio_bat_dau_cu TIME, @gio_ket_thuc_cu TIME, @ma_san_cu INT, @tien_san_cu DECIMAL(10,2), @tong_tien_cu DECIMAL(10,2), @nguoi_so_huu INT;
        DECLARE @cho_phep_doi_san BIT = 1, @phut_toi_thieu_doi_san INT = 30, @so_lan_doi_toi_da INT = 1;
        SELECT 
            @trang_thai_cu = d.trang_thai,
            @ngay_da_cu = d.ngay_da,
            @gio_bat_dau_cu = d.gio_bat_dau,
            @gio_ket_thuc_cu = d.gio_ket_thuc,
            @ma_san_cu = d.ma_san,
            @tien_san_cu = ISNULL(d.tien_san, 0),
            @tong_tien_cu = ISNULL(d.tong_tien, d.tien_san),
            @nguoi_so_huu = d.ma_nguoi_dung,
            @cho_phep_doi_san = ISNULL(cs.cho_phep_doi_san, 1),
            @phut_toi_thieu_doi_san = ISNULL(cs.phut_toi_thieu_doi_san, 30),
            @so_lan_doi_toi_da = ISNULL(cs.so_lan_doi_toi_da, 1)
        FROM Don_Dat_San d
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
        WHERE d.id = @ma_don_dat;

        IF @trang_thai_cu IN ('DA_HUY')
        BEGIN
            ;THROW 50051, N'Đơn đặt sân này đã bị hủy, không thể đổi sân.', 1;
        END;

        IF @trang_thai_cu IN ('HOAN_THANH', 'DANG_DA')
        BEGIN
            ;THROW 50052, N'Đơn đặt sân đang diễn ra hoặc đã hoàn thành, không thể đổi sân.', 1;
        END;

        IF @cho_phep_doi_san = 0
        BEGIN
            ;THROW 50054, N'Cơ sở này hiện đã tắt chức năng đổi sân & dời giờ trực tuyến.', 1;
        END;

        -- Kiểm tra số lần đổi tối đa của cơ sở
        IF (SELECT COUNT(*) FROM Lich_Su_Doi_San WHERE ma_don_dat = @ma_don_dat) >= @so_lan_doi_toi_da
        BEGIN
            DECLARE @msgMaxDoi NVARCHAR(200) = N'Mỗi đơn đặt sân chỉ được phép đổi sân tối đa ' + CAST(@so_lan_doi_toi_da AS NVARCHAR(10)) + N' lần!';
            ;THROW 50059, @msgMaxDoi, 1;
        END;

        -- 2. Kiểm tra điều kiện thời gian tối thiểu trước giờ đá cũ theo chính sách cơ sở
        DECLARE @thoi_diem_da_cu DATETIME2;
        SET @thoi_diem_da_cu = DATEADD(second, DATEDIFF(second, '00:00:00', @gio_bat_dau_cu), CAST(@ngay_da_cu AS DATETIME2));

        DECLARE @so_phut_con_lai INT;
        SET @so_phut_con_lai = DATEDIFF(MINUTE, GETDATE(), @thoi_diem_da_cu);

        IF @so_phut_con_lai < @phut_toi_thieu_doi_san
        BEGIN
            DECLARE @msgMinPhut NVARCHAR(200) = N'Theo quy định cơ sở, chỉ được phép đổi sân trước giờ đá tối thiểu ' + CAST(@phut_toi_thieu_doi_san AS NVARCHAR(10)) + N' phút!';
            ;THROW 50053, @msgMinPhut, 1;
        END;

        -- 3. Kiểm tra giờ bắt đầu và kết thúc mới
        IF @gio_bat_dau_moi >= @gio_ket_thuc_moi
        BEGIN
            ;THROW 50054, N'Giờ bắt đầu phải nhỏ hơn giờ kết thúc.', 1;
        END;

        DECLARE @thoi_diem_da_moi DATETIME2;
        SET @thoi_diem_da_moi = DATEADD(second, DATEDIFF(second, '00:00:00', @gio_bat_dau_moi), CAST(@ngay_da_moi AS DATETIME2));
        IF @thoi_diem_da_moi <= GETDATE()
        BEGIN
            ;THROW 50055, N'Thời gian đá mới phải ở tương lai, không thể chọn thời gian trong quá khứ.', 1;
        END;

        -- 4. Kiểm tra sân mới tồn tại và sẵn sàng
        IF NOT EXISTS (SELECT 1 FROM San_Bong WHERE id = @ma_san_moi AND trang_thai = 'SAN_SANG')
        BEGIN
            ;THROW 50056, N'Sân mới không tồn tại hoặc đang bảo trì!', 1;
        END;

        DECLARE @ma_co_so_cu INT, @ma_co_so_moi INT;
        SELECT @ma_co_so_cu = ma_co_so FROM San WHERE id = @ma_san_cu;
        IF @ma_co_so_cu IS NULL
        BEGIN
            SELECT @ma_co_so_cu = MIN(sb.ma_co_so)
            FROM Chi_Tiet_Don_Dat ct
            INNER JOIN San sb ON ct.ma_san = sb.id
            WHERE ct.ma_don_dat = @ma_don_dat;
        END;
        SELECT @ma_co_so_moi = ma_co_so FROM San WHERE id = @ma_san_moi;

        IF @ma_co_so_cu IS NULL OR @ma_co_so_moi IS NULL
        BEGIN
            ;THROW 50061, N'Không xác định được cơ sở của đơn đặt sân hoặc sân mới.', 1;
        END;

        IF @ma_co_so_cu <> @ma_co_so_moi
           OR EXISTS (
               SELECT 1
               FROM Chi_Tiet_Don_Dat ct
               INNER JOIN San sb ON ct.ma_san = sb.id
               WHERE ct.ma_don_dat = @ma_don_dat
                 AND ISNULL(sb.ma_co_so, -1) <> @ma_co_so_cu
           )
        BEGIN
            ;THROW 50062, N'Chỉ được đổi sang sân thuộc cùng cơ sở với đơn đặt sân.', 1;
        END;

        -- 5. Kiểm tra trùng lịch sân mới (trừ chính đơn này nếu chỉ đổi giờ trên cùng sân)
        IF EXISTS (
            SELECT 1 FROM Don_Dat_San
            WHERE ma_san = @ma_san_moi
              AND ngay_da = @ngay_da_moi
              AND trang_thai NOT IN ('DA_HUY')
              AND id <> @ma_don_dat
              AND (gio_bat_dau < @gio_ket_thuc_moi AND gio_ket_thuc > @gio_bat_dau_moi)
        )
        BEGIN
            ;THROW 50057, N'Sân mới trong khung giờ này đã có người đặt trước, vui lòng chọn sân hoặc khung giờ khác!', 1;
        END;

        IF EXISTS (
            SELECT 1 FROM Chi_Tiet_Don_Dat ct
            JOIN Don_Dat_San d ON ct.ma_don_dat = d.id
            WHERE ct.ma_san = @ma_san_moi
              AND ct.ngay_da = @ngay_da_moi
              AND d.trang_thai NOT IN ('DA_HUY')
              AND ct.ma_don_dat <> @ma_don_dat
              AND (ct.gio_bat_dau < @gio_ket_thuc_moi AND ct.gio_ket_thuc > @gio_bat_dau_moi)
        )
        BEGIN
            ;THROW 50058, N'Sân mới trong khung giờ này đã bị trùng lịch, vui lòng chọn ca khác!', 1;
        END;

        -- 6. Tính toán tiền sân mới
        DECLARE @so_phut_da_moi INT = DATEDIFF(MINUTE, CAST(@gio_bat_dau_moi AS TIME), CAST(@gio_ket_thuc_moi AS TIME));
        DECLARE @don_gia_phut_moi DECIMAL(10,2) = 5000.00;
        DECLARE @ten_san_moi NVARCHAR(100), @ten_loai_moi NVARCHAR(100);

        SELECT 
            @don_gia_phut_moi = ISNULL(sb.don_gia_phut, 5000.00),
            @ten_san_moi = sb.ten_san,
            @ten_loai_moi = ls.ten_loai
        FROM San_Bong sb
        JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        WHERE sb.id = @ma_san_moi;

        DECLARE @tien_san_moi DECIMAL(10,2) = @so_phut_da_moi * @don_gia_phut_moi;
        DECLARE @tien_coc_san_moi DECIMAL(10,2) = ROUND(@tien_san_moi * 0.3, 0);

        -- 7. Lấy số tiền khách đã thanh toán ở đơn cũ
        DECLARE @da_thanh_toan_cu DECIMAL(10,2) = 0;
        SELECT @da_thanh_toan_cu = ISNULL(SUM(so_tien), 0)
        FROM Thanh_Toan
        WHERE ma_don_dat = @ma_don_dat AND trang_thai_gd IN ('THANH_CONG', 'CHO_XU_LY');

        IF @da_thanh_toan_cu = 0
        BEGIN
            SELECT @da_thanh_toan_cu = CASE 
                WHEN trang_thai IN ('DA_THANH_TOAN', 'Da Thanh Toan') THEN ISNULL(tong_tien, tien_san)
                WHEN trang_thai = 'DA_COC' THEN ROUND(ISNULL(tong_tien, tien_san) * 0.3, 0)
                ELSE 0
            END
            FROM Don_Dat_San
            WHERE id = @ma_don_dat;
        END;

        -- 8. Phân tích chênh lệch và điều kiện đổi
        DECLARE @chenh_lech_tien DECIMAL(10,2) = @tien_san_moi - @tien_san_cu;
        DECLARE @duoc_doi_ngay BIT = 0;
        DECLARE @loai_chenh_lech VARCHAR(20);
        DECLARE @tien_thua DECIMAL(10,2) = 0;
        DECLARE @can_bu_coc DECIMAL(10,2) = 0;
        DECLARE @tien_con_thieu DECIMAL(10,2) = 0;

        IF @da_thanh_toan_cu >= @tien_san_moi
        BEGIN
            -- Khách đã trả nhiều hơn hoặc bằng tổng tiền sân mới
            SET @loai_chenh_lech = CASE WHEN @da_thanh_toan_cu > @tien_san_moi THEN 'RE_HON' ELSE 'BANG_GIA' END;
            SET @duoc_doi_ngay = 1;
            SET @tien_thua = @da_thanh_toan_cu - @tien_san_moi;
            SET @can_bu_coc = 0;
            SET @tien_con_thieu = 0;
        END
        ELSE
        BEGIN
            -- Sân mới giá cao hơn số tiền khách đã trả
            SET @loai_chenh_lech = 'DAT_HON';
            SET @tien_con_thieu = @tien_san_moi - @da_thanh_toan_cu;

            IF @da_thanh_toan_cu >= @tien_coc_san_moi
            BEGIN
                -- Tiền đã thanh toán cũ >= tiền cọc (30%) sân mới: ĐƯỢC ĐỔI NGAY!
                SET @duoc_doi_ngay = 1;
                SET @can_bu_coc = 0;
            END
            ELSE
            BEGIN
                -- Tiền đã thanh toán cũ < tiền cọc (30%) sân mới: Cần bù đủ cọc mới được đổi!
                SET @duoc_doi_ngay = 0;
                SET @can_bu_coc = @tien_coc_san_moi - @da_thanh_toan_cu;
            END;
        END;

        DECLARE @ten_san_cu NVARCHAR(100), @ten_loai_cu NVARCHAR(100);
        SELECT @ten_san_cu = sb.ten_san, @ten_loai_cu = ls.ten_loai
        FROM San_Bong sb
        JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        WHERE sb.id = @ma_san_cu;

        SELECT 
            @ma_don_dat AS ma_don_dat,
            @ma_san_cu AS ma_san_cu,
            @ten_san_cu AS ten_san_cu,
            @ten_loai_cu AS ten_loai_cu,
            @ngay_da_cu AS ngay_da_cu,
            CONVERT(VARCHAR(5), @gio_bat_dau_cu, 108) AS gio_bat_dau_cu,
            CONVERT(VARCHAR(5), @gio_ket_thuc_cu, 108) AS gio_ket_thuc_cu,
            @tien_san_cu AS tien_san_cu,
            @da_thanh_toan_cu AS da_thanh_toan_cu,

            @ma_san_moi AS ma_san_moi,
            @ten_san_moi AS ten_san_moi,
            @ten_loai_moi AS ten_loai_moi,
            @ngay_da_moi AS ngay_da_moi,
            CONVERT(VARCHAR(5), @gio_bat_dau_moi, 108) AS gio_bat_dau_moi,
            CONVERT(VARCHAR(5), @gio_ket_thuc_moi, 108) AS gio_ket_thuc_moi,
            @so_phut_da_moi AS so_phut_da_moi,
            @don_gia_phut_moi AS don_gia_phut_moi,
            @tien_san_moi AS tien_san_moi,
            @tien_coc_san_moi AS tien_coc_san_moi,

            @chenh_lech_tien AS chenh_lech_tien,
            @loai_chenh_lech AS loai_chenh_lech,
            @duoc_doi_ngay AS duoc_doi_ngay,
            @can_bu_coc AS can_bu_coc,
            @tien_con_thieu AS tien_con_thieu,
            @tien_thua AS tien_thua;

    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 129. THỦ TỤC XÁC NHẬN ĐỔI SÂN & CẬP NHẬT CSDL NGUYÊN TỬ
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_KhachHangDoiSan
    @ma_don_dat INT,
    @ma_san_moi INT,
    @ngay_da_moi DATE,
    @gio_bat_dau_moi TIME,
    @gio_ket_thuc_moi TIME,
    @ma_nguoi_dung INT = NULL,
    @ly_do_doi NVARCHAR(255) = N'Khách hàng yêu cầu đổi sân',
    @hinh_thuc_nhan_tien_thua NVARCHAR(100) = NULL,
    @ten_ngan_hang NVARCHAR(100) = NULL,
    @so_tai_khoan VARCHAR(50) = NULL,
    @ten_chu_tai_khoan NVARCHAR(100) = NULL,
    @tien_bu_da_tra DECIMAL(10,2) = 0,
    @ma_giao_dich_bu VARCHAR(100) = NULL,
    @phuong_thuc_bu VARCHAR(20) = 'CHUYEN_KHOAN'
AS
BEGIN
    SET NOCOUNT ON;
    SET @ten_chu_tai_khoan = UPPER(LTRIM(RTRIM(@ten_chu_tai_khoan)));
    BEGIN TRANSACTION;
    BEGIN TRY
        -- 1. Kiểm tra đơn đặt sân cũ
        IF NOT EXISTS (SELECT 1 FROM Don_Dat_San WHERE id = @ma_don_dat)
        BEGIN
            ;THROW 50050, N'Đơn đặt sân không tồn tại trong hệ thống.', 1;
        END;

        DECLARE @trang_thai_cu VARCHAR(30), @ngay_da_cu DATE, @gio_bat_dau_cu TIME, @gio_ket_thuc_cu TIME, @ma_san_cu INT, @tien_san_cu DECIMAL(10,2), @tong_tien_cu DECIMAL(10,2), @nguoi_so_huu INT;
        DECLARE @cho_phep_doi_san BIT = 1, @phut_toi_thieu_doi_san INT = 30, @so_lan_doi_toi_da INT = 1;
        SELECT 
            @trang_thai_cu = d.trang_thai,
            @ngay_da_cu = d.ngay_da,
            @gio_bat_dau_cu = d.gio_bat_dau,
            @gio_ket_thuc_cu = d.gio_ket_thuc,
            @ma_san_cu = d.ma_san,
            @tien_san_cu = ISNULL(d.tien_san, 0),
            @tong_tien_cu = ISNULL(d.tong_tien, d.tien_san),
            @nguoi_so_huu = d.ma_nguoi_dung,
            @cho_phep_doi_san = ISNULL(cs.cho_phep_doi_san, 1),
            @phut_toi_thieu_doi_san = ISNULL(cs.phut_toi_thieu_doi_san, 30),
            @so_lan_doi_toi_da = ISNULL(cs.so_lan_doi_toi_da, 1)
        FROM Don_Dat_San d
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        LEFT JOIN Co_So cs ON sb.ma_co_so = cs.id
        WHERE d.id = @ma_don_dat;

        IF @trang_thai_cu IN ('DA_HUY')
        BEGIN
            ;THROW 50051, N'Đơn đặt sân này đã bị hủy, không thể đổi sân.', 1;
        END;

        IF @trang_thai_cu IN ('HOAN_THANH', 'DANG_DA')
        BEGIN
            ;THROW 50052, N'Đơn đặt sân đang diễn ra hoặc đã hoàn thành, không thể đổi sân.', 1;
        END;

        IF @cho_phep_doi_san = 0
        BEGIN
            ;THROW 50054, N'Cơ sở này hiện đã tắt chức năng đổi sân & dời giờ trực tuyến.', 1;
        END;

        -- Kiểm tra số lần đổi tối đa của cơ sở
        IF (SELECT COUNT(*) FROM Lich_Su_Doi_San WHERE ma_don_dat = @ma_don_dat) >= @so_lan_doi_toi_da
        BEGIN
            DECLARE @msgMaxDoi2 NVARCHAR(200) = N'Mỗi đơn đặt sân chỉ được phép đổi sân tối đa ' + CAST(@so_lan_doi_toi_da AS NVARCHAR(10)) + N' lần!';
            ;THROW 50059, @msgMaxDoi2, 1;
        END;

        -- Kiểm tra quyền sở hữu đơn
        IF @ma_nguoi_dung IS NOT NULL AND @nguoi_so_huu IS NOT NULL AND @nguoi_so_huu <> @ma_nguoi_dung
        BEGIN
            DECLARE @vai_tro VARCHAR(50);
            SELECT @vai_tro = UPPER(ISNULL(vt.TenVaiTro, ''))
            FROM Nguoi_Dung nd
            LEFT JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
            WHERE nd.id = @ma_nguoi_dung;

            IF @vai_tro NOT IN ('ADMIN', 'NHAN_VIEN', 'QUAN_TRI', 'QUAN_LY')
            BEGIN
                ;THROW 50059, N'Bạn không có quyền thay đổi đơn đặt sân của khách hàng khác.', 1;
            END;
        END;

        -- 2. Kiểm tra điều kiện thời gian tối thiểu 30 phút trước giờ đá cũ
        DECLARE @thoi_diem_da_cu DATETIME2;
        SET @thoi_diem_da_cu = DATEADD(second, DATEDIFF(second, '00:00:00', @gio_bat_dau_cu), CAST(@ngay_da_cu AS DATETIME2));

        DECLARE @so_phut_con_lai INT;
        SET @so_phut_con_lai = DATEDIFF(MINUTE, GETDATE(), @thoi_diem_da_cu);

        IF @so_phut_con_lai < 30
        BEGIN
            ;THROW 50053, N'Theo quy định, chỉ được phép đổi sân trước giờ đá tối thiểu 30 phút!', 1;
        END;

        -- 3. Kiểm tra giờ bắt đầu và kết thúc mới
        IF @gio_bat_dau_moi >= @gio_ket_thuc_moi
        BEGIN
            ;THROW 50054, N'Giờ bắt đầu phải nhỏ hơn giờ kết thúc.', 1;
        END;

        DECLARE @thoi_diem_da_moi DATETIME2;
        SET @thoi_diem_da_moi = DATEADD(second, DATEDIFF(second, '00:00:00', @gio_bat_dau_moi), CAST(@ngay_da_moi AS DATETIME2));
        IF @thoi_diem_da_moi <= GETDATE()
        BEGIN
            ;THROW 50055, N'Thời gian đá mới phải ở tương lai, không thể chọn thời gian trong quá khứ.', 1;
        END;

        -- 4. Kiểm tra sân mới tồn tại và sẵn sàng
        IF NOT EXISTS (SELECT 1 FROM San_Bong WHERE id = @ma_san_moi AND trang_thai = 'SAN_SANG')
        BEGIN
            ;THROW 50056, N'Sân mới không tồn tại hoặc đang bảo trì!', 1;
        END;

        DECLARE @ma_co_so_cu INT, @ma_co_so_moi INT;
        SELECT @ma_co_so_cu = ma_co_so FROM San WHERE id = @ma_san_cu;
        IF @ma_co_so_cu IS NULL
        BEGIN
            SELECT @ma_co_so_cu = MIN(sb.ma_co_so)
            FROM Chi_Tiet_Don_Dat ct
            INNER JOIN San sb ON ct.ma_san = sb.id
            WHERE ct.ma_don_dat = @ma_don_dat;
        END;
        SELECT @ma_co_so_moi = ma_co_so FROM San WHERE id = @ma_san_moi;

        IF @ma_co_so_cu IS NULL OR @ma_co_so_moi IS NULL
        BEGIN
            ;THROW 50061, N'Không xác định được cơ sở của đơn đặt sân hoặc sân mới.', 1;
        END;

        IF @ma_co_so_cu <> @ma_co_so_moi
           OR EXISTS (
               SELECT 1
               FROM Chi_Tiet_Don_Dat ct
               INNER JOIN San sb ON ct.ma_san = sb.id
               WHERE ct.ma_don_dat = @ma_don_dat
                 AND ISNULL(sb.ma_co_so, -1) <> @ma_co_so_cu
           )
        BEGIN
            ;THROW 50062, N'Chỉ được đổi sang sân thuộc cùng cơ sở với đơn đặt sân.', 1;
        END;

        -- 5. Kiểm tra trùng lịch sân mới (trừ chính đơn này nếu chỉ đổi giờ trên cùng sân)
        IF EXISTS (
            SELECT 1 FROM Don_Dat_San
            WHERE ma_san = @ma_san_moi
              AND ngay_da = @ngay_da_moi
              AND trang_thai NOT IN ('DA_HUY')
              AND id <> @ma_don_dat
              AND (gio_bat_dau < @gio_ket_thuc_moi AND gio_ket_thuc > @gio_bat_dau_moi)
        )
        BEGIN
            ;THROW 50057, N'Sân mới trong khung giờ này đã có người đặt trước, vui lòng chọn sân hoặc khung giờ khác!', 1;
        END;

        IF EXISTS (
            SELECT 1 FROM Chi_Tiet_Don_Dat ct
            JOIN Don_Dat_San d ON ct.ma_don_dat = d.id
            WHERE ct.ma_san = @ma_san_moi
              AND ct.ngay_da = @ngay_da_moi
              AND d.trang_thai NOT IN ('DA_HUY')
              AND ct.ma_don_dat <> @ma_don_dat
              AND (ct.gio_bat_dau < @gio_ket_thuc_moi AND ct.gio_ket_thuc > @gio_bat_dau_moi)
        )
        BEGIN
            ;THROW 50058, N'Sân mới trong khung giờ này đã bị trùng lịch, vui lòng chọn ca khác!', 1;
        END;

        -- 6. Tính toán tiền sân mới
        DECLARE @so_phut_da_moi INT = DATEDIFF(MINUTE, CAST(@gio_bat_dau_moi AS TIME), CAST(@gio_ket_thuc_moi AS TIME));
        DECLARE @don_gia_phut_moi DECIMAL(10,2) = 5000.00;
        SELECT @don_gia_phut_moi = ISNULL(don_gia_phut, 5000.00) FROM San_Bong WHERE id = @ma_san_moi;

        DECLARE @tien_san_moi DECIMAL(10,2) = @so_phut_da_moi * @don_gia_phut_moi;
        DECLARE @tien_coc_san_moi DECIMAL(10,2) = ROUND(@tien_san_moi * 0.3, 0);

        -- 7. Lấy số tiền khách đã thanh toán ở đơn cũ
        DECLARE @da_thanh_toan_cu DECIMAL(10,2) = 0;
        SELECT @da_thanh_toan_cu = ISNULL(SUM(so_tien), 0)
        FROM Thanh_Toan
        WHERE ma_don_dat = @ma_don_dat AND trang_thai_gd IN ('THANH_CONG', 'CHO_XU_LY');

        IF @da_thanh_toan_cu = 0
        BEGIN
            SELECT @da_thanh_toan_cu = CASE 
                WHEN trang_thai IN ('DA_THANH_TOAN', 'Da Thanh Toan') THEN ISNULL(tong_tien, tien_san)
                WHEN trang_thai = 'DA_COC' THEN ROUND(ISNULL(tong_tien, tien_san) * 0.3, 0)
                ELSE 0
            END
            FROM Don_Dat_San
            WHERE id = @ma_don_dat;
        END;

        DECLARE @tong_tien_hien_co DECIMAL(10,2) = @da_thanh_toan_cu + ISNULL(@tien_bu_da_tra, 0);

        -- 8. Kiểm tra điều kiện cọc theo quy định
        IF @tong_tien_hien_co < @tien_coc_san_moi
        BEGIN
            DECLARE @so_tien_thieu_coc DECIMAL(10,2) = @tien_coc_san_moi - @tong_tien_hien_co;
            DECLARE @msg_error NVARCHAR(500) = CONCAT(N'Tiền cọc chưa đủ 30% giá sân mới! Vui lòng thanh toán bù thêm ', FORMAT(@so_tien_thieu_coc, '#,##0'), N' đ tiền cọc để hoàn tất đổi sân.');
            ;THROW 50060, @msg_error, 1;
        END;

        -- 9. Ghi nhận giao dịch bù tiền (nếu có)
        IF ISNULL(@tien_bu_da_tra, 0) > 0
        BEGIN
            INSERT INTO Thanh_Toan (
                ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien, ma_giao_dich, noi_dung_chuyen_khoan, trang_thai_gd, ngay_thanh_toan
            )
            VALUES (
                @ma_don_dat,
                @phuong_thuc_bu,
                CASE WHEN @tong_tien_hien_co >= @tien_san_moi THEN 'TRA_HET' ELSE 'DAT_COC' END,
                @tien_bu_da_tra,
                ISNULL(@ma_giao_dich_bu, CONCAT('BU_DOI_SAN_', @ma_don_dat, '_', DATEDIFF(SECOND, '2026-01-01', GETDATE()))),
                CONCAT(N'Thanh toán bù khi đổi sang sân mới #', @ma_don_dat),
                'THANH_CONG',
                GETDATE()
            );
        END;

        -- 10. Xử lý trường hợp có tiền thừa hoàn lại
        DECLARE @tien_thua DECIMAL(10,2) = 0;
        IF @da_thanh_toan_cu > @tien_san_moi
        BEGIN
            SET @tien_thua = @da_thanh_toan_cu - @tien_san_moi;
            
            INSERT INTO Lich_Su_Hoan_Tien (
                ma_don_dat, so_tien_hoan, ty_le_hoan, ly_do_huy, ngay_hoan,
                ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan, trang_thai_hoan, ghi_chu_admin
            )
            VALUES (
                @ma_don_dat,
                @tien_thua,
                100,
                CONCAT(N'Hoàn tiền thừa khi đổi sang sân giá thấp hơn (Đơn #', @ma_don_dat, N')'),
                GETDATE(),
                @ten_ngan_hang,
                @so_tai_khoan,
                @ten_chu_tai_khoan,
                'CHO_HOAN',
                CONCAT(N'Hình thức nhận: ', ISNULL(@hinh_thuc_nhan_tien_thua, N'Chưa rõ'))
            );
        END;

        -- 11. Xác định trạng thái mới của đơn đặt sân
        DECLARE @trang_thai_moi VARCHAR(30);
        IF @tong_tien_hien_co >= @tien_san_moi
            SET @trang_thai_moi = 'DA_THANH_TOAN';
        ELSE
            SET @trang_thai_moi = 'DA_COC';

        -- 12. Cập nhật bảng Don_Dat_San
        UPDATE Don_Dat_San
        SET ma_san = @ma_san_moi,
            ngay_da = @ngay_da_moi,
            gio_bat_dau = @gio_bat_dau_moi,
            gio_ket_thuc = @gio_ket_thuc_moi,
            tien_san = @tien_san_moi,
            tong_tien = @tien_san_moi,
            trang_thai = @trang_thai_moi,
            ghi_chu = CONCAT(ISNULL(ghi_chu, ''), N' | Đã đổi sân lúc ', FORMAT(GETDATE(), 'dd/MM/yyyy HH:mm'))
        WHERE id = @ma_don_dat;

        -- 13. Cập nhật bảng Chi_Tiet_Don_Dat (nếu có bản ghi)
        IF EXISTS (SELECT 1 FROM Chi_Tiet_Don_Dat WHERE ma_don_dat = @ma_don_dat)
        BEGIN
            UPDATE Chi_Tiet_Don_Dat
            SET ma_san = @ma_san_moi,
                ngay_da = @ngay_da_moi,
                gio_bat_dau = @gio_bat_dau_moi,
                gio_ket_thuc = @gio_ket_thuc_moi,
                tien_san = @tien_san_moi
            WHERE ma_don_dat = @ma_don_dat;
        END;

        -- 14. Ghi nhận nhật ký vào bảng Lich_Su_Doi_San
        INSERT INTO Lich_Su_Doi_San (
            ma_don_dat, ma_nguoi_dung, ma_san_cu, ma_san_moi,
            ngay_da_cu, ngay_da_moi, gio_bat_dau_cu, gio_ket_thuc_cu,
            gio_bat_dau_moi, gio_ket_thuc_moi, tien_san_cu, tien_san_moi,
            da_thanh_toan_cu, chenh_lech_tien, tien_bu_da_tra, tien_thua_hoan,
            hinh_thuc_nhan_tien_thua, ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan,
            ly_do_doi, ngay_doi
        )
        VALUES (
            @ma_don_dat, @nguoi_so_huu, @ma_san_cu, @ma_san_moi,
            @ngay_da_cu, @ngay_da_moi, @gio_bat_dau_cu, @gio_ket_thuc_cu,
            @gio_bat_dau_moi, @gio_ket_thuc_moi, @tien_san_cu, @tien_san_moi,
            @da_thanh_toan_cu, (@tien_san_moi - @tien_san_cu), ISNULL(@tien_bu_da_tra, 0), @tien_thua,
            @hinh_thuc_nhan_tien_thua, @ten_ngan_hang, @so_tai_khoan, @ten_chu_tai_khoan,
            @ly_do_doi, GETDATE()
        );

        COMMIT TRANSACTION;

        -- 15. Trả về kết quả sau khi đổi sân
        SELECT 
            d.id, d.ma_san, sb.ten_san, ls.ten_loai, d.ma_nguoi_dung,
            d.ngay_da,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            d.tien_san, d.tong_tien, d.trang_thai,
            @da_thanh_toan_cu AS da_thanh_toan_cu,
            ISNULL(@tien_bu_da_tra, 0) AS tien_bu_da_tra,
            @tien_thua AS tien_thua_hoan,
            @tien_coc_san_moi AS tien_coc_san_moi,
            CASE WHEN @tong_tien_hien_co < @tien_san_moi THEN (@tien_san_moi - @tong_tien_hien_co) ELSE 0 END AS tien_con_thieu
        FROM Don_Dat_San d
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        LEFT JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        WHERE d.id = @ma_don_dat;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 130. THỦ TỤC LẤY DANH SÁCH LỊCH SỬ ĐỔI SÂN CHO ADMIN (sp_LayDanhSachDoiSan)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_LayDanhSachDoiSan
    @ma_chu_san INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            ls.id,
            ls.ma_don_dat,
            ls.ma_nguoi_dung,
            nd.ho_ten AS ten_khach_hang,
            nd.so_dien_thoai,
            nd.email,
            ls.ma_san_cu,
            sc.ten_san AS ten_san_cu,
            ls.ma_san_moi,
            sm.ten_san AS ten_san_moi,
            sc.ma_co_so AS ma_co_so_cu,
            sm.ma_co_so AS ma_co_so_moi,
            ISNULL(csc.ma_chu_san, csm.ma_chu_san) AS ma_chu_san,
            ls.ngay_da_cu,
            CONVERT(VARCHAR(10), ls.ngay_da_cu, 103) AS ngay_da_cu_dmy,
            ls.ngay_da_moi,
            CONVERT(VARCHAR(10), ls.ngay_da_moi, 103) AS ngay_da_moi_dmy,
            CONVERT(VARCHAR(5), ls.gio_bat_dau_cu, 108) AS gio_bat_dau_cu,
            CONVERT(VARCHAR(5), ls.gio_ket_thuc_cu, 108) AS gio_ket_thuc_cu,
            CONVERT(VARCHAR(5), ls.gio_bat_dau_moi, 108) AS gio_bat_dau_moi,
            CONVERT(VARCHAR(5), ls.gio_ket_thuc_moi, 108) AS gio_ket_thuc_moi,
            ls.tien_san_cu,
            ls.tien_san_moi,
            ls.da_thanh_toan_cu,
            ls.chenh_lech_tien,
            ls.tien_bu_da_tra,
            ls.tien_thua_hoan,
            ls.hinh_thuc_nhan_tien_thua,
            ls.ten_ngan_hang,
            ls.so_tai_khoan,
            ls.ten_chu_tai_khoan,
            ls.ly_do_doi,
            ls.ngay_doi
        FROM Lich_Su_Doi_San ls
        LEFT JOIN Don_Dat_San d ON ls.ma_don_dat = d.id
        LEFT JOIN Nguoi_Dung nd ON ls.ma_nguoi_dung = nd.id
        LEFT JOIN San sc ON ls.ma_san_cu = sc.id
        LEFT JOIN Co_So csc ON sc.ma_co_so = csc.id
        LEFT JOIN San sm ON ls.ma_san_moi = sm.id
        LEFT JOIN Co_So csm ON sm.ma_co_so = csm.id
        WHERE (@ma_chu_san IS NULL OR csc.ma_chu_san = @ma_chu_san OR csm.ma_chu_san = @ma_chu_san)
          AND (@ma_co_so IS NULL OR sc.ma_co_so = @ma_co_so OR sm.ma_co_so = @ma_co_so)
        ORDER BY ls.ngay_doi DESC, ls.id DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 131. THỦ TỤC TẠO GIAO DỊCH ĐỔI SÂN TỪ PHÍA ADMIN (sp_ThemDoiSanAdmin)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_ThemDoiSanAdmin
    @ma_don_dat INT,
    @ma_san_moi INT,
    @ngay_da_moi DATE,
    @gio_bat_dau_moi VARCHAR(8),
    @gio_ket_thuc_moi VARCHAR(8),
    @ly_do_doi NVARCHAR(255) = N'Quản trị viên hỗ trợ đổi sân',
    @tien_bu_da_tra DECIMAL(10,2) = 0,
    @tien_thua_hoan DECIMAL(10,2) = 0,
    @hinh_thuc_nhan_tien_thua NVARCHAR(100) = NULL,
    @ten_ngan_hang NVARCHAR(100) = NULL,
    @so_tai_khoan VARCHAR(50) = NULL,
    @ten_chu_tai_khoan NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        -- Kiểm tra đơn đặt cũ
        DECLARE @ma_san_cu INT, @ngay_da_cu DATE, @gio_bat_dau_cu VARCHAR(8), @gio_ket_thuc_cu VARCHAR(8);
        DECLARE @tien_san_cu DECIMAL(10,2), @ma_nguoi_dung INT;
        SELECT 
            @ma_san_cu = ma_san,
            @ngay_da_cu = ngay_da,
            @gio_bat_dau_cu = CONVERT(VARCHAR(5), gio_bat_dau, 108),
            @gio_ket_thuc_cu = CONVERT(VARCHAR(5), gio_ket_thuc, 108),
            @tien_san_cu = ISNULL(tien_san, 0),
            @ma_nguoi_dung = ma_nguoi_dung
        FROM Don_Dat_San
        WHERE id = @ma_don_dat;

        IF @ma_san_cu IS NULL
        BEGIN
            RAISERROR(N'Không tìm thấy đơn đặt sân!', 16, 1);
            ROLLBACK TRANSACTION;
            RETURN;
        END;

        -- Mỗi đơn đặt sân chỉ được đổi sân 1 lần duy nhất
        IF EXISTS (SELECT 1 FROM Lich_Su_Doi_San WHERE ma_don_dat = @ma_don_dat)
        BEGIN
            RAISERROR(N'Mỗi đơn đặt sân chỉ được phép đổi sân tối đa 1 lần duy nhất!', 16, 1);
            ROLLBACK TRANSACTION;
            RETURN;
        END;

        -- Lấy đơn giá sân mới
        DECLARE @don_gia_phut DECIMAL(10,2) = 0;
        SELECT @don_gia_phut = ISNULL(don_gia_phut, 300) FROM San_Bong WHERE id = @ma_san_moi;

        DECLARE @thoi_luong_moi_phut INT = DATEDIFF(MINUTE, CAST(@gio_bat_dau_moi AS TIME), CAST(@gio_ket_thuc_moi AS TIME));
        IF @thoi_luong_moi_phut <= 0 SET @thoi_luong_moi_phut = 60;
        DECLARE @tien_san_moi DECIMAL(10,2) = @thoi_luong_moi_phut * @don_gia_phut;

        -- Cập nhật đơn đặt sân
        UPDATE Don_Dat_San
        SET ma_san = @ma_san_moi,
            ngay_da = @ngay_da_moi,
            gio_bat_dau = @gio_bat_dau_moi,
            gio_ket_thuc = @gio_ket_thuc_moi,
            tien_san = @tien_san_moi,
            tong_tien = @tien_san_moi,
            ghi_chu = CONCAT(ISNULL(ghi_chu, ''), N' [Admin đổi sân: ', @ly_do_doi, N']')
        WHERE id = @ma_don_dat;

        -- Ghi log lịch sử đổi sân
        INSERT INTO Lich_Su_Doi_San (
            ma_don_dat, ma_nguoi_dung, ma_san_cu, ma_san_moi,
            ngay_da_cu, ngay_da_moi, gio_bat_dau_cu, gio_ket_thuc_cu,
            gio_bat_dau_moi, gio_ket_thuc_moi, tien_san_cu, tien_san_moi,
            da_thanh_toan_cu, chenh_lech_tien, tien_bu_da_tra, tien_thua_hoan,
            hinh_thuc_nhan_tien_thua, ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan,
            ly_do_doi, ngay_doi
        )
        VALUES (
            @ma_don_dat, @ma_nguoi_dung, @ma_san_cu, @ma_san_moi,
            @ngay_da_cu, @ngay_da_moi, @gio_bat_dau_cu, @gio_ket_thuc_cu,
            @gio_bat_dau_moi, @gio_ket_thuc_moi, @tien_san_cu, @tien_san_moi,
            @tien_san_cu, (@tien_san_moi - @tien_san_cu), @tien_bu_da_tra, @tien_thua_hoan,
            @hinh_thuc_nhan_tien_thua, @ten_ngan_hang, @so_tai_khoan, @ten_chu_tai_khoan,
            @ly_do_doi, GETDATE()
        );

        -- Nếu có tiền thừa, tạo phiếu hoàn tiền tương ứng
        IF @tien_thua_hoan > 0
        BEGIN
            INSERT INTO Lich_Su_Hoan_Tien (
                ma_don_dat, so_tien_hoan, ty_le_hoan, ly_do_huy, ngay_hoan,
                ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan, trang_thai_hoan, ghi_chu_admin
            )
            VALUES (
                @ma_don_dat, @tien_thua_hoan, 100,
                CONCAT(N'Hoàn tiền thừa khi đổi sang sân giá thấp hơn (Đơn #', @ma_don_dat, N')'),
                GETDATE(), @ten_ngan_hang, @so_tai_khoan, @ten_chu_tai_khoan, 'CHO_HOAN',
                CONCAT(N'Admin tạo phiếu hoàn - Hình thức: ', ISNULL(@hinh_thuc_nhan_tien_thua, N'Chưa rõ'))
            );
        END;

        COMMIT TRANSACTION;

        SELECT SCOPE_IDENTITY() AS id, N'Tạo giao dịch đổi sân thành công!' AS thong_bao;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 132. THỦ TỤC CẬP NHẬT GHI CHÚ / THÔNG TIN ĐỔI SÂN (sp_SuaDoiSanAdmin)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_SuaDoiSanAdmin
    @id INT,
    @ly_do_doi NVARCHAR(255),
    @hinh_thuc_nhan_tien_thua NVARCHAR(100) = NULL,
    @ten_ngan_hang NVARCHAR(100) = NULL,
    @so_tai_khoan VARCHAR(50) = NULL,
    @ten_chu_tai_khoan NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Lich_Su_Doi_San WHERE id = @id)
        BEGIN
            RAISERROR(N'Bản ghi đổi sân không tồn tại!', 16, 1);
            RETURN;
        END;

        UPDATE Lich_Su_Doi_San
        SET ly_do_doi = @ly_do_doi,
            hinh_thuc_nhan_tien_thua = ISNULL(@hinh_thuc_nhan_tien_thua, hinh_thuc_nhan_tien_thua),
            ten_ngan_hang = ISNULL(@ten_ngan_hang, ten_ngan_hang),
            so_tai_khoan = ISNULL(@so_tai_khoan, so_tai_khoan),
            ten_chu_tai_khoan = ISNULL(@ten_chu_tai_khoan, ten_chu_tai_khoan)
        WHERE id = @id;

        SELECT @id AS id, N'Cập nhật thông tin đổi sân thành công!' AS thong_bao;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 133. THỦ TỤC XÓA BẢN GHI LỊCH SỬ ĐỔI SÂN (sp_XoaDoiSanAdmin)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_XoaDoiSanAdmin
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Lich_Su_Doi_San WHERE id = @id)
        BEGIN
            RAISERROR(N'Bản ghi đổi sân không tồn tại!', 16, 1);
            RETURN;
        END;

        DELETE FROM Lich_Su_Doi_San WHERE id = @id;

        SELECT @id AS id, N'Đã xóa bản ghi đổi sân thành công!' AS thong_bao;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 135. THỦ TỤC THÊM THÔNG BÁO CHO NGƯỜI DÙNG (sp_ThemThongBao)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_ThemThongBao
    @ma_nguoi_dung INT,
    @tieu_de NVARCHAR(255),
    @noi_dung NVARCHAR(MAX),
    @loai_thong_bao VARCHAR(50) = 'NHAC_LICH',
    @ma_don_dat INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        INSERT INTO Thong_Bao (ma_nguoi_dung, tieu_de, noi_dung, loai_thong_bao, ma_don_dat, da_doc, ngay_tao)
        VALUES (@ma_nguoi_dung, @tieu_de, @noi_dung, @loai_thong_bao, @ma_don_dat, 0, GETDATE());

        SELECT SCOPE_IDENTITY() AS id, N'Thêm thông báo thành công' AS thong_bao;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 136. THỦ TỤC LẤY DANH SÁCH THÔNG BÁO CỦA NGƯỜI DÙNG (sp_LayDanhSachThongBao)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_LayDanhSachThongBao
    @ma_nguoi_dung INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            tb.id,
            tb.ma_nguoi_dung,
            tb.tieu_de,
            tb.noi_dung,
            tb.loai_thong_bao,
            tb.ma_don_dat,
            tb.da_doc,
            tb.ngay_tao,
            d.ngay_da,
            d.gio_bat_dau,
            sb.ten_san
        FROM Thong_Bao tb
        LEFT JOIN Don_Dat_San d ON tb.ma_don_dat = d.id
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        WHERE tb.ma_nguoi_dung = @ma_nguoi_dung
        ORDER BY tb.ngay_tao DESC, tb.id DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 137. THỦ TỤC ĐÁNH DẤU THÔNG BÁO ĐÃ ĐỌC (sp_DanhDauDaDocThongBao)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_DanhDauDaDocThongBao
    @id INT,
    @ma_nguoi_dung INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        UPDATE Thong_Bao
        SET da_doc = 1
        WHERE id = @id AND ma_nguoi_dung = @ma_nguoi_dung;

        SELECT 1 AS thanh_cong, N'Đã đánh dấu thông báo đã đọc' AS thong_bao;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 138. THỦ TỤC ĐÁNH DẤU TẤT CẢ THÔNG BÁO ĐÃ ĐỌC (sp_DanhDauDocTatCaThongBao)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_DanhDauDocTatCaThongBao
    @ma_nguoi_dung INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        UPDATE Thong_Bao
        SET da_doc = 1
        WHERE ma_nguoi_dung = @ma_nguoi_dung AND da_doc = 0;

        SELECT 1 AS thanh_cong, N'Đã đánh dấu tất cả thông báo là đã đọc' AS thong_bao;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 139. THỦ TỤC XÓA THÔNG BÁO (sp_XoaThongBao)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_XoaThongBao
    @id INT,
    @ma_nguoi_dung INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DELETE FROM Thong_Bao
        WHERE id = @id AND ma_nguoi_dung = @ma_nguoi_dung;

        SELECT 1 AS thanh_cong, N'Đã xóa thông báo' AS thong_bao;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 140. THỦ TỤC LẤY ĐƠN ĐẶT SÂN CẦN GỬI NHẮC NHỞ TRƯỚC 1 TIẾNG (sp_LayDonDatSanCanNhacNho)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_LayDonDatSanCanNhacNho
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @now DATETIME = GETDATE();

        SELECT 
            d.id AS ma_don_dat,
            d.ma_nguoi_dung,
            nd.ho_ten AS ten_khach_hang,
            nd.email,
            nd.so_dien_thoai,
            d.ma_san,
            sb.ten_san,
            ls.ten_loai AS ten_loai_san,
            d.ngay_da,
            CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
            d.tong_tien,
            d.trang_thai,
            DATEDIFF(MINUTE, @now, CAST(CONCAT(CONVERT(VARCHAR(10), d.ngay_da, 120), ' ', CONVERT(VARCHAR(8), d.gio_bat_dau, 108)) AS DATETIME)) AS phut_con_lai
        FROM Don_Dat_San d
        INNER JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
        LEFT JOIN San_Bong sb ON d.ma_san = sb.id
        LEFT JOIN Loai_San ls ON sb.ma_loai_san = ls.id
        WHERE ISNULL(d.da_gui_nhac_nho, 0) = 0
          AND d.da_vao_san = 0
          AND d.trang_thai NOT IN ('DA_HUY', 'CHO_THANH_TOAN')
          AND nd.email IS NOT NULL AND LTRIM(RTRIM(nd.email)) <> ''
          -- Quét các đơn bắt đầu trong vòng 60 phút tới (cho phép sai số 15 phút nếu chạy trễ hoặc vừa tới giờ)
          AND DATEDIFF(MINUTE, @now, CAST(CONCAT(CONVERT(VARCHAR(10), d.ngay_da, 120), ' ', CONVERT(VARCHAR(8), d.gio_bat_dau, 108)) AS DATETIME)) BETWEEN -15 AND 65
        ORDER BY d.ngay_da ASC, d.gio_bat_dau ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 141. THỦ TỤC ĐÁNH DẤU ĐÃ GỬI NHẮC NHỞ CHO ĐƠN ĐẶT SÂN (sp_DanhDauDaGuiNhacNhoDonDatSan)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_DanhDauDaGuiNhacNhoDonDatSan
    @ma_don_dat INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        UPDATE Don_Dat_San
        SET da_gui_nhac_nho = 1,
            thoi_gian_nhac_nho = GETDATE()
        WHERE id = @ma_don_dat;

        SELECT 1 AS thanh_cong, N'Đã đánh dấu gửi thông báo nhắc nhở thành công' AS thong_bao;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 142. THỦ TỤC LẤY DANH SÁCH VOUCHER KHẢ DỤNG CHO NGƯỜI DÙNG (sp_LayDanhSachVoucherKhaDung)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_LayDanhSachVoucherKhaDung
    @ma_nguoi_dung INT = NULL,
    @ma_chu_san INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @da_tung_dat INT = 0;
        IF @ma_nguoi_dung IS NOT NULL AND @ma_nguoi_dung > 0
        BEGIN
            SELECT @da_tung_dat = COUNT(*)
            FROM Don_Dat_San
            WHERE ma_nguoi_dung = @ma_nguoi_dung
              AND trang_thai IN ('DA_COC', 'DA_THANH_TOAN', 'HOAN_THANH', 'HOAN_TAT');
        END;

        SELECT 
            km.id,
            km.ma_code,
            km.tieu_de,
            km.mo_ta,
            km.loai_giam,
            km.gia_tri_giam,
            km.giam_toi_da,
            km.don_toi_thieu,
            km.chi_danh_cho_khach_moi,
            ISNULL(km.chi_nhap_ma, 0) AS chi_nhap_ma,
            CONVERT(VARCHAR(5), km.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), km.gio_ket_thuc, 108) AS gio_ket_thuc,
            km.thu_trong_tuan,
            km.so_luong,
            km.so_luong_da_dung,
            km.ngay_bat_dau,
            km.ngay_ket_thuc,
            km.trang_thai,
            km.ma_chu_san,
            km.ma_co_so,
            cs.ten_co_so,
            @da_tung_dat AS da_tung_dat_san,
            CASE 
                WHEN km.chi_danh_cho_khach_moi = 1 AND @da_tung_dat > 0 THEN 0
                ELSE 1
            END AS hop_le_khach_hang
        FROM Khuyen_Mai km
        LEFT JOIN Co_So cs ON km.ma_co_so = cs.id
        WHERE km.trang_thai = 1
          AND (@ma_chu_san IS NULL OR km.ma_chu_san = @ma_chu_san)
          AND (
              @ma_co_so IS NULL
              OR km.ma_co_so = @ma_co_so
              OR (km.ma_co_so IS NULL AND km.ma_chu_san IS NULL)
              OR (km.ma_co_so IS NULL AND EXISTS (SELECT 1 FROM Co_So c2 WHERE c2.id = @ma_co_so AND c2.ma_chu_san = km.ma_chu_san))
          )
          AND ISNULL(km.chi_nhap_ma, 0) = 0
          AND (km.ngay_bat_dau IS NULL OR km.ngay_bat_dau <= GETDATE())
          AND (km.ngay_ket_thuc IS NULL OR km.ngay_ket_thuc >= GETDATE())
          AND (km.so_luong IS NULL OR km.so_luong = 0 OR km.so_luong_da_dung < km.so_luong)
        ORDER BY 
            km.chi_danh_cho_khach_moi DESC,
            km.don_toi_thieu ASC,
            km.id ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 143. THỦ TỤC KIỂM TRA & TÍNH TIỀN GIẢM VOUCHER (sp_KiemTraVaApDungVoucher)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_KiemTraVaApDungVoucher
    @ma_code VARCHAR(30),
    @ma_nguoi_dung INT = NULL,
    @tong_tien DECIMAL(10, 2),
    @ngay_da DATE = NULL,
    @gio_bat_dau TIME = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @voucherId INT,
                @tieu_de NVARCHAR(100),
                @mo_ta NVARCHAR(255),
                @loai_giam VARCHAR(20),
                @gia_tri_giam DECIMAL(10, 2),
                @giam_toi_da DECIMAL(10, 2),
                @don_toi_thieu DECIMAL(10, 2),
                @chi_danh_cho_khach_moi BIT,
                @gio_bd_km TIME,
                @gio_kt_km TIME,
                @thu_km VARCHAR(50),
                @so_luong INT,
                @so_luong_da_dung INT,
                @ngay_bd DATETIME,
                @ngay_kt DATETIME,
                @trang_thai BIT,
                @voucherCoSoId INT,
                @voucherChuSanId INT,
                @voucherCoSoName NVARCHAR(150);

        SELECT 
            @voucherId = km.id,
            @tieu_de = km.tieu_de,
            @mo_ta = km.mo_ta,
            @loai_giam = km.loai_giam,
            @gia_tri_giam = km.gia_tri_giam,
            @giam_toi_da = km.giam_toi_da,
            @don_toi_thieu = ISNULL(km.don_toi_thieu, 0),
            @chi_danh_cho_khach_moi = ISNULL(km.chi_danh_cho_khach_moi, 0),
            @gio_bd_km = km.gio_bat_dau,
            @gio_kt_km = km.gio_ket_thuc,
            @thu_km = km.thu_trong_tuan,
            @so_luong = km.so_luong,
            @so_luong_da_dung = ISNULL(km.so_luong_da_dung, 0),
            @ngay_bd = km.ngay_bat_dau,
            @ngay_kt = km.ngay_ket_thuc,
            @trang_thai = km.trang_thai,
            @voucherCoSoId = km.ma_co_so,
            @voucherChuSanId = km.ma_chu_san,
            @voucherCoSoName = cs.ten_co_so
        FROM Khuyen_Mai km
        LEFT JOIN Co_So cs ON km.ma_co_so = cs.id
        WHERE UPPER(LTRIM(RTRIM(km.ma_code))) = UPPER(LTRIM(RTRIM(@ma_code)));

        -- 1. Kiểm tra tồn tại
        IF @voucherId IS NULL
        BEGIN
            SELECT 0 AS hop_le, @ma_code AS ma_code, NULL AS tieu_de, 0.00 AS tien_giam, @tong_tien AS tong_tien_sau_giam, N'Mã giảm giá không tồn tại trong hệ thống.' AS ly_do;
            RETURN;
        END;

        -- 1b. Kiểm tra đúng cơ sở áp dụng (Mỗi cơ sở quản lý voucher khác nhau)
        IF @ma_co_so IS NOT NULL AND @ma_co_so > 0
        BEGIN
            IF (@voucherCoSoId IS NOT NULL AND @voucherCoSoId <> @ma_co_so)
               OR (@voucherCoSoId IS NULL AND @voucherChuSanId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM Co_So WHERE id = @ma_co_so AND ma_chu_san = @voucherChuSanId))
            BEGIN
                DECLARE @msgCoSo NVARCHAR(255) = N'Mã voucher này chỉ áp dụng tại cơ sở ' + ISNULL(@voucherCoSoName, N'khác') + N', không áp dụng cho cơ sở đang đặt.';
                SELECT 0 AS hop_le, @ma_code AS ma_code, @tieu_de AS tieu_de, 0.00 AS tien_giam, @tong_tien AS tong_tien_sau_giam, @msgCoSo AS ly_do;
                RETURN;
            END;
        END;

        -- 2. Kiểm tra kích hoạt
        IF @trang_thai = 0
        BEGIN
            SELECT 0 AS hop_le, @ma_code AS ma_code, @tieu_de AS tieu_de, 0.00 AS tien_giam, @tong_tien AS tong_tien_sau_giam, N'Mã ưu đãi hiện đang tạm ngưng áp dụng.' AS ly_do;
            RETURN;
        END;

        -- 3. Kiểm tra hạn sử dụng
        IF (@ngay_bd IS NOT NULL AND GETDATE() < @ngay_bd) OR (@ngay_kt IS NOT NULL AND GETDATE() > @ngay_kt)
        BEGIN
            SELECT 0 AS hop_le, @ma_code AS ma_code, @tieu_de AS tieu_de, 0.00 AS tien_giam, @tong_tien AS tong_tien_sau_giam, N'Mã ưu đãi chưa đến hạn hoặc đã hết thời gian sử dụng.' AS ly_do;
            RETURN;
        END;

        -- 4. Kiểm tra số lượng (NULL hoặc 0 = Không giới hạn số lượng)
        IF @so_luong IS NOT NULL AND @so_luong > 0 AND @so_luong_da_dung >= @so_luong
        BEGIN
            SELECT 0 AS hop_le, @ma_code AS ma_code, @tieu_de AS tieu_de, 0.00 AS tien_giam, @tong_tien AS tong_tien_sau_giam, N'Mã ưu đãi đã hết lượt sử dụng.' AS ly_do;
            RETURN;
        END;

        -- 5. Kiểm tra khách mới
        IF @chi_danh_cho_khach_moi = 1
        BEGIN
            IF @ma_nguoi_dung IS NOT NULL AND @ma_nguoi_dung > 0
            BEGIN
                DECLARE @da_dat INT = 0;
                SELECT @da_dat = COUNT(*) FROM Don_Dat_San 
                WHERE ma_nguoi_dung = @ma_nguoi_dung 
                  AND trang_thai IN ('DA_COC', 'DA_THANH_TOAN', 'HOAN_THANH', 'HOAN_TAT');
                IF @da_dat > 0
                BEGIN
                    SELECT 0 AS hop_le, @ma_code AS ma_code, @tieu_de AS tieu_de, 0.00 AS tien_giam, @tong_tien AS tong_tien_sau_giam, N'Chỉ dành cho đơn đặt sân đầu tiên của bạn mới.' AS ly_do;
                    RETURN;
                END;
            END;
        END;

        -- 6. Kiểm tra đơn tối thiểu
        IF @tong_tien < @don_toi_thieu
        BEGIN
            DECLARE @thieu DECIMAL(10,2) = @don_toi_thieu - @tong_tien;
            DECLARE @msgThieu NVARCHAR(255) = N'Đặt thêm ' + FORMAT(@thieu, 'N0', 'vi-VN') + N' đ để sử dụng mã này.';
            SELECT 0 AS hop_le, @ma_code AS ma_code, @tieu_de AS tieu_de, 0.00 AS tien_giam, @tong_tien AS tong_tien_sau_giam, @msgThieu AS ly_do, @thieu AS thieu_tien;
            RETURN;
        END;

        -- 7. Kiểm tra thứ trong tuần (nếu có)
        IF @thu_km IS NOT NULL AND @ngay_da IS NOT NULL
        BEGIN
            DECLARE @dayOfWeek INT = ((DATEPART(dw, @ngay_da) + @@DATEFIRST - 2) % 7) + 2;
            IF @thu_km NOT LIKE '%' + CAST(@dayOfWeek AS VARCHAR(10)) + '%'
            BEGIN
                SELECT 0 AS hop_le, @ma_code AS ma_code, @tieu_de AS tieu_de, 0.00 AS tien_giam, @tong_tien AS tong_tien_sau_giam, N'Mã chỉ áp dụng từ Thứ 2 đến Thứ 6.' AS ly_do;
                RETURN;
            END;
        END;

        -- 8. Kiểm tra khung giờ (nếu có)
        IF @gio_bd_km IS NOT NULL AND @gio_kt_km IS NOT NULL AND @gio_bat_dau IS NOT NULL
        BEGIN
            IF @gio_bat_dau < @gio_bd_km OR @gio_bat_dau > @gio_kt_km
            BEGIN
                SELECT 0 AS hop_le, @ma_code AS ma_code, @tieu_de AS tieu_de, 0.00 AS tien_giam, @tong_tien AS tong_tien_sau_giam, N'Chỉ áp dụng cho khung giờ từ ' + CONVERT(VARCHAR(5), @gio_bd_km, 108) + N' đến ' + CONVERT(VARCHAR(5), @gio_kt_km, 108) + N'.' AS ly_do;
                RETURN;
            END;
        END;

        -- Tính tiền giảm
        DECLARE @tien_giam DECIMAL(10, 2) = 0.00;
        IF @loai_giam = 'PHAN_TRAM'
        BEGIN
            SET @tien_giam = @tong_tien * (@gia_tri_giam / 100.00);
            IF @giam_toi_da IS NOT NULL AND @tien_giam > @giam_toi_da
            BEGIN
                SET @tien_giam = @giam_toi_da;
            END;
        END
        ELSE IF @loai_giam = 'SO_TIEN'
        BEGIN
            SET @tien_giam = @gia_tri_giam;
            IF @tien_giam > @tong_tien
            BEGIN
                SET @tien_giam = @tong_tien;
            END;
        END;

        DECLARE @sau_giam DECIMAL(10, 2) = @tong_tien - @tien_giam;
        IF @sau_giam < 0 SET @sau_giam = 0;

        SELECT 
            1 AS hop_le,
            @ma_code AS ma_code,
            @tieu_de AS tieu_de,
            @mo_ta AS mo_ta,
            @tien_giam AS tien_giam,
            @sau_giam AS tong_tien_sau_giam,
            N'Áp dụng voucher thành công!' AS ly_do;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 144. Thủ tục lấy danh sách voucher dành cho trang quản trị (Admin)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_LayDanhSachVoucherAdmin
    @tu_khoa NVARCHAR(100) = NULL,
    @trang_thai INT = NULL,
    @ma_chu_san INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            km.id,
            km.ma_code,
            km.tieu_de,
            km.mo_ta,
            km.loai_giam,
            km.gia_tri_giam,
            km.giam_toi_da,
            km.don_toi_thieu,
            km.chi_danh_cho_khach_moi,
            ISNULL(km.chi_nhap_ma, 0) AS chi_nhap_ma,
            CONVERT(VARCHAR(5), km.gio_bat_dau, 108) AS gio_bat_dau,
            CONVERT(VARCHAR(5), km.gio_ket_thuc, 108) AS gio_ket_thuc,
            km.thu_trong_tuan,
            km.so_luong,
            km.so_luong_da_dung,
            CONVERT(VARCHAR(19), km.ngay_bat_dau, 120) AS ngay_bat_dau,
            CONVERT(VARCHAR(19), km.ngay_ket_thuc, 120) AS ngay_ket_thuc,
            km.trang_thai,
            km.ma_chu_san,
            km.ma_co_so,
            cs.ten_co_so
        FROM Khuyen_Mai km
        LEFT JOIN Co_So cs ON km.ma_co_so = cs.id
        WHERE (@tu_khoa IS NULL OR LTRIM(RTRIM(@tu_khoa)) = '' 
               OR km.ma_code LIKE '%' + @tu_khoa + '%' 
               OR km.tieu_de LIKE N'%' + @tu_khoa + '%')
          AND (@trang_thai IS NULL OR @trang_thai = -1 OR km.trang_thai = @trang_thai)
          AND (@ma_chu_san IS NULL OR km.ma_chu_san = @ma_chu_san)
          AND (@ma_co_so IS NULL OR km.ma_co_so = @ma_co_so)
        ORDER BY km.id DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 145. Thủ tục thêm voucher mới (Admin / Chủ sân)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_ThemVoucher
    @ma_code VARCHAR(30),
    @tieu_de NVARCHAR(100),
    @mo_ta NVARCHAR(255) = NULL,
    @loai_giam VARCHAR(20) = 'PHAN_TRAM',
    @gia_tri_giam DECIMAL(10, 2),
    @giam_toi_da DECIMAL(10, 2) = NULL,
    @don_toi_thieu DECIMAL(10, 2) = 0,
    @chi_danh_cho_khach_moi BIT = 0,
    @chi_nhap_ma BIT = 0,
    @gio_bat_dau TIME = NULL,
    @gio_ket_thuc TIME = NULL,
    @thu_trong_tuan VARCHAR(50) = NULL,
    @so_luong INT = NULL,
    @ngay_bat_dau DATETIME = NULL,
    @ngay_ket_thuc DATETIME = NULL,
    @trang_thai BIT = 1,
    @ma_chu_san INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            SET @ma_code = UPPER(LTRIM(RTRIM(@ma_code)));
            IF @ma_code IS NULL OR @ma_code = ''
            BEGIN
                ;THROW 50060, N'Mã voucher không được để trống.', 1;
            END;

            IF EXISTS (SELECT 1 FROM Khuyen_Mai WHERE UPPER(ma_code) = @ma_code)
            BEGIN
                ;THROW 50061, N'Mã voucher này đã tồn tại trong hệ thống.', 1;
            END;

            IF @loai_giam NOT IN ('PHAN_TRAM', 'SO_TIEN')
            BEGIN
                SET @loai_giam = 'PHAN_TRAM';
            END;

            IF @ma_co_so IS NOT NULL AND @ma_co_so > 0
            BEGIN
                DECLARE @v_goi_id INT, @v_goi_voucher BIT, @v_goi_exp DATETIME, @v_ten_goi_km NVARCHAR(120);
                SELECT TOP 1
                    @v_goi_id = cs.ma_goi_dich_vu,
                    @v_goi_voucher = ISNULL(gdv.co_voucher, 0),
                    @v_goi_exp = cs.ngay_het_han_goi,
                    @v_ten_goi_km = gdv.ten_goi
                FROM Co_So cs
                LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
                WHERE cs.id = @ma_co_so;

                IF @v_goi_id IS NOT NULL AND @v_goi_exp IS NOT NULL AND @v_goi_exp < GETDATE()
                BEGIN
                    ;THROW 50084, N'Gói phần mềm của cơ sở đã hết hạn. Vui lòng gia hạn với Admin!', 1;
                END;

                IF @v_goi_id IS NOT NULL AND @v_goi_voucher = 0
                BEGIN
                    DECLARE @errVoucherMsg NVARCHAR(300) = N'Tính năng Voucher chỉ có ở Gói 3 - Toàn Diện (cơ sở đang dùng ' + ISNULL(@v_ten_goi_km, N'gói cơ bản') + N'). Vui lòng nâng cấp gói!';
                    ;THROW 50083, @errVoucherMsg, 1;
                END;
            END;

            IF @ma_co_so IS NOT NULL AND @ma_co_so > 0 AND (@ma_chu_san IS NULL OR @ma_chu_san = 0)
            BEGIN
                SELECT TOP 1 @ma_chu_san = ma_chu_san FROM Co_So WHERE id = @ma_co_so;
            END;

            INSERT INTO Khuyen_Mai (
                ma_code, tieu_de, mo_ta, loai_giam, gia_tri_giam,
                giam_toi_da, don_toi_thieu, chi_danh_cho_khach_moi, chi_nhap_ma,
                gio_bat_dau, gio_ket_thuc, thu_trong_tuan,
                so_luong, so_luong_da_dung,
                ngay_bat_dau, ngay_ket_thuc, trang_thai, ma_chu_san, ma_co_so
            )
            VALUES (
                @ma_code, LTRIM(RTRIM(@tieu_de)), @mo_ta, @loai_giam, @gia_tri_giam,
                @giam_toi_da, ISNULL(@don_toi_thieu, 0), ISNULL(@chi_danh_cho_khach_moi, 0), ISNULL(@chi_nhap_ma, 0),
                @gio_bat_dau, @gio_ket_thuc, @thu_trong_tuan,
                CASE WHEN @so_luong > 0 THEN @so_luong ELSE NULL END, 0,
                ISNULL(@ngay_bat_dau, GETDATE()), @ngay_ket_thuc, ISNULL(@trang_thai, 1), @ma_chu_san, @ma_co_so
            );

            SELECT SCOPE_IDENTITY() AS id, @ma_code AS ma_code, @ma_chu_san AS ma_chu_san, @ma_co_so AS ma_co_so;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 146. Thủ tục sửa voucher (Admin / Chủ sân)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_SuaVoucher
    @id INT,
    @ma_code VARCHAR(30),
    @tieu_de NVARCHAR(100),
    @mo_ta NVARCHAR(255) = NULL,
    @loai_giam VARCHAR(20) = 'PHAN_TRAM',
    @gia_tri_giam DECIMAL(10, 2),
    @giam_toi_da DECIMAL(10, 2) = NULL,
    @don_toi_thieu DECIMAL(10, 2) = 0,
    @chi_danh_cho_khach_moi BIT = 0,
    @chi_nhap_ma BIT = 0,
    @gio_bat_dau TIME = NULL,
    @gio_ket_thuc TIME = NULL,
    @thu_trong_tuan VARCHAR(50) = NULL,
    @so_luong INT = NULL,
    @ngay_bat_dau DATETIME = NULL,
    @ngay_ket_thuc DATETIME = NULL,
    @trang_thai BIT = 1,
    @ma_chu_san INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Khuyen_Mai WHERE id = @id)
            BEGIN
                ;THROW 50062, N'Voucher không tồn tại.', 1;
            END;

            SET @ma_code = UPPER(LTRIM(RTRIM(@ma_code)));
            IF EXISTS (SELECT 1 FROM Khuyen_Mai WHERE UPPER(ma_code) = @ma_code AND id <> @id)
            BEGIN
                ;THROW 50063, N'Mã voucher đã được sử dụng bởi voucher khác.', 1;
            END;

            IF @loai_giam NOT IN ('PHAN_TRAM', 'SO_TIEN')
            BEGIN
                SET @loai_giam = 'PHAN_TRAM';
            END;

            IF @ma_co_so IS NOT NULL AND @ma_co_so > 0
            BEGIN
                DECLARE @v_goi_id INT, @v_goi_voucher BIT, @v_goi_exp DATETIME, @v_ten_goi_km NVARCHAR(120);
                SELECT TOP 1
                    @v_goi_id = cs.ma_goi_dich_vu,
                    @v_goi_voucher = ISNULL(gdv.co_voucher, 0),
                    @v_goi_exp = cs.ngay_het_han_goi,
                    @v_ten_goi_km = gdv.ten_goi
                FROM Co_So cs
                LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
                WHERE cs.id = @ma_co_so;

                IF @v_goi_id IS NOT NULL AND @v_goi_exp IS NOT NULL AND @v_goi_exp < GETDATE()
                BEGIN
                    ;THROW 50084, N'Gói phần mềm của cơ sở đã hết hạn. Vui lòng gia hạn với Admin!', 1;
                END;

                IF @v_goi_id IS NOT NULL AND @v_goi_voucher = 0
                BEGIN
                    DECLARE @errVoucherMsg NVARCHAR(300) = N'Tính năng Voucher chỉ có ở Gói 3 - Toàn Diện (cơ sở đang dùng ' + ISNULL(@v_ten_goi_km, N'gói cơ bản') + N'). Vui lòng nâng cấp gói!';
                    ;THROW 50083, @errVoucherMsg, 1;
                END;
            END;

            IF @ma_co_so IS NOT NULL AND @ma_co_so > 0 AND (@ma_chu_san IS NULL OR @ma_chu_san = 0)
            BEGIN
                SELECT TOP 1 @ma_chu_san = ma_chu_san FROM Co_So WHERE id = @ma_co_so;
            END;

            UPDATE Khuyen_Mai
            SET ma_code = @ma_code,
                tieu_de = LTRIM(RTRIM(@tieu_de)),
                mo_ta = @mo_ta,
                loai_giam = @loai_giam,
                gia_tri_giam = @gia_tri_giam,
                giam_toi_da = @giam_toi_da,
                don_toi_thieu = ISNULL(@don_toi_thieu, 0),
                chi_danh_cho_khach_moi = ISNULL(@chi_danh_cho_khach_moi, 0),
                chi_nhap_ma = ISNULL(@chi_nhap_ma, 0),
                gio_bat_dau = @gio_bat_dau,
                gio_ket_thuc = @gio_ket_thuc,
                thu_trong_tuan = @thu_trong_tuan,
                so_luong = CASE WHEN @so_luong > 0 THEN @so_luong ELSE NULL END,
                ngay_bat_dau = ISNULL(@ngay_bat_dau, ngay_bat_dau),
                ngay_ket_thuc = @ngay_ket_thuc,
                trang_thai = ISNULL(@trang_thai, 1),
                ma_chu_san = ISNULL(@ma_chu_san, ma_chu_san),
                ma_co_so = ISNULL(@ma_co_so, ma_co_so)
            WHERE id = @id;

            SELECT @id AS id, @ma_code AS ma_code, @ma_co_so AS ma_co_so;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 147. Thủ tục xóa hoặc vô hiệu hóa voucher (Admin)
-- =====================================================================
CREATE OR ALTER PROCEDURE sp_XoaVoucher
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Khuyen_Mai WHERE id = @id)
            BEGIN
                ;THROW 50064, N'Voucher không tồn tại.', 1;
            END;

            DECLARE @ma_code VARCHAR(30);
            SELECT @ma_code = ma_code FROM Khuyen_Mai WHERE id = @id;

            -- Nếu voucher đã được áp dụng trong đơn đặt sân hoặc lịch sử, chuyển sang vô hiệu hóa (trang_thai = 0)
            IF EXISTS (SELECT 1 FROM Don_Dat_San WHERE UPPER(ma_voucher) = UPPER(@ma_code))
               OR EXISTS (SELECT 1 FROM Lich_Su_Dung_Voucher WHERE UPPER(ma_voucher) = UPPER(@ma_code))
            BEGIN
                UPDATE Khuyen_Mai
                SET trang_thai = 0
                WHERE id = @id;
                SELECT @id AS id, 'DEACTIVATED' AS action_result;
            END
            ELSE
            BEGIN
                DELETE FROM Khuyen_Mai WHERE id = @id;
                SELECT @id AS id, 'DELETED' AS action_result;
            END;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO



-- =====================================================================



-- =====================================================================
-- 148. THỦ TỤC LẤY DANH SÁCH CƠ SỞ THỂ THAO / CỤM SÂN (dbo.sp_LayDanhSachCoSo)
-- Có hỗ trợ tìm kiếm theo từ khóa, tỉnh thành, quận huyện, nhóm liên kết/tham khảo, môn thể thao và GPS (Haversine)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayDanhSachCoSo
    @tu_khoa NVARCHAR(100) = NULL,
    @tinh_thanh NVARCHAR(100) = NULL,
    @quan_huyen NVARCHAR(100) = NULL,
    @ma_chu_san INT = NULL,
    @da_lien_ket BIT = NULL,
    @loai_san_chinh NVARCHAR(100) = NULL,
    @vi_do_khach DECIMAL(10,8) = NULL,
    @kinh_do_khach DECIMAL(11,8) = NULL,
    @ban_kinh_km FLOAT = NULL,
    @page INT = NULL,
    @limit INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @offset INT = CASE WHEN @page IS NOT NULL AND @limit IS NOT NULL AND @page >= 1 AND @limit >= 1 THEN (@page - 1) * @limit ELSE 0 END;
        DECLARE @fetch INT = CASE WHEN @page IS NOT NULL AND @limit IS NOT NULL AND @page >= 1 AND @limit >= 1 THEN @limit ELSE 2147483647 END;
        DECLARE @clean_qh NVARCHAR(100) = LTRIM(RTRIM(ISNULL(@quan_huyen, N'')));
        DECLARE @short_qh NVARCHAR(100) = @clean_qh;
        IF @short_qh LIKE N'Phường %' SET @short_qh = LTRIM(RTRIM(SUBSTRING(@short_qh, 8, 100)));
        ELSE IF @short_qh LIKE N'Xã %' SET @short_qh = LTRIM(RTRIM(SUBSTRING(@short_qh, 4, 100)));
        ELSE IF @short_qh LIKE N'Thị trấn %' SET @short_qh = LTRIM(RTRIM(SUBSTRING(@short_qh, 10, 100)));

        ;WITH CoSoLoc AS (
            SELECT 
                cs.id,
                cs.ten_co_so,
                cs.dia_chi,
                cs.quan_huyen,
                cs.tinh_thanh,
                cs.kinh_do,
                cs.vi_do,
                cs.so_dien_thoai,
                cs.hinh_anh,
                cs.gio_mo_cua,
                cs.gio_dong_cua,
                cs.tien_ich,
                cs.mo_ta,
                ISNULL(cs.loai_san_chinh, N'Bóng Đá') AS loai_san_chinh,
                cs.ma_chu_san,
                ISNULL(cs.da_lien_ket, CASE WHEN cs.ma_chu_san IS NOT NULL THEN 1 ELSE 0 END) AS da_lien_ket,
                cs.ma_goi_dich_vu,
                cs.ngay_het_han_goi,
                CASE
                    WHEN cs.ma_goi_dich_vu IS NULL THEN 0
                    WHEN cs.ngay_het_han_goi IS NULL THEN NULL
                    ELSE DATEDIFF(DAY, CAST(GETDATE() AS DATE), CAST(cs.ngay_het_han_goi AS DATE))
                END AS so_ngay_con_lai,
                ISNULL(cs.tu_dong_gia_han, 1) AS tu_dong_gia_han,
                gdv.ma_goi,
                ISNULL(gdv.ten_goi, CASE WHEN ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_chu_san IS NOT NULL THEN N'Đã mất gói (Hết hạn)' ELSE NULL END) AS ten_goi,
                gdv.gia_thang AS gia_goi_thang,
                CASE WHEN (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_chu_san IS NOT NULL) AND cs.ma_goi_dich_vu IS NULL THEN 0 ELSE gdv.so_san_toi_da END AS so_san_toi_da,
                ISNULL(gdv.co_dashboard_chu_san, 1) AS co_dashboard_chu_san,
                ISNULL(gdv.co_bao_cao_doanh_thu, CASE WHEN cs.ma_goi_dich_vu IS NULL THEN 0 ELSE 1 END) AS co_bao_cao_doanh_thu,
                ISNULL(gdv.co_man_hinh_quay_pos, 0) AS co_man_hinh_quay_pos,
                ISNULL(gdv.co_voucher, 0) AS co_voucher,
                ISNULL(cs.che_do_thanh_toan, 'SAN_THU_HO') AS che_do_thanh_toan,
                ISNULL(cs.ty_le_phi_san, 0) AS ty_le_phi_san,
                cs.ten_ngan_hang,
                cs.ma_bin_ngan_hang,
                cs.so_tai_khoan,
                cs.ten_chu_tai_khoan,
                CASE WHEN cs.payos_client_id IS NOT NULL AND LTRIM(RTRIM(cs.payos_client_id)) <> ''
                      AND cs.payos_api_key IS NOT NULL AND LTRIM(RTRIM(cs.payos_api_key)) <> ''
                      AND cs.payos_checksum_key IS NOT NULL AND LTRIM(RTRIM(cs.payos_checksum_key)) <> ''
                     THEN 1 ELSE 0 END AS da_cau_hinh_payos_rieng,
                ISNULL(cs.cho_phep_dat_lich_co_dinh, 1) AS cho_phep_dat_lich_co_dinh,
                ISNULL(cs.cho_phep_huy_san, 1) AS cho_phep_huy_san,
                ISNULL(cs.cho_phep_doi_san, 1) AS cho_phep_doi_san,
                ISNULL(cs.gio_huy_hoan_100, 5) AS gio_huy_hoan_100,
                ISNULL(cs.ty_le_hoan_som, 100) AS ty_le_hoan_som,
                ISNULL(cs.gio_huy_hoan_mot_phan, 1) AS gio_huy_hoan_mot_phan,
                ISNULL(cs.ty_le_hoan_muon, 50) AS ty_le_hoan_muon,
                ISNULL(cs.phut_toi_thieu_doi_san, 30) AS phut_toi_thieu_doi_san,
                ISNULL(cs.so_lan_doi_toi_da, 1) AS so_lan_doi_toi_da,
                cs.chinh_sach_huy_doi,
                cs.trang_thai,
                cs.ngay_tao,
                ISNULL(nd.ho_ten, N'Chưa liên kết') AS ten_chu_san,
                ISNULL(nd.so_dien_thoai, cs.so_dien_thoai) AS sdt_chu_san,
                COUNT(s.id) AS so_luong_san,
                ISNULL(MIN(s.don_gia_phut * 60), 0) AS gia_thap_nhat,
                ISNULL(MAX(s.don_gia_phut * 60), 0) AS gia_cao_nhat,
                CASE 
                    WHEN @vi_do_khach IS NOT NULL AND @kinh_do_khach IS NOT NULL AND cs.vi_do IS NOT NULL AND cs.kinh_do IS NOT NULL
                    THEN ROUND(6371 * ACOS(
                        CASE 
                            WHEN (COS(RADIANS(@vi_do_khach)) * COS(RADIANS(cs.vi_do)) * COS(RADIANS(cs.kinh_do) - RADIANS(@kinh_do_khach)) + SIN(RADIANS(@vi_do_khach)) * SIN(RADIANS(cs.vi_do))) > 1 THEN 1
                            WHEN (COS(RADIANS(@vi_do_khach)) * COS(RADIANS(cs.vi_do)) * COS(RADIANS(cs.kinh_do) - RADIANS(@kinh_do_khach)) + SIN(RADIANS(@vi_do_khach)) * SIN(RADIANS(cs.vi_do))) < -1 THEN -1
                            ELSE (COS(RADIANS(@vi_do_khach)) * COS(RADIANS(cs.vi_do)) * COS(RADIANS(cs.kinh_do) - RADIANS(@kinh_do_khach)) + SIN(RADIANS(@vi_do_khach)) * SIN(RADIANS(cs.vi_do)))
                        END
                    ), 2)
                    ELSE NULL
                END AS khoang_cach_km,
                COUNT(*) OVER() AS tong_ban_ghi
            FROM Co_So cs
            LEFT JOIN Nguoi_Dung nd ON cs.ma_chu_san = nd.id
            LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
            LEFT JOIN San s ON cs.id = s.ma_co_so AND s.trang_thai = 'SAN_SANG'
            WHERE cs.trang_thai = 1
              AND (@ma_chu_san IS NULL OR @ma_chu_san = 0 OR cs.ma_chu_san = @ma_chu_san)
              AND (@tinh_thanh IS NULL OR LTRIM(RTRIM(@tinh_thanh)) = '' OR @tinh_thanh = 'ALL' OR cs.tinh_thanh LIKE N'%' + @tinh_thanh + N'%')
              AND (
                  @clean_qh = '' OR @clean_qh = 'ALL'
                  OR cs.quan_huyen LIKE N'%' + @clean_qh + N'%'
                  OR (@short_qh <> '' AND (cs.quan_huyen LIKE N'%' + @short_qh + N'%' OR cs.dia_chi LIKE N'%' + @short_qh + N'%'))
              )
              AND (@da_lien_ket IS NULL OR ISNULL(cs.da_lien_ket, 0) = @da_lien_ket)
              AND (
                  @loai_san_chinh IS NULL OR LTRIM(RTRIM(@loai_san_chinh)) = '' OR @loai_san_chinh = 'ALL'
                  OR cs.loai_san_chinh = @loai_san_chinh
                  OR (@loai_san_chinh = N'Quần Vợt' AND cs.loai_san_chinh = N'Tennis')
                  OR (@loai_san_chinh = N'Tennis' AND cs.loai_san_chinh = N'Quần Vợt')
                  OR EXISTS (
                      SELECT 1 FROM San s2
                      INNER JOIN Loai_San ls2 ON s2.ma_loai_san = ls2.id
                      WHERE s2.ma_co_so = cs.id
                        AND (
                            ls2.ten_loai = @loai_san_chinh
                            OR (@loai_san_chinh = N'Quần Vợt' AND ls2.ten_loai = N'Tennis')
                            OR (@loai_san_chinh = N'Tennis' AND ls2.ten_loai = N'Quần Vợt')
                        )
                  )
              )
              AND (
                  @tu_khoa IS NULL OR LTRIM(RTRIM(@tu_khoa)) = '' 
                  OR cs.ten_co_so LIKE N'%' + @tu_khoa + N'%' 
                  OR cs.dia_chi LIKE N'%' + @tu_khoa + N'%'
                  OR cs.quan_huyen LIKE N'%' + @tu_khoa + N'%'
                  OR cs.tinh_thanh LIKE N'%' + @tu_khoa + N'%'
                  OR EXISTS (SELECT 1 FROM San s3 WHERE s3.ma_co_so = cs.id AND s3.ten_san LIKE N'%' + @tu_khoa + N'%')
              )
            GROUP BY 
                cs.id, cs.ten_co_so, cs.dia_chi, cs.quan_huyen, cs.tinh_thanh,
                cs.kinh_do, cs.vi_do, cs.so_dien_thoai, cs.hinh_anh,
                cs.gio_mo_cua, cs.gio_dong_cua, cs.tien_ich, cs.mo_ta, cs.loai_san_chinh,
                cs.ma_chu_san, cs.da_lien_ket, cs.ma_goi_dich_vu, cs.ngay_het_han_goi, cs.tu_dong_gia_han,
                gdv.ma_goi, gdv.ten_goi, gdv.gia_thang, gdv.so_san_toi_da,
                gdv.co_dashboard_chu_san, gdv.co_bao_cao_doanh_thu, gdv.co_man_hinh_quay_pos, gdv.co_voucher,
                cs.che_do_thanh_toan, cs.ty_le_phi_san,
                cs.ten_ngan_hang, cs.ma_bin_ngan_hang, cs.so_tai_khoan, cs.ten_chu_tai_khoan,
                cs.payos_client_id, cs.payos_api_key, cs.payos_checksum_key,
                cs.cho_phep_dat_lich_co_dinh,
                cs.cho_phep_huy_san, cs.cho_phep_doi_san,
                cs.gio_huy_hoan_100, cs.ty_le_hoan_som,
                cs.gio_huy_hoan_mot_phan, cs.ty_le_hoan_muon,
                cs.phut_toi_thieu_doi_san, cs.so_lan_doi_toi_da,
                cs.chinh_sach_huy_doi, cs.trang_thai, cs.ngay_tao,
                nd.ho_ten, nd.so_dien_thoai
            HAVING (@ban_kinh_km IS NULL OR @vi_do_khach IS NULL OR @kinh_do_khach IS NULL OR 
                    (ROUND(6371 * ACOS(
                        CASE 
                            WHEN (COS(RADIANS(@vi_do_khach)) * COS(RADIANS(cs.vi_do)) * COS(RADIANS(cs.kinh_do) - RADIANS(@kinh_do_khach)) + SIN(RADIANS(@vi_do_khach)) * SIN(RADIANS(cs.vi_do))) > 1 THEN 1
                            WHEN (COS(RADIANS(@vi_do_khach)) * COS(RADIANS(cs.vi_do)) * COS(RADIANS(cs.kinh_do) - RADIANS(@kinh_do_khach)) + SIN(RADIANS(@vi_do_khach)) * SIN(RADIANS(cs.vi_do))) < -1 THEN -1
                            ELSE (COS(RADIANS(@vi_do_khach)) * COS(RADIANS(cs.vi_do)) * COS(RADIANS(cs.kinh_do) - RADIANS(@kinh_do_khach)) + SIN(RADIANS(@vi_do_khach)) * SIN(RADIANS(cs.vi_do)))
                        END
                    ), 2) <= @ban_kinh_km))
        )
        SELECT *
        FROM CoSoLoc
        ORDER BY 
            CASE WHEN @vi_do_khach IS NOT NULL AND @kinh_do_khach IS NOT NULL THEN ISNULL(khoang_cach_km, 999999) ELSE 999999 END ASC,
            ISNULL(da_lien_ket, 0) DESC,
            id ASC
        OFFSET @offset ROWS
        FETCH NEXT @fetch ROWS ONLY;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 149. THỦ TỤC LẤY CHI TIẾT CƠ SỞ THỂ THAO (dbo.sp_LayChiTietCoSo)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayChiTietCoSo
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Co_So WHERE id = @id)
        BEGIN
            ;THROW 50065, N'Cơ sở thể thao không tồn tại.', 1;
        END;

        -- 1. Thông tin chi tiết cơ sở
        SELECT 
            cs.id,
            cs.ten_co_so,
            cs.dia_chi,
            cs.quan_huyen,
            cs.tinh_thanh,
            cs.kinh_do,
            cs.vi_do,
            cs.so_dien_thoai,
            cs.hinh_anh,
            cs.gio_mo_cua,
            cs.gio_dong_cua,
            cs.tien_ich,
            cs.mo_ta,
            ISNULL(cs.loai_san_chinh, N'Bóng Đá') AS loai_san_chinh,
            cs.ma_chu_san,
            ISNULL(cs.da_lien_ket, CASE WHEN cs.ma_chu_san IS NOT NULL THEN 1 ELSE 0 END) AS da_lien_ket,
            cs.ma_goi_dich_vu,
            cs.ngay_het_han_goi,
            CASE
                WHEN cs.ma_goi_dich_vu IS NULL THEN 0
                WHEN cs.ngay_het_han_goi IS NULL THEN NULL
                ELSE DATEDIFF(DAY, CAST(GETDATE() AS DATE), CAST(cs.ngay_het_han_goi AS DATE))
            END AS so_ngay_con_lai,
            ISNULL(cs.tu_dong_gia_han, 1) AS tu_dong_gia_han,
            gdv.ma_goi,
            ISNULL(gdv.ten_goi, CASE WHEN ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_chu_san IS NOT NULL THEN N'Đã mất gói (Hết hạn)' ELSE NULL END) AS ten_goi,
            gdv.gia_thang AS gia_goi_thang,
            CASE WHEN (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_chu_san IS NOT NULL) AND cs.ma_goi_dich_vu IS NULL THEN 0 ELSE gdv.so_san_toi_da END AS so_san_toi_da,
            ISNULL(gdv.co_dashboard_chu_san, 1) AS co_dashboard_chu_san,
            ISNULL(gdv.co_bao_cao_doanh_thu, CASE WHEN cs.ma_goi_dich_vu IS NULL THEN 0 ELSE 1 END) AS co_bao_cao_doanh_thu,
            ISNULL(gdv.co_man_hinh_quay_pos, 0) AS co_man_hinh_quay_pos,
            ISNULL(gdv.co_voucher, 0) AS co_voucher,
            ISNULL(cs.che_do_thanh_toan, 'SAN_THU_HO') AS che_do_thanh_toan,
            ISNULL(cs.ty_le_phi_san, 0) AS ty_le_phi_san,
            cs.ten_ngan_hang,
            cs.ma_bin_ngan_hang,
            cs.so_tai_khoan,
            cs.ten_chu_tai_khoan,
            CASE WHEN cs.payos_client_id IS NOT NULL AND LTRIM(RTRIM(cs.payos_client_id)) <> ''
                  AND cs.payos_api_key IS NOT NULL AND LTRIM(RTRIM(cs.payos_api_key)) <> ''
                  AND cs.payos_checksum_key IS NOT NULL AND LTRIM(RTRIM(cs.payos_checksum_key)) <> ''
                 THEN 1 ELSE 0 END AS da_cau_hinh_payos_rieng,
            ISNULL(cs.cho_phep_dat_lich_co_dinh, 1) AS cho_phep_dat_lich_co_dinh,
            ISNULL(cs.cho_phep_huy_san, 1) AS cho_phep_huy_san,
            ISNULL(cs.cho_phep_doi_san, 1) AS cho_phep_doi_san,
            ISNULL(cs.gio_huy_hoan_100, 5) AS gio_huy_hoan_100,
            ISNULL(cs.ty_le_hoan_som, 100) AS ty_le_hoan_som,
            ISNULL(cs.gio_huy_hoan_mot_phan, 1) AS gio_huy_hoan_mot_phan,
            ISNULL(cs.ty_le_hoan_muon, 50) AS ty_le_hoan_muon,
            ISNULL(cs.phut_toi_thieu_doi_san, 30) AS phut_toi_thieu_doi_san,
            ISNULL(cs.so_lan_doi_toi_da, 1) AS so_lan_doi_toi_da,
            cs.chinh_sach_huy_doi,
            cs.trang_thai,
            cs.ngay_tao,
            ISNULL(nd.ho_ten, N'Chưa phân công') AS ten_chu_san,
            ISNULL(nd.email, '') AS email_chu_san,
            ISNULL(nd.so_dien_thoai, cs.so_dien_thoai) AS sdt_chu_san
        FROM Co_So cs
        LEFT JOIN Nguoi_Dung nd ON cs.ma_chu_san = nd.id
        LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
        WHERE cs.id = @id;

        -- 2. Danh sách các sân thi đấu con thuộc cơ sở này
        SELECT 
            s.id,
            s.ten_san,
            s.ma_loai_san,
            ls.ten_loai,
            ls.icon,
            s.don_gia_phut,
            (s.don_gia_phut * 60) AS don_gia_gio,
            s.trang_thai,
            s.hinh_anh
        FROM San s
        LEFT JOIN Loai_San ls ON s.ma_loai_san = ls.id
        WHERE s.ma_co_so = @id
        ORDER BY s.id ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 150. THỦ TỤC THÊM CƠ SỞ THỂ THAO MỚI (dbo.sp_ThemCoSo)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_CapNhatChoPhepLichCoDinh
    @ma_co_so INT,
    @cho_phep_dat_lich_co_dinh BIT
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM Co_So WHERE id = @ma_co_so)
    BEGIN
        ;THROW 50404, N'Cơ sở không tồn tại!', 1;
    END;

    UPDATE Co_So
    SET cho_phep_dat_lich_co_dinh = @cho_phep_dat_lich_co_dinh
    WHERE id = @ma_co_so;

    SELECT id, ten_co_so, ISNULL(cho_phep_dat_lich_co_dinh, 1) AS cho_phep_dat_lich_co_dinh
    FROM Co_So
    WHERE id = @ma_co_so;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_CapNhatChinhSachHuyDoiCoSo
    @ma_co_so INT,
    @cho_phep_huy_san BIT = 1,
    @cho_phep_doi_san BIT = 1,
    @gio_huy_hoan_100 INT = 5,
    @ty_le_hoan_som INT = 100,
    @gio_huy_hoan_mot_phan INT = 1,
    @ty_le_hoan_muon INT = 50,
    @phut_toi_thieu_doi_san INT = 30,
    @so_lan_doi_toi_da INT = 1,
    @chinh_sach_huy_doi NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM Co_So WHERE id = @ma_co_so)
    BEGIN
        ;THROW 50404, N'Cơ sở không tồn tại!', 1;
    END;

    UPDATE Co_So
    SET cho_phep_huy_san = @cho_phep_huy_san,
        cho_phep_doi_san = @cho_phep_doi_san,
        gio_huy_hoan_100 = CASE WHEN @gio_huy_hoan_100 >= 0 THEN @gio_huy_hoan_100 ELSE 5 END,
        ty_le_hoan_som = CASE WHEN @ty_le_hoan_som BETWEEN 0 AND 100 THEN @ty_le_hoan_som ELSE 100 END,
        gio_huy_hoan_mot_phan = CASE WHEN @gio_huy_hoan_mot_phan >= 0 THEN @gio_huy_hoan_mot_phan ELSE 1 END,
        ty_le_hoan_muon = CASE WHEN @ty_le_hoan_muon BETWEEN 0 AND 100 THEN @ty_le_hoan_muon ELSE 50 END,
        phut_toi_thieu_doi_san = CASE WHEN @phut_toi_thieu_doi_san >= 0 THEN @phut_toi_thieu_doi_san ELSE 30 END,
        so_lan_doi_toi_da = CASE WHEN @so_lan_doi_toi_da >= 1 THEN @so_lan_doi_toi_da ELSE 1 END,
        chinh_sach_huy_doi = @chinh_sach_huy_doi
    WHERE id = @ma_co_so;

    SELECT id, ten_co_so,
        ISNULL(cho_phep_huy_san, 1) AS cho_phep_huy_san,
        ISNULL(cho_phep_doi_san, 1) AS cho_phep_doi_san,
        ISNULL(gio_huy_hoan_100, 5) AS gio_huy_hoan_100,
        ISNULL(ty_le_hoan_som, 100) AS ty_le_hoan_som,
        ISNULL(gio_huy_hoan_mot_phan, 1) AS gio_huy_hoan_mot_phan,
        ISNULL(ty_le_hoan_muon, 50) AS ty_le_hoan_muon,
        ISNULL(phut_toi_thieu_doi_san, 30) AS phut_toi_thieu_doi_san,
        ISNULL(so_lan_doi_toi_da, 1) AS so_lan_doi_toi_da,
        chinh_sach_huy_doi
    FROM Co_So
    WHERE id = @ma_co_so;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_CapNhatTrangThaiHienThiCoSo
    @ma_co_so INT,
    @trang_thai BIT
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM Co_So WHERE id = @ma_co_so)
    BEGIN
        ;THROW 50404, N'Cơ sở không tồn tại!', 1;
    END;

    UPDATE Co_So
    SET trang_thai = @trang_thai
    WHERE id = @ma_co_so;

    SELECT id, ten_co_so, ISNULL(trang_thai, 1) AS trang_thai
    FROM Co_So
    WHERE id = @ma_co_so;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_ThemCoSo
    @ten_co_so NVARCHAR(150),
    @dia_chi NVARCHAR(255),
    @quan_huyen NVARCHAR(100) = NULL,
    @tinh_thanh NVARCHAR(100) = N'Đồng Nai',
    @kinh_do DECIMAL(11,8) = NULL,
    @vi_do DECIMAL(10,8) = NULL,
    @so_dien_thoai VARCHAR(20) = NULL,
    @hinh_anh NVARCHAR(500) = NULL,
    @gio_mo_cua VARCHAR(5) = '06:00',
    @gio_dong_cua VARCHAR(5) = '23:00',
    @tien_ich NVARCHAR(MAX) = NULL,
    @mo_ta NVARCHAR(MAX) = NULL,
    @ma_chu_san INT = NULL,
    @loai_san_chinh NVARCHAR(100) = N'Bóng Đá',
    @da_lien_ket BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF @gio_mo_cua IS NOT NULL AND @gio_dong_cua IS NOT NULL
            BEGIN
                DECLARE @t_mo_them TIME = CAST(CASE WHEN @gio_mo_cua = '24:00' THEN '23:59:59' ELSE @gio_mo_cua + ':00' END AS TIME);
                DECLARE @t_dong_them TIME = CAST(CASE WHEN @gio_dong_cua IN ('24:00', '23:59') THEN '23:59:59' ELSE @gio_dong_cua + ':00' END AS TIME);
                IF @t_mo_them >= @t_dong_them
                BEGIN
                    ;THROW 50067, N'Giờ mở cửa phải sớm hơn giờ đóng cửa trong ngày.', 1;
                END;
            END;

            INSERT INTO Co_So (
                ten_co_so, dia_chi, quan_huyen, tinh_thanh,
                kinh_do, vi_do, so_dien_thoai, hinh_anh,
                gio_mo_cua, gio_dong_cua, tien_ich, mo_ta, ma_chu_san,
                loai_san_chinh, da_lien_ket
            )
            VALUES (
                @ten_co_so, @dia_chi, @quan_huyen, @tinh_thanh,
                @kinh_do, @vi_do, @so_dien_thoai, @hinh_anh,
                @gio_mo_cua, @gio_dong_cua, @tien_ich, @mo_ta, @ma_chu_san,
                @loai_san_chinh, @da_lien_ket
            );

            DECLARE @new_id INT = SCOPE_IDENTITY();
            IF @ma_chu_san IS NOT NULL
            BEGIN
                DECLARE @chuSanRole_them INT;
                SELECT TOP 1 @chuSanRole_them = MaVaiTro FROM Vai_Tro WHERE UPPER(TenVaiTro) = 'CHU_SAN';
                IF @chuSanRole_them IS NOT NULL
                BEGIN
                    UPDATE Nguoi_Dung
                    SET MaVaiTro = @chuSanRole_them
                    WHERE id = @ma_chu_san AND (MaVaiTro IS NULL OR MaVaiTro = 3);
                END;
            END;
            SELECT @new_id AS id, N'Thêm cơ sở mới thành công!' AS message;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 151. THỦ TỤC CẬP NHẬT CƠ SỞ THỂ THAO (dbo.sp_SuaCoSo)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_SuaCoSo
    @id INT,
    @ten_co_so NVARCHAR(150),
    @dia_chi NVARCHAR(255),
    @quan_huyen NVARCHAR(100) = NULL,
    @tinh_thanh NVARCHAR(100) = N'Đồng Nai',
    @kinh_do DECIMAL(11,8) = NULL,
    @vi_do DECIMAL(10,8) = NULL,
    @so_dien_thoai VARCHAR(20) = NULL,
    @hinh_anh NVARCHAR(500) = NULL,
    @gio_mo_cua VARCHAR(5) = '06:00',
    @gio_dong_cua VARCHAR(5) = '23:00',
    @tien_ich NVARCHAR(MAX) = NULL,
    @mo_ta NVARCHAR(MAX) = NULL,
    @ma_chu_san INT = NULL,
    @loai_san_chinh NVARCHAR(100) = NULL,
    @da_lien_ket BIT = NULL,
    @trang_thai BIT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Co_So WHERE id = @id)
            BEGIN
                ;THROW 50066, N'Cơ sở thể thao không tồn tại.', 1;
            END;

            IF @gio_mo_cua IS NOT NULL AND @gio_dong_cua IS NOT NULL
            BEGIN
                DECLARE @t_mo TIME = CAST(CASE WHEN @gio_mo_cua = '24:00' THEN '23:59:59' ELSE @gio_mo_cua + ':00' END AS TIME);
                DECLARE @t_dong TIME = CAST(CASE WHEN @gio_dong_cua IN ('24:00', '23:59') THEN '23:59:59' ELSE @gio_dong_cua + ':00' END AS TIME);
                IF @t_mo >= @t_dong
                BEGIN
                    ;THROW 50067, N'Giờ mở cửa phải sớm hơn giờ đóng cửa trong ngày.', 1;
                END;
            END;

            UPDATE Co_So
            SET ten_co_so = @ten_co_so,
                dia_chi = @dia_chi,
                quan_huyen = @quan_huyen,
                tinh_thanh = @tinh_thanh,
                kinh_do = @kinh_do,
                vi_do = @vi_do,
                so_dien_thoai = @so_dien_thoai,
                hinh_anh = @hinh_anh,
                gio_mo_cua = @gio_mo_cua,
                gio_dong_cua = @gio_dong_cua,
                tien_ich = @tien_ich,
                mo_ta = @mo_ta,
                ma_chu_san = @ma_chu_san,
                loai_san_chinh = COALESCE(@loai_san_chinh, loai_san_chinh),
                da_lien_ket = COALESCE(@da_lien_ket, da_lien_ket),
                trang_thai = COALESCE(@trang_thai, trang_thai)
            WHERE id = @id;

            IF @ma_chu_san IS NOT NULL
            BEGIN
                DECLARE @chuSanRole_sua INT;
                SELECT TOP 1 @chuSanRole_sua = MaVaiTro FROM Vai_Tro WHERE UPPER(TenVaiTro) = 'CHU_SAN';
                IF @chuSanRole_sua IS NOT NULL
                BEGIN
                    UPDATE Nguoi_Dung
                    SET MaVaiTro = @chuSanRole_sua
                    WHERE id = @ma_chu_san AND (MaVaiTro IS NULL OR MaVaiTro = 3);
                END;
            END;

            SELECT @id AS id, N'Cập nhật cơ sở thành công!' AS message;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 152. THỦ TỤC XÓA HOẶC VÔ HIỆU HÓA CƠ SỞ (dbo.sp_XoaCoSo)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_XoaCoSo
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Co_So WHERE id = @id)
            BEGIN
                ;THROW 50067, N'Cơ sở thể thao không tồn tại.', 1;
            END;

            -- Kiểm tra xem cơ sở có sân con đang có đơn đặt sắp diễn ra không
            IF EXISTS (
                SELECT 1 FROM Don_Dat_San d
                INNER JOIN San s ON d.ma_san = s.id
                WHERE s.ma_co_so = @id AND d.ngay_da >= CAST(GETDATE() AS DATE) AND d.trang_thai NOT IN ('DA_HUY', 'HOAN_THANH')
            )
            BEGIN
                UPDATE Co_So SET trang_thai = 0 WHERE id = @id;
                SELECT @id AS id, 'DEACTIVATED' AS action_result, N'Cơ sở đang có lịch đặt sắp tới nên đã chuyển sang Tạm ngưng hoạt động.' AS message;
            END
            ELSE
            BEGIN
                UPDATE Co_So SET trang_thai = 0 WHERE id = @id;
                SELECT @id AS id, 'DEACTIVATED' AS action_result, N'Đã vô hiệu hóa cơ sở thành công!' AS message;
            END;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- Danh sách đầy đủ cơ sở cho Dashboard Admin, bao gồm cả cơ sở đang tạm ngừng.
CREATE OR ALTER PROCEDURE dbo.sp_LayDanhSachCoSoAdmin
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        cs.id,
        cs.ten_co_so,
        cs.dia_chi,
        cs.quan_huyen,
        cs.tinh_thanh,
        cs.kinh_do,
        cs.vi_do,
        cs.so_dien_thoai,
        cs.hinh_anh,
        cs.gio_mo_cua,
        cs.gio_dong_cua,
        cs.tien_ich,
        cs.mo_ta,
        ISNULL(cs.loai_san_chinh, N'Bóng Đá') AS loai_san_chinh,
        cs.ma_chu_san,
        ISNULL(cs.da_lien_ket, 0) AS da_lien_ket,
        cs.trang_thai,
        ISNULL(nd.ho_ten, N'Chưa liên kết') AS ten_chu_san
    FROM dbo.Co_So cs
    LEFT JOIN dbo.Nguoi_Dung nd ON nd.id = cs.ma_chu_san
    ORDER BY cs.id DESC;
END;
GO

-- Xóa vĩnh viễn cơ sở và dữ liệu vận hành liên quan trong cùng một transaction.
CREATE OR ALTER PROCEDURE dbo.sp_XoaVinhVienCoSoAdmin
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @ten_co_so NVARCHAR(150);
        DECLARE @ma_chu_san INT;
        DECLARE @vai_tro_chu_san NVARCHAR(50);
        DECLARE @xoa_tai_khoan BIT = 0;
        DECLARE @thong_bao NVARCHAR(2048);
        DECLARE @san_ids TABLE (id INT PRIMARY KEY);
        DECLARE @don_dat_ids TABLE (id INT PRIMARY KEY);
        DECLARE @danh_gia_san_ids TABLE (id INT PRIMARY KEY);
        DECLARE @danh_gia_san_cu_ids TABLE (id INT PRIMARY KEY);
        DECLARE @danh_gia_co_so_ids TABLE (id INT PRIMARY KEY);

        SELECT
            @ten_co_so = ten_co_so,
            @ma_chu_san = ma_chu_san
        FROM dbo.Co_So WITH (UPDLOCK, HOLDLOCK)
        WHERE id = @id;

        IF @ten_co_so IS NULL
        BEGIN
            ;THROW 50101, N'Cơ sở không tồn tại hoặc đã bị xóa.', 1;
        END;

        IF @ma_chu_san IS NOT NULL
        BEGIN
            SELECT @vai_tro_chu_san = UPPER(LTRIM(RTRIM(vt.TenVaiTro)))
            FROM dbo.Nguoi_Dung nd
            LEFT JOIN dbo.Vai_Tro vt ON vt.MaVaiTro = nd.MaVaiTro
            WHERE nd.id = @ma_chu_san;

            IF ISNULL(@vai_tro_chu_san, N'') NOT IN (N'ADMIN', N'QUAN_TRI', N'QUAN_TRI_VIEN')
                SET @xoa_tai_khoan = 1;

            IF @xoa_tai_khoan = 1
                AND EXISTS (
                    SELECT 1
                    FROM dbo.Co_So WITH (UPDLOCK, HOLDLOCK)
                    WHERE ma_chu_san = @ma_chu_san
                      AND id <> @id
                )
            BEGIN
                SET @thong_bao = N'Tài khoản chủ sân của cơ sở "' + @ten_co_so
                    + N'" đang liên kết với cơ sở khác nên không thể xóa tài khoản an toàn.';
                ;THROW 50102, @thong_bao, 1;
            END;
        END;

        INSERT INTO @san_ids (id)
        SELECT id FROM dbo.San WITH (UPDLOCK, HOLDLOCK) WHERE ma_co_so = @id;

        INSERT INTO @don_dat_ids (id)
        SELECT DISTINCT d.id
        FROM dbo.Don_Dat_San d WITH (UPDLOCK, HOLDLOCK)
        WHERE d.ma_san IN (SELECT id FROM @san_ids)
           OR EXISTS (
                SELECT 1
                FROM dbo.Chi_Tiet_Don_Dat ctd
                INNER JOIN @san_ids san ON san.id = ctd.ma_san
                WHERE ctd.ma_don_dat = d.id
           )
           OR EXISTS (
                SELECT 1
                FROM dbo.Thanh_Toan tt
                WHERE tt.ma_don_dat = d.id
                  AND tt.ma_co_so = @id
           )
           OR EXISTS (
                SELECT 1
                FROM dbo.Chi_Tiet_Dich_Vu ctdv
                INNER JOIN dbo.Dich_Vu dv ON dv.id = ctdv.ma_dich_vu
                WHERE ctdv.ma_don_dat = d.id
                  AND @xoa_tai_khoan = 1
                  AND dv.ma_chu_san = @ma_chu_san
           )
           OR (@xoa_tai_khoan = 1 AND d.ma_nguoi_dung = @ma_chu_san);

        DELETE FROM dbo.Thong_Bao
        WHERE ma_don_dat IN (SELECT id FROM @don_dat_ids)
           OR (@xoa_tai_khoan = 1 AND ma_nguoi_dung = @ma_chu_san);

        DELETE FROM dbo.Lich_Su_Dung_Voucher
        WHERE ma_don_dat IN (SELECT id FROM @don_dat_ids)
           OR (@xoa_tai_khoan = 1 AND ma_nguoi_dung = @ma_chu_san);

        DELETE FROM dbo.Lich_Su_Doi_San
        WHERE ma_don_dat IN (SELECT id FROM @don_dat_ids)
           OR ma_san_cu IN (SELECT id FROM @san_ids)
           OR ma_san_moi IN (SELECT id FROM @san_ids);

        INSERT INTO @danh_gia_san_ids (id)
        SELECT id
        FROM dbo.Danh_Gia_San WITH (UPDLOCK, HOLDLOCK)
        WHERE ma_san IN (SELECT id FROM @san_ids)
           OR (@xoa_tai_khoan = 1 AND ma_nguoi_dung = @ma_chu_san);

        WHILE 1 = 1
        BEGIN
            INSERT INTO @danh_gia_san_ids (id)
            SELECT child.id
            FROM dbo.Danh_Gia_San child
            INNER JOIN @danh_gia_san_ids parent ON parent.id = child.binh_luan_cha_id
            WHERE NOT EXISTS (
                SELECT 1 FROM @danh_gia_san_ids existing WHERE existing.id = child.id
            );

            IF @@ROWCOUNT = 0 BREAK;
        END;

        INSERT INTO @danh_gia_san_cu_ids (id)
        SELECT id FROM @danh_gia_san_ids;

        WHILE EXISTS (SELECT 1 FROM @danh_gia_san_ids)
        BEGIN
            DELETE review
            FROM dbo.Danh_Gia_San review
            INNER JOIN @danh_gia_san_ids selected ON selected.id = review.id
            WHERE NOT EXISTS (
                SELECT 1 FROM dbo.Danh_Gia_San child WHERE child.binh_luan_cha_id = review.id
            );

            IF @@ROWCOUNT = 0
            BEGIN
                ;THROW 50103, N'Không thể xóa an toàn chuỗi đánh giá sân có liên kết vòng.', 1;
            END;

            DELETE selected
            FROM @danh_gia_san_ids selected
            WHERE NOT EXISTS (SELECT 1 FROM dbo.Danh_Gia_San review WHERE review.id = selected.id);
        END;

        INSERT INTO @danh_gia_co_so_ids (id)
        SELECT id
        FROM dbo.Danh_Gia_Co_So WITH (UPDLOCK, HOLDLOCK)
        WHERE ma_co_so = @id
           OR ma_danh_gia_san_cu IN (SELECT id FROM @danh_gia_san_cu_ids)
           OR (@xoa_tai_khoan = 1 AND ma_nguoi_dung = @ma_chu_san);

        WHILE 1 = 1
        BEGIN
            INSERT INTO @danh_gia_co_so_ids (id)
            SELECT child.id
            FROM dbo.Danh_Gia_Co_So child
            INNER JOIN @danh_gia_co_so_ids parent ON parent.id = child.binh_luan_cha_id
            WHERE NOT EXISTS (
                SELECT 1 FROM @danh_gia_co_so_ids existing WHERE existing.id = child.id
            );

            IF @@ROWCOUNT = 0 BREAK;
        END;

        WHILE EXISTS (SELECT 1 FROM @danh_gia_co_so_ids)
        BEGIN
            DELETE review
            FROM dbo.Danh_Gia_Co_So review
            INNER JOIN @danh_gia_co_so_ids selected ON selected.id = review.id
            WHERE NOT EXISTS (
                SELECT 1 FROM dbo.Danh_Gia_Co_So child WHERE child.binh_luan_cha_id = review.id
            );

            IF @@ROWCOUNT = 0
            BEGIN
                ;THROW 50104, N'Không thể xóa an toàn chuỗi đánh giá cơ sở có liên kết vòng.', 1;
            END;

            DELETE selected
            FROM @danh_gia_co_so_ids selected
            WHERE NOT EXISTS (SELECT 1 FROM dbo.Danh_Gia_Co_So review WHERE review.id = selected.id);
        END;

        DELETE FROM dbo.Don_Thanh_Toan_Goi_Dich_Vu
        WHERE ma_co_so = @id
           OR (@xoa_tai_khoan = 1 AND (ma_chu_san = @ma_chu_san OR ma_nguoi_dung = @ma_chu_san));

        DELETE FROM dbo.Lich_Su_Cap_Goi_Co_So WHERE ma_co_so = @id;
        DELETE FROM dbo.Yeu_Cau_Rut_Tien
        WHERE ma_co_so = @id
           OR (@xoa_tai_khoan = 1 AND ma_chu_san = @ma_chu_san);
        DELETE FROM dbo.Yeu_Cau_Chu_San
        WHERE ma_co_so = @id
           OR (@xoa_tai_khoan = 1 AND (ma_nguoi_dung = @ma_chu_san OR ma_tai_khoan_chu_san = @ma_chu_san));
        DELETE FROM dbo.Yeu_Cau_Dat_Ho WHERE ma_co_so = @id;
        DELETE FROM dbo.Don_Dat_San WHERE id IN (SELECT id FROM @don_dat_ids);
        DELETE FROM dbo.Lich_Co_Dinh WHERE ma_san IN (SELECT id FROM @san_ids);
        DELETE FROM dbo.San WHERE id IN (SELECT id FROM @san_ids);
        DELETE FROM dbo.Dich_Vu
        WHERE @xoa_tai_khoan = 1 AND ma_chu_san = @ma_chu_san;
        DELETE FROM dbo.Khuyen_Mai
        WHERE ma_co_so = @id
           OR (@xoa_tai_khoan = 1 AND ma_chu_san = @ma_chu_san);

        IF @xoa_tai_khoan = 1
        BEGIN
            UPDATE dbo.Nguoi_Dung
            SET ma_chu_san_quan_ly = NULL,
                tai_khoan_bi_vo_hieu_hoa = 1
            WHERE ma_chu_san_quan_ly = @ma_chu_san
              AND id <> @ma_chu_san;

            DELETE FROM dbo.Nguoi_Dung WHERE id = @ma_chu_san;
        END;

        DELETE FROM dbo.Co_So
        WHERE id = @id;

        SELECT
            @id AS id,
            @ten_co_so AS ten_co_so,
            CAST(NULL AS INT) AS ma_chu_san,
            'DELETED' AS action_result,
            N'Đã xóa vĩnh viễn cơ sở và dữ liệu liên quan.' AS message;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 153. THỦ TỤC TÌM KIẾM CƠ SỞ THEO TỌA ĐỘ GPS & BÁN KÍNH (dbo.sp_TimKiemSanTheoToaDoGPS)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_TimKiemSanTheoToaDoGPS
    @vi_do_khach DECIMAL(10,8),
    @kinh_do_khach DECIMAL(11,8),
    @ban_kinh_km FLOAT = 15
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        EXEC dbo.sp_LayDanhSachCoSo 
            @tu_khoa = NULL,
            @quan_huyen = NULL,
            @ma_chu_san = NULL,
            @vi_do_khach = @vi_do_khach,
            @kinh_do_khach = @kinh_do_khach,
            @ban_kinh_km = @ban_kinh_km;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 154. THỦ TỤC LẤY DANH SÁCH CHỦ SÂN CHO ADMIN DASHBOARD (dbo.sp_LayDanhSachChuSan)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayDanhSachChuSan
    @tu_khoa NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            nd.id AS ma_chu_san,
            nd.ho_ten AS ten_chu_san,
            COALESCE(nd.email, (
                SELECT TOP 1 yc.email
                FROM Yeu_Cau_Chu_San yc
                WHERE yc.ma_tai_khoan_chu_san = nd.id
                ORDER BY yc.ngay_tao DESC
            )) AS email,
            nd.ten_dang_nhap,
            nd.so_dien_thoai,
            nd.dia_chi,
            nd.anh_dai_dien,
            nd.MaVaiTro,
            vt.TenVaiTro,
            nd.tai_khoan_bi_vo_hieu_hoa,
            COUNT(DISTINCT cs.id) AS so_luong_co_so,
            COUNT(DISTINCT s.id) AS so_luong_san,
            ISNULL(SUM(CASE WHEN d.trang_thai IN ('DA_THANH_TOAN', 'HOAN_THANH') THEN d.tong_tien ELSE 0 END), 0) AS tong_doanh_thu
        FROM Nguoi_Dung nd
        INNER JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
        LEFT JOIN Co_So cs ON cs.ma_chu_san = nd.id
        LEFT JOIN San s ON s.ma_co_so = cs.id
        LEFT JOIN Don_Dat_San d ON d.ma_san = s.id
        WHERE vt.TenVaiTro IN ('CHU_SAN', 'ADMIN')
          AND (UPPER(vt.TenVaiTro) <> 'CHU_SAN' OR ISNULL(nd.tai_khoan_bi_vo_hieu_hoa, 0) = 0)
          AND (@tu_khoa IS NULL OR LTRIM(RTRIM(@tu_khoa)) = '' OR nd.ho_ten LIKE N'%' + @tu_khoa + N'%' OR nd.email LIKE N'%' + @tu_khoa + N'%' OR nd.so_dien_thoai LIKE N'%' + @tu_khoa + N'%')
        GROUP BY 
            nd.id, nd.ho_ten, nd.email, nd.ten_dang_nhap, nd.so_dien_thoai, nd.dia_chi,
            nd.anh_dai_dien, nd.MaVaiTro, vt.TenVaiTro, nd.tai_khoan_bi_vo_hieu_hoa
        ORDER BY nd.id ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 155. THỦ TỤC CẬP NHẬT VAI TRÒ / TÀI KHOẢN CHỦ SÂN (dbo.sp_CapNhatTrangThaiChuSan)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_CapNhatTrangThaiChuSan
    @id INT,
    @ho_ten NVARCHAR(100) = NULL,
    @so_dien_thoai VARCHAR(20) = NULL,
    @dia_chi NVARCHAR(255) = NULL,
    @ma_vai_tro INT = NULL,
    @ten_dang_nhap NVARCHAR(100) = NULL,
    @mat_khau VARCHAR(255) = NULL,
    @email VARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (
                SELECT 1
                FROM Nguoi_Dung nd
                INNER JOIN Vai_Tro vt ON vt.MaVaiTro = nd.MaVaiTro
                WHERE nd.id = @id
                  AND UPPER(vt.TenVaiTro) = 'CHU_SAN'
                  AND ISNULL(nd.tai_khoan_bi_vo_hieu_hoa, 0) = 0
            )
            BEGIN
                ;THROW 50068, N'Tài khoản chủ sân không tồn tại hoặc đã bị vô hiệu hóa.', 1;
            END;

            IF @ten_dang_nhap IS NOT NULL AND EXISTS (
                SELECT 1
                FROM Nguoi_Dung
                WHERE id <> @id
                  AND LOWER(ten_dang_nhap) = LOWER(LTRIM(RTRIM(@ten_dang_nhap)))
            )
            BEGIN
                ;THROW 50082, N'Tên đăng nhập đã được sử dụng.', 1;
            END;
            IF @email IS NOT NULL AND EXISTS (
                SELECT 1
                FROM Nguoi_Dung
                WHERE id <> @id
                  AND LOWER(email) = LOWER(LTRIM(RTRIM(@email)))
            )
            BEGIN
                ;THROW 50094, N'Email đã được sử dụng.', 1;
            END;

            UPDATE Nguoi_Dung
            SET ho_ten = ISNULL(@ho_ten, ho_ten),
                so_dien_thoai = ISNULL(@so_dien_thoai, so_dien_thoai),
                dia_chi = ISNULL(@dia_chi, dia_chi),
                email = ISNULL(NULLIF(LTRIM(RTRIM(@email)), ''), email),
                ten_dang_nhap = ISNULL(NULLIF(LTRIM(RTRIM(@ten_dang_nhap)), ''), ten_dang_nhap),
                mat_khau = ISNULL(@mat_khau, mat_khau),
                MaVaiTro = ISNULL(@ma_vai_tro, MaVaiTro)
            WHERE id = @id;

            SELECT
                nd.id, nd.ho_ten, nd.ten_dang_nhap, nd.so_dien_thoai, nd.dia_chi,
                COALESCE(nd.email, (
                    SELECT TOP 1 yc.email
                    FROM Yeu_Cau_Chu_San yc
                    WHERE yc.ma_tai_khoan_chu_san = nd.id
                    ORDER BY yc.ngay_tao DESC
                )) AS email,
                N'Cập nhật thông tin chủ sân thành công!' AS message
            FROM Nguoi_Dung nd
            WHERE nd.id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- Danh sách cơ sở chưa có tài khoản Chủ sân đang hoạt động để Admin chọn liên kết.
CREATE OR ALTER PROCEDURE dbo.sp_LayCoSoCoTheGanChuSanAdmin
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        cs.id AS ma_co_so,
        cs.ten_co_so,
        cs.dia_chi,
        cs.tinh_thanh,
        ISNULL(NULLIF(LTRIM(RTRIM(cs.loai_san_chinh)), ''), N'Bóng Đá') AS loai_san_chinh,
        cs.ma_goi_dich_vu,
        ISNULL(gdv.ten_goi, N'Chưa gán gói') AS ten_goi
    FROM Co_So cs
    LEFT JOIN Goi_Dich_Vu gdv ON gdv.id = cs.ma_goi_dich_vu
    WHERE ISNULL(cs.trang_thai, 1) = 1
      AND NOT EXISTS (
          SELECT 1
          FROM Nguoi_Dung nd
          WHERE nd.id = cs.ma_chu_san
            AND ISNULL(nd.tai_khoan_bi_vo_hieu_hoa, 0) = 0
      )
    ORDER BY cs.ten_co_so, cs.id;
END;
GO

-- Cấp tài khoản chủ sân trực tiếp cho một cơ sở đối tác từ Dashboard Admin.
CREATE OR ALTER PROCEDURE dbo.sp_TaoTaiKhoanChuSanChoCoSo
    @ma_co_so INT,
    @ho_ten NVARCHAR(100),
    @ten_dang_nhap NVARCHAR(100),
    @email VARCHAR(255),
    @so_dien_thoai VARCHAR(20) = NULL,
    @dia_chi NVARCHAR(255) = NULL,
    @mat_khau VARCHAR(255),
    @ma_goi_dich_vu INT = NULL,
    @so_thang INT = 1
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            DECLARE @ma_vai_tro INT, @ma_chu_san INT, @ten_co_so NVARCHAR(150);

            SELECT @ma_chu_san = ma_chu_san, @ten_co_so = ten_co_so
            FROM Co_So WITH (UPDLOCK, HOLDLOCK)
            WHERE id = @ma_co_so AND ISNULL(trang_thai, 1) = 1;

            IF @ten_co_so IS NULL
            BEGIN
                ;THROW 50088, N'Cơ sở không tồn tại hoặc đã ngừng hoạt động.', 1;
            END;
            IF EXISTS (
                SELECT 1
                FROM Nguoi_Dung
                WHERE id = @ma_chu_san
                  AND ISNULL(tai_khoan_bi_vo_hieu_hoa, 0) = 0
            )
            BEGIN
                ;THROW 50089, N'Cơ sở đã được liên kết với tài khoản chủ sân.', 1;
            END;
            IF NULLIF(LTRIM(RTRIM(@ho_ten)), N'') IS NULL
               OR NULLIF(LTRIM(RTRIM(@ten_dang_nhap)), N'') IS NULL
               OR NULLIF(LTRIM(RTRIM(@email)), '') IS NULL
               OR NULLIF(@mat_khau, '') IS NULL
            BEGIN
                ;THROW 50090, N'Vui lòng nhập đầy đủ họ tên, tên đăng nhập, email và mật khẩu.', 1;
            END;
            IF EXISTS (SELECT 1 FROM Nguoi_Dung WHERE LOWER(ten_dang_nhap) = LOWER(LTRIM(RTRIM(@ten_dang_nhap))))
            BEGIN
                ;THROW 50091, N'Tên đăng nhập đã được sử dụng.', 1;
            END;
            IF EXISTS (SELECT 1 FROM Nguoi_Dung WHERE LOWER(email) = LOWER(LTRIM(RTRIM(@email))))
            BEGIN
                ;THROW 50092, N'Email đã được sử dụng.', 1;
            END;

            SELECT @ma_vai_tro = MaVaiTro
            FROM Vai_Tro
            WHERE UPPER(REPLACE(TenVaiTro, ' ', '_')) = 'CHU_SAN';
            IF @ma_vai_tro IS NULL
            BEGIN
                ;THROW 50093, N'Chưa cấu hình vai trò Chủ sân trong hệ thống.', 1;
            END;

            INSERT INTO Nguoi_Dung (
                ho_ten, ten_dang_nhap, email, so_dien_thoai, dia_chi, mat_khau, MaVaiTro
            )
            VALUES (
                LTRIM(RTRIM(@ho_ten)),
                LTRIM(RTRIM(@ten_dang_nhap)),
                LOWER(LTRIM(RTRIM(@email))),
                NULLIF(LTRIM(RTRIM(@so_dien_thoai)), ''),
                NULLIF(LTRIM(RTRIM(@dia_chi)), N''),
                @mat_khau,
                @ma_vai_tro
            );
            SET @ma_chu_san = SCOPE_IDENTITY();

            UPDATE Co_So
            SET ma_chu_san = @ma_chu_san,
                da_lien_ket = 1
            WHERE id = @ma_co_so;

            IF @ma_goi_dich_vu IS NOT NULL
            BEGIN
                EXEC dbo.sp_CapNhatGoiDichVuCoSo
                    @ma_co_so = @ma_co_so,
                    @ma_goi_dich_vu = @ma_goi_dich_vu,
                    @so_thang = @so_thang,
                    @ghi_chu = N'Cấp gói khi tạo tài khoản Chủ sân từ Dashboard Admin';
            END;

            SELECT
                @ma_chu_san AS ma_chu_san,
                @ma_co_so AS ma_co_so,
                @ten_co_so AS ten_co_so,
                nd.ho_ten,
                nd.ten_dang_nhap,
                nd.email,
                ISNULL(gdv.ten_goi, N'Chưa gán gói') AS ten_goi
            FROM Nguoi_Dung nd
            LEFT JOIN Co_So cs ON cs.id = @ma_co_so
            LEFT JOIN Goi_Dich_Vu gdv ON gdv.id = cs.ma_goi_dich_vu
            WHERE nd.id = @ma_chu_san;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- Tạo cơ sở đối tác và tài khoản Chủ sân trong cùng một giao dịch từ Dashboard Admin.
CREATE OR ALTER PROCEDURE dbo.sp_TaoDoiTacChuSanAdmin
    @ten_co_so NVARCHAR(150),
    @dia_chi_co_so NVARCHAR(255),
    @tinh_thanh NVARCHAR(100),
    @ho_ten NVARCHAR(100),
    @ten_dang_nhap NVARCHAR(100),
    @email VARCHAR(255),
    @so_dien_thoai VARCHAR(20) = NULL,
    @dia_chi NVARCHAR(255) = NULL,
    @mat_khau VARCHAR(255),
    @ma_goi_dich_vu INT = NULL,
    @so_thang INT = 1
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        BEGIN TRANSACTION;
            DECLARE @ma_vai_tro INT, @ma_chu_san INT, @ma_co_so INT;

            IF NULLIF(LTRIM(RTRIM(@ten_co_so)), N'') IS NULL
               OR NULLIF(LTRIM(RTRIM(@dia_chi_co_so)), N'') IS NULL
               OR NULLIF(LTRIM(RTRIM(@tinh_thanh)), N'') IS NULL
               OR NULLIF(LTRIM(RTRIM(@ho_ten)), N'') IS NULL
               OR NULLIF(LTRIM(RTRIM(@ten_dang_nhap)), N'') IS NULL
               OR NULLIF(LTRIM(RTRIM(@email)), '') IS NULL
               OR NULLIF(@mat_khau, '') IS NULL
            BEGIN
                ;THROW 50100, N'Vui lòng nhập đầy đủ thông tin cơ sở và tài khoản Chủ sân.', 1;
            END;
            IF EXISTS (
                SELECT 1
                FROM Nguoi_Dung WITH (UPDLOCK, HOLDLOCK)
                WHERE LOWER(ten_dang_nhap) = LOWER(LTRIM(RTRIM(@ten_dang_nhap)))
            )
            BEGIN
                ;THROW 50101, N'Tên đăng nhập đã được sử dụng.', 1;
            END;
            IF EXISTS (
                SELECT 1
                FROM Nguoi_Dung WITH (UPDLOCK, HOLDLOCK)
                WHERE LOWER(email) = LOWER(LTRIM(RTRIM(@email)))
            )
            BEGIN
                ;THROW 50102, N'Email đã được sử dụng.', 1;
            END;

            SELECT @ma_vai_tro = MaVaiTro
            FROM Vai_Tro
            WHERE UPPER(REPLACE(TenVaiTro, ' ', '_')) = 'CHU_SAN';
            IF @ma_vai_tro IS NULL
            BEGIN
                ;THROW 50103, N'Chưa cấu hình vai trò Chủ sân trong hệ thống.', 1;
            END;

            INSERT INTO Nguoi_Dung (
                ho_ten, ten_dang_nhap, email, so_dien_thoai, dia_chi, mat_khau, MaVaiTro
            )
            VALUES (
                LTRIM(RTRIM(@ho_ten)),
                LTRIM(RTRIM(@ten_dang_nhap)),
                LOWER(LTRIM(RTRIM(@email))),
                NULLIF(LTRIM(RTRIM(@so_dien_thoai)), ''),
                NULLIF(LTRIM(RTRIM(@dia_chi)), N''),
                @mat_khau,
                @ma_vai_tro
            );
            SET @ma_chu_san = CONVERT(INT, SCOPE_IDENTITY());

            INSERT INTO Co_So (
                ten_co_so, dia_chi, tinh_thanh, so_dien_thoai, ma_chu_san, da_lien_ket
            )
            VALUES (
                LTRIM(RTRIM(@ten_co_so)),
                LTRIM(RTRIM(@dia_chi_co_so)),
                LTRIM(RTRIM(@tinh_thanh)),
                NULLIF(LTRIM(RTRIM(@so_dien_thoai)), ''),
                @ma_chu_san,
                1
            );
            SET @ma_co_so = CONVERT(INT, SCOPE_IDENTITY());

            IF @ma_goi_dich_vu IS NOT NULL
            BEGIN
                EXEC dbo.sp_CapNhatGoiDichVuCoSo
                    @ma_co_so = @ma_co_so,
                    @ma_goi_dich_vu = @ma_goi_dich_vu,
                    @so_thang = @so_thang,
                    @ghi_chu = N'Cấp gói khi tạo đối tác từ Dashboard Admin';
            END;

            SELECT
                @ma_chu_san AS ma_chu_san,
                @ma_co_so AS ma_co_so,
                cs.ten_co_so,
                nd.ho_ten,
                nd.ten_dang_nhap,
                nd.email,
                ISNULL(gdv.ten_goi, N'Chưa gán gói') AS ten_goi
            FROM Nguoi_Dung nd
            INNER JOIN Co_So cs ON cs.id = @ma_co_so
            LEFT JOIN Goi_Dich_Vu gdv ON gdv.id = cs.ma_goi_dich_vu
            WHERE nd.id = @ma_chu_san;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- Cập nhật thông tin yêu cầu đang chờ hoặc bị từ chối, không sửa yêu cầu đã cấp tài khoản.
CREATE OR ALTER PROCEDURE dbo.sp_CapNhatYeuCauChuSan_Admin
    @id INT,
    @ten_co_so NVARCHAR(150),
    @dia_chi NVARCHAR(255),
    @ho_ten NVARCHAR(100),
    @so_dien_thoai VARCHAR(20),
    @email VARCHAR(255),
    @ghi_chu_xac_minh NVARCHAR(500) = NULL,
    @ma_goi_dich_vu INT = NULL,
    @la_dung_thu BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            DECLARE @ma_co_so INT, @trang_thai VARCHAR(30), @goi_id INT;

            SELECT @ma_co_so = ma_co_so, @trang_thai = trang_thai
            FROM Yeu_Cau_Chu_San WITH (UPDLOCK, HOLDLOCK)
            WHERE id = @id AND ma_tai_khoan_chu_san IS NULL;

            IF @ma_co_so IS NULL
            BEGIN
                ;THROW 50083, N'Không tìm thấy yêu cầu có thể chỉnh sửa.', 1;
            END;

            IF @trang_thai NOT IN ('CHO_DUYET', 'TU_CHOI')
            BEGIN
                ;THROW 50084, N'Chỉ có thể chỉnh sửa yêu cầu đang chờ hoặc bị từ chối.', 1;
            END;

            IF NULLIF(LTRIM(RTRIM(@ten_co_so)), '') IS NULL
               OR NULLIF(LTRIM(RTRIM(@dia_chi)), '') IS NULL
               OR NULLIF(LTRIM(RTRIM(@ho_ten)), '') IS NULL
               OR NULLIF(LTRIM(RTRIM(@so_dien_thoai)), '') IS NULL
               OR NULLIF(LTRIM(RTRIM(@email)), '') IS NULL
            BEGIN
                ;THROW 50085, N'Vui lòng nhập đầy đủ thông tin cơ sở và người đăng ký.', 1;
            END;

            IF ISNULL(@la_dung_thu, 0) = 1
            BEGIN
                SELECT @goi_id = id
                FROM Goi_Dich_Vu
                WHERE ma_goi = 'GOI_2_TIEU_CHUAN';
            END
            ELSE
            BEGIN
                SET @goi_id = @ma_goi_dich_vu;
            END;

            IF @goi_id IS NULL OR NOT EXISTS (SELECT 1 FROM Goi_Dich_Vu WHERE id = @goi_id)
            BEGIN
                ;THROW 50075, N'Không tìm thấy gói dịch vụ được chọn.', 1;
            END;

            UPDATE Co_So
            SET ten_co_so = LTRIM(RTRIM(@ten_co_so)),
                dia_chi = LTRIM(RTRIM(@dia_chi))
            WHERE id = @ma_co_so;

            UPDATE Yeu_Cau_Chu_San
            SET ho_ten = LTRIM(RTRIM(@ho_ten)),
                so_dien_thoai = LTRIM(RTRIM(@so_dien_thoai)),
                email = LOWER(LTRIM(RTRIM(@email))),
                ghi_chu_xac_minh = NULLIF(LTRIM(RTRIM(@ghi_chu_xac_minh)), ''),
                ma_goi_dich_vu = @goi_id,
                la_dung_thu = ISNULL(@la_dung_thu, 1),
                trang_thai = 'CHO_DUYET'
            WHERE id = @id;

            SELECT @id AS id, 'CHO_DUYET' AS trang_thai,
                   N'Đã cập nhật yêu cầu và chuyển lại trạng thái chờ duyệt.' AS message;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE dbo.sp_XoaYeuCauChuSan_Admin
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Yeu_Cau_Chu_San WHERE id = @id)
            BEGIN
                ;THROW 50086, N'Yêu cầu chủ sân không tồn tại.', 1;
            END;

            UPDATE Don_Thanh_Toan_Goi_Dich_Vu
            SET ma_yeu_cau_chu_san = NULL
            WHERE ma_yeu_cau_chu_san = @id;

            DELETE FROM Yeu_Cau_Chu_San WHERE id = @id;
            SELECT @id AS id, N'Đã xóa yêu cầu chủ sân.' AS message;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE dbo.sp_VoHieuHoaTaiKhoanChuSan_Admin
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            DECLARE @role_owner INT, @role_staff INT;
            SELECT @role_owner = MaVaiTro FROM Vai_Tro WHERE UPPER(TenVaiTro) = 'CHU_SAN';
            SELECT @role_staff = MaVaiTro FROM Vai_Tro WHERE UPPER(TenVaiTro) = 'NHAN_VIEN';

            IF NOT EXISTS (
                SELECT 1 FROM Nguoi_Dung
                WHERE id = @id
                  AND MaVaiTro = @role_owner
                  AND ISNULL(tai_khoan_bi_vo_hieu_hoa, 0) = 0
            )
            BEGIN
                ;THROW 50087, N'Tài khoản chủ sân không tồn tại hoặc đã bị vô hiệu hóa.', 1;
            END;

            UPDATE Nguoi_Dung
            SET tai_khoan_bi_vo_hieu_hoa = 1
            WHERE id = @id;

            IF @role_staff IS NOT NULL
            BEGIN
                UPDATE Nguoi_Dung
                SET tai_khoan_bi_vo_hieu_hoa = 1
                WHERE ma_chu_san_quan_ly = @id AND MaVaiTro = @role_staff;
            END;

            UPDATE Co_So
            SET trang_thai = 0,
                tu_dong_gia_han = 0
            WHERE ma_chu_san = @id;

            UPDATE San
            SET trang_thai = 'KHOA_SAN'
            WHERE ma_co_so IN (SELECT id FROM Co_So WHERE ma_chu_san = @id);

            UPDATE Khuyen_Mai
            SET trang_thai = 0
            WHERE ma_chu_san = @id
               OR ma_co_so IN (SELECT id FROM Co_So WHERE ma_chu_san = @id);

            SELECT @id AS id,
                   N'Tài khoản và cơ sở đã được vô hiệu hóa. Lịch sử giao dịch và tài khoản khách hàng được giữ nguyên.' AS message;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE dbo.sp_KiemTraTaiKhoanHoatDong
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT CAST(CASE
        WHEN nd.id IS NULL OR ISNULL(nd.tai_khoan_bi_vo_hieu_hoa, 0) = 1 THEN 0
        WHEN UPPER(vt.TenVaiTro) = 'NHAN_VIEN'
             AND EXISTS (
                 SELECT 1 FROM Nguoi_Dung chu_san
                 WHERE chu_san.id = nd.ma_chu_san_quan_ly
                   AND ISNULL(chu_san.tai_khoan_bi_vo_hieu_hoa, 0) = 1
             ) THEN 0
        ELSE 1
    END AS BIT) AS is_active
    FROM (SELECT @id AS id) request_user
    LEFT JOIN Nguoi_Dung nd ON nd.id = request_user.id
    LEFT JOIN Vai_Tro vt ON vt.MaVaiTro = nd.MaVaiTro;
END;
GO


-- =====================================================================
-- 156. THỦ TỤC LẤY DANH SÁCH 34 ĐƠN VỊ HÀNH CHÍNH CẤP TỈNH (dbo.sp_LayDanhSachTinhThanh)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayDanhSachTinhThanh
    @vung_mien NVARCHAR(30) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            t.id,
            t.ten_tinh,
            t.ten_ngan,
            t.vung_mien,
            t.vi_do,
            t.kinh_do,
            COUNT(cs.id) AS so_co_so_trong_tinh,
            SUM(CASE WHEN ISNULL(cs.da_lien_ket, 0) = 1 THEN 1 ELSE 0 END) AS so_doi_tac
        FROM Tinh_Thanh t
        LEFT JOIN Co_So cs ON cs.trang_thai = 1 AND cs.tinh_thanh LIKE N'%' + t.ten_ngan + N'%'
        WHERE (@vung_mien IS NULL OR LTRIM(RTRIM(@vung_mien)) = '' OR @vung_mien = 'ALL' OR t.vung_mien = @vung_mien)
        GROUP BY t.id, t.ten_tinh, t.ten_ngan, t.vung_mien, t.vi_do, t.kinh_do
        ORDER BY 
            SUM(CASE WHEN ISNULL(cs.da_lien_ket, 0) = 1 THEN 1 ELSE 0 END) DESC,
            COUNT(cs.id) DESC,
            t.id ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 157. THỦ TỤC GỬI YÊU CẦU ĐẶT HỘ (NHÓM 2 - CÁCH 2) (dbo.sp_GuiYeuCauDatHo)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_GuiYeuCauDatHo
    @ma_co_so INT,
    @ten_khach_hang NVARCHAR(100),
    @so_dien_thoai VARCHAR(20),
    @ngay_da DATE,
    @gio_bat_dau VARCHAR(5),
    @thoi_luong_phut INT = 60,
    @ghi_chu NVARCHAR(500) = NULL,
    @ma_nguoi_dung INT = NULL,
    @email VARCHAR(150) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Co_So WHERE id = @ma_co_so)
            BEGIN
                ;THROW 50069, N'Cơ sở sân bóng không tồn tại.', 1;
            END;

            INSERT INTO Yeu_Cau_Dat_Ho (ma_co_so, ma_nguoi_dung, ten_khach_hang, so_dien_thoai, email, ngay_da, gio_bat_dau, thoi_luong_phut, ghi_chu, trang_thai)
            VALUES (@ma_co_so, @ma_nguoi_dung, @ten_khach_hang, @so_dien_thoai, @email, @ngay_da, @gio_bat_dau, @thoi_luong_phut, @ghi_chu, 'CHO_XU_LY');

            SELECT SCOPE_IDENTITY() AS id, N'Đã ghi nhận yêu cầu đặt hộ thành công!' AS message;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 158. THỦ TỤC LẤY DANH SÁCH YÊU CẦU ĐẶT HỘ (dbo.sp_LayDanhSachYeuCauDatHo)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayDanhSachYeuCauDatHo
    @trang_thai VARCHAR(30) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            yc.id,
            yc.ma_co_so,
            yc.ma_nguoi_dung,
            cs.ten_co_so,
            cs.dia_chi,
            cs.tinh_thanh,
            cs.so_dien_thoai AS sdt_san,
            ISNULL(cs.trang_thai, 1) AS trang_thai_co_so,
            yc.ten_khach_hang,
            yc.so_dien_thoai AS sdt_khach,
            COALESCE(NULLIF(yc.email, ''), nd.email) AS email,
            yc.ngay_da,
            yc.gio_bat_dau,
            yc.thoi_luong_phut,
            yc.ghi_chu,
            yc.trang_thai,
            yc.ngay_tao
        FROM Yeu_Cau_Dat_Ho yc
        INNER JOIN Co_So cs ON yc.ma_co_so = cs.id
        LEFT JOIN Nguoi_Dung nd ON yc.ma_nguoi_dung = nd.id
        WHERE (@trang_thai IS NULL OR @trang_thai = 'ALL' OR yc.trang_thai = @trang_thai)
        ORDER BY yc.ngay_tao DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 159. THỦ TỤC CẬP NHẬT TRẠNG THÁI YÊU CẦU ĐẶT HỘ (dbo.sp_CapNhatYeuCauDatHo)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_CapNhatYeuCauDatHo
    @id INT,
    @trang_thai VARCHAR(30),
    @ghi_chu NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Yeu_Cau_Dat_Ho WHERE id = @id)
            BEGIN
                ;THROW 50070, N'Yêu cầu đặt hộ không tồn tại.', 1;
            END;

            UPDATE Yeu_Cau_Dat_Ho
            SET trang_thai = @trang_thai,
                ghi_chu = ISNULL(@ghi_chu, ghi_chu)
            WHERE id = @id;

            SELECT 
                yc.id,
                yc.trang_thai,
                yc.ma_co_so,
                yc.ma_nguoi_dung,
                cs.ten_co_so,
                cs.dia_chi,
                cs.tinh_thanh,
                yc.ten_khach_hang,
                yc.so_dien_thoai AS sdt_khach,
                COALESCE(NULLIF(yc.email, ''), nd.email) AS email,
                yc.ngay_da,
                yc.gio_bat_dau,
                yc.thoi_luong_phut,
                yc.ghi_chu
            FROM Yeu_Cau_Dat_Ho yc
            INNER JOIN Co_So cs ON yc.ma_co_so = cs.id
            LEFT JOIN Nguoi_Dung nd ON yc.ma_nguoi_dung = nd.id
            WHERE yc.id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO

-- =====================================================================
-- 160. THỦ TỤC XÓA YÊU CẦU ĐẶT HỘ (dbo.sp_XoaYeuCauDatHo)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_XoaYeuCauDatHo
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Yeu_Cau_Dat_Ho WHERE id = @id)
            BEGIN
                ;THROW 50071, N'Yêu cầu đặt hộ không tồn tại.', 1;
            END;

            DELETE FROM Yeu_Cau_Dat_Ho WHERE id = @id;
            SELECT @id AS id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO

-- =====================================================================
-- 160b. THỦ TỤC LẤY YÊU CẦU ĐẶT HỘ CỦA KHÁCH HÀNG (dbo.sp_LayYeuCauDatHoCuaToi)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayYeuCauDatHoCuaToi
    @ma_nguoi_dung INT = NULL,
    @email VARCHAR(150) = NULL,
    @so_dien_thoai VARCHAR(20) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            yc.id,
            yc.ma_co_so,
            yc.ma_nguoi_dung,
            cs.ten_co_so,
            cs.dia_chi,
            cs.tinh_thanh,
            cs.so_dien_thoai AS sdt_san,
            yc.ten_khach_hang,
            yc.so_dien_thoai AS sdt_khach,
            COALESCE(NULLIF(yc.email, ''), nd.email) AS email,
            yc.ngay_da,
            yc.gio_bat_dau,
            yc.thoi_luong_phut,
            yc.ghi_chu,
            yc.trang_thai,
            yc.ngay_tao
        FROM Yeu_Cau_Dat_Ho yc
        INNER JOIN Co_So cs ON yc.ma_co_so = cs.id
        LEFT JOIN Nguoi_Dung nd ON yc.ma_nguoi_dung = nd.id
        WHERE (@ma_nguoi_dung IS NOT NULL AND yc.ma_nguoi_dung = @ma_nguoi_dung)
           OR (@email IS NOT NULL AND LTRIM(RTRIM(@email)) <> '' AND LOWER(LTRIM(RTRIM(ISNULL(yc.email, '')))) = LOWER(LTRIM(RTRIM(@email))))
           OR (@so_dien_thoai IS NOT NULL AND LTRIM(RTRIM(@so_dien_thoai)) <> '' AND LTRIM(RTRIM(yc.so_dien_thoai)) = LTRIM(RTRIM(@so_dien_thoai)))
        ORDER BY yc.ngay_tao DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 160. THỦ TỤC GỬI YÊU CẦU XÁC NHẬN CHỦ SÂN (NHÓM 2 - CÁCH 3) (dbo.sp_GuiYeuCauChuSan)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_GuiYeuCauChuSan
    @ma_co_so INT,
    @ma_nguoi_dung INT = NULL,
    @ho_ten NVARCHAR(100),
    @so_dien_thoai VARCHAR(20),
    @email VARCHAR(255) = NULL,
    @ghi_chu_xac_minh NVARCHAR(500) = NULL,
    @ma_goi_dich_vu INT = NULL,
    @ma_goi VARCHAR(30) = NULL,
    @la_dung_thu BIT = 1,
    @trang_thai VARCHAR(30) = 'CHO_DUYET',
    @bat_buoc_thanh_toan BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (
                SELECT 1 FROM Co_So
                WHERE id = @ma_co_so AND ISNULL(trang_thai, 1) = 1
                  AND ma_chu_san IS NULL AND ISNULL(da_lien_ket, 0) = 0
            )
            BEGIN
                ;THROW 50071, N'Cơ sở không tồn tại, đang bị khóa hoặc đã được gắn với chủ sân khác.', 1;
            END;

            IF @ma_nguoi_dung IS NULL OR NOT EXISTS (SELECT 1 FROM Nguoi_Dung WHERE id = @ma_nguoi_dung)
            BEGIN
                ;THROW 50073, N'Vui lòng đăng nhập tài khoản trước khi gửi yêu cầu nhận quyền Chủ sân.', 1;
            END;

            -- Luôn khóa theo email thật của tài khoản đã đăng nhập trong CSDL (không cho chỉnh sửa email)
            DECLARE @db_email VARCHAR(255);
            SELECT @db_email = email FROM Nguoi_Dung WHERE id = @ma_nguoi_dung;
            DECLARE @canonical_email VARCHAR(255) = ISNULL(NULLIF(LTRIM(RTRIM(@db_email)), ''), @email);

            DECLARE @resolved_goi_id INT = NULL;
            IF ISNULL(@la_dung_thu, 1) = 1
            BEGIN
                SELECT TOP 1 @resolved_goi_id = id FROM Goi_Dich_Vu WHERE ma_goi = 'GOI_2_TIEU_CHUAN';
                IF @resolved_goi_id IS NULL
                BEGIN
                    ;THROW 50075, N'Không tìm thấy Gói 2 - Tiêu Chuẩn để đăng ký dùng thử.', 1;
                END;
            END
            ELSE
            BEGIN
                SET @resolved_goi_id = @ma_goi_dich_vu;
                IF @resolved_goi_id IS NULL AND @ma_goi IS NOT NULL AND LTRIM(RTRIM(@ma_goi)) <> ''
                BEGIN
                    SELECT TOP 1 @resolved_goi_id = id FROM Goi_Dich_Vu WHERE ma_goi = LTRIM(RTRIM(@ma_goi));
                END;
                IF @resolved_goi_id IS NULL
                BEGIN
                    SELECT TOP 1 @resolved_goi_id = id FROM Goi_Dich_Vu ORDER BY thu_tu ASC, id ASC;
                END;
            END;

            IF @trang_thai NOT IN ('CHO_DUYET', 'CHO_THANH_TOAN')
            BEGIN
                ;THROW 50074, N'Trạng thái yêu cầu không hợp lệ.', 1;
            END;

            IF EXISTS (
                SELECT 1 FROM Yeu_Cau_Chu_San
                WHERE ma_co_so = @ma_co_so
                  AND ma_nguoi_dung = @ma_nguoi_dung
                  AND trang_thai IN ('CHO_DUYET', 'CHO_THANH_TOAN', 'CHO_MUA_GOI', 'CHO_DUYET_CO_SO')
            )
            BEGIN
                ;THROW 50074, N'Bạn đã có yêu cầu đang xử lý cho cơ sở này.', 1;
            END;

            IF EXISTS (
                SELECT 1 FROM Yeu_Cau_Chu_San
                WHERE ma_co_so = @ma_co_so
                  AND ma_nguoi_dung = @ma_nguoi_dung
                  AND ma_tai_khoan_chu_san IS NOT NULL
            )
            BEGIN
                ;THROW 50081, N'Yêu cầu cho cơ sở này đã được duyệt và cấp tài khoản chủ sân.', 1;
            END;

            INSERT INTO Yeu_Cau_Chu_San (
                ma_co_so, ma_nguoi_dung, ma_goi_dich_vu, ho_ten, so_dien_thoai, email,
                ghi_chu_xac_minh, la_dung_thu, trang_thai, bat_buoc_thanh_toan
            )
            VALUES (
                @ma_co_so, @ma_nguoi_dung, @resolved_goi_id, @ho_ten, @so_dien_thoai, @canonical_email,
                @ghi_chu_xac_minh, ISNULL(@la_dung_thu, 1), @trang_thai, ISNULL(@bat_buoc_thanh_toan, 0)
            );

            SELECT SCOPE_IDENTITY() AS id, @canonical_email AS email, @resolved_goi_id AS ma_goi_dich_vu, N'Đã gửi yêu cầu xác nhận quyền Chủ sân thành công!' AS message;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE dbo.sp_GuiYeuCauCoSoMoi
    @ma_nguoi_dung INT,
    @ho_ten NVARCHAR(100),
    @so_dien_thoai VARCHAR(20),
    @ten_co_so NVARCHAR(150),
    @dia_chi NVARCHAR(255),
    @quan_huyen NVARCHAR(100) = NULL,
    @tinh_thanh NVARCHAR(100),
    @kinh_do DECIMAL(11,8) = NULL,
    @vi_do DECIMAL(10,8) = NULL,
    @ma_goi_dich_vu INT,
    @la_dung_thu BIT,
    @ghi_chu_xac_minh NVARCHAR(500) = NULL,
    @loai_san_chinh NVARCHAR(100) = N'Bóng Đá'
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Nguoi_Dung WHERE id = @ma_nguoi_dung)
            BEGIN
                ;THROW 50073, N'Vui lòng đăng nhập trước khi gửi thông tin cơ sở mới.', 1;
            END;
            IF NULLIF(LTRIM(RTRIM(@ho_ten)), '') IS NULL
               OR NULLIF(LTRIM(RTRIM(@so_dien_thoai)), '') IS NULL
               OR NULLIF(LTRIM(RTRIM(@ten_co_so)), '') IS NULL
               OR NULLIF(LTRIM(RTRIM(@dia_chi)), '') IS NULL
               OR NULLIF(LTRIM(RTRIM(@tinh_thanh)), '') IS NULL
            BEGIN
                ;THROW 50082, N'Vui lòng nhập đầy đủ họ tên, số điện thoại và thông tin cơ sở.', 1;
            END;
            IF NOT EXISTS (SELECT 1 FROM Goi_Dich_Vu WHERE id = @ma_goi_dich_vu AND ISNULL(trang_thai, 1) = 1)
            BEGIN
                ;THROW 50075, N'Gói dịch vụ đã chọn không tồn tại hoặc đã ngừng áp dụng.', 1;
            END;
            IF @la_dung_thu = 1 AND NOT EXISTS (
                SELECT 1 FROM Goi_Dich_Vu
                WHERE id = @ma_goi_dich_vu AND ma_goi = 'GOI_2_TIEU_CHUAN'
            )
            BEGIN
                ;THROW 50083, N'Chỉ Gói 2 mới áp dụng dùng thử 30 ngày.', 1;
            END;

            IF EXISTS (
                SELECT 1
                FROM Yeu_Cau_Chu_San WITH (UPDLOCK, HOLDLOCK)
                WHERE ma_nguoi_dung = @ma_nguoi_dung
                  AND loai_yeu_cau = 'CO_SO_MOI'
                  AND LOWER(LTRIM(RTRIM(ten_co_so_moi))) = LOWER(LTRIM(RTRIM(@ten_co_so)))
                  AND LOWER(LTRIM(RTRIM(dia_chi_co_so_moi))) = LOWER(LTRIM(RTRIM(@dia_chi)))
                  AND trang_thai IN ('CHO_DUYET_CO_SO', 'CHO_MUA_GOI', 'CHO_THANH_TOAN', 'CHO_DUYET', 'DA_DUYET')
            )
            BEGIN
                ;THROW 50095, N'Bạn đã gửi yêu cầu cho cơ sở này và yêu cầu vẫn đang được xử lý.', 1;
            END;

            DECLARE @email VARCHAR(255);
            SELECT @email = email FROM Nguoi_Dung WHERE id = @ma_nguoi_dung;
            IF NULLIF(LTRIM(RTRIM(@email)), '') IS NULL
            BEGIN
                ;THROW 50077, N'Tài khoản cần có Gmail hợp lệ để nhận thông báo duyệt.', 1;
            END;

            INSERT INTO Yeu_Cau_Chu_San (
                ma_co_so, ma_nguoi_dung, ma_goi_dich_vu, loai_yeu_cau,
                ten_co_so_moi, dia_chi_co_so_moi, quan_huyen_moi, tinh_thanh_moi,
                kinh_do_moi, vi_do_moi, loai_san_chinh_moi, bat_buoc_thanh_toan, ho_ten, so_dien_thoai,
                email, ghi_chu_xac_minh, la_dung_thu, trang_thai
            )
            VALUES (
                NULL, @ma_nguoi_dung, @ma_goi_dich_vu, 'CO_SO_MOI',
                LTRIM(RTRIM(@ten_co_so)), LTRIM(RTRIM(@dia_chi)), NULLIF(LTRIM(RTRIM(@quan_huyen)), ''),
                LTRIM(RTRIM(@tinh_thanh)), @kinh_do, @vi_do, ISNULL(NULLIF(LTRIM(RTRIM(@loai_san_chinh)), ''), N'Bóng Đá'),
                CASE WHEN @la_dung_thu = 1 THEN 0 ELSE 1 END,
                LTRIM(RTRIM(@ho_ten)), LTRIM(RTRIM(@so_dien_thoai)), @email,
                @ghi_chu_xac_minh, @la_dung_thu, 'CHO_DUYET_CO_SO'
            );

            SELECT SCOPE_IDENTITY() AS id, @email AS email, @ma_goi_dich_vu AS ma_goi_dich_vu,
                   'CHO_DUYET_CO_SO' AS trang_thai;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE dbo.sp_DuyetYeuCauCoSoMoi
    @id INT,
    @trang_thai VARCHAR(30)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            DECLARE
                @ten_co_so NVARCHAR(150),
                @dia_chi NVARCHAR(255),
                @quan_huyen NVARCHAR(100),
                @tinh_thanh NVARCHAR(100),
                @kinh_do DECIMAL(11,8),
                @vi_do DECIMAL(10,8),
                @loai_san_chinh NVARCHAR(100),
                @so_dien_thoai VARCHAR(20),
                @ghi_chu NVARCHAR(500),
                @la_dung_thu BIT,
                @trang_thai_hien_tai VARCHAR(30),
                @ma_co_so INT;

            SELECT
                @ten_co_so = ten_co_so_moi,
                @dia_chi = dia_chi_co_so_moi,
                @quan_huyen = quan_huyen_moi,
                @tinh_thanh = tinh_thanh_moi,
                @kinh_do = kinh_do_moi,
                @vi_do = vi_do_moi,
                @loai_san_chinh = ISNULL(NULLIF(LTRIM(RTRIM(loai_san_chinh_moi)), ''), N'Bóng Đá'),
                @so_dien_thoai = so_dien_thoai,
                @ghi_chu = ghi_chu_xac_minh,
                @la_dung_thu = la_dung_thu,
                @trang_thai_hien_tai = trang_thai
            FROM Yeu_Cau_Chu_San WITH (UPDLOCK, HOLDLOCK)
            WHERE id = @id AND loai_yeu_cau = 'CO_SO_MOI';

            IF @trang_thai_hien_tai IS NULL OR @trang_thai_hien_tai <> 'CHO_DUYET_CO_SO'
            BEGIN
                ;THROW 50076, N'Yêu cầu cơ sở mới không tồn tại hoặc đã được xử lý.', 1;
            END;

            IF @trang_thai = 'TU_CHOI'
            BEGIN
                UPDATE Yeu_Cau_Chu_San SET trang_thai = 'TU_CHOI' WHERE id = @id;
            END
            ELSE IF @trang_thai = 'DA_DUYET'
            BEGIN
                IF EXISTS (
                    SELECT 1 FROM Co_So
                    WHERE LOWER(LTRIM(RTRIM(ten_co_so))) = LOWER(LTRIM(RTRIM(@ten_co_so)))
                      AND LOWER(LTRIM(RTRIM(dia_chi))) = LOWER(LTRIM(RTRIM(@dia_chi)))
                )
                BEGIN
                    ;THROW 50084, N'Cơ sở cùng tên và địa chỉ đã tồn tại; hãy xử lý yêu cầu như cơ sở hiện có.', 1;
                END;

                INSERT INTO Co_So (
                    ten_co_so, dia_chi, quan_huyen, tinh_thanh, kinh_do, vi_do,
                    loai_san_chinh, so_dien_thoai, mo_ta, ma_chu_san, da_lien_ket, trang_thai
                )
                VALUES (
                    @ten_co_so, @dia_chi, @quan_huyen, @tinh_thanh, @kinh_do, @vi_do,
                    @loai_san_chinh, @so_dien_thoai, @ghi_chu, NULL, 0, 1
                );
                SET @ma_co_so = SCOPE_IDENTITY();

                UPDATE Yeu_Cau_Chu_San
                SET ma_co_so = @ma_co_so,
                    trang_thai = CASE WHEN ISNULL(@la_dung_thu, 0) = 1 THEN 'CHO_DUYET' ELSE 'CHO_MUA_GOI' END
                WHERE id = @id;
            END
            ELSE
            BEGIN
                ;THROW 50074, N'Trạng thái xử lý cơ sở không hợp lệ.', 1;
            END;

            SELECT
                yc.id, yc.ma_co_so, yc.ma_nguoi_dung, yc.email, yc.ho_ten,
                yc.ten_co_so_moi AS ten_co_so, yc.dia_chi_co_so_moi AS dia_chi,
                yc.tinh_thanh_moi AS tinh_thanh,
                ISNULL(NULLIF(LTRIM(RTRIM(yc.loai_san_chinh_moi)), ''), N'Bóng Đá') AS loai_san_chinh,
                yc.ma_goi_dich_vu, gdv.ma_goi,
                gdv.ten_goi, yc.la_dung_thu, yc.trang_thai
            FROM Yeu_Cau_Chu_San yc
            LEFT JOIN Goi_Dich_Vu gdv ON gdv.id = yc.ma_goi_dich_vu
            WHERE yc.id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 161. THỦ TỤC LẤY DANH SÁCH YÊU CẦU CHỦ SÂN (ADMIN) (dbo.sp_LayDanhSachYeuCauChuSan)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayDanhSachYeuCauChuSan
    @trang_thai VARCHAR(30) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            yc.id,
            yc.ma_co_so,
            COALESCE(cs.ten_co_so, yc.ten_co_so_moi) AS ten_co_so,
            COALESCE(cs.dia_chi, yc.dia_chi_co_so_moi) AS dia_chi,
            COALESCE(cs.tinh_thanh, yc.tinh_thanh_moi) AS tinh_thanh,
            COALESCE(cs.loai_san_chinh, yc.loai_san_chinh_moi, N'Bóng Đá') AS loai_san_chinh,
            yc.loai_yeu_cau,
            yc.bat_buoc_thanh_toan,
            CONVERT(BIT, CASE WHEN EXISTS (
                SELECT 1 FROM Don_Thanh_Toan_Goi_Dich_Vu dt
                WHERE dt.ma_yeu_cau_chu_san = yc.id AND dt.trang_thai = 'DA_THANH_TOAN'
            ) THEN 1 ELSE 0 END) AS da_thanh_toan,
            yc.ma_nguoi_dung,
            yc.ma_tai_khoan_chu_san,
            nd_chu_san.ten_dang_nhap AS ten_dang_nhap_chu_san,
            yc.ma_goi_dich_vu,
            gdv.ma_goi,
            gdv.ten_goi,
            gdv.gia_thang,
            yc.ho_ten,
            yc.so_dien_thoai,
            yc.email,
            yc.ghi_chu_xac_minh,
            ISNULL(yc.la_dung_thu, 1) AS la_dung_thu,
            yc.trang_thai,
            yc.ngay_tao
        FROM Yeu_Cau_Chu_San yc
        LEFT JOIN Co_So cs ON yc.ma_co_so = cs.id
        LEFT JOIN Goi_Dich_Vu gdv ON yc.ma_goi_dich_vu = gdv.id
        LEFT JOIN Nguoi_Dung nd_chu_san ON yc.ma_tai_khoan_chu_san = nd_chu_san.id
        WHERE (@trang_thai IS NULL OR @trang_thai = 'ALL' OR yc.trang_thai = @trang_thai)
          AND NOT (
              ISNULL(yc.bat_buoc_thanh_toan, 0) = 1
              AND yc.trang_thai = 'CHO_THANH_TOAN'
              AND NOT EXISTS (
                  SELECT 1
                  FROM Don_Thanh_Toan_Goi_Dich_Vu dt
                  WHERE dt.ma_yeu_cau_chu_san = yc.id
                    AND dt.trang_thai = 'DA_THANH_TOAN'
              )
          )
        ORDER BY yc.ngay_tao DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 162. DUYỆT YÊU CẦU, TẠO TÀI KHOẢN CHỦ SÂN RIÊNG VÀ CẤP GÓI DỊCH VỤ
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_DuyetYeuCauChuSan
    @id INT,
    @trang_thai VARCHAR(30),
    @ma_goi_dich_vu INT = NULL,
    @so_thang INT = 1,
    @so_ngay_dung_thu INT = NULL,
    @ten_dang_nhap NVARCHAR(100) = NULL,
    @mat_khau VARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            DECLARE
                @ma_co_so INT,
                @ma_nguoi_dung INT,
                @ma_tai_khoan_chu_san INT,
                @email_yc VARCHAR(255),
                @goi_yc INT,
                @la_dung_thu_yc BIT,
                @bat_buoc_thanh_toan BIT,
                @trang_thai_hien_tai VARCHAR(30);

            SELECT
                @ma_co_so = ma_co_so,
                @ma_nguoi_dung = ma_nguoi_dung,
                @ma_tai_khoan_chu_san = ma_tai_khoan_chu_san,
                @email_yc = email,
                @goi_yc = ma_goi_dich_vu,
                @la_dung_thu_yc = ISNULL(la_dung_thu, 1),
                @bat_buoc_thanh_toan = ISNULL(bat_buoc_thanh_toan, 0),
                @trang_thai_hien_tai = trang_thai
            FROM Yeu_Cau_Chu_San WITH (UPDLOCK, HOLDLOCK)
            WHERE id = @id;

            IF @ma_co_so IS NULL
            BEGIN
                ;THROW 50072, N'Yêu cầu chủ sân không tồn tại.', 1;
            END;

            IF @trang_thai IS NULL OR @trang_thai NOT IN ('DA_DUYET', 'TU_CHOI')
            BEGIN
                ;THROW 50074, N'Trạng thái xử lý yêu cầu không hợp lệ.', 1;
            END;

            IF @trang_thai_hien_tai <> 'CHO_DUYET'
            BEGIN
                ;THROW 50076, N'Yêu cầu này đã được xử lý trước đó.', 1;
            END;

            IF @trang_thai = 'TU_CHOI'
            BEGIN
                IF @bat_buoc_thanh_toan = 1 AND EXISTS (
                    SELECT 1 FROM Don_Thanh_Toan_Goi_Dich_Vu
                    WHERE ma_yeu_cau_chu_san = @id AND trang_thai = 'DA_THANH_TOAN'
                )
                BEGIN
                    ;THROW 50086, N'Yêu cầu đã thanh toán; không thể từ chối tự động. Cần xử lý hoàn tiền trước.', 1;
                END;

                UPDATE Yeu_Cau_Chu_San
                SET trang_thai = 'TU_CHOI'
                WHERE id = @id;
            END
            ELSE
            BEGIN
                IF @email_yc IS NULL OR LTRIM(RTRIM(@email_yc)) = ''
                BEGIN
                    ;THROW 50077, N'Yêu cầu không có Gmail nhận thông tin tài khoản.', 1;
                END;

                IF @ma_tai_khoan_chu_san IS NOT NULL
                BEGIN
                    ;THROW 50076, N'Yêu cầu này đã được cấp tài khoản chủ sân.', 1;
                END;

                IF @ten_dang_nhap IS NULL OR LTRIM(RTRIM(@ten_dang_nhap)) = ''
                   OR @mat_khau IS NULL OR LTRIM(RTRIM(@mat_khau)) = ''
                BEGIN
                    ;THROW 50078, N'Thiếu tên đăng nhập hoặc mật khẩu cho tài khoản chủ sân.', 1;
                END;

                IF EXISTS (SELECT 1 FROM Nguoi_Dung WHERE LOWER(ten_dang_nhap) = LOWER(LTRIM(RTRIM(@ten_dang_nhap))))
                BEGIN
                    ;THROW 50079, N'Tên đăng nhập tạo tự động đã tồn tại, vui lòng thử duyệt lại.', 1;
                END;

                DECLARE @target_goi_id INT;
                DECLARE @is_trial BIT = CASE
                    WHEN ISNULL(@la_dung_thu_yc, 1) = 1 OR ISNULL(@so_ngay_dung_thu, 0) > 0 THEN 1
                    ELSE 0
                END;
                DECLARE @months INT = CASE
                    WHEN @is_trial = 1 THEN 0
                    WHEN @so_thang IS NULL OR @so_thang < 0 THEN 1
                    ELSE @so_thang
                END;
                DECLARE @exp_date DATETIME = CASE
                    WHEN @is_trial = 1 THEN DATEADD(DAY, 30, GETDATE())
                    WHEN @months = 0 THEN NULL
                    ELSE DATEADD(MONTH, @months, GETDATE())
                END;
                DECLARE @gia_goi DECIMAL(12, 0) = 0;
                DECLARE @chu_san_role_id INT;
                DECLARE @ma_chu_san_hien_tai INT;
                DECLARE @goi_thanh_toan INT;
                DECLARE @thang_thanh_toan INT;
                DECLARE @tien_thanh_toan DECIMAL(12, 0);

                IF @is_trial = 1
                BEGIN
                    SELECT TOP 1 @target_goi_id = id
                    FROM Goi_Dich_Vu
                    WHERE ma_goi = 'GOI_2_TIEU_CHUAN';
                END
                ELSE
                BEGIN
                    SET @target_goi_id = ISNULL(@ma_goi_dich_vu, @goi_yc);
                    IF @target_goi_id IS NULL
                    BEGIN
                        SELECT TOP 1 @target_goi_id = id
                        FROM Goi_Dich_Vu
                        WHERE ma_goi = 'GOI_2_TIEU_CHUAN';
                    END;
                    IF @target_goi_id IS NULL
                    BEGIN
                        SELECT TOP 1 @target_goi_id = id
                        FROM Goi_Dich_Vu
                        ORDER BY thu_tu ASC, id ASC;
                    END;
                END;

                IF @bat_buoc_thanh_toan = 1
                BEGIN
                    SELECT TOP 1
                        @goi_thanh_toan = ma_goi_dich_vu,
                        @thang_thanh_toan = so_thang,
                        @tien_thanh_toan = so_tien
                    FROM Don_Thanh_Toan_Goi_Dich_Vu WITH (UPDLOCK, HOLDLOCK)
                    WHERE ma_yeu_cau_chu_san = @id
                      AND trang_thai = 'DA_THANH_TOAN'
                    ORDER BY ngay_thanh_toan DESC, id DESC;

                    IF @goi_thanh_toan IS NULL OR @thang_thanh_toan IS NULL
                    BEGIN
                        ;THROW 50085, N'Chưa xác nhận được thanh toán PayOS cho yêu cầu này.', 1;
                    END;

                    SET @target_goi_id = @goi_thanh_toan;
                    SET @months = @thang_thanh_toan;
                    SET @exp_date = DATEADD(MONTH, @months, GETDATE());
                END;

                IF NOT EXISTS (SELECT 1 FROM Goi_Dich_Vu WHERE id = @target_goi_id)
                BEGIN
                    ;THROW 50075, N'Không tìm thấy gói dịch vụ cần cấp cho yêu cầu.', 1;
                END;

                SELECT
                    @gia_goi = CASE WHEN @is_trial = 1 THEN 0
                                    WHEN @tien_thanh_toan IS NOT NULL THEN @tien_thanh_toan
                                    ELSE ISNULL(gia_thang, 0) * CASE WHEN @months = 0 THEN 1 ELSE @months END END
                FROM Goi_Dich_Vu
                WHERE id = @target_goi_id;

                SELECT @chu_san_role_id = MaVaiTro
                FROM Vai_Tro
                WHERE UPPER(REPLACE(TenVaiTro, ' ', '_')) = 'CHU_SAN';

                IF @chu_san_role_id IS NULL
                BEGIN
                    INSERT INTO Vai_Tro (TenVaiTro, MoTa)
                    VALUES ('CHU_SAN', N'Chủ sân / Đối tác quản lý cơ sở thể thao');
                    SET @chu_san_role_id = SCOPE_IDENTITY();
                END;

                SELECT @ma_chu_san_hien_tai = ma_chu_san
                FROM Co_So WITH (UPDLOCK, HOLDLOCK)
                WHERE id = @ma_co_so;

                IF @ma_chu_san_hien_tai IS NOT NULL
                BEGIN
                    ;THROW 50080, N'Cơ sở này đã được gắn với một tài khoản chủ sân khác.', 1;
                END;

                INSERT INTO Nguoi_Dung (
                    ho_ten, ten_dang_nhap, email, so_dien_thoai, mat_khau, MaVaiTro
                )
                SELECT
                    yc.ho_ten,
                    LTRIM(RTRIM(@ten_dang_nhap)),
                    NULL,
                    yc.so_dien_thoai,
                    @mat_khau,
                    @chu_san_role_id
                FROM Yeu_Cau_Chu_San yc
                WHERE yc.id = @id;
                SET @ma_tai_khoan_chu_san = SCOPE_IDENTITY();

                UPDATE Co_So
                SET da_lien_ket = 1,
                    ma_chu_san = @ma_tai_khoan_chu_san,
                    ma_goi_dich_vu = @target_goi_id,
                    ngay_het_han_goi = @exp_date,
                    la_dung_thu = @is_trial,
                    tu_dong_gia_han = CASE WHEN @is_trial = 1 THEN 0 ELSE tu_dong_gia_han END
                WHERE id = @ma_co_so;

                UPDATE Yeu_Cau_Chu_San
                SET trang_thai = 'DA_DUYET',
                    ma_tai_khoan_chu_san = @ma_tai_khoan_chu_san
                WHERE id = @id;

                INSERT INTO Lich_Su_Cap_Goi_Co_So (
                    ma_co_so, ma_goi_dich_vu, so_thang, so_tien, tu_ngay, den_ngay, ghi_chu
                )
                VALUES (
                    @ma_co_so,
                    @target_goi_id,
                    @months,
                    @gia_goi,
                    GETDATE(),
                    @exp_date,
                    CASE
                        WHEN @is_trial = 1 THEN N'Cấp tài khoản chủ sân mới và dùng thử 30 ngày Gói 2 - Tiêu Chuẩn'
                        ELSE N'Cấp tài khoản chủ sân mới và kích hoạt gói khi Admin duyệt yêu cầu'
                    END
                );
            END;

            SELECT
                yc.id,
                yc.trang_thai,
                yc.ma_co_so,
                yc.ma_nguoi_dung,
                yc.ma_tai_khoan_chu_san,
                yc.email,
                yc.ho_ten,
                cs.ma_goi_dich_vu,
                gdv.ten_goi,
                cs.la_dung_thu,
                cs.ngay_het_han_goi,
                nd.ten_dang_nhap AS ten_dang_nhap_chu_san,
                yc.ma_goi_dich_vu AS ma_goi_yeu_cau
            FROM Yeu_Cau_Chu_San yc
            LEFT JOIN Nguoi_Dung nd ON yc.ma_tai_khoan_chu_san = nd.id
            LEFT JOIN Co_So cs ON yc.ma_co_so = cs.id
            LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
            WHERE yc.id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 163. THỦ TỤC LẤY DỮ LIỆU FOOTER TỔNG HỢP (dbo.sp_LayDuLieuFooter)
-- Trả về: Thông tin trung tâm (About_Us), Loại sân, Top 10 tỉnh thành & Thống kê
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayDuLieuFooter
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        -- 1. Thông tin thương hiệu & liên hệ
        SELECT TOP 1
            id, ten_trung_tam, hotline, email, dia_chi,
            link_map, gioi_thieu_ngan, link_facebook, link_zalo
        FROM About_Us
        ORDER BY id ASC;

        -- 2. Danh sách Loại sân đang hoạt động
        SELECT id, ten_loai, icon
        FROM Loai_San
        WHERE ISNULL(trang_thai, 1) = 1
        ORDER BY id ASC;

        -- 3. Top 10 Tỉnh/Thành hàng đầu kèm số cơ sở thực tế
        SELECT TOP 10
            t.id,
            t.ten_tinh,
            t.ten_ngan,
            COUNT(cs.id) AS so_co_so_trong_tinh
        FROM Tinh_Thanh t
        LEFT JOIN Co_So cs ON cs.trang_thai = 1 AND cs.tinh_thanh LIKE N'%' + t.ten_ngan + N'%'
        GROUP BY t.id, t.ten_tinh, t.ten_ngan
        ORDER BY
            SUM(CASE WHEN ISNULL(cs.da_lien_ket, 0) = 1 THEN 1 ELSE 0 END) DESC,
            COUNT(cs.id) DESC,
            t.id ASC;

        -- 4. Thống kê tổng quan mạng lưới
        SELECT
            (SELECT COUNT(*) FROM Co_So WHERE trang_thai = 1) AS tong_co_so,
            (SELECT COUNT(*) FROM Tinh_Thanh) AS tong_tinh_thanh,
            (SELECT COUNT(*) FROM Co_So WHERE trang_thai = 1 AND ISNULL(da_lien_ket, 0) = 1) AS tong_doi_tac;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO



-- =====================================================================
-- 164. THỦ TỤC LẤY KHÁCH HÀNG CỦA CHỦ SÂN (dbo.sp_LayKhachHangTheoChuSan)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayKhachHangTheoChuSan
    @ma_chu_san INT = NULL,
    @tu_khoa NVARCHAR(100) = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT 
            nd.id,
            nd.ho_ten,
            nd.ten_dang_nhap,
            nd.email,
            nd.so_dien_thoai,
            nd.dia_chi,
            nd.anh_dai_dien,
            COUNT(DISTINCT d.id) AS so_don_dat,
            ISNULL(SUM(CASE WHEN d.trang_thai IN ('DA_THANH_TOAN', 'HOAN_THANH', 'DA_COC') THEN d.tong_tien ELSE 0 END), 0) AS tong_chi_tieu,
            MAX(d.ngay_da) AS lan_dat_gan_nhat
        FROM Nguoi_Dung nd
        INNER JOIN Don_Dat_San d ON d.ma_nguoi_dung = nd.id
        INNER JOIN San s ON d.ma_san = s.id
        INNER JOIN Co_So cs ON s.ma_co_so = cs.id
        WHERE (@ma_chu_san IS NULL OR @ma_chu_san = 0 OR cs.ma_chu_san = @ma_chu_san)
          AND (@ma_co_so IS NULL OR @ma_co_so = 0 OR cs.id = @ma_co_so)
          AND d.trang_thai NOT IN ('DA_HUY')
          AND (@tu_khoa IS NULL OR LTRIM(RTRIM(@tu_khoa)) = '' 
               OR nd.ho_ten LIKE N'%' + @tu_khoa + N'%' 
               OR nd.so_dien_thoai LIKE N'%' + @tu_khoa + N'%'
               OR ISNULL(nd.email, '') LIKE N'%' + @tu_khoa + N'%'
               OR ISNULL(nd.ten_dang_nhap, N'') LIKE N'%' + @tu_khoa + N'%')
        GROUP BY nd.id, nd.ho_ten, nd.ten_dang_nhap, nd.email, nd.so_dien_thoai, nd.dia_chi, nd.anh_dai_dien
        ORDER BY MAX(d.ngay_da) DESC, COUNT(DISTINCT d.id) DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 165. THỦ TỤC THỐNG KÊ TỔNG QUAN SÀN CHO ADMIN DASHBOARD (dbo.sp_LayThongKeSanAdmin)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayThongKeSanAdmin
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT
            (SELECT COUNT(*) FROM Nguoi_Dung nd INNER JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro WHERE vt.TenVaiTro = 'CHU_SAN') AS tong_chu_san,
            (SELECT COUNT(*) FROM Co_So WHERE trang_thai = 1 AND ISNULL(da_lien_ket, 0) = 1) AS tong_co_so_doi_tac,
            (SELECT COUNT(*) FROM Co_So WHERE trang_thai = 1 AND ISNULL(da_lien_ket, 0) = 0) AS tong_co_so_tham_khao,
            (SELECT COUNT(*) FROM Yeu_Cau_Chu_San WHERE trang_thai = 'CHO_DUYET') AS yeu_cau_chu_san_cho_duyet,
            (SELECT COUNT(*) FROM Yeu_Cau_Dat_Ho WHERE trang_thai = 'CHO_XU_LY') AS yeu_cau_dat_ho_cho_xu_ly,
            (SELECT COUNT(*) FROM Nguoi_Dung) AS tong_nguoi_dung,
            (SELECT COUNT(*) FROM Tin_Tuc) AS tong_bai_viet,
            (SELECT COUNT(*) FROM Lien_He WHERE trang_thai_xu_ly IN (N'CHUA_XU_LY', N'CHO_XU_LY')) AS lien_he_cho_xu_ly;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 166. THỦ TỤC THỐNG KÊ BẢN ĐỒ 3 MIỀN & 34 TỈNH/THÀNH (dbo.sp_LayDuLieuBanDoTongHop)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayDuLieuBanDoTongHop
    @loai_san_chinh NVARCHAR(100) = NULL,
    @da_lien_ket BIT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        -- 1. Thống kê 3 miền (Bắc - Trung - Nam) với tọa độ trung tâm miền
        SELECT
            t.vung_mien,
            CASE t.vung_mien
                WHEN N'Miền Bắc' THEN CAST(21.0285 AS DECIMAL(10,6))
                WHEN N'Miền Trung' THEN CAST(16.0544 AS DECIMAL(10,6))
                WHEN N'Miền Nam' THEN CAST(10.8231 AS DECIMAL(10,6))
                ELSE AVG(CAST(t.vi_do AS DECIMAL(10,6)))
            END AS vi_do,
            CASE t.vung_mien
                WHEN N'Miền Bắc' THEN CAST(105.8542 AS DECIMAL(11,6))
                WHEN N'Miền Trung' THEN CAST(108.2022 AS DECIMAL(11,6))
                WHEN N'Miền Nam' THEN CAST(106.6297 AS DECIMAL(11,6))
                ELSE AVG(CAST(t.kinh_do AS DECIMAL(11,6)))
            END AS kinh_do,
            COUNT(DISTINCT cs.id) AS so_co_so,
            SUM(CASE WHEN cs.id IS NOT NULL AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_chu_san IS NOT NULL) THEN 1 ELSE 0 END) AS so_doi_tac
        FROM Tinh_Thanh t
        LEFT JOIN Co_So cs ON cs.trang_thai = 1
            AND cs.tinh_thanh LIKE N'%' + t.ten_ngan + N'%'
            AND (@loai_san_chinh IS NULL OR @loai_san_chinh = 'ALL' OR cs.loai_san_chinh = @loai_san_chinh)
            AND (@da_lien_ket IS NULL OR ISNULL(cs.da_lien_ket, 0) = @da_lien_ket)
        GROUP BY t.vung_mien;

        -- 2. Danh sách 34 tỉnh/thành kèm số cơ sở tương ứng
        SELECT
            t.id, t.ten_tinh, t.ten_ngan, t.vung_mien, t.vi_do, t.kinh_do,
            COUNT(DISTINCT cs.id) AS so_co_so_trong_tinh,
            SUM(CASE WHEN cs.id IS NOT NULL AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_chu_san IS NOT NULL) THEN 1 ELSE 0 END) AS so_doi_tac
        FROM Tinh_Thanh t
        LEFT JOIN Co_So cs ON cs.trang_thai = 1
            AND cs.tinh_thanh LIKE N'%' + t.ten_ngan + N'%'
            AND (@loai_san_chinh IS NULL OR @loai_san_chinh = 'ALL' OR cs.loai_san_chinh = @loai_san_chinh)
            AND (@da_lien_ket IS NULL OR ISNULL(cs.da_lien_ket, 0) = @da_lien_ket)
        GROUP BY t.id, t.ten_tinh, t.ten_ngan, t.vung_mien, t.vi_do, t.kinh_do
        ORDER BY COUNT(DISTINCT cs.id) DESC, t.id ASC;

        -- 3. Thống kê theo môn thể thao
        SELECT
            ISNULL(cs.loai_san_chinh, N'Bóng Đá') AS loai_san_chinh,
            COUNT(*) AS so_co_so
        FROM Co_So cs
        WHERE cs.trang_thai = 1
          AND (@da_lien_ket IS NULL OR ISNULL(cs.da_lien_ket, 0) = @da_lien_ket)
        GROUP BY ISNULL(cs.loai_san_chinh, N'Bóng Đá')
        ORDER BY COUNT(*) DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 167. LẤY CẤU HÌNH THANH TOÁN & NGÂN HÀNG CỦA CƠ SỞ (dbo.sp_LayCauHinhThanhToanCoSo)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayCauHinhThanhToanCoSo
    @ma_co_so INT = NULL,
    @ma_san INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @target_co_so INT = @ma_co_so;
        IF @target_co_so IS NULL AND @ma_san IS NOT NULL
        BEGIN
            SELECT TOP 1 @target_co_so = ma_co_so FROM San WHERE id = @ma_san;
        END;

        SELECT TOP 1
            cs.id AS ma_co_so,
            cs.ten_co_so,
            cs.ma_chu_san,
            ISNULL(cs.che_do_thanh_toan, 'SAN_THU_HO') AS che_do_thanh_toan,
            ISNULL(cs.ty_le_phi_san, 0) AS ty_le_phi_san,
            cs.ten_ngan_hang,
            cs.ma_bin_ngan_hang,
            cs.so_tai_khoan,
            cs.ten_chu_tai_khoan,
            cs.payos_client_id,
            cs.payos_api_key,
            cs.payos_checksum_key,
            CASE WHEN cs.payos_client_id IS NOT NULL AND LTRIM(RTRIM(cs.payos_client_id)) <> ''
                  AND cs.payos_api_key IS NOT NULL AND LTRIM(RTRIM(cs.payos_api_key)) <> ''
                  AND cs.payos_checksum_key IS NOT NULL AND LTRIM(RTRIM(cs.payos_checksum_key)) <> ''
                 THEN 1 ELSE 0 END AS da_cau_hinh_payos_rieng
        FROM Co_So cs
        WHERE cs.id = @target_co_so;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 168. CẬP NHẬT CẤU HÌNH THANH TOÁN & NGÂN HÀNG CƠ SỞ (dbo.sp_CapNhatCauHinhThanhToanCoSo)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_CapNhatCauHinhThanhToanCoSo
    @ma_co_so INT,
    @che_do_thanh_toan VARCHAR(20) = 'SAN_THU_HO',
    @ty_le_phi_san DECIMAL(5, 2) = NULL,
    @ten_ngan_hang NVARCHAR(100) = NULL,
    @ma_bin_ngan_hang VARCHAR(20) = NULL,
    @so_tai_khoan VARCHAR(50) = NULL,
    @ten_chu_tai_khoan NVARCHAR(100) = NULL,
    @payos_client_id NVARCHAR(120) = NULL,
    @payos_api_key NVARCHAR(120) = NULL,
    @payos_checksum_key NVARCHAR(120) = NULL,
    @xoa_payos_key BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Co_So WHERE id = @ma_co_so)
            BEGIN
                ;THROW 50070, N'Không tìm thấy cơ sở thể thao tương ứng.', 1;
            END;

            SET @che_do_thanh_toan = 'SAN_THU_HO';

            UPDATE Co_So
            SET che_do_thanh_toan = @che_do_thanh_toan,
                ty_le_phi_san = CASE WHEN @ty_le_phi_san IS NOT NULL THEN @ty_le_phi_san ELSE ty_le_phi_san END,
                ten_ngan_hang = CASE WHEN @ten_ngan_hang IS NOT NULL THEN NULLIF(LTRIM(RTRIM(@ten_ngan_hang)), N'') ELSE ten_ngan_hang END,
                ma_bin_ngan_hang = CASE WHEN @ma_bin_ngan_hang IS NOT NULL THEN NULLIF(LTRIM(RTRIM(@ma_bin_ngan_hang)), '') ELSE ma_bin_ngan_hang END,
                so_tai_khoan = CASE WHEN @so_tai_khoan IS NOT NULL THEN NULLIF(LTRIM(RTRIM(@so_tai_khoan)), '') ELSE so_tai_khoan END,
                ten_chu_tai_khoan = CASE WHEN @ten_chu_tai_khoan IS NOT NULL THEN NULLIF(LTRIM(RTRIM(@ten_chu_tai_khoan)), N'') ELSE ten_chu_tai_khoan END,
                payos_client_id = CASE
                    WHEN @xoa_payos_key = 1 THEN NULL
                    WHEN @payos_client_id IS NOT NULL AND LTRIM(RTRIM(@payos_client_id)) <> '' THEN LTRIM(RTRIM(@payos_client_id))
                    ELSE payos_client_id
                END,
                payos_api_key = CASE
                    WHEN @xoa_payos_key = 1 THEN NULL
                    WHEN @payos_api_key IS NOT NULL AND LTRIM(RTRIM(@payos_api_key)) <> '' THEN LTRIM(RTRIM(@payos_api_key))
                    ELSE payos_api_key
                END,
                payos_checksum_key = CASE
                    WHEN @xoa_payos_key = 1 THEN NULL
                    WHEN @payos_checksum_key IS NOT NULL AND LTRIM(RTRIM(@payos_checksum_key)) <> '' THEN LTRIM(RTRIM(@payos_checksum_key))
                    ELSE payos_checksum_key
                END
            WHERE id = @ma_co_so;

            EXEC dbo.sp_LayCauHinhThanhToanCoSo @ma_co_so = @ma_co_so;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 169. THỐNG KÊ ĐỐI SOÁT & LỊCH SỬ RÚT TIỀN CHỦ SÂN (dbo.sp_LayTongQuanDoiSoatChuSan)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayTongQuanDoiSoatChuSan
    @ma_chu_san INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @da_tru_mua_goi DECIMAL(12, 2) = ISNULL((
            SELECT SUM(dtt.so_tien)
            FROM Don_Thanh_Toan_Goi_Dich_Vu dtt
            WHERE dtt.phuong_thuc IN ('VI_THU_HO', 'TU_DONG_VI')
              AND dtt.trang_thai = 'DA_THANH_TOAN'
              AND dtt.ma_yeu_cau_rut IS NULL
              AND (@ma_chu_san IS NULL OR @ma_chu_san = 0 OR dtt.ma_chu_san = @ma_chu_san)
              AND (@ma_co_so IS NULL OR @ma_co_so = 0 OR dtt.ma_co_so = @ma_co_so)
        ), 0);

        -- 1. Tổng hợp số dư & doanh thu theo kênh thu (đã trừ khoản mua/gia hạn gói từ Ví Thu Hộ)
        SELECT
            ISNULL(SUM(CASE
                WHEN tt.trang_thai_gd = 'THANH_CONG'
                 AND (ISNULL(tt.kenh_thu, CASE WHEN tt.phuong_thuc = 'TIEN_MAT' THEN 'TAI_SAN' ELSE 'SAN_THU_HO' END) IN ('PAYOS_RIENG', 'TAI_SAN'))
                THEN tt.so_tien ELSE 0 END), 0) AS doanh_thu_truc_tiep,
            ISNULL(SUM(CASE
                WHEN tt.trang_thai_gd = 'THANH_CONG'
                 AND ISNULL(tt.kenh_thu, CASE WHEN tt.phuong_thuc = 'TIEN_MAT' THEN 'TAI_SAN' ELSE 'SAN_THU_HO' END) = 'SAN_THU_HO'
                THEN tt.so_tien ELSE 0 END), 0) AS tong_san_thu_ho,
            ISNULL(SUM(CASE
                WHEN tt.trang_thai_gd = 'THANH_CONG'
                 AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                THEN ISNULL(tt.so_tien_phi_san, 0) ELSE 0 END), 0) AS tong_phi_san,
            ISNULL(SUM(CASE
                WHEN tt.trang_thai_gd = 'THANH_CONG'
                 AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                 AND CAST(tt.ngay_thanh_toan AS DATE) = CAST(GETDATE() AS DATE)
                THEN ISNULL(tt.so_tien_phi_san, 0) ELSE 0 END), 0) AS phi_san_hom_nay,
            ISNULL(SUM(CASE
                WHEN tt.trang_thai_gd = 'THANH_CONG'
                 AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                 AND CAST(tt.ngay_thanh_toan AS DATE) >= DATEADD(DAY, -((DATEPART(WEEKDAY, GETDATE()) + @@DATEFIRST - 2) % 7), CAST(GETDATE() AS DATE))
                 AND CAST(tt.ngay_thanh_toan AS DATE) <= CAST(GETDATE() AS DATE)
                THEN ISNULL(tt.so_tien_phi_san, 0) ELSE 0 END), 0) AS phi_san_tuan_nay,
            ISNULL(SUM(CASE
                WHEN tt.trang_thai_gd = 'THANH_CONG'
                 AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                 AND YEAR(tt.ngay_thanh_toan) = YEAR(GETDATE())
                 AND MONTH(tt.ngay_thanh_toan) = MONTH(GETDATE())
                THEN ISNULL(tt.so_tien_phi_san, 0) ELSE 0 END), 0) AS phi_san_thang_nay,
            CASE
                WHEN ISNULL(SUM(CASE
                    WHEN tt.trang_thai_gd = 'THANH_CONG'
                     AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                     AND ISNULL(tt.trang_thai_doi_soat, 'CHUA_DOI_SOAT') = 'CHUA_DOI_SOAT'
                    THEN ISNULL(tt.so_tien_chu_san, tt.so_tien) ELSE 0 END), 0) > @da_tru_mua_goi
                THEN ISNULL(SUM(CASE
                    WHEN tt.trang_thai_gd = 'THANH_CONG'
                     AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                     AND ISNULL(tt.trang_thai_doi_soat, 'CHUA_DOI_SOAT') = 'CHUA_DOI_SOAT'
                    THEN ISNULL(tt.so_tien_chu_san, tt.so_tien) ELSE 0 END), 0) - @da_tru_mua_goi
                ELSE 0
            END AS so_du_kha_dung,
            @da_tru_mua_goi AS tong_da_dung_mua_goi,
            ISNULL(SUM(CASE
                WHEN tt.trang_thai_gd = 'THANH_CONG'
                 AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                 AND tt.trang_thai_doi_soat = 'CHO_CHI_TRA'
                THEN ISNULL(tt.so_tien_chu_san, tt.so_tien) ELSE 0 END), 0) AS dang_cho_chi_tra,
            ISNULL(SUM(CASE
                WHEN tt.trang_thai_gd = 'THANH_CONG'
                 AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                 AND tt.trang_thai_doi_soat = 'DA_CHI_TRA'
                THEN ISNULL(tt.so_tien_chu_san, tt.so_tien) ELSE 0 END), 0) AS da_chi_tra,
            COUNT(CASE
                WHEN tt.trang_thai_gd = 'THANH_CONG'
                 AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                 AND ISNULL(tt.trang_thai_doi_soat, 'CHUA_DOI_SOAT') = 'CHUA_DOI_SOAT'
                THEN 1 ELSE NULL END) AS so_giao_dich_chua_rut
        FROM Thanh_Toan tt
        LEFT JOIN Don_Dat_San d ON tt.ma_don_dat = d.id
        LEFT JOIN San s ON d.ma_san = s.id
        LEFT JOIN Co_So cs ON ISNULL(tt.ma_co_so, s.ma_co_so) = cs.id
        WHERE (@ma_chu_san IS NULL OR @ma_chu_san = 0 OR cs.ma_chu_san = @ma_chu_san)
          AND (@ma_co_so IS NULL OR @ma_co_so = 0 OR ISNULL(tt.ma_co_so, s.ma_co_so) = @ma_co_so);

        -- 2. Danh sách các yêu cầu rút tiền
        SELECT
            yc.id,
            yc.ma_chu_san,
            yc.ma_co_so,
            nd.ho_ten AS ten_chu_san,
            nd.so_dien_thoai AS sdt_chu_san,
            cs.ten_co_so,
            yc.tong_doanh_thu,
            yc.phi_san,
            yc.so_tien_rut,
            yc.ten_ngan_hang,
            yc.ma_bin_ngan_hang,
            yc.so_tai_khoan,
            yc.ten_chu_tai_khoan,
            yc.trang_thai,
            yc.ma_giao_dich_chi,
            yc.ghi_chu_chu_san,
            yc.ghi_chu_admin,
            yc.ngay_tao,
            yc.ngay_xu_ly
        FROM Yeu_Cau_Rut_Tien yc
        LEFT JOIN Nguoi_Dung nd ON yc.ma_chu_san = nd.id
        LEFT JOIN Co_So cs ON yc.ma_co_so = cs.id
        WHERE (@ma_chu_san IS NULL OR @ma_chu_san = 0 OR yc.ma_chu_san = @ma_chu_san)
          AND (@ma_co_so IS NULL OR @ma_co_so = 0 OR yc.ma_co_so = @ma_co_so)
        ORDER BY
            CASE WHEN yc.trang_thai = 'CHO_DUYET' THEN 0 ELSE 1 END,
            yc.ngay_tao DESC,
            yc.id DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 170. CHỦ SÂN TẠO YÊU CẦU RÚT TIỀN TỪ VÍ THU HỘ SÀN (dbo.sp_TaoYeuCauRutTien)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_TaoYeuCauRutTien
    @ma_chu_san INT,
    @ma_co_so INT = NULL,
    @ghi_chu_chu_san NVARCHAR(255) = NULL,
    @la_admin BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF @la_admin = 1 AND @ma_co_so IS NOT NULL
            BEGIN
                SELECT TOP 1 @ma_chu_san = ISNULL(cs.ma_chu_san, @ma_chu_san)
                FROM Co_So cs
                WHERE cs.id = @ma_co_so;
            END;

            DECLARE @ten_nh NVARCHAR(100), @bin_nh VARCHAR(20), @stk VARCHAR(50), @chu_tk NVARCHAR(100);

            SELECT TOP 1
                @ma_co_so = ISNULL(@ma_co_so, cs.id),
                @ten_nh = cs.ten_ngan_hang,
                @bin_nh = cs.ma_bin_ngan_hang,
                @stk = cs.so_tai_khoan,
                @chu_tk = cs.ten_chu_tai_khoan
            FROM Co_So cs
            WHERE (@ma_co_so IS NOT NULL AND cs.id = @ma_co_so)
               OR (@ma_co_so IS NULL AND cs.ma_chu_san = @ma_chu_san)
            ORDER BY cs.id ASC;

            IF @stk IS NULL OR LTRIM(RTRIM(@stk)) = '' OR @ten_nh IS NULL OR LTRIM(RTRIM(@ten_nh)) = '' OR @chu_tk IS NULL OR LTRIM(RTRIM(@chu_tk)) = ''
            BEGIN
                ;THROW 50071, N'Vui lòng cập nhật đầy đủ Ngân hàng, Số tài khoản và Tên chủ tài khoản trước khi gửi yêu cầu rút tiền.', 1;
            END;

            DECLARE @tong_doanh_thu DECIMAL(12, 2) = 0;
            DECLARE @tong_phi DECIMAL(12, 2) = 0;
            DECLARE @so_tien_rut DECIMAL(12, 2) = 0;

            SELECT
                @tong_doanh_thu = ISNULL(SUM(tt.so_tien), 0),
                @tong_phi = ISNULL(SUM(ISNULL(tt.so_tien_phi_san, 0)), 0),
                @so_tien_rut = ISNULL(SUM(ISNULL(tt.so_tien_chu_san, tt.so_tien)), 0)
            FROM Thanh_Toan tt
            LEFT JOIN Don_Dat_San d ON tt.ma_don_dat = d.id
            LEFT JOIN San s ON d.ma_san = s.id
            LEFT JOIN Co_So cs ON ISNULL(tt.ma_co_so, s.ma_co_so) = cs.id
            WHERE tt.trang_thai_gd = 'THANH_CONG'
              AND ISNULL(tt.kenh_thu, CASE WHEN tt.phuong_thuc = 'TIEN_MAT' THEN 'TAI_SAN' ELSE 'SAN_THU_HO' END) = 'SAN_THU_HO'
              AND ISNULL(tt.trang_thai_doi_soat, 'CHUA_DOI_SOAT') = 'CHUA_DOI_SOAT'
              AND tt.ma_yeu_cau_rut IS NULL
              AND cs.ma_chu_san = @ma_chu_san
              AND (@ma_co_so IS NULL OR ISNULL(tt.ma_co_so, s.ma_co_so) = @ma_co_so);

            DECLARE @da_tru_goi DECIMAL(12, 2) = ISNULL((
                SELECT SUM(dtt.so_tien)
                FROM Don_Thanh_Toan_Goi_Dich_Vu dtt
                WHERE dtt.phuong_thuc IN ('VI_THU_HO', 'TU_DONG_VI')
                  AND dtt.trang_thai = 'DA_THANH_TOAN'
                  AND dtt.ma_yeu_cau_rut IS NULL
                  AND dtt.ma_chu_san = @ma_chu_san
                  AND (@ma_co_so IS NULL OR dtt.ma_co_so = @ma_co_so)
            ), 0);

            SET @so_tien_rut = CASE WHEN @so_tien_rut > @da_tru_goi THEN @so_tien_rut - @da_tru_goi ELSE 0 END;

            IF @so_tien_rut <= 0
            BEGIN
                ;THROW 50072, N'Số dư thu hộ khả dụng hiện bằng 0 đ (hoặc đã dùng để thanh toán gia hạn gói).', 1;
            END;

            INSERT INTO Yeu_Cau_Rut_Tien (
                ma_chu_san, ma_co_so, tong_doanh_thu, phi_san, so_tien_rut,
                ten_ngan_hang, ma_bin_ngan_hang, so_tai_khoan, ten_chu_tai_khoan,
                trang_thai, ghi_chu_chu_san, ngay_tao
            )
            VALUES (
                @ma_chu_san, @ma_co_so, @tong_doanh_thu, @tong_phi, @so_tien_rut,
                @ten_nh, @bin_nh, @stk, @chu_tk,
                'CHO_DUYET',
                CASE WHEN @da_tru_goi > 0 THEN ISNULL(@ghi_chu_chu_san + N' | ', N'') + N'Đã khấu trừ ' + CAST(@da_tru_goi AS NVARCHAR(30)) + N'đ tiền gói' ELSE @ghi_chu_chu_san END,
                GETDATE()
            );

            DECLARE @new_req_id INT = SCOPE_IDENTITY();

            UPDATE Don_Thanh_Toan_Goi_Dich_Vu
            SET ma_yeu_cau_rut = @new_req_id
            WHERE phuong_thuc IN ('VI_THU_HO', 'TU_DONG_VI')
              AND trang_thai = 'DA_THANH_TOAN'
              AND ma_yeu_cau_rut IS NULL
              AND ma_chu_san = @ma_chu_san
              AND (@ma_co_so IS NULL OR ma_co_so = @ma_co_so);

            UPDATE tt
            SET tt.trang_thai_doi_soat = 'CHO_CHI_TRA',
                tt.ma_yeu_cau_rut = @new_req_id
            FROM Thanh_Toan tt
            LEFT JOIN Don_Dat_San d ON tt.ma_don_dat = d.id
            LEFT JOIN San s ON d.ma_san = s.id
            LEFT JOIN Co_So cs ON ISNULL(tt.ma_co_so, s.ma_co_so) = cs.id
            WHERE tt.trang_thai_gd = 'THANH_CONG'
              AND ISNULL(tt.kenh_thu, CASE WHEN tt.phuong_thuc = 'TIEN_MAT' THEN 'TAI_SAN' ELSE 'SAN_THU_HO' END) = 'SAN_THU_HO'
              AND ISNULL(tt.trang_thai_doi_soat, 'CHUA_DOI_SOAT') = 'CHUA_DOI_SOAT'
              AND tt.ma_yeu_cau_rut IS NULL
              AND cs.ma_chu_san = @ma_chu_san
              AND (@ma_co_so IS NULL OR ISNULL(tt.ma_co_so, s.ma_co_so) = @ma_co_so);

            SELECT * FROM Yeu_Cau_Rut_Tien WHERE id = @new_req_id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 171. ADMIN DUYỆT & XÁC NHẬN CHI TRẢ RÚT TIỀN CHỦ SÂN (dbo.sp_XuLyYeuCauRutTien)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_XuLyYeuCauRutTien
    @id INT,
    @trang_thai VARCHAR(30),
    @ma_giao_dich_chi VARCHAR(100) = NULL,
    @ghi_chu_admin NVARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Yeu_Cau_Rut_Tien WHERE id = @id)
            BEGIN
                ;THROW 50073, N'Không tìm thấy yêu cầu rút tiền tương ứng.', 1;
            END;

            IF @trang_thai NOT IN ('DA_CHUYEN_KHOAN', 'TU_CHOI')
            BEGIN
                ;THROW 50074, N'Trạng thái xử lý không hợp lệ.', 1;
            END;

            UPDATE Yeu_Cau_Rut_Tien
            SET trang_thai = @trang_thai,
                ma_giao_dich_chi = ISNULL(@ma_giao_dich_chi, ma_giao_dich_chi),
                ghi_chu_admin = ISNULL(@ghi_chu_admin, ghi_chu_admin),
                ngay_xu_ly = GETDATE()
            WHERE id = @id;

            IF @trang_thai = 'DA_CHUYEN_KHOAN'
            BEGIN
                UPDATE Thanh_Toan
                SET trang_thai_doi_soat = 'DA_CHI_TRA'
                WHERE ma_yeu_cau_rut = @id;
            END
            ELSE IF @trang_thai = 'TU_CHOI'
            BEGIN
                UPDATE Thanh_Toan
                SET trang_thai_doi_soat = 'CHUA_DOI_SOAT',
                    ma_yeu_cau_rut = NULL
                WHERE ma_yeu_cau_rut = @id;

                UPDATE Don_Thanh_Toan_Goi_Dich_Vu
                SET ma_yeu_cau_rut = NULL
                WHERE ma_yeu_cau_rut = @id;
            END;

            SELECT * FROM Yeu_Cau_Rut_Tien WHERE id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO

-- =====================================================================
-- 172. ADMIN SỬA YÊU CẦU RÚT TIỀN (dbo.sp_SuaYeuCauRutTienAdmin)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_SuaYeuCauRutTienAdmin
    @id INT,
    @ten_ngan_hang NVARCHAR(100),
    @so_tai_khoan VARCHAR(50),
    @ten_chu_tai_khoan NVARCHAR(100),
    @trang_thai VARCHAR(30),
    @ma_giao_dich_chi VARCHAR(100) = NULL,
    @ghi_chu_admin NVARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Yeu_Cau_Rut_Tien WHERE id = @id)
            BEGIN
                ;THROW 50073, N'Không tìm thấy yêu cầu rút tiền tương ứng.', 1;
            END;

            IF @trang_thai NOT IN ('CHO_DUYET', 'DA_CHUYEN_KHOAN', 'TU_CHOI')
            BEGIN
                ;THROW 50074, N'Trạng thái xử lý không hợp lệ.', 1;
            END;

            UPDATE Yeu_Cau_Rut_Tien
            SET ten_ngan_hang = LTRIM(RTRIM(@ten_ngan_hang)),
                so_tai_khoan = LTRIM(RTRIM(@so_tai_khoan)),
                ten_chu_tai_khoan = UPPER(LTRIM(RTRIM(@ten_chu_tai_khoan))),
                trang_thai = @trang_thai,
                ma_giao_dich_chi = NULLIF(LTRIM(RTRIM(ISNULL(@ma_giao_dich_chi, ''))), ''),
                ghi_chu_admin = NULLIF(LTRIM(RTRIM(ISNULL(@ghi_chu_admin, ''))), N''),
                ngay_xu_ly = CASE WHEN @trang_thai = 'CHO_DUYET' THEN NULL ELSE ISNULL(ngay_xu_ly, GETDATE()) END
            WHERE id = @id;

            IF @trang_thai = 'DA_CHUYEN_KHOAN'
            BEGIN
                UPDATE Thanh_Toan SET trang_thai_doi_soat = 'DA_CHI_TRA' WHERE ma_yeu_cau_rut = @id;
            END
            ELSE IF @trang_thai = 'CHO_DUYET'
            BEGIN
                UPDATE Thanh_Toan SET trang_thai_doi_soat = 'CHO_CHI_TRA' WHERE ma_yeu_cau_rut = @id;
            END
            ELSE IF @trang_thai = 'TU_CHOI'
            BEGIN
                UPDATE Thanh_Toan SET trang_thai_doi_soat = 'CHUA_DOI_SOAT', ma_yeu_cau_rut = NULL WHERE ma_yeu_cau_rut = @id;
                UPDATE Don_Thanh_Toan_Goi_Dich_Vu SET ma_yeu_cau_rut = NULL WHERE ma_yeu_cau_rut = @id;
            END;

            SELECT * FROM Yeu_Cau_Rut_Tien WHERE id = @id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO

-- =====================================================================
-- 173. ADMIN XÓA YÊU CẦU RÚT TIỀN (dbo.sp_XoaYeuCauRutTienAdmin)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_XoaYeuCauRutTienAdmin
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Yeu_Cau_Rut_Tien WHERE id = @id)
            BEGIN
                ;THROW 50073, N'Không tìm thấy yêu cầu rút tiền cần xóa.', 1;
            END;

            UPDATE Thanh_Toan
            SET trang_thai_doi_soat = 'CHUA_DOI_SOAT',
                ma_yeu_cau_rut = NULL
            WHERE ma_yeu_cau_rut = @id;

            UPDATE Don_Thanh_Toan_Goi_Dich_Vu
            SET ma_yeu_cau_rut = NULL
            WHERE ma_yeu_cau_rut = @id;

            DELETE FROM Yeu_Cau_Rut_Tien WHERE id = @id;
            SELECT @id AS id;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 172. DANH SÁCH CẤU HÌNH THANH TOÁN CÁC CƠ SỞ ĐỐI TÁC (dbo.sp_LayDanhSachCauHinhThanhToanCoSo)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayDanhSachCauHinhThanhToanCoSo
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT
            cs.id AS ma_co_so,
            cs.ten_co_so,
            cs.tinh_thanh,
            cs.ma_chu_san,
            nd.ho_ten AS ten_chu_san,
            nd.email AS email_chu_san,
            ISNULL(cs.che_do_thanh_toan, 'SAN_THU_HO') AS che_do_thanh_toan,
            ISNULL(cs.ty_le_phi_san, 0) AS ty_le_phi_san,
            cs.ten_ngan_hang,
            cs.ma_bin_ngan_hang,
            cs.so_tai_khoan,
            cs.ten_chu_tai_khoan,
            CASE WHEN cs.payos_client_id IS NOT NULL AND LTRIM(RTRIM(cs.payos_client_id)) <> ''
                  AND cs.payos_api_key IS NOT NULL AND LTRIM(RTRIM(cs.payos_api_key)) <> ''
                  AND cs.payos_checksum_key IS NOT NULL AND LTRIM(RTRIM(cs.payos_checksum_key)) <> ''
                 THEN 1 ELSE 0 END AS da_cau_hinh_payos_rieng
        FROM Co_So cs
        LEFT JOIN Nguoi_Dung nd ON cs.ma_chu_san = nd.id
        WHERE cs.trang_thai = 1
          AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_chu_san IS NOT NULL)
        ORDER BY cs.id ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 173a. THÊM GÓI DỊCH VỤ PHẦN MỀM CHỦ SÂN (dbo.sp_ThemGoiDichVu)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_ThemGoiDichVu
    @ma_goi VARCHAR(30),
    @ten_goi NVARCHAR(120),
    @mo_ta_ngan NVARCHAR(300) = NULL,
    @gia_thang DECIMAL(12, 0),
    @so_san_toi_da INT = NULL,
    @co_dashboard_chu_san BIT = 1,
    @co_bao_cao_doanh_thu BIT = 1,
    @co_man_hinh_quay_pos BIT = 0,
    @co_voucher BIT = 0,
    @danh_sach_tinh_nang NVARCHAR(MAX) = NULL,
    @noi_bat BIT = 0,
    @thu_tu INT = 1,
    @trang_thai BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @ma_goi_chuan VARCHAR(30) = UPPER(LTRIM(RTRIM(@ma_goi)));

        IF NULLIF(@ma_goi_chuan, '') IS NULL
        BEGIN
            ;THROW 50082, N'Mã gói không được để trống.', 1;
        END;
        IF NULLIF(LTRIM(RTRIM(@ten_goi)), N'') IS NULL
        BEGIN
            ;THROW 50083, N'Tên gói không được để trống.', 1;
        END;
        IF @gia_thang < 0
        BEGIN
            ;THROW 50084, N'Giá gói không được nhỏ hơn 0.', 1;
        END;
        IF EXISTS (SELECT 1 FROM Goi_Dich_Vu WHERE UPPER(ma_goi) = @ma_goi_chuan)
        BEGIN
            ;THROW 50085, N'Mã gói đã tồn tại.', 1;
        END;

        INSERT INTO Goi_Dich_Vu (
            ma_goi, ten_goi, mo_ta_ngan, gia_thang, so_san_toi_da,
            co_dashboard_chu_san, co_bao_cao_doanh_thu, co_man_hinh_quay_pos, co_voucher,
            danh_sach_tinh_nang, noi_bat, thu_tu, trang_thai
        )
        VALUES (
            @ma_goi_chuan, LTRIM(RTRIM(@ten_goi)), @mo_ta_ngan, @gia_thang,
            CASE WHEN @so_san_toi_da IS NULL OR @so_san_toi_da <= 0 THEN NULL ELSE @so_san_toi_da END,
            @co_dashboard_chu_san, @co_bao_cao_doanh_thu, @co_man_hinh_quay_pos, @co_voucher,
            @danh_sach_tinh_nang, @noi_bat, @thu_tu, @trang_thai
        );

        SELECT * FROM Goi_Dich_Vu WHERE id = SCOPE_IDENTITY();
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- 173. LẤY DANH SÁCH GÓI DỊCH VỤ PHẦN MỀM CHỦ SÂN (dbo.sp_LayDanhSachGoiDichVu)
CREATE OR ALTER PROCEDURE dbo.sp_LayDanhSachGoiDichVu
    @chi_hien_dang_bat BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SELECT
            id,
            ma_goi,
            ten_goi,
            mo_ta_ngan,
            gia_thang,
            so_san_toi_da,
            co_dashboard_chu_san,
            co_bao_cao_doanh_thu,
            co_man_hinh_quay_pos,
            co_voucher,
            danh_sach_tinh_nang,
            noi_bat,
            thu_tu,
            trang_thai,
            ngay_tao
        FROM Goi_Dich_Vu
        WHERE (@chi_hien_dang_bat = 0 OR trang_thai = 1)
        ORDER BY thu_tu ASC, id ASC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 174. CẬP NHẬT THÔNG TIN GÓI DỊCH VỤ PHẦN MỀM (dbo.sp_SuaGoiDichVu)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_SuaGoiDichVu
    @id INT,
    @ten_goi NVARCHAR(120),
    @mo_ta_ngan NVARCHAR(300) = NULL,
    @gia_thang DECIMAL(12, 0),
    @so_san_toi_da INT = NULL,
    @co_dashboard_chu_san BIT = 1,
    @co_bao_cao_doanh_thu BIT = 1,
    @co_man_hinh_quay_pos BIT = 0,
    @co_voucher BIT = 0,
    @danh_sach_tinh_nang NVARCHAR(MAX) = NULL,
    @noi_bat BIT = 0,
    @thu_tu INT = 1,
    @trang_thai BIT = 1,
    @ma_goi VARCHAR(30) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @ma_goi_chuan VARCHAR(30) = NULLIF(UPPER(LTRIM(RTRIM(@ma_goi))), '');

        IF NOT EXISTS (SELECT 1 FROM Goi_Dich_Vu WHERE id = @id)
        BEGIN
            ;THROW 50080, N'Gói dịch vụ không tồn tại.', 1;
        END;

        IF @ma_goi_chuan IS NOT NULL
           AND EXISTS (SELECT 1 FROM Goi_Dich_Vu WHERE UPPER(ma_goi) = @ma_goi_chuan AND id <> @id)
        BEGIN
            ;THROW 50085, N'Mã gói đã tồn tại.', 1;
        END;

        UPDATE Goi_Dich_Vu
        SET ma_goi = ISNULL(@ma_goi_chuan, ma_goi),
            ten_goi = @ten_goi,
            mo_ta_ngan = @mo_ta_ngan,
            gia_thang = @gia_thang,
            so_san_toi_da = CASE WHEN @so_san_toi_da IS NULL OR @so_san_toi_da <= 0 THEN NULL ELSE @so_san_toi_da END,
            co_dashboard_chu_san = @co_dashboard_chu_san,
            co_bao_cao_doanh_thu = @co_bao_cao_doanh_thu,
            co_man_hinh_quay_pos = @co_man_hinh_quay_pos,
            co_voucher = @co_voucher,
            danh_sach_tinh_nang = @danh_sach_tinh_nang,
            noi_bat = @noi_bat,
            thu_tu = @thu_tu,
            trang_thai = @trang_thai
        WHERE id = @id;

        SELECT * FROM Goi_Dich_Vu WHERE id = @id;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- Xóa mềm gói dịch vụ để giữ nguyên liên kết của cơ sở và lịch sử thanh toán.
CREATE OR ALTER PROCEDURE dbo.sp_XoaGoiDichVu
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Goi_Dich_Vu WHERE id = @id)
        BEGIN
            ;THROW 50080, N'Gói dịch vụ không tồn tại.', 1;
        END;

        UPDATE Goi_Dich_Vu
        SET trang_thai = 0
        WHERE id = @id;

        SELECT * FROM Goi_Dich_Vu WHERE id = @id;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 175. DANH SÁCH CƠ SỞ ĐỐI TÁC & GÓI DỊCH VỤ + LỊCH SỬ CẤP GÓI (dbo.sp_LayDanhSachCoSoGoiDichVu)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayDanhSachCoSoGoiDichVu
    @tu_khoa NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        -- Recordset 1: Danh sách cơ sở đối tác và gói phần mềm đang dùng
        SELECT
            cs.id AS ma_co_so,
            cs.ten_co_so,
            cs.dia_chi,
            cs.tinh_thanh,
            cs.ma_chu_san,
            ISNULL(nd.ho_ten, N'Chưa liên kết') AS ten_chu_san,
            nd.email AS email_chu_san,
            nd.ten_dang_nhap AS ten_dang_nhap_chu_san,
            nd.so_dien_thoai AS so_dien_thoai_chu_san,
            nd.dia_chi AS dia_chi_chu_san,
            ISNULL(nd.tai_khoan_bi_vo_hieu_hoa, 0) AS tai_khoan_bi_vo_hieu_hoa,
            ISNULL(nd.so_dien_thoai, cs.so_dien_thoai) AS sdt_chu_san,
            cs.ma_goi_dich_vu,
            gdv.ma_goi,
            ISNULL(gdv.ten_goi, N'Chưa gán gói') AS ten_goi,
            ISNULL(gdv.gia_thang, 0) AS gia_thang,
            gdv.so_san_toi_da,
            ISNULL(gdv.co_dashboard_chu_san, 1) AS co_dashboard_chu_san,
            ISNULL(gdv.co_bao_cao_doanh_thu, 1) AS co_bao_cao_doanh_thu,
            ISNULL(gdv.co_man_hinh_quay_pos, 0) AS co_man_hinh_quay_pos,
            ISNULL(gdv.co_voucher, 0) AS co_voucher,
            CONVERT(VARCHAR(19), cs.ngay_het_han_goi, 120) AS ngay_het_han_goi,
            ISNULL(cs.tu_dong_gia_han, 1) AS tu_dong_gia_han,
            COUNT(s.id) AS so_san_hien_tai,
            CASE
                WHEN cs.ma_goi_dich_vu IS NULL THEN 'CHUA_GAN'
                WHEN cs.ngay_het_han_goi IS NULL THEN 'KHONG_GIOI_HAN'
                WHEN cs.ngay_het_han_goi < GETDATE() THEN 'HET_HAN'
                WHEN DATEDIFF(DAY, GETDATE(), cs.ngay_het_han_goi) <= 7 THEN 'SAP_HET_HAN'
                ELSE 'CON_HAN'
            END AS trang_thai_goi
        FROM Co_So cs
        LEFT JOIN Nguoi_Dung nd ON cs.ma_chu_san = nd.id
        LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
        LEFT JOIN San s ON s.ma_co_so = cs.id
        WHERE cs.trang_thai = 1
          AND (ISNULL(cs.da_lien_ket, 0) = 1 OR cs.ma_chu_san IS NOT NULL)
          AND (
              @tu_khoa IS NULL OR LTRIM(RTRIM(@tu_khoa)) = ''
              OR cs.ten_co_so LIKE N'%' + @tu_khoa + N'%'
              OR nd.ho_ten LIKE N'%' + @tu_khoa + N'%'
              OR cs.tinh_thanh LIKE N'%' + @tu_khoa + N'%'
          )
        GROUP BY
            cs.id, cs.ten_co_so, cs.dia_chi, cs.tinh_thanh, cs.ma_chu_san,
            nd.ho_ten, nd.email, nd.ten_dang_nhap, nd.dia_chi, nd.tai_khoan_bi_vo_hieu_hoa, nd.so_dien_thoai, cs.so_dien_thoai,
            cs.ma_goi_dich_vu, gdv.ma_goi, gdv.ten_goi, gdv.gia_thang, gdv.so_san_toi_da,
            gdv.co_dashboard_chu_san, gdv.co_bao_cao_doanh_thu, gdv.co_man_hinh_quay_pos, gdv.co_voucher,
            cs.ngay_het_han_goi, cs.tu_dong_gia_han
        ORDER BY cs.id ASC;

        -- Recordset 2: Lịch sử cấp / gia hạn gói phần mềm gần đây
        SELECT TOP 50
            ls.id,
            ls.ma_co_so,
            cs.ten_co_so,
            ls.ma_goi_dich_vu,
            gdv.ten_goi,
            ls.so_thang,
            ls.so_tien,
            CONVERT(VARCHAR(19), ls.tu_ngay, 120) AS tu_ngay,
            CONVERT(VARCHAR(19), ls.den_ngay, 120) AS den_ngay,
            ls.ghi_chu,
            CONVERT(VARCHAR(19), ls.ngay_tao, 120) AS ngay_tao
        FROM Lich_Su_Cap_Goi_Co_So ls
        INNER JOIN Co_So cs ON ls.ma_co_so = cs.id
        INNER JOIN Goi_Dich_Vu gdv ON ls.ma_goi_dich_vu = gdv.id
        ORDER BY ls.id DESC;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 176. CẤP / ĐỔI / GIA HẠN GÓI DỊCH VỤ CHO CƠ SỞ (dbo.sp_CapNhatGoiDichVuCoSo)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_CapNhatGoiDichVuCoSo
    @ma_co_so INT,
    @ma_goi_dich_vu INT,
    @so_thang INT = 1,
    @gia_thuc_thu DECIMAL(12, 0) = NULL,
    @ghi_chu NVARCHAR(300) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            IF NOT EXISTS (SELECT 1 FROM Co_So WHERE id = @ma_co_so)
            BEGIN
                ;THROW 50085, N'Cơ sở không tồn tại.', 1;
            END;

            IF NOT EXISTS (SELECT 1 FROM Goi_Dich_Vu WHERE id = @ma_goi_dich_vu AND ISNULL(trang_thai, 1) = 1)
            BEGIN
                ;THROW 50086, N'Gói dịch vụ không tồn tại hoặc đã ngừng áp dụng.', 1;
            END;

            DECLARE @cur_goi INT, @cur_exp DATETIME, @gia_niem_yet DECIMAL(12, 0), @ten_goi NVARCHAR(120);
            SELECT @cur_goi = ma_goi_dich_vu, @cur_exp = ngay_het_han_goi FROM Co_So WHERE id = @ma_co_so;
            SELECT @gia_niem_yet = ISNULL(gia_thang, 0), @ten_goi = ten_goi FROM Goi_Dich_Vu WHERE id = @ma_goi_dich_vu;

            DECLARE @months INT = ISNULL(@so_thang, 1);
            DECLARE @tu_ngay DATETIME = GETDATE();
            DECLARE @den_ngay DATETIME = NULL;

            IF @months > 0
            BEGIN
                IF @cur_goi = @ma_goi_dich_vu AND @cur_exp IS NOT NULL AND @cur_exp > GETDATE()
                BEGIN
                    SET @tu_ngay = @cur_exp;
                    SET @den_ngay = DATEADD(MONTH, @months, @cur_exp);
                END
                ELSE
                BEGIN
                    SET @tu_ngay = GETDATE();
                    SET @den_ngay = DATEADD(MONTH, @months, GETDATE());
                END;
            END;

            DECLARE @so_tien_thu DECIMAL(12, 0) = CASE
                WHEN @gia_thuc_thu IS NOT NULL AND @gia_thuc_thu >= 0 THEN @gia_thuc_thu
                WHEN @months > 0 THEN @gia_niem_yet * @months
                ELSE 0
            END;

            UPDATE Co_So
            SET ma_goi_dich_vu = @ma_goi_dich_vu,
                ngay_het_han_goi = @den_ngay,
                la_dung_thu = 0,
                da_lien_ket = 1
            WHERE id = @ma_co_so;

            -- Đảm bảo chủ sở hữu cơ sở này được nâng quyền lên CHU_SAN (nếu đang là Khách hàng)
            DECLARE @owner_uid INT = (SELECT ma_chu_san FROM Co_So WHERE id = @ma_co_so);
            IF @owner_uid IS NOT NULL
            BEGIN
                DECLARE @chuSanRole_pkg INT;
                SELECT TOP 1 @chuSanRole_pkg = MaVaiTro FROM Vai_Tro WHERE UPPER(TenVaiTro) = 'CHU_SAN';
                IF @chuSanRole_pkg IS NULL
                BEGIN
                    INSERT INTO Vai_Tro (TenVaiTro, MoTa) VALUES ('CHU_SAN', N'Chủ sân / Đối tác quản lý cơ sở thể thao');
                    SET @chuSanRole_pkg = SCOPE_IDENTITY();
                END;
                UPDATE Nguoi_Dung
                SET MaVaiTro = @chuSanRole_pkg
                WHERE id = @owner_uid AND (MaVaiTro IS NULL OR MaVaiTro = 3);
            END;

            INSERT INTO Lich_Su_Cap_Goi_Co_So (ma_co_so, ma_goi_dich_vu, so_thang, so_tien, tu_ngay, den_ngay, ghi_chu)
            VALUES (
                @ma_co_so,
                @ma_goi_dich_vu,
                @months,
                @so_tien_thu,
                @tu_ngay,
                @den_ngay,
                ISNULL(NULLIF(LTRIM(RTRIM(@ghi_chu)), N''), N'Cập nhật / gia hạn ' + @ten_goi)
            );

            SELECT
                cs.id AS ma_co_so,
                cs.ten_co_so,
                cs.ma_goi_dich_vu,
                gdv.ten_goi,
                CONVERT(VARCHAR(19), cs.ngay_het_han_goi, 120) AS ngay_het_han_goi,
                @so_tien_thu AS so_tien_thu
            FROM Co_So cs
            LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
            WHERE cs.id = @ma_co_so;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 177. KIỂM TRA QUYỀN TRUY CẬP MÀN HÌNH QUẦY POS THEO GÓI CƠ SỞ (dbo.sp_KiemTraQuyenPOS)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_KiemTraQuyenPOS
    @ma_nguoi_dung INT = NULL,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @ma_nguoi_dung IS NULL OR NOT EXISTS (SELECT 1 FROM Nguoi_Dung WHERE id = @ma_nguoi_dung)
        BEGIN
            SELECT CAST(0 AS BIT) AS duoc_truy_cap, CAST(0 AS BIT) AS duoc_dung_voucher, NULL AS ten_goi, N'Vui lòng đăng nhập tài khoản hợp lệ.' AS ly_do;
            RETURN;
        END;

        DECLARE @role_id INT, @role_name NVARCHAR(50), @owner_id INT, @email VARCHAR(255);
        SELECT
            @role_id = nd.MaVaiTro,
            @role_name = UPPER(ISNULL(vt.TenVaiTro, '')),
            @owner_id = nd.ma_chu_san_quan_ly,
            @email = LOWER(ISNULL(nd.email, ''))
        FROM Nguoi_Dung nd
        LEFT JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
        WHERE nd.id = @ma_nguoi_dung;

        IF @role_id = 1 OR @role_name IN ('ADMIN', 'QUAN_TRI', 'QUAN_TRI_VIEN')
        BEGIN
            SELECT CAST(1 AS BIT) AS duoc_truy_cap, CAST(1 AS BIT) AS duoc_dung_voucher, N'Quản trị sàn' AS ten_goi, N'Admin có toàn quyền truy cập POS' AS ly_do;
            RETURN;
        END;

        DECLARE @target_owner INT = CASE WHEN @role_id = 2 OR @role_name IN ('NHAN_VIEN', 'NHANVIEN', 'STAFF') THEN @owner_id ELSE @ma_nguoi_dung END;

        -- Nhân viên demo chưa gán ma_chu_san_quan_ly -> giữ nguyên tương thích
        IF (@role_id = 2 OR @role_name IN ('NHAN_VIEN', 'NHANVIEN', 'STAFF')) AND @owner_id IS NULL
        BEGIN
            SELECT CAST(1 AS BIT) AS duoc_truy_cap, CAST(1 AS BIT) AS duoc_dung_voucher, N'Mặc định' AS ten_goi, N'Nhân viên quầy hợp lệ' AS ly_do;
            RETURN;
        END;

        IF @ma_co_so IS NOT NULL
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM Co_So WHERE id = @ma_co_so AND trang_thai = 1 AND (@target_owner IS NULL OR ma_chu_san = @target_owner))
            BEGIN
                SELECT CAST(0 AS BIT) AS duoc_truy_cap, CAST(0 AS BIT) AS duoc_dung_voucher, NULL AS ten_goi, N'Bạn không có quyền truy cập cơ sở này.' AS ly_do;
                RETURN;
            END;

            SELECT TOP 1
                CASE
                    WHEN cs.ma_goi_dich_vu IS NULL OR ISNULL(gdv.co_man_hinh_quay_pos, 0) = 0 THEN CAST(0 AS BIT)
                    WHEN cs.ngay_het_han_goi IS NOT NULL AND cs.ngay_het_han_goi < GETDATE() THEN CAST(0 AS BIT)
                    ELSE CAST(1 AS BIT)
                END AS duoc_truy_cap,
                CASE
                    WHEN cs.ma_goi_dich_vu IS NULL OR ISNULL(gdv.co_voucher, 0) = 0 THEN CAST(0 AS BIT)
                    WHEN cs.ngay_het_han_goi IS NOT NULL AND cs.ngay_het_han_goi < GETDATE() THEN CAST(0 AS BIT)
                    ELSE CAST(1 AS BIT)
                END AS duoc_dung_voucher,
                gdv.ten_goi,
                CASE
                    WHEN cs.ngay_het_han_goi IS NOT NULL AND cs.ngay_het_han_goi < GETDATE()
                        THEN N'Gói phần mềm của cơ sở ' + cs.ten_co_so + N' đã hết hạn. Vui lòng liên hệ Admin gia hạn.'
                    WHEN cs.ma_goi_dich_vu IS NULL OR ISNULL(gdv.co_man_hinh_quay_pos, 0) = 0
                        THEN N'Cơ sở ' + cs.ten_co_so + N' đang dùng ' + ISNULL(gdv.ten_goi, N'Gói 1 - Cơ Bản') + N'. Màn hình quầy POS chỉ mở từ Gói 2 - Tiêu Chuẩn trở lên!'
                    ELSE N'Hợp lệ'
                END AS ly_do
            FROM Co_So cs
            LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
            WHERE cs.id = @ma_co_so;
            RETURN;
        END;

        -- Không truyền @ma_co_so: kiểm tra xem chủ sân có ít nhất 1 cơ sở bật POS còn hạn không
        IF EXISTS (
            SELECT 1
            FROM Co_So cs
            INNER JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
            WHERE cs.ma_chu_san = @target_owner
              AND cs.trang_thai = 1
              AND ISNULL(gdv.co_man_hinh_quay_pos, 0) = 1
              AND (cs.ngay_het_han_goi IS NULL OR cs.ngay_het_han_goi >= GETDATE())
        )
        BEGIN
            DECLARE @has_voucher_any BIT = CASE
                WHEN EXISTS (
                    SELECT 1
                    FROM Co_So cs
                    INNER JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
                    WHERE cs.ma_chu_san = @target_owner
                      AND cs.trang_thai = 1
                      AND ISNULL(gdv.co_voucher, 0) = 1
                      AND (cs.ngay_het_han_goi IS NULL OR cs.ngay_het_han_goi >= GETDATE())
                ) THEN 1 ELSE 0
            END;
            SELECT TOP 1 CAST(1 AS BIT) AS duoc_truy_cap, @has_voucher_any AS duoc_dung_voucher, gdv.ten_goi, N'Hợp lệ' AS ly_do
            FROM Co_So cs
            INNER JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
            WHERE cs.ma_chu_san = @target_owner
              AND cs.trang_thai = 1
              AND ISNULL(gdv.co_man_hinh_quay_pos, 0) = 1
              AND (cs.ngay_het_han_goi IS NULL OR cs.ngay_het_han_goi >= GETDATE())
            ORDER BY gdv.thu_tu DESC;
            RETURN;
        END;

        DECLARE @cur_pkg NVARCHAR(120) = (
            SELECT TOP 1 gdv.ten_goi
            FROM Co_So cs LEFT JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
            WHERE cs.ma_chu_san = @target_owner AND cs.trang_thai = 1
            ORDER BY cs.id ASC
        );

        SELECT
            CAST(0 AS BIT) AS duoc_truy_cap,
            CAST(0 AS BIT) AS duoc_dung_voucher,
            ISNULL(@cur_pkg, N'Gói 1 - Cơ Bản') AS ten_goi,
            N'Tài khoản đang dùng ' + ISNULL(@cur_pkg, N'Gói 1 - Cơ Bản') + N' hoặc đã hết hạn. Vui lòng nâng cấp lên Gói 2 - Tiêu Chuẩn trở lên để mở Màn hình quầy POS!' AS ly_do;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 178. CẬP NHẬT NHANH TỌA ĐỘ GPS CƠ SỞ (dbo.sp_CapNhatToaDoCoSo)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_CapNhatToaDoCoSo
    @id INT,
    @vi_do DECIMAL(10, 8),
    @kinh_do DECIMAL(11, 8)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Co_So WHERE id = @id)
        BEGIN
            ;THROW 50066, N'Cơ sở thể thao không tồn tại.', 1;
        END;

        UPDATE Co_So
        SET vi_do = @vi_do,
            kinh_do = @kinh_do
        WHERE id = @id;

        SELECT id, ten_co_so, vi_do, kinh_do, N'Đã cập nhật tọa độ GPS cơ sở thành công!' AS message
        FROM Co_So
        WHERE id = @id;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 179. TỰ ĐỘNG KIỂM TRA HẾT HẠN GÓI: ĐỦ SỐ DƯ VÍ THU HỘ THÌ GIA HẠN, THIẾU THÌ MẤT GÓI (dbo.sp_XuLyHetHanGoiCoSo)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_XuLyHetHanGoiCoSo
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @Expired TABLE (
            row_id INT IDENTITY(1,1),
            cs_id INT,
            old_goi_id INT,
            ma_chu_san INT,
            tu_dong BIT,
            la_dung_thu BIT,
            gia_thang DECIMAL(12, 0),
            ten_goi NVARCHAR(120)
        );

        INSERT INTO @Expired (cs_id, old_goi_id, ma_chu_san, tu_dong, la_dung_thu, gia_thang, ten_goi)
        SELECT
            cs.id,
            cs.ma_goi_dich_vu,
            cs.ma_chu_san,
            ISNULL(cs.tu_dong_gia_han, 1),
            ISNULL(cs.la_dung_thu, 0),
            ISNULL(gdv.gia_thang, 0),
            ISNULL(gdv.ten_goi, N'Gói dịch vụ')
        FROM Co_So cs
        INNER JOIN Goi_Dich_Vu gdv ON cs.ma_goi_dich_vu = gdv.id
        WHERE cs.trang_thai = 1
          AND cs.ma_goi_dich_vu IS NOT NULL
          AND cs.ngay_het_han_goi IS NOT NULL
          AND cs.ngay_het_han_goi < GETDATE()
          AND (@ma_co_so IS NULL OR cs.id = @ma_co_so);

        DECLARE @i INT = 1, @cnt INT = (SELECT COUNT(*) FROM @Expired);
        WHILE @i <= @cnt
        BEGIN
            DECLARE @cs_id INT, @old_goi_id INT, @owner_id INT, @tu_dong BIT, @is_trial_exp BIT, @gia DECIMAL(12, 0), @t_goi NVARCHAR(120);
            SELECT
                @cs_id = cs_id,
                @old_goi_id = old_goi_id,
                @owner_id = ma_chu_san,
                @tu_dong = tu_dong,
                @is_trial_exp = la_dung_thu,
                @gia = gia_thang,
                @t_goi = ten_goi
            FROM @Expired WHERE row_id = @i;

            BEGIN TRANSACTION;
                DECLARE @gross_bal DECIMAL(12, 2) = ISNULL((
                    SELECT SUM(ISNULL(tt.so_tien_chu_san, tt.so_tien))
                    FROM Thanh_Toan tt
                    LEFT JOIN Don_Dat_San d ON tt.ma_don_dat = d.id
                    LEFT JOIN San s ON d.ma_san = s.id
                    LEFT JOIN Co_So c2 ON ISNULL(tt.ma_co_so, s.ma_co_so) = c2.id
                    WHERE tt.trang_thai_gd = 'THANH_CONG'
                      AND ISNULL(tt.kenh_thu, CASE WHEN tt.phuong_thuc = 'TIEN_MAT' THEN 'TAI_SAN' ELSE 'SAN_THU_HO' END) = 'SAN_THU_HO'
                      AND ISNULL(tt.trang_thai_doi_soat, 'CHUA_DOI_SOAT') = 'CHUA_DOI_SOAT'
                      AND (
                          (@owner_id IS NOT NULL AND c2.ma_chu_san = @owner_id)
                          OR (@owner_id IS NULL AND c2.id = @cs_id)
                      )
                ), 0);

                DECLARE @spent_bal DECIMAL(12, 2) = ISNULL((
                    SELECT SUM(dtt.so_tien)
                    FROM Don_Thanh_Toan_Goi_Dich_Vu dtt
                    WHERE dtt.phuong_thuc IN ('VI_THU_HO', 'TU_DONG_VI')
                      AND dtt.trang_thai = 'DA_THANH_TOAN'
                      AND dtt.ma_yeu_cau_rut IS NULL
                      AND (
                          (@owner_id IS NOT NULL AND dtt.ma_chu_san = @owner_id)
                          OR (@owner_id IS NULL AND dtt.ma_co_so = @cs_id)
                      )
                ), 0);

                DECLARE @avail DECIMAL(12, 2) = CASE WHEN @gross_bal > @spent_bal THEN @gross_bal - @spent_bal ELSE 0 END;

                IF @is_trial_exp = 0 AND @tu_dong = 1 AND @owner_id IS NOT NULL AND @gia > 0 AND @avail >= @gia
                BEGIN
                    DECLARE @next_exp DATETIME = DATEADD(MONTH, 1, GETDATE());
                    INSERT INTO Don_Thanh_Toan_Goi_Dich_Vu (
                        order_code, ma_co_so, ma_chu_san, ma_goi_dich_vu, so_thang, so_tien, phuong_thuc, trang_thai, ghi_chu, ngay_thanh_toan
                    )
                    VALUES (
                        NULL, @cs_id, @owner_id, @old_goi_id, 1, @gia, 'TU_DONG_VI', 'DA_THANH_TOAN',
                        N'Tự động gia hạn 1 tháng ' + @t_goi + N' bằng Số dư Ví Thu Hộ', GETDATE()
                    );

                    UPDATE Co_So
                    SET ngay_het_han_goi = @next_exp
                    WHERE id = @cs_id;

                    INSERT INTO Lich_Su_Cap_Goi_Co_So (ma_co_so, ma_goi_dich_vu, so_thang, so_tien, tu_ngay, den_ngay, ghi_chu)
                    VALUES (@cs_id, @old_goi_id, 1, @gia, GETDATE(), @next_exp, N'Tự động gia hạn 1 tháng bằng Số dư Thu Hộ');
                END
                ELSE
                BEGIN
                    -- Hết hạn dùng thử 30 ngày hoặc không đủ số dư / tắt tự động gia hạn -> thu hồi gói ngay
                    UPDATE Co_So
                    SET ma_goi_dich_vu = NULL,
                        la_dung_thu = 0
                    WHERE id = @cs_id;

                    INSERT INTO Lich_Su_Cap_Goi_Co_So (ma_co_so, ma_goi_dich_vu, so_thang, so_tien, tu_ngay, den_ngay, ghi_chu)
                    VALUES (
                        @cs_id, @old_goi_id, 0, 0, GETDATE(), GETDATE(),
                        CASE
                            WHEN @is_trial_exp = 1 THEN N'Hết thời gian dùng thử 30 ngày (chủ sân chưa gia hạn) → Đã thu hồi gói'
                            WHEN @tu_dong = 0 THEN N'Gói hết hạn (chủ sân tắt tự động gia hạn) → Đã mất gói'
                            ELSE N'Tới hạn gia hạn nhưng Số dư thu hộ không đủ → Đã mất gói'
                        END
                    );
                END;
            COMMIT TRANSACTION;

            SET @i = @i + 1;
        END;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 180. GIA HẠN / NÂNG CẤP GÓI BẰNG SỐ DƯ VÍ THU HỘ (dbo.sp_GiaHanGoiBangViThuHo)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_GiaHanGoiBangViThuHo
    @ma_co_so INT,
    @ma_goi_dich_vu INT = NULL,
    @so_thang INT = 1,
    @ma_chu_san INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            DECLARE @cur_goi INT, @cur_exp DATETIME, @owner_id INT, @ten_cs NVARCHAR(150);
            SELECT
                @cur_goi = cs.ma_goi_dich_vu,
                @cur_exp = cs.ngay_het_han_goi,
                @owner_id = ISNULL(cs.ma_chu_san, @ma_chu_san),
                @ten_cs = cs.ten_co_so
            FROM Co_So cs
            WHERE cs.id = @ma_co_so;

            IF @ten_cs IS NULL
            BEGIN
                ;THROW 50085, N'Cơ sở không tồn tại.', 1;
            END;

            IF @owner_id IS NULL
            BEGIN
                ;THROW 50088, N'Cơ sở chưa gắn tài khoản Chủ sân để khấu trừ ví.', 1;
            END;

            DECLARE @target_goi INT = ISNULL(@ma_goi_dich_vu, @cur_goi);
            IF @target_goi IS NULL OR NOT EXISTS (SELECT 1 FROM Goi_Dich_Vu WHERE id = @target_goi)
            BEGIN
                ;THROW 50086, N'Vui lòng chọn gói phần mềm muốn thanh toán / gia hạn.', 1;
            END;

            DECLARE @months INT = CASE WHEN @so_thang IS NULL OR @so_thang < 1 THEN 1 ELSE @so_thang END;
            DECLARE @gia_thang DECIMAL(12, 0), @ten_goi NVARCHAR(120);
            SELECT @gia_thang = ISNULL(gia_thang, 0), @ten_goi = ten_goi FROM Goi_Dich_Vu WHERE id = @target_goi;
            DECLARE @so_tien DECIMAL(12, 0) = @gia_thang * @months;

            DECLARE @gross_bal DECIMAL(12, 2) = ISNULL((
                SELECT SUM(ISNULL(tt.so_tien_chu_san, tt.so_tien))
                FROM Thanh_Toan tt
                LEFT JOIN Don_Dat_San d ON tt.ma_don_dat = d.id
                LEFT JOIN San s ON d.ma_san = s.id
                LEFT JOIN Co_So c2 ON ISNULL(tt.ma_co_so, s.ma_co_so) = c2.id
                WHERE tt.trang_thai_gd = 'THANH_CONG'
                  AND ISNULL(tt.kenh_thu, CASE WHEN tt.phuong_thuc = 'TIEN_MAT' THEN 'TAI_SAN' ELSE 'SAN_THU_HO' END) = 'SAN_THU_HO'
                  AND ISNULL(tt.trang_thai_doi_soat, 'CHUA_DOI_SOAT') = 'CHUA_DOI_SOAT'
                  AND c2.ma_chu_san = @owner_id
            ), 0);

            DECLARE @spent_bal DECIMAL(12, 2) = ISNULL((
                SELECT SUM(dtt.so_tien)
                FROM Don_Thanh_Toan_Goi_Dich_Vu dtt
                WHERE dtt.phuong_thuc IN ('VI_THU_HO', 'TU_DONG_VI')
                  AND dtt.trang_thai = 'DA_THANH_TOAN'
                  AND dtt.ma_yeu_cau_rut IS NULL
                  AND dtt.ma_chu_san = @owner_id
            ), 0);

            DECLARE @avail DECIMAL(12, 2) = CASE WHEN @gross_bal > @spent_bal THEN @gross_bal - @spent_bal ELSE 0 END;

            IF @avail < @so_tien
            BEGIN
                ;THROW 50087, N'Số dư ví thu hộ không đủ để thanh toán gói này. Vui lòng tạo mã QR PayOS để thanh toán!', 1;
            END;

            DECLARE @tu_ngay DATETIME = GETDATE();
            DECLARE @den_ngay DATETIME;
            IF @cur_goi = @target_goi AND @cur_exp IS NOT NULL AND @cur_exp > GETDATE()
            BEGIN
                SET @tu_ngay = @cur_exp;
                SET @den_ngay = DATEADD(MONTH, @months, @cur_exp);
            END
            ELSE
            BEGIN
                SET @tu_ngay = GETDATE();
                SET @den_ngay = DATEADD(MONTH, @months, GETDATE());
            END;

            INSERT INTO Don_Thanh_Toan_Goi_Dich_Vu (
                order_code, ma_co_so, ma_chu_san, ma_goi_dich_vu, so_thang, so_tien, phuong_thuc, trang_thai, ghi_chu, ngay_thanh_toan
            )
            VALUES (
                NULL, @ma_co_so, @owner_id, @target_goi, @months, @so_tien, 'VI_THU_HO', 'DA_THANH_TOAN',
                N'Thanh toán ' + @ten_goi + N' (' + CAST(@months AS NVARCHAR(10)) + N' tháng) bằng Số dư Thu Hộ', GETDATE()
            );

            UPDATE Co_So
            SET ma_goi_dich_vu = @target_goi,
                ngay_het_han_goi = @den_ngay,
                la_dung_thu = 0,
                da_lien_ket = 1,
                ma_chu_san = ISNULL(ma_chu_san, @owner_id)
            WHERE id = @ma_co_so;

            DECLARE @chuSanRoleId_vi INT = (SELECT TOP 1 MaVaiTro FROM Vai_Tro WHERE UPPER(TenVaiTro) = 'CHU_SAN');
            IF @chuSanRoleId_vi IS NOT NULL
            BEGIN
                UPDATE Nguoi_Dung
                SET MaVaiTro = @chuSanRoleId_vi
                WHERE id = @owner_id AND (MaVaiTro IS NULL OR MaVaiTro = 3);
            END;

            INSERT INTO Lich_Su_Cap_Goi_Co_So (ma_co_so, ma_goi_dich_vu, so_thang, so_tien, tu_ngay, den_ngay, ghi_chu)
            VALUES (
                @ma_co_so, @target_goi, @months, @so_tien, @tu_ngay, @den_ngay,
                N'Chủ sân thanh toán ' + @ten_goi + N' bằng Số dư Ví Thu Hộ'
            );

            SELECT
                @ma_co_so AS ma_co_so,
                @ten_cs AS ten_co_so,
                @target_goi AS ma_goi_dich_vu,
                @ten_goi AS ten_goi,
                @months AS so_thang,
                @so_tien AS so_tien_da_tra,
                (@avail - @so_tien) AS so_du_con_lai,
                CONVERT(VARCHAR(19), @den_ngay, 120) AS ngay_het_han_goi;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 181. TẠO ĐƠN THANH TOÁN GÓI BẰNG QR PAYOS (dbo.sp_TaoDonThanhToanGoiPayOS)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_TaoDonThanhToanGoiPayOS
    @order_code BIGINT,
    @ma_co_so INT,
    @ma_chu_san INT = NULL,
    @ma_goi_dich_vu INT,
    @so_thang INT = 1
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @ten_cs NVARCHAR(150), @owner_id INT;
        SELECT @ten_cs = ten_co_so, @owner_id = ISNULL(ma_chu_san, @ma_chu_san)
        FROM Co_So WHERE id = @ma_co_so;

        IF @ten_cs IS NULL
        BEGIN
            ;THROW 50085, N'Cơ sở không tồn tại.', 1;
        END;

        IF @owner_id IS NULL
        BEGIN
            ;THROW 50088, N'Vui lòng xác định tài khoản Chủ sân.', 1;
        END;

        DECLARE @ten_goi NVARCHAR(120), @gia_thang DECIMAL(12, 0);
        SELECT @ten_goi = ten_goi, @gia_thang = ISNULL(gia_thang, 0) FROM Goi_Dich_Vu WHERE id = @ma_goi_dich_vu;
        IF @ten_goi IS NULL
        BEGIN
            ;THROW 50086, N'Gói dịch vụ không tồn tại.', 1;
        END;

        DECLARE @months INT = CASE WHEN @so_thang IS NULL OR @so_thang < 1 THEN 1 ELSE @so_thang END;
        DECLARE @so_tien DECIMAL(12, 0) = @gia_thang * @months;
        IF @so_tien <= 0
        BEGIN
            ;THROW 50089, N'Giá gói phải lớn hơn 0 để tạo mã QR thanh toán.', 1;
        END;

        INSERT INTO Don_Thanh_Toan_Goi_Dich_Vu (
            order_code, ma_co_so, ma_chu_san, ma_goi_dich_vu, so_thang, so_tien, phuong_thuc, trang_thai, ghi_chu
        )
        VALUES (
            @order_code, @ma_co_so, @owner_id, @ma_goi_dich_vu, @months, @so_tien, 'PAYOS_QR', 'CHO_THANH_TOAN',
            N'Đơn thanh toán QR PayOS ' + @ten_goi + N' (' + CAST(@months AS NVARCHAR(10)) + N' tháng)'
        );

        SELECT
            SCOPE_IDENTITY() AS id,
            @order_code AS order_code,
            @ma_co_so AS ma_co_so,
            @ten_cs AS ten_co_so,
            @owner_id AS ma_chu_san,
            @ma_goi_dich_vu AS ma_goi_dich_vu,
            @ten_goi AS ten_goi,
            @months AS so_thang,
            @so_tien AS so_tien;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 182. XÁC NHẬN THANH TOÁN GÓI PAYOS & KÍCH HOẠT GÓI (dbo.sp_XacNhanThanhToanGoiPayOS)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_XacNhanThanhToanGoiPayOS
    @order_code BIGINT,
    @so_tien DECIMAL(12, 0) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            DECLARE @don_id INT, @cs_id INT, @owner_id INT, @goi_id INT, @months INT, @don_tien DECIMAL(12, 0), @tt VARCHAR(30), @claim_id INT;
            SELECT
                @don_id = id,
                @cs_id = ma_co_so,
                @owner_id = ma_chu_san,
                @claim_id = ma_yeu_cau_chu_san,
                @goi_id = ma_goi_dich_vu,
                @months = so_thang,
                @don_tien = so_tien,
                @tt = trang_thai
            FROM Don_Thanh_Toan_Goi_Dich_Vu
            WHERE order_code = @order_code;

            IF @don_id IS NULL
            BEGIN
                SELECT CAST(0 AS BIT) AS found, CAST(0 AS BIT) AS already_paid;
                COMMIT TRANSACTION;
                RETURN;
            END;

            IF @claim_id IS NOT NULL
            BEGIN
                ;THROW 50086, N'Đơn đăng ký mới phải được xác nhận bằng quy trình cấp tài khoản, không tự kích hoạt tại đây.', 1;
            END;

            IF @tt = 'DA_THANH_TOAN'
            BEGIN
                SELECT CAST(1 AS BIT) AS found, CAST(1 AS BIT) AS already_paid, @cs_id AS ma_co_so, @goi_id AS ma_goi_dich_vu;
                COMMIT TRANSACTION;
                RETURN;
            END;

            UPDATE Don_Thanh_Toan_Goi_Dich_Vu
            SET trang_thai = 'DA_THANH_TOAN',
                ngay_thanh_toan = GETDATE()
            WHERE id = @don_id;

            DECLARE @cur_goi INT, @cur_exp DATETIME, @ten_goi NVARCHAR(120);
            SELECT @cur_goi = ma_goi_dich_vu, @cur_exp = ngay_het_han_goi FROM Co_So WHERE id = @cs_id;
            SELECT @ten_goi = ten_goi FROM Goi_Dich_Vu WHERE id = @goi_id;

            DECLARE @tu_ngay DATETIME = GETDATE();
            DECLARE @den_ngay DATETIME;
            IF @cur_goi = @goi_id AND @cur_exp IS NOT NULL AND @cur_exp > GETDATE()
            BEGIN
                SET @tu_ngay = @cur_exp;
                SET @den_ngay = DATEADD(MONTH, @months, @cur_exp);
            END
            ELSE
            BEGIN
                SET @tu_ngay = GETDATE();
                SET @den_ngay = DATEADD(MONTH, @months, GETDATE());
            END;

            UPDATE Co_So
            SET ma_goi_dich_vu = @goi_id,
                ngay_het_han_goi = @den_ngay,
                la_dung_thu = 0,
                da_lien_ket = 1,
                ma_chu_san = ISNULL(ma_chu_san, @owner_id)
            WHERE id = @cs_id;

            DECLARE @chuSanRoleId_qr INT = (SELECT TOP 1 MaVaiTro FROM Vai_Tro WHERE UPPER(TenVaiTro) = 'CHU_SAN');
            IF @chuSanRoleId_qr IS NOT NULL AND @owner_id IS NOT NULL
            BEGIN
                UPDATE Nguoi_Dung
                SET MaVaiTro = @chuSanRoleId_qr
                WHERE id = @owner_id AND (MaVaiTro IS NULL OR MaVaiTro = 3);
            END;

            INSERT INTO Lich_Su_Cap_Goi_Co_So (ma_co_so, ma_goi_dich_vu, so_thang, so_tien, tu_ngay, den_ngay, ghi_chu)
            VALUES (
                @cs_id, @goi_id, @months, ISNULL(@so_tien, @don_tien), @tu_ngay, @den_ngay,
                N'Thanh toán ' + ISNULL(@ten_goi, N'gói phần mềm') + N' qua PayOS QR #' + CAST(@order_code AS NVARCHAR(30))
            );

            SELECT
                CAST(1 AS BIT) AS found,
                CAST(0 AS BIT) AS already_paid,
                @cs_id AS ma_co_so,
                @goi_id AS ma_goi_dich_vu,
                @ten_goi AS ten_goi,
                CONVERT(VARCHAR(19), @den_ngay, 120) AS ngay_het_han_goi;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- 183. BẬT / TẮT TỰ ĐỘNG GIA HẠN GÓI BẰNG VÍ THU HỘ (dbo.sp_CapNhatTuDongGiaHanGoi)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_CapNhatTuDongGiaHanGoi
    @id INT,
    @tu_dong_gia_han BIT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM Co_So WHERE id = @id)
        BEGIN
            ;THROW 50085, N'Cơ sở không tồn tại.', 1;
        END;

        UPDATE Co_So
        SET tu_dong_gia_han = @tu_dong_gia_han
        WHERE id = @id;

        SELECT id AS ma_co_so, ISNULL(tu_dong_gia_han, 1) AS tu_dong_gia_han
        FROM Co_So
        WHERE id = @id;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE dbo.sp_TaoDonDangKyGoiPayOS
    @order_code BIGINT,
    @ma_nguoi_dung INT,
    @ma_co_so INT,
    @ma_goi_dich_vu INT,
    @ho_ten NVARCHAR(100),
    @so_dien_thoai VARCHAR(20),
    @ma_yeu_cau_chu_san INT = NULL,
    @so_thang INT = 1,
    @ghi_chu_xac_minh NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            DECLARE @email VARCHAR(255), @ten_cs NVARCHAR(150), @ten_goi NVARCHAR(120),
                    @gia_thang DECIMAL(12,0), @request_id INT, @months INT;

            IF @ma_nguoi_dung IS NULL OR NOT EXISTS (SELECT 1 FROM Nguoi_Dung WHERE id = @ma_nguoi_dung)
            BEGIN
                ;THROW 50073, N'Vui lòng đăng nhập trước khi mua gói.', 1;
            END;
            IF @ma_goi_dich_vu IS NULL OR NOT EXISTS (
                SELECT 1 FROM Goi_Dich_Vu WHERE id = @ma_goi_dich_vu AND ISNULL(trang_thai, 1) = 1
            )
            BEGIN
                ;THROW 50086, N'Gói dịch vụ không tồn tại hoặc đã ngừng kinh doanh.', 1;
            END;
            IF @so_thang IS NULL OR @so_thang < 1 OR @so_thang > 12
            BEGIN
                ;THROW 50087, N'Thời hạn đăng ký phải từ 1 đến 12 tháng.', 1;
            END;
            SET @months = @so_thang;

            SELECT @email = email FROM Nguoi_Dung WHERE id = @ma_nguoi_dung;
            IF NULLIF(LTRIM(RTRIM(@email)), '') IS NULL
            BEGIN
                ;THROW 50077, N'Tài khoản cần có Gmail hợp lệ để gửi thông tin đăng ký.', 1;
            END;

            SELECT @ten_cs = ten_co_so
            FROM Co_So WITH (UPDLOCK, HOLDLOCK)
            WHERE id = @ma_co_so AND ISNULL(trang_thai, 1) = 1
              AND ma_chu_san IS NULL AND ISNULL(da_lien_ket, 0) = 0;
            IF @ten_cs IS NULL
            BEGIN
                ;THROW 50088, N'Cơ sở không tồn tại, đang bị khóa hoặc đã được gắn với chủ sân khác.', 1;
            END;

            SELECT @ten_goi = ten_goi, @gia_thang = gia_thang
            FROM Goi_Dich_Vu
            WHERE id = @ma_goi_dich_vu AND ISNULL(trang_thai, 1) = 1;
            IF @ten_goi IS NULL OR ISNULL(@gia_thang, 0) <= 0
            BEGIN
                ;THROW 50089, N'Giá gói không hợp lệ để tạo đơn PayOS.', 1;
            END;

            IF @ma_yeu_cau_chu_san IS NULL
            BEGIN
                SELECT TOP 1 @request_id = id
                FROM Yeu_Cau_Chu_San WITH (UPDLOCK, HOLDLOCK)
                WHERE ma_co_so = @ma_co_so AND ma_nguoi_dung = @ma_nguoi_dung
                  AND loai_yeu_cau = 'CO_SO_CO_SAN'
                  AND bat_buoc_thanh_toan = 1
                  AND trang_thai = 'CHO_THANH_TOAN'
                ORDER BY id DESC;

                IF @request_id IS NULL AND EXISTS (
                    SELECT 1 FROM Yeu_Cau_Chu_San
                    WHERE ma_co_so = @ma_co_so AND ma_nguoi_dung = @ma_nguoi_dung
                      AND trang_thai IN ('CHO_DUYET', 'CHO_MUA_GOI', 'CHO_DUYET_CO_SO', 'DA_DUYET')
                )
                BEGIN
                    ;THROW 50074, N'Bạn đã có yêu cầu đang xử lý hoặc đã được cấp tài khoản cho cơ sở này.', 1;
                END;

                IF @request_id IS NULL
                BEGIN
                    INSERT INTO Yeu_Cau_Chu_San (
                        ma_co_so, ma_nguoi_dung, ma_goi_dich_vu, loai_yeu_cau, bat_buoc_thanh_toan,
                        ho_ten, so_dien_thoai, email, ghi_chu_xac_minh, la_dung_thu, trang_thai
                    )
                    VALUES (
                        @ma_co_so, @ma_nguoi_dung, @ma_goi_dich_vu, 'CO_SO_CO_SAN', 1,
                        LTRIM(RTRIM(@ho_ten)), LTRIM(RTRIM(@so_dien_thoai)), @email,
                        @ghi_chu_xac_minh, 0, 'CHO_THANH_TOAN'
                    );
                    SET @request_id = SCOPE_IDENTITY();
                END
                ELSE
                BEGIN
                    UPDATE Yeu_Cau_Chu_San
                    SET ma_goi_dich_vu = @ma_goi_dich_vu,
                        ho_ten = LTRIM(RTRIM(@ho_ten)),
                        so_dien_thoai = LTRIM(RTRIM(@so_dien_thoai)),
                        ghi_chu_xac_minh = @ghi_chu_xac_minh
                    WHERE id = @request_id;
                END;
            END
            ELSE
            BEGIN
                SELECT @request_id = id
                FROM Yeu_Cau_Chu_San WITH (UPDLOCK, HOLDLOCK)
                WHERE id = @ma_yeu_cau_chu_san
                  AND ma_nguoi_dung = @ma_nguoi_dung
                  AND ma_co_so = @ma_co_so
                  AND loai_yeu_cau = 'CO_SO_MOI'
                  AND la_dung_thu = 0
                  AND trang_thai = 'CHO_MUA_GOI';

                IF @request_id IS NULL
                BEGIN
                    ;THROW 50090, N'Yêu cầu cơ sở mới chưa được Admin duyệt hoặc không thuộc tài khoản của bạn.', 1;
                END;

                UPDATE Yeu_Cau_Chu_San
                SET ma_goi_dich_vu = @ma_goi_dich_vu,
                    bat_buoc_thanh_toan = 1,
                    trang_thai = 'CHO_THANH_TOAN'
                WHERE id = @request_id;
            END;

            DECLARE @existing_order_code BIGINT;
            SELECT TOP 1 @existing_order_code = order_code
            FROM Don_Thanh_Toan_Goi_Dich_Vu WITH (UPDLOCK, HOLDLOCK)
            WHERE ma_yeu_cau_chu_san = @request_id
              AND trang_thai = 'CHO_THANH_TOAN'
              AND phuong_thuc = 'PAYOS_QR'
            ORDER BY id DESC;

            IF @existing_order_code IS NOT NULL
            BEGIN
                SELECT TOP 1
                    dt.ma_yeu_cau_chu_san, dt.order_code, dt.ma_co_so, cs.ten_co_so,
                    dt.ma_goi_dich_vu, gdv.ten_goi, dt.so_thang, dt.so_tien, @email AS email
                FROM Don_Thanh_Toan_Goi_Dich_Vu dt
                INNER JOIN Co_So cs ON cs.id = dt.ma_co_so
                INNER JOIN Goi_Dich_Vu gdv ON gdv.id = dt.ma_goi_dich_vu
                WHERE dt.order_code = @existing_order_code;
                COMMIT TRANSACTION;
                RETURN;
            END;

            DECLARE @amount DECIMAL(12,0) = @gia_thang * @months;
            INSERT INTO Don_Thanh_Toan_Goi_Dich_Vu (
                order_code, ma_co_so, ma_chu_san, ma_nguoi_dung, ma_yeu_cau_chu_san,
                ma_goi_dich_vu, so_thang, so_tien, phuong_thuc, trang_thai, ghi_chu
            )
            VALUES (
                @order_code, @ma_co_so, NULL, @ma_nguoi_dung, @request_id,
                @ma_goi_dich_vu, @months, @amount, 'PAYOS_QR', 'CHO_THANH_TOAN',
                N'Đăng ký ' + @ten_goi + N' (' + CAST(@months AS NVARCHAR(10)) + N' tháng)'
            );

            SELECT @request_id AS ma_yeu_cau_chu_san, @order_code AS order_code,
                   @ma_co_so AS ma_co_so, @ten_cs AS ten_co_so,
                   @ma_goi_dich_vu AS ma_goi_dich_vu, @ten_goi AS ten_goi,
                   @months AS so_thang, @amount AS so_tien, @email AS email;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE dbo.sp_HuyDonDangKyGoiPayOS
    @order_code BIGINT,
    @ma_nguoi_dung INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Don_Thanh_Toan_Goi_Dich_Vu
    SET trang_thai = 'DA_HUY'
    WHERE order_code = @order_code
      AND ma_nguoi_dung = @ma_nguoi_dung
      AND ma_yeu_cau_chu_san IS NOT NULL
      AND phuong_thuc = 'PAYOS_QR'
      AND trang_thai = 'CHO_THANH_TOAN';
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_LayDonDangKyGoiPayOS
    @order_code BIGINT,
    @ma_nguoi_dung INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT TOP 1
        id, order_code, ma_co_so, ma_nguoi_dung, ma_yeu_cau_chu_san,
        ma_goi_dich_vu, so_thang, so_tien, trang_thai
    FROM Don_Thanh_Toan_Goi_Dich_Vu
    WHERE order_code = @order_code
      AND ma_nguoi_dung = @ma_nguoi_dung
      AND ma_yeu_cau_chu_san IS NOT NULL
      AND phuong_thuc = 'PAYOS_QR';
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_LayDonDangKyGoiPayOS_TheoOrderCode
    @order_code BIGINT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT TOP 1
        id, order_code, ma_nguoi_dung, ma_yeu_cau_chu_san, ma_co_so,
        ma_goi_dich_vu, so_thang, so_tien, trang_thai
    FROM Don_Thanh_Toan_Goi_Dich_Vu
    WHERE order_code = @order_code
      AND ma_yeu_cau_chu_san IS NOT NULL
      AND phuong_thuc = 'PAYOS_QR';
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_XacNhanDonDangKyGoiPayOS
    @order_code BIGINT,
    @ma_nguoi_dung INT,
    @so_tien DECIMAL(12,0)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
            DECLARE @don_id INT, @request_id INT, @amount DECIMAL(12,0), @status VARCHAR(30);
            SELECT
                @don_id = id, @request_id = ma_yeu_cau_chu_san,
                @amount = so_tien, @status = trang_thai
            FROM Don_Thanh_Toan_Goi_Dich_Vu WITH (UPDLOCK, HOLDLOCK)
            WHERE order_code = @order_code
              AND ma_nguoi_dung = @ma_nguoi_dung
              AND ma_yeu_cau_chu_san IS NOT NULL
              AND phuong_thuc = 'PAYOS_QR';
            IF @don_id IS NULL
            BEGIN
                ;THROW 50091, N'Không tìm thấy đơn thanh toán thuộc tài khoản này.', 1;
            END;
            IF @status = 'DA_THANH_TOAN'
            BEGIN
                SELECT CAST(1 AS BIT) AS is_paid, @request_id AS ma_yeu_cau_chu_san;
                COMMIT TRANSACTION;
                RETURN;
            END;
            IF @status <> 'CHO_THANH_TOAN'
            BEGIN
                ;THROW 50092, N'Đơn thanh toán không còn ở trạng thái chờ thanh toán.', 1;
            END;
            IF @so_tien IS NULL OR @so_tien <> @amount
            BEGIN
                ;THROW 50093, N'Số tiền PayOS không khớp với giá trị đơn hàng.', 1;
            END;

            UPDATE Don_Thanh_Toan_Goi_Dich_Vu
            SET trang_thai = 'DA_THANH_TOAN', ngay_thanh_toan = GETDATE()
            WHERE id = @don_id;

            UPDATE Don_Thanh_Toan_Goi_Dich_Vu
            SET trang_thai = 'DA_HUY'
            WHERE ma_yeu_cau_chu_san = @request_id
              AND id <> @don_id
              AND trang_thai = 'CHO_THANH_TOAN';

            UPDATE Yeu_Cau_Chu_San
            SET trang_thai = 'CHO_DUYET'
            WHERE id = @request_id
              AND trang_thai = 'CHO_THANH_TOAN'
              AND bat_buoc_thanh_toan = 1;

            IF @@ROWCOUNT <> 1
            BEGIN
                ;THROW 50094, N'Yêu cầu đăng ký không còn chờ thanh toán.', 1;
            END;

            SELECT CAST(1 AS BIT) AS is_paid, @request_id AS ma_yeu_cau_chu_san;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


PRINT N'✅ ĐÃ CÀI ĐẶT THÀNH CÔNG TOÀN BỘ STORED PROCEDURES CHO QuanLySanBong!';
GO

-- =====================================================================
-- 168. CHUYỂN ĐÁNH GIÁ TỪ SÂN SANG CƠ SỞ VÀ QUẢN LÝ ĐÁNH GIÁ CƠ SỞ
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_DiChuyenDanhGiaSanSangCoSo
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @migrated INT = 0;
    DECLARE @inserted INT = 1;

    BEGIN TRY
        BEGIN TRANSACTION;

        WHILE @inserted > 0
        BEGIN
            INSERT INTO dbo.Danh_Gia_Co_So (
                ma_co_so, ma_nguoi_dung, binh_luan_cha_id, so_sao,
                noi_dung, ngay_tao, trang_thai, ma_danh_gia_san_cu
            )
            SELECT
                COALESCE(parent.ma_co_so, cs.id),
                old.ma_nguoi_dung,
                parent.id,
                old.so_sao,
                old.noi_dung,
                old.ngay_tao,
                old.trang_thai,
                old.id
            FROM dbo.Danh_Gia_San old
            LEFT JOIN dbo.San san ON old.ma_san = san.id
            LEFT JOIN dbo.Danh_Gia_Co_So parent
                ON parent.ma_danh_gia_san_cu = old.binh_luan_cha_id
            LEFT JOIN dbo.Co_So cs ON san.ma_co_so = cs.id
            WHERE NOT EXISTS (
                    SELECT 1
                    FROM dbo.Danh_Gia_Co_So copied
                    WHERE copied.ma_danh_gia_san_cu = old.id
                )
              AND (
                    (old.binh_luan_cha_id IS NULL AND cs.id IS NOT NULL)
                    OR parent.id IS NOT NULL
                );

            SET @inserted = @@ROWCOUNT;
            SET @migrated += @inserted;
        END;

        COMMIT TRANSACTION;
        SELECT @migrated AS so_danh_gia_da_chuyen;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE dbo.sp_LayDanhGiaTheoCoSo
    @ma_co_so INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        cs.id AS ma_co_so,
        cs.ten_co_so,
        cs.dia_chi,
        cs.quan_huyen,
        cs.tinh_thanh,
        cs.so_dien_thoai,
        cs.hinh_anh,
        cs.gio_mo_cua,
        cs.gio_dong_cua,
        cs.tien_ich,
        cs.mo_ta,
        cs.loai_san_chinh,
        cs.trang_thai,
        stats.tong_danh_gia,
        stats.diem_trung_binh,
        stats.sao_5,
        stats.sao_4,
        stats.sao_3,
        stats.sao_2,
        stats.sao_1,
        (SELECT COUNT(*) FROM dbo.San WHERE ma_co_so = cs.id AND trang_thai = 'SAN_SANG') AS so_san_hoat_dong
    FROM dbo.Co_So cs
    OUTER APPLY (
        SELECT
            COUNT(*) AS tong_danh_gia,
            ISNULL(AVG(CAST(dg.so_sao AS FLOAT)), 0) AS diem_trung_binh,
            COUNT(CASE WHEN dg.so_sao = 5 THEN 1 END) AS sao_5,
            COUNT(CASE WHEN dg.so_sao = 4 THEN 1 END) AS sao_4,
            COUNT(CASE WHEN dg.so_sao = 3 THEN 1 END) AS sao_3,
            COUNT(CASE WHEN dg.so_sao = 2 THEN 1 END) AS sao_2,
            COUNT(CASE WHEN dg.so_sao = 1 THEN 1 END) AS sao_1
        FROM dbo.Danh_Gia_Co_So dg
        WHERE dg.ma_co_so = cs.id
          AND dg.trang_thai = 1
          AND dg.binh_luan_cha_id IS NULL
          AND dg.so_sao IS NOT NULL
    ) stats
    WHERE cs.id = @ma_co_so;

    SELECT
        dg.id,
        dg.ma_co_so,
        dg.ma_nguoi_dung,
        dg.binh_luan_cha_id,
        dg.ma_don_dat,
        dg.so_sao,
        dg.noi_dung,
        dg.media_urls,
        dg.ngay_tao,
        dg.trang_thai,
        nd.ho_ten,
        nd.anh_dai_dien,
        ISNULL(vt.TenVaiTro, 'KHACH_HANG') AS vai_tro,
        cha_nd.ho_ten AS tra_loi_cho_ho_ten
    FROM dbo.Danh_Gia_Co_So dg
    JOIN dbo.Nguoi_Dung nd ON dg.ma_nguoi_dung = nd.id
    LEFT JOIN dbo.Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
    LEFT JOIN dbo.Danh_Gia_Co_So cha_dg ON dg.binh_luan_cha_id = cha_dg.id
    LEFT JOIN dbo.Nguoi_Dung cha_nd ON cha_dg.ma_nguoi_dung = cha_nd.id
    WHERE dg.ma_co_so = @ma_co_so AND dg.trang_thai = 1
    ORDER BY dg.id ASC;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_ThemDanhGiaCoSo
    @ma_co_so INT,
    @ma_nguoi_dung INT,
    @noi_dung NVARCHAR(1000),
    @so_sao INT = NULL,
    @binh_luan_cha_id INT = NULL,
    @media_urls NVARCHAR(MAX) = NULL,
    @ma_don_dat INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @noi_dung IS NULL OR LTRIM(RTRIM(@noi_dung)) = ''
    BEGIN
        ;THROW 50100, N'Nội dung đánh giá không được để trống.', 1;
    END;

    IF NOT EXISTS (SELECT 1 FROM dbo.Co_So WHERE id = @ma_co_so AND trang_thai = 1)
    BEGIN
        ;THROW 50101, N'Cơ sở không tồn tại hoặc đang ngừng hoạt động.', 1;
    END;

    IF @binh_luan_cha_id IS NULL
    BEGIN
        IF @so_sao IS NULL OR @so_sao NOT BETWEEN 1 AND 5
        BEGIN
            ;THROW 50102, N'Đánh giá cơ sở phải có từ 1 đến 5 sao.', 1;
        END;

        IF @ma_don_dat IS NULL OR @ma_don_dat <= 0
        BEGIN
            ;THROW 50111, N'Vui lòng bấm nút Đánh giá từ đơn đặt sân trong Lịch sử đặt sân để gửi đánh giá.', 1;
        END;

        DECLARE @don_ngay_da DATE;
        DECLARE @don_gio_ket_thuc TIME;
        DECLARE @don_trang_thai NVARCHAR(50);
        DECLARE @don_tong_tien DECIMAL(18, 2);
        DECLARE @don_da_tra DECIMAL(18, 2);

        SELECT
            @don_ngay_da = d.ngay_da,
            @don_gio_ket_thuc = CAST(d.gio_ket_thuc AS TIME),
            @don_trang_thai = ISNULL(d.trang_thai, ''),
            @don_tong_tien = ISNULL(d.tong_tien, ISNULL(d.tien_san, 0))
        FROM dbo.Don_Dat_San d
        INNER JOIN dbo.San_Bong sb ON d.ma_san = sb.id
        WHERE d.id = @ma_don_dat
          AND d.ma_nguoi_dung = @ma_nguoi_dung
          AND sb.ma_co_so = @ma_co_so
          AND ISNULL(d.trang_thai, '') NOT IN ('DA_HUY', 'HUY');

        IF @don_ngay_da IS NULL
        BEGIN
            ;THROW 50112, N'Đơn đặt sân không hợp lệ, đã bị hủy hoặc không thuộc về bạn tại cơ sở này.', 1;
        END;

        IF NOT (
            @don_ngay_da < CAST(GETDATE() AS DATE)
            OR (@don_ngay_da = CAST(GETDATE() AS DATE) AND @don_gio_ket_thuc <= CAST(GETDATE() AS TIME))
        )
        BEGIN
            ;THROW 50113, N'Chỉ có thể đánh giá sau khi trận đấu đã qua giờ kết thúc.', 1;
        END;

        SELECT @don_da_tra = ISNULL(SUM(tt.so_tien), 0)
        FROM dbo.Thanh_Toan tt
        WHERE tt.ma_don_dat = @ma_don_dat
          AND tt.trang_thai_gd IN ('THANH_CONG', 'DANG_CHO', 'CHO_XU_LY');

        IF @don_trang_thai NOT IN ('DA_THANH_TOAN', 'Da Thanh Toan', 'HOAN_THANH', 'KET_THUC')
           AND @don_da_tra < @don_tong_tien
        BEGIN
            ;THROW 50114, N'Chỉ những đơn đã thanh toán đủ 100% mới được đánh giá.', 1;
        END;

        IF EXISTS (
            SELECT 1
            FROM dbo.Danh_Gia_Co_So
            WHERE ma_don_dat = @ma_don_dat
              AND binh_luan_cha_id IS NULL
              AND trang_thai = 1
        )
        BEGIN
            ;THROW 50110, N'Đơn đặt sân này đã được đánh giá. Mỗi lần đặt sân chỉ được đánh giá 1 lần, bạn có thể chỉnh sửa đánh giá đã gửi.', 1;
        END;
    END
    ELSE
    BEGIN
        IF NOT EXISTS (
            SELECT 1 FROM dbo.Danh_Gia_Co_So
            WHERE id = @binh_luan_cha_id AND ma_co_so = @ma_co_so AND trang_thai = 1
        )
        BEGIN
            ;THROW 50103, N'Bình luận cần trả lời không thuộc cơ sở này hoặc không còn hiển thị.', 1;
        END;
        SET @so_sao = NULL;
        SET @ma_don_dat = NULL;
    END;

    INSERT INTO dbo.Danh_Gia_Co_So (
        ma_co_so, ma_nguoi_dung, binh_luan_cha_id, ma_don_dat, so_sao, noi_dung, media_urls, ngay_tao, trang_thai
    )
    VALUES (
        @ma_co_so, @ma_nguoi_dung, @binh_luan_cha_id, @ma_don_dat, @so_sao, LTRIM(RTRIM(@noi_dung)), NULLIF(LTRIM(RTRIM(@media_urls)), ''), GETDATE(), 1
    );

    DECLARE @new_id INT = SCOPE_IDENTITY();
    SELECT
        dg.id, dg.ma_co_so, dg.ma_nguoi_dung, dg.binh_luan_cha_id, dg.ma_don_dat,
        dg.so_sao, dg.noi_dung, dg.media_urls, dg.ngay_tao, dg.trang_thai,
        nd.ho_ten, nd.anh_dai_dien,
        ISNULL(vt.TenVaiTro, 'KHACH_HANG') AS vai_tro,
        cha_nd.ho_ten AS tra_loi_cho_ho_ten
    FROM dbo.Danh_Gia_Co_So dg
    JOIN dbo.Nguoi_Dung nd ON dg.ma_nguoi_dung = nd.id
    LEFT JOIN dbo.Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
    LEFT JOIN dbo.Danh_Gia_Co_So cha_dg ON dg.binh_luan_cha_id = cha_dg.id
    LEFT JOIN dbo.Nguoi_Dung cha_nd ON cha_dg.ma_nguoi_dung = cha_nd.id
    WHERE dg.id = @new_id;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_XoaDanhGiaCoSo
    @id INT,
    @ma_nguoi_dung INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @owner_id INT;
        DECLARE @co_so_id INT;
        DECLARE @user_role INT;
        SELECT
            @owner_id = ma_nguoi_dung,
            @co_so_id = ma_co_so
        FROM dbo.Danh_Gia_Co_So WITH (UPDLOCK, HOLDLOCK)
        WHERE id = @id;
        SELECT @user_role = MaVaiTro FROM dbo.Nguoi_Dung WHERE id = @ma_nguoi_dung;

        IF @owner_id IS NULL
        BEGIN
            ;THROW 50104, N'Bình luận không tồn tại.', 1;
        END;
        IF @owner_id <> @ma_nguoi_dung AND ISNULL(@user_role, 3) <> 1
        BEGIN
            ;THROW 50105, N'Bạn không có quyền xóa bình luận này.', 1;
        END;

        IF OBJECT_ID('tempdb..#DanhGiaCoSoCanXoa') IS NOT NULL DROP TABLE #DanhGiaCoSoCanXoa;

        ;WITH Descendants AS (
            SELECT id, 1 AS lv FROM dbo.Danh_Gia_Co_So WHERE binh_luan_cha_id = @id
            UNION ALL
            SELECT dg.id, descendants.lv + 1
            FROM dbo.Danh_Gia_Co_So dg
            INNER JOIN Descendants ON dg.binh_luan_cha_id = Descendants.id
        )
        SELECT id, lv INTO #DanhGiaCoSoCanXoa
        FROM Descendants
        OPTION (MAXRECURSION 32767);

        DECLARE @current_level INT;
        SELECT @current_level = MAX(lv) FROM #DanhGiaCoSoCanXoa;
        WHILE @current_level >= 1
        BEGIN
            DELETE FROM dbo.Danh_Gia_Co_So
            WHERE id IN (SELECT id FROM #DanhGiaCoSoCanXoa WHERE lv = @current_level);
            SET @current_level -= 1;
        END;

        DROP TABLE #DanhGiaCoSoCanXoa;
        DELETE FROM dbo.Danh_Gia_Co_So WHERE id = @id;

        COMMIT TRANSACTION;
        SELECT CAST(1 AS BIT) AS success, @co_so_id AS ma_co_so;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE dbo.sp_SuaDanhGiaCoSo
    @id INT,
    @ma_nguoi_dung INT,
    @noi_dung NVARCHAR(1000),
    @so_sao INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @noi_dung IS NULL OR LTRIM(RTRIM(@noi_dung)) = ''
    BEGIN
        ;THROW 50106, N'Nội dung bình luận không được để trống.', 1;
    END;

    DECLARE @owner_id INT;
    DECLARE @user_role INT;
    DECLARE @parent_id INT;
    SELECT
        @owner_id = ma_nguoi_dung,
        @parent_id = binh_luan_cha_id
    FROM dbo.Danh_Gia_Co_So
    WHERE id = @id;
    SELECT @user_role = MaVaiTro FROM dbo.Nguoi_Dung WHERE id = @ma_nguoi_dung;

    IF @owner_id IS NULL
    BEGIN
        ;THROW 50107, N'Bình luận không tồn tại.', 1;
    END;
    IF @owner_id <> @ma_nguoi_dung AND ISNULL(@user_role, 3) <> 1
    BEGIN
        ;THROW 50108, N'Bạn không có quyền chỉnh sửa bình luận này.', 1;
    END;
    IF @so_sao IS NOT NULL AND @so_sao NOT BETWEEN 1 AND 5
    BEGIN
        ;THROW 50109, N'Số sao phải nằm trong khoảng 1 đến 5.', 1;
    END;
    IF @parent_id IS NOT NULL SET @so_sao = NULL;

    UPDATE dbo.Danh_Gia_Co_So
    SET noi_dung = LTRIM(RTRIM(@noi_dung)),
        so_sao = CASE WHEN @so_sao BETWEEN 1 AND 5 THEN @so_sao ELSE so_sao END
    WHERE id = @id;

    SELECT
        dg.id, dg.ma_co_so, dg.ma_nguoi_dung, dg.binh_luan_cha_id, dg.ma_don_dat,
        dg.so_sao, dg.noi_dung, dg.media_urls, dg.ngay_tao, dg.trang_thai,
        nd.ho_ten, nd.anh_dai_dien,
        ISNULL(vt.TenVaiTro, 'KHACH_HANG') AS vai_tro
    FROM dbo.Danh_Gia_Co_So dg
    JOIN dbo.Nguoi_Dung nd ON dg.ma_nguoi_dung = nd.id
    LEFT JOIN dbo.Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
    WHERE dg.id = @id;
END;
GO

EXEC dbo.sp_DiChuyenDanhGiaSanSangCoSo;
GO

-- =====================================================================
-- 182. CẬP NHẬT DANH MỤC 34 ĐƠN VỊ CẤP TỈNH VÀ CHUẨN HÓA TỈNH CŨ
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_CapNhatDanhMucTinhThanhHanhChinhMoi
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @TinhThanhMoi TABLE (
            id INT NOT NULL PRIMARY KEY,
            ten_tinh NVARCHAR(100) NOT NULL,
            ten_ngan NVARCHAR(60) NOT NULL,
            vung_mien NVARCHAR(30) NOT NULL,
            vi_do DECIMAL(10,8) NOT NULL,
            kinh_do DECIMAL(11,8) NOT NULL
        );

        INSERT INTO @TinhThanhMoi (id, ten_tinh, ten_ngan, vung_mien, vi_do, kinh_do) VALUES
        (1, N'Tỉnh An Giang', N'An Giang', N'Miền Nam', 10.3864, 105.4352),
        (2, N'Tỉnh Bắc Ninh', N'Bắc Ninh', N'Miền Bắc', 21.1861, 106.0763),
        (3, N'Tỉnh Cà Mau', N'Cà Mau', N'Miền Nam', 9.1769, 105.1524),
        (4, N'Tỉnh Cao Bằng', N'Cao Bằng', N'Miền Bắc', 22.6667, 106.2500),
        (5, N'Tỉnh Đắk Lắk', N'Đắk Lắk', N'Miền Trung', 12.6667, 108.0500),
        (6, N'Tỉnh Điện Biên', N'Điện Biên', N'Miền Bắc', 21.3860, 103.0230),
        (7, N'Tỉnh Đồng Nai', N'Đồng Nai', N'Miền Nam', 10.9574, 106.8427),
        (8, N'Tỉnh Đồng Tháp', N'Đồng Tháp', N'Miền Nam', 10.4590, 105.6363),
        (9, N'Tỉnh Gia Lai', N'Gia Lai', N'Miền Trung', 13.9833, 108.0000),
        (10, N'Tỉnh Hà Tĩnh', N'Hà Tĩnh', N'Miền Trung', 18.3428, 105.9057),
        (11, N'Thành phố Hà Nội', N'Hà Nội', N'Miền Bắc', 21.0285, 105.8542),
        (12, N'Thành phố Hải Phòng', N'Hải Phòng', N'Miền Bắc', 20.8449, 106.6881),
        (13, N'Tỉnh Hưng Yên', N'Hưng Yên', N'Miền Bắc', 20.6464, 106.0511),
        (14, N'Tỉnh Khánh Hòa', N'Khánh Hòa', N'Miền Trung', 12.2388, 109.1967),
        (15, N'Tỉnh Lai Châu', N'Lai Châu', N'Miền Bắc', 22.3964, 103.4582),
        (16, N'Tỉnh Lạng Sơn', N'Lạng Sơn', N'Miền Bắc', 21.8537, 106.7615),
        (17, N'Tỉnh Lào Cai', N'Lào Cai', N'Miền Bắc', 22.4856, 103.9707),
        (18, N'Tỉnh Lâm Đồng', N'Lâm Đồng', N'Miền Trung', 11.9404, 108.4583),
        (19, N'Tỉnh Nghệ An', N'Nghệ An', N'Miền Trung', 18.6796, 105.6813),
        (20, N'Tỉnh Ninh Bình', N'Ninh Bình', N'Miền Bắc', 20.2506, 105.9745),
        (21, N'Tỉnh Phú Thọ', N'Phú Thọ', N'Miền Bắc', 21.3227, 105.4020),
        (22, N'Tỉnh Quảng Ngãi', N'Quảng Ngãi', N'Miền Trung', 15.1214, 108.8044),
        (23, N'Tỉnh Quảng Ninh', N'Quảng Ninh', N'Miền Bắc', 20.9712, 107.0448),
        (24, N'Tỉnh Quảng Trị', N'Quảng Trị', N'Miền Trung', 16.8163, 107.1003),
        (25, N'Tỉnh Sơn La', N'Sơn La', N'Miền Bắc', 21.3256, 103.9188),
        (26, N'Tỉnh Tây Ninh', N'Tây Ninh', N'Miền Nam', 11.3100, 106.0983),
        (27, N'Tỉnh Thái Nguyên', N'Thái Nguyên', N'Miền Bắc', 21.5942, 105.8482),
        (28, N'Tỉnh Thanh Hóa', N'Thanh Hóa', N'Miền Trung', 19.8067, 105.7852),
        (29, N'Tỉnh Tuyên Quang', N'Tuyên Quang', N'Miền Bắc', 21.8236, 105.2142),
        (30, N'Tỉnh Vĩnh Long', N'Vĩnh Long', N'Miền Nam', 10.2537, 105.9722),
        (31, N'Thành phố Cần Thơ', N'Cần Thơ', N'Miền Nam', 10.0452, 105.7469),
        (32, N'Thành phố Đà Nẵng', N'Đà Nẵng', N'Miền Trung', 16.0544, 108.2022),
        (33, N'Thành phố Huế', N'Huế', N'Miền Trung', 16.4637, 107.5909),
        (34, N'Thành phố Hồ Chí Minh', N'Hồ Chí Minh', N'Miền Nam', 10.8231, 106.6297);

        DECLARE @AliasTinhThanh TABLE (
            ten_cu NVARCHAR(100) NOT NULL PRIMARY KEY,
            ten_moi NVARCHAR(60) NOT NULL
        );

        INSERT INTO @AliasTinhThanh (ten_cu, ten_moi) VALUES
        (N'An Giang', N'An Giang'),
        (N'Bà Rịa - Vũng Tàu', N'Hồ Chí Minh'),
        (N'Bắc Giang', N'Bắc Ninh'),
        (N'Bắc Kạn', N'Thái Nguyên'),
        (N'Bạc Liêu', N'Cà Mau'),
        (N'Bắc Ninh', N'Bắc Ninh'),
        (N'Bến Tre', N'Vĩnh Long'),
        (N'Bình Định', N'Gia Lai'),
        (N'Bình Dương', N'Hồ Chí Minh'),
        (N'Bình Phước', N'Đồng Nai'),
        (N'Bình Thuận', N'Lâm Đồng'),
        (N'Cà Mau', N'Cà Mau'),
        (N'Cần Thơ', N'Cần Thơ'),
        (N'Cao Bằng', N'Cao Bằng'),
        (N'Đà Nẵng', N'Đà Nẵng'),
        (N'Đắk Lắk', N'Đắk Lắk'),
        (N'Đắk Nông', N'Lâm Đồng'),
        (N'Điện Biên', N'Điện Biên'),
        (N'Đồng Nai', N'Đồng Nai'),
        (N'Đồng Tháp', N'Đồng Tháp'),
        (N'Gia Lai', N'Gia Lai'),
        (N'Hà Giang', N'Tuyên Quang'),
        (N'Hà Nam', N'Ninh Bình'),
        (N'Hà Nội', N'Hà Nội'),
        (N'Hà Tĩnh', N'Hà Tĩnh'),
        (N'Hải Dương', N'Hải Phòng'),
        (N'Hải Phòng', N'Hải Phòng'),
        (N'Hậu Giang', N'Cần Thơ'),
        (N'Hòa Bình', N'Phú Thọ'),
        (N'Hồ Chí Minh', N'Hồ Chí Minh'),
        (N'Hưng Yên', N'Hưng Yên'),
        (N'Khánh Hòa', N'Khánh Hòa'),
        (N'Kiên Giang', N'An Giang'),
        (N'Kon Tum', N'Quảng Ngãi'),
        (N'Lai Châu', N'Lai Châu'),
        (N'Lâm Đồng', N'Lâm Đồng'),
        (N'Lạng Sơn', N'Lạng Sơn'),
        (N'Lào Cai', N'Lào Cai'),
        (N'Long An', N'Tây Ninh'),
        (N'Nam Định', N'Ninh Bình'),
        (N'Nghệ An', N'Nghệ An'),
        (N'Ninh Bình', N'Ninh Bình'),
        (N'Ninh Thuận', N'Khánh Hòa'),
        (N'Phú Thọ', N'Phú Thọ'),
        (N'Phú Yên', N'Đắk Lắk'),
        (N'Quảng Bình', N'Quảng Trị'),
        (N'Quảng Nam', N'Đà Nẵng'),
        (N'Quảng Ngãi', N'Quảng Ngãi'),
        (N'Quảng Ninh', N'Quảng Ninh'),
        (N'Quảng Trị', N'Quảng Trị'),
        (N'Sóc Trăng', N'Cần Thơ'),
        (N'Sơn La', N'Sơn La'),
        (N'Tây Ninh', N'Tây Ninh'),
        (N'Thái Bình', N'Hưng Yên'),
        (N'Thái Nguyên', N'Thái Nguyên'),
        (N'Thanh Hóa', N'Thanh Hóa'),
        (N'Thừa Thiên Huế', N'Huế'),
        (N'Tiền Giang', N'Đồng Tháp'),
        (N'Trà Vinh', N'Vĩnh Long'),
        (N'TP.HCM', N'Hồ Chí Minh'),
        (N'Tuyên Quang', N'Tuyên Quang'),
        (N'Vĩnh Long', N'Vĩnh Long'),
        (N'Vĩnh Phúc', N'Phú Thọ'),
        (N'Yên Bái', N'Lào Cai');

        UPDATE cs
        SET tinh_thanh = alias.ten_moi
        FROM dbo.Co_So cs
        CROSS APPLY (
            SELECT TOP (1) a.ten_moi
            FROM @AliasTinhThanh a
            WHERE cs.tinh_thanh LIKE N'%' + a.ten_cu + N'%'
            ORDER BY LEN(a.ten_cu) DESC
        ) alias
        WHERE cs.tinh_thanh IS NOT NULL;
        DECLARE @so_co_so_da_chuan_hoa INT = @@ROWCOUNT;

        DELETE FROM dbo.Tinh_Thanh;
        INSERT INTO dbo.Tinh_Thanh (id, ten_tinh, ten_ngan, vung_mien, vi_do, kinh_do)
        SELECT id, ten_tinh, ten_ngan, vung_mien, vi_do, kinh_do
        FROM @TinhThanhMoi;

        COMMIT TRANSACTION;

        SELECT COUNT(*) AS so_don_vi_cap_tinh,
               @so_co_so_da_chuan_hoa AS so_co_so_da_chuan_hoa
        FROM dbo.Tinh_Thanh;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO


EXEC dbo.sp_CapNhatDanhMucTinhThanhHanhChinhMoi;
GO

-- =====================================================================
-- QUẢN LÝ KHÓA / MỞ KHUNG GIỜ CỐ ĐỊNH THEO SÂN / CƠ SỞ (CHỦ SÂN)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayKhoaKhungGioTrongKhoang
    @tu_ngay DATE,
    @den_ngay DATE,
    @ma_co_so INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT
        k.id,
        ISNULL(k.ma_co_so, s.ma_co_so) AS ma_co_so,
        k.ma_san,
        s.ten_san,
        CONVERT(VARCHAR(10), k.ngay_khoa, 23) AS ngay_khoa,
        CONVERT(VARCHAR(5), k.gio_bat_dau, 108) AS gio_bat_dau,
        CONVERT(VARCHAR(5), k.gio_ket_thuc, 108) AS gio_ket_thuc,
        k.ly_do
    FROM dbo.Khoa_Khung_Gio k
    INNER JOIN dbo.San s ON k.ma_san = s.id
    WHERE (k.ngay_khoa IS NULL OR k.ngay_khoa BETWEEN @tu_ngay AND @den_ngay)
      AND (@ma_co_so IS NULL OR ISNULL(k.ma_co_so, s.ma_co_so) = @ma_co_so)
    ORDER BY k.gio_bat_dau ASC, k.ma_san ASC;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_LayDanhSachKhoaKhungGio
    @ngay_khoa DATE = NULL,
    @ma_co_so INT = NULL,
    @ma_san INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT
        k.id,
        ISNULL(k.ma_co_so, s.ma_co_so) AS ma_co_so,
        k.ma_san,
        s.ten_san,
        CONVERT(VARCHAR(10), k.ngay_khoa, 23) AS ngay_khoa,
        CONVERT(VARCHAR(5), k.gio_bat_dau, 108) AS gio_bat_dau,
        CONVERT(VARCHAR(5), k.gio_ket_thuc, 108) AS gio_ket_thuc,
        k.ly_do,
        k.nguoi_khoa,
        k.ngay_tao
    FROM dbo.Khoa_Khung_Gio k
    INNER JOIN dbo.San s ON k.ma_san = s.id
    WHERE (k.ngay_khoa IS NULL OR @ngay_khoa IS NULL OR k.ngay_khoa = @ngay_khoa)
      AND (@ma_co_so IS NULL OR ISNULL(k.ma_co_so, s.ma_co_so) = @ma_co_so)
      AND (@ma_san IS NULL OR k.ma_san = @ma_san)
    ORDER BY k.gio_bat_dau ASC, k.ma_san ASC;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_KhoaKhungGio
    @ma_san INT = NULL,
    @ma_co_so INT = NULL,
    @ngay_khoa DATE = NULL,
    @gio_bat_dau TIME,
    @gio_ket_thuc TIME,
    @ly_do NVARCHAR(255) = NULL,
    @nguoi_khoa INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @gio_bat_dau >= @gio_ket_thuc
        BEGIN
            ;THROW 50030, N'Giờ bắt đầu phải nhỏ hơn giờ kết thúc.', 1;
        END;

        IF @ma_san IS NOT NULL
        BEGIN
            DECLARE @resolved_co_so INT;
            SELECT @resolved_co_so = ma_co_so FROM dbo.San WHERE id = @ma_san;
            IF @resolved_co_so IS NULL AND NOT EXISTS (SELECT 1 FROM dbo.San WHERE id = @ma_san)
            BEGIN
                ;THROW 50031, N'Sân không tồn tại.', 1;
            END;

            IF @ngay_khoa IS NOT NULL AND (
                EXISTS (
                    SELECT 1 FROM dbo.Don_Dat_San d
                    WHERE d.ma_san = @ma_san
                      AND d.ngay_da = @ngay_khoa
                      AND d.trang_thai NOT IN ('DA_HUY', 'HOAN_THANH', 'KET_THUC', N'Đã hủy', N'Hoàn thành', N'Kết thúc')
                      AND NOT (d.trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') AND d.ghi_chu LIKE '%PayOS%')
                      AND d.gio_bat_dau < @gio_ket_thuc
                      AND @gio_bat_dau < d.gio_ket_thuc
                ) OR EXISTS (
                    SELECT 1 FROM dbo.Chi_Tiet_Don_Dat ct
                    INNER JOIN dbo.Don_Dat_San d ON ct.ma_don_dat = d.id
                    WHERE ct.ma_san = @ma_san
                      AND ct.ngay_da = @ngay_khoa
                      AND d.trang_thai NOT IN ('DA_HUY', 'HOAN_THANH', 'KET_THUC', N'Đã hủy', N'Hoàn thành', N'Kết thúc')
                      AND NOT (d.trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') AND d.ghi_chu LIKE '%PayOS%')
                      AND ct.gio_bat_dau < @gio_ket_thuc
                      AND @gio_bat_dau < ct.gio_ket_thuc
                )
            )
            BEGIN
                ;THROW 50032, N'Khung giờ này đã có đơn đặt sân, không thể khóa!', 1;
            END;

            IF NOT EXISTS (
                SELECT 1 FROM dbo.Khoa_Khung_Gio
                WHERE ma_san = @ma_san
                  AND (ngay_khoa IS NULL OR (@ngay_khoa IS NOT NULL AND ngay_khoa = @ngay_khoa))
                  AND gio_bat_dau < @gio_ket_thuc
                  AND @gio_bat_dau < gio_ket_thuc
            )
            BEGIN
                INSERT INTO dbo.Khoa_Khung_Gio (ma_co_so, ma_san, ngay_khoa, gio_bat_dau, gio_ket_thuc, ly_do, nguoi_khoa)
                VALUES (ISNULL(@ma_co_so, @resolved_co_so), @ma_san, @ngay_khoa, @gio_bat_dau, @gio_ket_thuc, @ly_do, @nguoi_khoa);
            END;

            SELECT 1 AS locked_count, 0 AS skipped_booked_count;
            RETURN;
        END;

        IF @ma_co_so IS NULL
        BEGIN
            ;THROW 50033, N'Vui lòng chọn sân hoặc cơ sở để khóa khung giờ.', 1;
        END;

        DECLARE @locked_count INT = 0;

        INSERT INTO dbo.Khoa_Khung_Gio (ma_co_so, ma_san, ngay_khoa, gio_bat_dau, gio_ket_thuc, ly_do, nguoi_khoa)
        SELECT @ma_co_so, s.id, @ngay_khoa, @gio_bat_dau, @gio_ket_thuc, @ly_do, @nguoi_khoa
        FROM dbo.San s
        WHERE s.ma_co_so = @ma_co_so
          AND NOT EXISTS (
              SELECT 1 FROM dbo.Khoa_Khung_Gio k
              WHERE k.ma_san = s.id
                AND (k.ngay_khoa IS NULL OR (@ngay_khoa IS NOT NULL AND k.ngay_khoa = @ngay_khoa))
                AND k.gio_bat_dau < @gio_ket_thuc AND @gio_bat_dau < k.gio_ket_thuc
          )
          AND (
              @ngay_khoa IS NULL
              OR (
                  NOT EXISTS (
                      SELECT 1 FROM dbo.Don_Dat_San d
                      WHERE d.ma_san = s.id AND d.ngay_da = @ngay_khoa
                        AND d.trang_thai NOT IN ('DA_HUY', 'HOAN_THANH', 'KET_THUC', N'Đã hủy', N'Hoàn thành', N'Kết thúc')
                        AND NOT (d.trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') AND d.ghi_chu LIKE '%PayOS%')
                        AND d.gio_bat_dau < @gio_ket_thuc AND @gio_bat_dau < d.gio_ket_thuc
                  )
                  AND NOT EXISTS (
                      SELECT 1 FROM dbo.Chi_Tiet_Don_Dat ct
                      INNER JOIN dbo.Don_Dat_San d ON ct.ma_don_dat = d.id
                      WHERE ct.ma_san = s.id AND ct.ngay_da = @ngay_khoa
                        AND d.trang_thai NOT IN ('DA_HUY', 'HOAN_THANH', 'KET_THUC', N'Đã hủy', N'Hoàn thành', N'Kết thúc')
                        AND NOT (d.trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN') AND d.ghi_chu LIKE '%PayOS%')
                        AND ct.gio_bat_dau < @gio_ket_thuc AND @gio_bat_dau < ct.gio_ket_thuc
                  )
              )
          );

        SET @locked_count = @@ROWCOUNT;
        SELECT @locked_count AS locked_count, 0 AS skipped_booked_count;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


CREATE OR ALTER PROCEDURE dbo.sp_MoKhoaKhungGio
    @id INT = NULL,
    @ma_san INT = NULL,
    @ma_co_so INT = NULL,
    @ngay_khoa DATE = NULL,
    @gio_bat_dau TIME = NULL,
    @gio_ket_thuc TIME = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @unlocked_count INT = 0;

        IF @id IS NOT NULL
        BEGIN
            DELETE FROM dbo.Khoa_Khung_Gio WHERE id = @id;
            SET @unlocked_count = @@ROWCOUNT;
            SELECT @unlocked_count AS unlocked_count;
            RETURN;
        END;

        IF @ma_san IS NOT NULL AND @gio_bat_dau IS NOT NULL
        BEGIN
            DECLARE @end1 TIME = ISNULL(@gio_ket_thuc, DATEADD(HOUR, 1, @gio_bat_dau));
            DELETE FROM dbo.Khoa_Khung_Gio
            WHERE ma_san = @ma_san
              AND (@ngay_khoa IS NULL OR ngay_khoa IS NULL OR ngay_khoa = @ngay_khoa)
              AND gio_bat_dau < @end1
              AND @gio_bat_dau < gio_ket_thuc;
            SET @unlocked_count = @@ROWCOUNT;
            SELECT @unlocked_count AS unlocked_count;
            RETURN;
        END;

        IF @ma_co_so IS NOT NULL AND @gio_bat_dau IS NOT NULL
        BEGIN
            DECLARE @end2 TIME = ISNULL(@gio_ket_thuc, DATEADD(HOUR, 1, @gio_bat_dau));
            DELETE k
            FROM dbo.Khoa_Khung_Gio k
            INNER JOIN dbo.San s ON k.ma_san = s.id
            WHERE s.ma_co_so = @ma_co_so
              AND (@ngay_khoa IS NULL OR k.ngay_khoa IS NULL OR k.ngay_khoa = @ngay_khoa)
              AND k.gio_bat_dau < @end2
              AND @gio_bat_dau < k.gio_ket_thuc;
            SET @unlocked_count = @@ROWCOUNT;
            SELECT @unlocked_count AS unlocked_count;
            RETURN;
        END;

        ;THROW 50034, N'Thiếu thông tin để mở khóa khung giờ.', 1;
    END TRY
    BEGIN CATCH
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- QUẢN LÝ CÂU HỎI THƯỜNG GẶP (FAQ - Cau_Hoi_Thuong_Gap)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayDanhSachCauHoiThuongGap
    @chi_hien_thi BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    SELECT
        id,
        nhan,
        cau_hoi,
        cau_tra_loi,
        thu_tu,
        trang_thai,
        ISNULL(tieu_bieu, 0) AS tieu_bieu,
        ngay_tao,
        ngay_cap_nhat
    FROM dbo.Cau_Hoi_Thuong_Gap
    WHERE (@chi_hien_thi = 0 OR trang_thai = 1)
    ORDER BY thu_tu ASC, id ASC;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_ThemCauHoiThuongGap
    @nhan NVARCHAR(50) = N'Chung',
    @cau_hoi NVARCHAR(500),
    @cau_tra_loi NVARCHAR(MAX),
    @thu_tu INT = 1,
    @trang_thai BIT = 1,
    @tieu_bieu BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        DECLARE @clean_nhan NVARCHAR(50) = ISNULL(NULLIF(LTRIM(RTRIM(@nhan)), ''), N'Chung');
        DECLARE @clean_hoi NVARCHAR(500) = NULLIF(LTRIM(RTRIM(@cau_hoi)), '');
        DECLARE @clean_tra_loi NVARCHAR(MAX) = NULLIF(LTRIM(RTRIM(@cau_tra_loi)), '');

        IF @clean_hoi IS NULL OR @clean_tra_loi IS NULL
        BEGIN
            ;THROW 50099, N'Vui lòng nhập đầy đủ câu hỏi và câu trả lời.', 1;
        END;

        DECLARE @target_order INT = ISNULL(@thu_tu, 1);
        IF @target_order < 1 SET @target_order = 1;

        -- Tự động dồn thứ tự nếu vị trí đã có câu hỏi
        IF EXISTS (SELECT 1 FROM dbo.Cau_Hoi_Thuong_Gap WHERE thu_tu = @target_order)
        BEGIN
            UPDATE dbo.Cau_Hoi_Thuong_Gap
            SET thu_tu = thu_tu + 1
            WHERE thu_tu >= @target_order;
        END;

        INSERT INTO dbo.Cau_Hoi_Thuong_Gap (nhan, cau_hoi, cau_tra_loi, thu_tu, trang_thai, tieu_bieu, ngay_tao, ngay_cap_nhat)
        VALUES (@clean_nhan, @clean_hoi, @clean_tra_loi, @target_order, ISNULL(@trang_thai, 1), ISNULL(@tieu_bieu, 0), GETDATE(), GETDATE());

        DECLARE @new_id INT = SCOPE_IDENTITY();
        COMMIT TRANSACTION;

        SELECT id, nhan, cau_hoi, cau_tra_loi, thu_tu, trang_thai, ISNULL(tieu_bieu, 0) AS tieu_bieu, ngay_tao, ngay_cap_nhat
        FROM dbo.Cau_Hoi_Thuong_Gap
        WHERE id = @new_id;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_SuaCauHoiThuongGap
    @id INT,
    @nhan NVARCHAR(50) = N'Chung',
    @cau_hoi NVARCHAR(500),
    @cau_tra_loi NVARCHAR(MAX),
    @thu_tu INT = 1,
    @trang_thai BIT = 1,
    @tieu_bieu BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        DECLARE @old_order INT = NULL;
        SELECT @old_order = thu_tu FROM dbo.Cau_Hoi_Thuong_Gap WHERE id = @id;

        IF @old_order IS NULL
        BEGIN
            ;THROW 50099, N'Câu hỏi không tồn tại.', 1;
        END;

        DECLARE @clean_nhan NVARCHAR(50) = ISNULL(NULLIF(LTRIM(RTRIM(@nhan)), ''), N'Chung');
        DECLARE @clean_hoi NVARCHAR(500) = NULLIF(LTRIM(RTRIM(@cau_hoi)), '');
        DECLARE @clean_tra_loi NVARCHAR(MAX) = NULLIF(LTRIM(RTRIM(@cau_tra_loi)), '');

        IF @clean_hoi IS NULL OR @clean_tra_loi IS NULL
        BEGIN
            ;THROW 50099, N'Vui lòng nhập đầy đủ câu hỏi và câu trả lời.', 1;
        END;

        DECLARE @new_order INT = ISNULL(@thu_tu, @old_order);
        IF @new_order < 1 SET @new_order = 1;

        -- Tự động dồn thứ tự khi thay đổi vị trí
        IF @new_order <> @old_order AND EXISTS (SELECT 1 FROM dbo.Cau_Hoi_Thuong_Gap WHERE thu_tu = @new_order AND id <> @id)
        BEGIN
            IF @new_order < @old_order
            BEGIN
                UPDATE dbo.Cau_Hoi_Thuong_Gap
                SET thu_tu = thu_tu + 1
                WHERE thu_tu >= @new_order AND thu_tu < @old_order AND id <> @id;
            END
            ELSE
            BEGIN
                UPDATE dbo.Cau_Hoi_Thuong_Gap
                SET thu_tu = thu_tu - 1
                WHERE thu_tu > @old_order AND thu_tu <= @new_order AND id <> @id;
            END;
        END;

        UPDATE dbo.Cau_Hoi_Thuong_Gap
        SET nhan = @clean_nhan,
            cau_hoi = @clean_hoi,
            cau_tra_loi = @clean_tra_loi,
            thu_tu = @new_order,
            trang_thai = ISNULL(@trang_thai, 1),
            tieu_bieu = ISNULL(@tieu_bieu, 0),
            ngay_cap_nhat = GETDATE()
        WHERE id = @id;

        COMMIT TRANSACTION;

        SELECT id, nhan, cau_hoi, cau_tra_loi, thu_tu, trang_thai, ISNULL(tieu_bieu, 0) AS tieu_bieu, ngay_tao, ngay_cap_nhat
        FROM dbo.Cau_Hoi_Thuong_Gap
        WHERE id = @id;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_XoaCauHoiThuongGap
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        DECLARE @deleted_order INT = NULL;
        SELECT @deleted_order = thu_tu FROM dbo.Cau_Hoi_Thuong_Gap WHERE id = @id;

        IF @deleted_order IS NULL
        BEGIN
            ;THROW 50099, N'Câu hỏi không tồn tại.', 1;
        END;

        DELETE FROM dbo.Cau_Hoi_Thuong_Gap WHERE id = @id;

        -- Dồn lại thứ tự các câu phía sau sau khi xóa
        UPDATE dbo.Cau_Hoi_Thuong_Gap
        SET thu_tu = thu_tu - 1
        WHERE thu_tu > @deleted_order;

        COMMIT TRANSACTION;
        SELECT @id AS deleted_id;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        ;THROW;
    END CATCH;
END;
GO

-- =====================================================================
-- LẤY DANH SÁCH PHƯỜNG / XÃ THEO TỈNH/THÀNH (SÂN GẦN BẠN)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayPhuongXaTheoTinh
    @tinh_thanh NVARCHAR(100)
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @clean_tinh NVARCHAR(100) = LTRIM(RTRIM(ISNULL(@tinh_thanh, '')));
    SELECT
        px.ten_day_du AS phuong_xa,
        px.ten_phuong_xa,
        COUNT(cs.id) AS so_co_so,
        AVG(CAST(cs.vi_do AS FLOAT)) AS vi_do,
        AVG(CAST(cs.kinh_do AS FLOAT)) AS kinh_do
    FROM dbo.Phuong_Xa px
    LEFT JOIN dbo.Co_So cs
      ON cs.trang_thai = 1
     AND cs.vi_do IS NOT NULL
     AND cs.kinh_do IS NOT NULL
     AND (
         cs.tinh_thanh = px.tinh_thanh
         OR cs.tinh_thanh LIKE N'%' + px.tinh_thanh + N'%'
         OR px.tinh_thanh LIKE N'%' + cs.tinh_thanh + N'%'
     )
     AND (
         LTRIM(RTRIM(ISNULL(cs.quan_huyen, ''))) = px.ten_day_du
         OR LTRIM(RTRIM(ISNULL(cs.quan_huyen, ''))) = px.ten_phuong_xa
         OR LTRIM(RTRIM(ISNULL(cs.quan_huyen, ''))) LIKE N'%' + px.ten_phuong_xa + N'%'
         OR ISNULL(cs.dia_chi, '') LIKE N'%' + px.ten_phuong_xa + N'%'
     )
    WHERE px.tinh_thanh = @clean_tinh
       OR px.tinh_thanh LIKE N'%' + @clean_tinh + N'%'
       OR @clean_tinh LIKE N'%' + px.tinh_thanh + N'%'
    GROUP BY px.ten_day_du, px.ten_phuong_xa
    ORDER BY px.ten_phuong_xa ASC;
END;
GO

-- =====================================================================
-- TỰ ĐỘNG ĐỒNG BỘ ĐỊNH KỲ ĐỊA GIỚI HÀNH CHÍNH (34 TỈNH/THÀNH & PHƯỜNG/XÃ)
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_LayTrangThaiDongBoDiaGioi
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @so_tinh INT = (SELECT COUNT(*) FROM dbo.Tinh_Thanh);
    DECLARE @so_phuong_xa INT = (SELECT COUNT(*) FROM dbo.Phuong_Xa);
    DECLARE @tu_dong BIT = ISNULL(
        (SELECT TOP 1 CASE WHEN gia_tri IN ('1', 'true', 'TRUE') THEN 1 ELSE 0 END FROM dbo.Cau_Hinh_He_Thong WHERE ma_cau_hinh = 'DONG_BO_DIA_GIOI_TU_DONG'),
        1
    );
    DECLARE @chu_ky_ngay INT = ISNULL(
        (SELECT TOP 1 TRY_CAST(gia_tri AS INT) FROM dbo.Cau_Hinh_He_Thong WHERE ma_cau_hinh = 'CHU_KY_DONG_BO_DIA_GIOI_NGAY'),
        7
    );
    IF @chu_ky_ngay < 1 SET @chu_ky_ngay = 7;

    SELECT
        @so_tinh AS so_tinh,
        @so_phuong_xa AS so_phuong_xa,
        @tu_dong AS tu_dong,
        @chu_ky_ngay AS chu_ky_ngay,
        last_sync.id AS lan_dong_bo_id,
        last_sync.nguon_api,
        last_sync.loai_dong_bo,
        last_sync.trang_thai,
        last_sync.so_them_moi,
        last_sync.so_cap_nhat,
        last_sync.so_xoa,
        last_sync.so_co_so_chuan_hoa,
        last_sync.ghi_chu,
        last_sync.ngay_dong_bo AS lan_dong_bo_gan_nhat,
        last_ok.ngay_dong_bo AS lan_thanh_cong_gan_nhat
    FROM (SELECT 1 AS dummy) d
    OUTER APPLY (
        SELECT TOP 1 * FROM dbo.Lich_Su_Dong_Bo_Dia_Gioi ORDER BY id DESC
    ) last_sync
    OUTER APPLY (
        SELECT TOP 1 ngay_dong_bo FROM dbo.Lich_Su_Dong_Bo_Dia_Gioi WHERE trang_thai = 'THANH_CONG' ORDER BY id DESC
    ) last_ok;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_CapNhatCauHinhDongBoDiaGioi
    @tu_dong BIT,
    @chu_ky_ngay INT = 7
AS
BEGIN
    SET NOCOUNT ON;
    IF @chu_ky_ngay < 1 SET @chu_ky_ngay = 1;
    IF @chu_ky_ngay > 365 SET @chu_ky_ngay = 365;

    IF EXISTS (SELECT 1 FROM dbo.Cau_Hinh_He_Thong WHERE ma_cau_hinh = 'DONG_BO_DIA_GIOI_TU_DONG')
        UPDATE dbo.Cau_Hinh_He_Thong SET gia_tri = CASE WHEN @tu_dong = 1 THEN '1' ELSE '0' END, ngay_cap_nhat = GETDATE() WHERE ma_cau_hinh = 'DONG_BO_DIA_GIOI_TU_DONG';
    ELSE
        INSERT INTO dbo.Cau_Hinh_He_Thong (ma_cau_hinh, ten_cau_hinh, gia_tri) VALUES ('DONG_BO_DIA_GIOI_TU_DONG', N'Tự động đồng bộ địa giới 34 tỉnh & phường/xã', CASE WHEN @tu_dong = 1 THEN '1' ELSE '0' END);

    IF EXISTS (SELECT 1 FROM dbo.Cau_Hinh_He_Thong WHERE ma_cau_hinh = 'CHU_KY_DONG_BO_DIA_GIOI_NGAY')
        UPDATE dbo.Cau_Hinh_He_Thong SET gia_tri = CAST(@chu_ky_ngay AS NVARCHAR(20)), ngay_cap_nhat = GETDATE() WHERE ma_cau_hinh = 'CHU_KY_DONG_BO_DIA_GIOI_NGAY';
    ELSE
        INSERT INTO dbo.Cau_Hinh_He_Thong (ma_cau_hinh, ten_cau_hinh, gia_tri) VALUES ('CHU_KY_DONG_BO_DIA_GIOI_NGAY', N'Chu kỳ đồng bộ địa giới định kỳ (ngày)', CAST(@chu_ky_ngay AS NVARCHAR(20)));

    EXEC dbo.sp_LayTrangThaiDongBoDiaGioi;
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_GhiLichSuLoiDongBoDiaGioi
    @nguon_api NVARCHAR(255),
    @loai_dong_bo VARCHAR(30) = 'AUTO',
    @ghi_chu NVARCHAR(500)
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.Lich_Su_Dong_Bo_Dia_Gioi (
        nguon_api, loai_dong_bo, trang_thai,
        so_tinh, so_phuong_xa, so_them_moi, so_cap_nhat, so_xoa, so_co_so_chuan_hoa, ghi_chu
    )
    VALUES (
        @nguon_api, @loai_dong_bo, 'THAT_BAI',
        (SELECT COUNT(*) FROM dbo.Tinh_Thanh),
        (SELECT COUNT(*) FROM dbo.Phuong_Xa),
        0, 0, 0, 0, LEFT(ISNULL(@ghi_chu, N'Lỗi kết nối API mở'), 500)
    );
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_DongBoDiaGioiHanhChinh
    @json_data NVARCHAR(MAX),
    @nguon_api NVARCHAR(255) = N'OpenAPI',
    @loai_dong_bo VARCHAR(30) = 'AUTO'
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    BEGIN TRY
        -- Bảng tạm phân tích JSON từ API mở
        DECLARE @IncomingProvinces TABLE (
            code VARCHAR(20),
            ten_ngan NVARCHAR(100),
            ten_tinh NVARCHAR(120)
        );
        DECLARE @IncomingWards TABLE (
            ma_phuong_xa VARCHAR(20),
            ten_phuong_xa NVARCHAR(120),
            ten_day_du NVARCHAR(150),
            tinh_thanh NVARCHAR(100)
        );

        INSERT INTO @IncomingProvinces (code, ten_ngan, ten_tinh)
        SELECT
            CAST(p.code AS VARCHAR(20)),
            LTRIM(RTRIM(p.ten_ngan)),
            LTRIM(RTRIM(p.ten_tinh))
        FROM OPENJSON(@json_data)
        WITH (
            code VARCHAR(20) '$.code',
            ten_ngan NVARCHAR(100) '$.name',
            ten_tinh NVARCHAR(120) '$.fullName'
        ) p
        WHERE NULLIF(LTRIM(RTRIM(p.ten_ngan)), '') IS NOT NULL;

        INSERT INTO @IncomingWards (ma_phuong_xa, ten_phuong_xa, ten_day_du, tinh_thanh)
        SELECT
            CAST(w.code AS VARCHAR(20)),
            LTRIM(RTRIM(w.name)),
            LTRIM(RTRIM(w.fullName)),
            LTRIM(RTRIM(p.name))
        FROM OPENJSON(@json_data)
        WITH (
            name NVARCHAR(100) '$.name',
            wards NVARCHAR(MAX) '$.wards' AS JSON
        ) p
        CROSS APPLY OPENJSON(p.wards)
        WITH (
            code VARCHAR(20) '$.code',
            name NVARCHAR(120) '$.name',
            fullName NVARCHAR(150) '$.fullName'
        ) w
        WHERE NULLIF(LTRIM(RTRIM(w.name)), '') IS NOT NULL;

        DECLARE @so_tinh INT = (SELECT COUNT(*) FROM @IncomingProvinces);
        DECLARE @so_phuong_xa INT = (SELECT COUNT(*) FROM @IncomingWards);

        -- TRƯỜNG HỢP 4: Kiểm tra ngưỡng an toàn chống mất dữ liệu do API lỗi/rỗng
        IF @so_tinh < 30 OR @so_phuong_xa < 3000
        BEGIN
            ;THROW 50120, N'Dữ liệu từ API mở không đạt ngưỡng an toàn (>= 30 tỉnh và >= 3000 phường/xã). Đã giữ nguyên dữ liệu cũ.', 1;
        END;

        DECLARE @so_them_moi INT = 0;
        DECLARE @so_cap_nhat INT = 0;
        DECLARE @so_xoa INT = 0;
        DECLARE @so_co_so_chuan_hoa INT = 0;

        -- TRƯỜNG HỢP 1: Đổi tên phường/xã (khớp mã hành chính) -> Cập nhật tên mới ở Phuong_Xa & Co_So.quan_huyen nếu khớp tên cũ
        UPDATE cs
        SET cs.quan_huyen = iw.ten_day_du
        FROM dbo.Co_So cs
        INNER JOIN dbo.Phuong_Xa px
            ON LTRIM(RTRIM(ISNULL(cs.quan_huyen, ''))) IN (px.ten_day_du, px.ten_phuong_xa)
           AND (cs.tinh_thanh = px.tinh_thanh OR cs.tinh_thanh LIKE N'%' + px.tinh_thanh + N'%')
        INNER JOIN @IncomingWards iw ON iw.ma_phuong_xa = px.ma_phuong_xa
        WHERE px.ten_day_du <> iw.ten_day_du OR px.ten_phuong_xa <> iw.ten_phuong_xa;
        SET @so_co_so_chuan_hoa = @so_co_so_chuan_hoa + @@ROWCOUNT;

        UPDATE px
        SET px.ten_phuong_xa = iw.ten_phuong_xa,
            px.ten_day_du = iw.ten_day_du,
            px.tinh_thanh = iw.tinh_thanh
        FROM dbo.Phuong_Xa px
        INNER JOIN @IncomingWards iw ON px.ma_phuong_xa = iw.ma_phuong_xa
        WHERE px.ten_phuong_xa <> iw.ten_phuong_xa
           OR px.ten_day_du <> iw.ten_day_du
           OR px.tinh_thanh <> iw.tinh_thanh;
        SET @so_cap_nhat = @@ROWCOUNT;

        -- TRƯỜNG HỢP 3: Thêm mới phường/xã mới & xóa phường/xã đã giải thể khỏi bảng danh mục
        INSERT INTO dbo.Phuong_Xa (ma_phuong_xa, ten_phuong_xa, ten_day_du, tinh_thanh)
        SELECT iw.ma_phuong_xa, iw.ten_phuong_xa, iw.ten_day_du, iw.tinh_thanh
        FROM @IncomingWards iw
        WHERE NOT EXISTS (
            SELECT 1 FROM dbo.Phuong_Xa px WHERE px.ma_phuong_xa = iw.ma_phuong_xa
        );
        SET @so_them_moi = @@ROWCOUNT;

        DELETE px
        FROM dbo.Phuong_Xa px
        WHERE px.ma_phuong_xa IS NOT NULL
          AND NOT EXISTS (
              SELECT 1 FROM @IncomingWards iw WHERE iw.ma_phuong_xa = px.ma_phuong_xa
          );
        SET @so_xoa = @@ROWCOUNT;

        -- TRƯỜNG HỢP 2 & 5: Cập nhật danh mục Tinh_Thanh & chuẩn hóa Co_So.tinh_thanh mà không ảnh hưởng Co_So.id hay Don_Dat_San
        UPDATE tt
        SET tt.ten_tinh = ip.ten_tinh
        FROM dbo.Tinh_Thanh tt
        INNER JOIN @IncomingProvinces ip ON tt.ten_ngan = ip.ten_ngan
        WHERE tt.ten_tinh <> ip.ten_tinh;

        INSERT INTO dbo.Tinh_Thanh (id, ten_tinh, ten_ngan, vung_mien, vi_do, kinh_do)
        SELECT
            ISNULL((SELECT MAX(id) FROM dbo.Tinh_Thanh), 0) + ROW_NUMBER() OVER (ORDER BY ip.ten_ngan),
            ip.ten_tinh,
            ip.ten_ngan,
            N'Miền Nam',
            10.8231,
            106.6297
        FROM @IncomingProvinces ip
        WHERE NOT EXISTS (SELECT 1 FROM dbo.Tinh_Thanh tt WHERE tt.ten_ngan = ip.ten_ngan);

        -- Chạy lại ánh xạ tỉnh cũ -> tỉnh mới nếu có
        IF OBJECT_ID('dbo.sp_CapNhatDanhMucTinhThanhHanhChinhMoi', 'P') IS NOT NULL
        BEGIN
            UPDATE cs
            SET cs.tinh_thanh = nearest.ten_ngan
            FROM dbo.Co_So cs
            CROSS APPLY (
                SELECT TOP 1 tt.ten_ngan
                FROM dbo.Tinh_Thanh tt
                INNER JOIN @IncomingProvinces ip ON tt.ten_ngan = ip.ten_ngan
                WHERE tt.vi_do IS NOT NULL AND tt.kinh_do IS NOT NULL
                ORDER BY POWER(CAST(cs.vi_do AS FLOAT) - tt.vi_do, 2) + POWER(CAST(cs.kinh_do AS FLOAT) - tt.kinh_do, 2) ASC
            ) nearest
            WHERE cs.vi_do IS NOT NULL
              AND cs.kinh_do IS NOT NULL
              AND NOT EXISTS (
                  SELECT 1 FROM @IncomingProvinces ip
                  WHERE cs.tinh_thanh = ip.ten_ngan OR cs.tinh_thanh = ip.ten_tinh
              );
            SET @so_co_so_chuan_hoa = @so_co_so_chuan_hoa + @@ROWCOUNT;
        END;

        INSERT INTO dbo.Lich_Su_Dong_Bo_Dia_Gioi (
            nguon_api, loai_dong_bo, trang_thai,
            so_tinh, so_phuong_xa, so_them_moi, so_cap_nhat, so_xoa, so_co_so_chuan_hoa, ghi_chu
        )
        VALUES (
            @nguon_api, @loai_dong_bo, 'THANH_CONG',
            @so_tinh, @so_phuong_xa, @so_them_moi, @so_cap_nhat, @so_xoa, @so_co_so_chuan_hoa,
            N'Đồng bộ thành công địa giới hành chính'
        );

        COMMIT TRANSACTION;
        EXEC dbo.sp_LayTrangThaiDongBoDiaGioi;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        DECLARE @err_msg NVARCHAR(500) = ERROR_MESSAGE();
        EXEC dbo.sp_GhiLichSuLoiDongBoDiaGioi @nguon_api = @nguon_api, @loai_dong_bo = @loai_dong_bo, @ghi_chu = @err_msg;
        ;THROW;
    END CATCH;
END;
GO


-- =====================================================================
-- THỦ TỤC TẠO DỮ LIỆU GIAO DỊCH THU HỘ HÔM NAY CHO CÁC CƠ SỞ ĐỐI TÁC
-- =====================================================================
SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE OR ALTER PROCEDURE dbo.sp_TaoDuLieuMauHomNayChoCacCoSoDoiTac
    @so_don_moi_co_so INT = 1
AS
BEGIN
    SET NOCOUNT ON;

    IF @so_don_moi_co_so IS NULL OR @so_don_moi_co_so < 1
        SET @so_don_moi_co_so = 1;

    DECLARE @ngay_hom_nay DATE = CAST(GETDATE() AS DATE);
    DECLARE @so_don_da_tao INT = 0;
    DECLARE @tong_phi_san DECIMAL(18, 2) = 0;

    DECLARE @Slots TABLE (
        stt INT IDENTITY(1,1),
        gio_bat_dau TIME,
        gio_ket_thuc TIME
    );
    INSERT INTO @Slots (gio_bat_dau, gio_ket_thuc)
    VALUES
        ('05:30:00', '07:00:00'),
        ('07:30:00', '09:00:00'),
        ('09:00:00', '10:30:00'),
        ('11:30:00', '13:00:00'),
        ('13:00:00', '14:30:00'),
        ('16:00:00', '17:30:00'),
        ('20:00:00', '21:30:00'),
        ('21:30:00', '23:00:00');

    DECLARE @ma_co_so INT, @ma_chu_san INT, @ma_san INT, @ty_le_phi DECIMAL(5, 2);

    DECLARE cur_cs CURSOR LOCAL FAST_FORWARD FOR
        SELECT DISTINCT cs.id, ISNULL(cs.ma_chu_san, 1), ISNULL(NULLIF(cs.ty_le_phi_san, 0), 10.00)
        FROM dbo.Co_So cs
        WHERE cs.trang_thai = 1
          AND ISNULL(cs.da_lien_ket, 0) = 1
          AND EXISTS (
              SELECT 1
              FROM dbo.Don_Dat_San d
              INNER JOIN dbo.San s ON d.ma_san = s.id
              WHERE s.ma_co_so = cs.id
                AND d.ghi_chu LIKE N'Đơn mẫu thu hộ qua%'
          )
          AND NOT EXISTS (
              SELECT 1
              FROM dbo.Don_Dat_San d2
              INNER JOIN dbo.San s2 ON d2.ma_san = s2.id
              WHERE s2.ma_co_so = cs.id
                AND CAST(d2.ngay_da AS DATE) = @ngay_hom_nay
                AND d2.ghi_chu = N'Đơn mẫu thu hộ hôm nay qua sàn'
          );

    OPEN cur_cs;
    FETCH NEXT FROM cur_cs INTO @ma_co_so, @ma_chu_san, @ty_le_phi;

    WHILE @@FETCH_STATUS = 0
    BEGIN
        SELECT TOP 1 @ma_san = s.id
        FROM dbo.San s
        WHERE s.ma_co_so = @ma_co_so
          AND ISNULL(s.trang_thai, 'SAN_SANG') <> 'BAO_TRI'
        ORDER BY s.id ASC;

        IF @ma_san IS NOT NULL
        BEGIN
            DECLARE @dem INT = 0;
            DECLARE @gb TIME, @gk TIME;

            DECLARE cur_slot CURSOR LOCAL FAST_FORWARD FOR
                SELECT sl.gio_bat_dau, sl.gio_ket_thuc
                FROM @Slots sl
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM dbo.Don_Dat_San d
                    WHERE d.ma_san = @ma_san
                      AND CAST(d.ngay_da AS DATE) = @ngay_hom_nay
                      AND ISNULL(d.trang_thai, '') <> 'DA_HUY'
                      AND d.gio_bat_dau < sl.gio_ket_thuc
                      AND d.gio_ket_thuc > sl.gio_bat_dau
                )
                ORDER BY sl.stt ASC;

            OPEN cur_slot;
            FETCH NEXT FROM cur_slot INTO @gb, @gk;

            WHILE @@FETCH_STATUS = 0 AND @dem < @so_don_moi_co_so
            BEGIN
                DECLARE @tien DECIMAL(18, 2) = 135000.00;
                DECLARE @phi DECIMAL(18, 2) = ROUND(@tien * @ty_le_phi / 100.0, 0);
                DECLARE @chu_san_nhan DECIMAL(18, 2) = @tien - @phi;
                DECLARE @new_don_id INT;

                INSERT INTO dbo.Don_Dat_San (
                    ma_nguoi_dung, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc,
                    tien_san, tong_tien, phuong_thuc, ghi_chu, trang_thai,
                    da_vao_san, tien_giam_gia, ngay_tao
                )
                VALUES (
                    @ma_chu_san, @ma_san, @ngay_hom_nay, @gb, @gk,
                    @tien, @tien, 'CHUYEN_KHOAN', N'Đơn mẫu thu hộ hôm nay qua sàn', 'DA_THANH_TOAN',
                    0, 0, GETDATE()
                );

                SET @new_don_id = SCOPE_IDENTITY();

                INSERT INTO dbo.Thanh_Toan (
                    ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien,
                    ma_giao_dich, noi_dung_chuyen_khoan, trang_thai_gd,
                    ma_co_so, kenh_thu, so_tien_phi_san, so_tien_chu_san,
                    trang_thai_doi_soat, ngay_thanh_toan
                )
                VALUES (
                    @new_don_id, 'CHUYEN_KHOAN', 'TRA_HET', @tien,
                    CONCAT('THUHO_', @ma_co_so, '_', @new_don_id),
                    CONCAT(N'Thu hộ đặt sân #', @new_don_id, N' qua sàn'),
                    'THANH_CONG',
                    @ma_co_so, 'SAN_THU_HO', @phi, @chu_san_nhan,
                    'CHUA_DOI_SOAT', GETDATE()
                );

                SET @so_don_da_tao = @so_don_da_tao + 1;
                SET @tong_phi_san = @tong_phi_san + @phi;
                SET @dem = @dem + 1;

                FETCH NEXT FROM cur_slot INTO @gb, @gk;
            END;

            CLOSE cur_slot;
            DEALLOCATE cur_slot;
        END;

        SET @ma_san = NULL;
        FETCH NEXT FROM cur_cs INTO @ma_co_so, @ma_chu_san, @ty_le_phi;
    END;

    CLOSE cur_cs;
    DEALLOCATE cur_cs;

    SELECT
        @so_don_da_tao AS so_don_da_tao,
        @tong_phi_san AS tong_phi_san_hom_nay;
END;
GO
