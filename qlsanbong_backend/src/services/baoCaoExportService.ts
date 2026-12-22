import ExcelJS from 'exceljs';
import { sql, poolPromise } from '../config/db';

type FacilityReportRow = {
    id: number;
    ngay_da: Date | string;
    gio_bat_dau: string;
    gio_ket_thuc: string | null;
    ten_san: string;
    ten_khach_hang: string;
    trang_thai: string;
    phuong_thuc: string;
    tien_san: number | string | null;
    tien_dich_vu: number | string | null;
    tong_tien: number | string | null;
    so_tien_da_thu: number | string | null;
    doanh_thu_ghi_nhan: number | string | null;
};

type RefundReportRow = {
    id: number;
    ma_don_dat: number;
    ngay_hoan: Date | string;
    so_tien_hoan: number | string;
    trang_thai_hoan: string;
    ly_do_huy: string | null;
};

const isRevenueRecognized = (status: string) =>
    status === 'DA_CHOT' || status === 'HOAN_THANH';

const toNumber = (value: number | string | null | undefined) => Number(value || 0);

export const buildAdminPlatformReportWorkbook = async (
    fromDate: string,
    toDate: string
) => {
    const pool = await poolPromise;

    const [
        kpiRes,
        ordersStatsRes,
        dailyBookingRes,
        dailyFeeRes,
        dailyPkgRes,
        pkgSummaryRes,
        pkgFacilityListRes,
        pkgTxRes
    ] = await Promise.all([
        pool.request()
            .input('tu_ngay', sql.Date, fromDate)
            .input('den_ngay', sql.Date, toDate)
            .query(`
                SELECT
                    (SELECT COUNT(*) FROM Nguoi_Dung nd INNER JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro WHERE vt.TenVaiTro = 'CHU_SAN') AS tong_chu_san,
                    (SELECT COUNT(*) FROM Nguoi_Dung) AS tong_nguoi_dung,
                    (SELECT COUNT(*) FROM Co_So WHERE trang_thai = 1 AND ISNULL(da_lien_ket, 0) = 1) AS tong_co_so_doi_tac,
                    (SELECT COUNT(*) FROM Co_So WHERE trang_thai = 1 AND ISNULL(da_lien_ket, 0) = 0) AS tong_co_so_tham_khao,
                    ISNULL((
                        SELECT SUM(ISNULL(tt.so_tien_phi_san, 0))
                        FROM Thanh_Toan tt
                        WHERE tt.trang_thai_gd = 'THANH_CONG'
                          AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                          AND CAST(tt.ngay_thanh_toan AS DATE) BETWEEN @tu_ngay AND @den_ngay
                    ), 0) AS phi_san_trong_ky,
                    ISNULL((
                        SELECT SUM(ISNULL(tt.so_tien_phi_san, 0))
                        FROM Thanh_Toan tt
                        WHERE tt.trang_thai_gd = 'THANH_CONG'
                          AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                          AND CAST(tt.ngay_thanh_toan AS DATE) = CAST(GETDATE() AS DATE)
                    ), 0) AS phi_san_hom_nay,
                    ISNULL((
                        SELECT SUM(ISNULL(tt.so_tien_phi_san, 0))
                        FROM Thanh_Toan tt
                        WHERE tt.trang_thai_gd = 'THANH_CONG'
                          AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                          AND CAST(tt.ngay_thanh_toan AS DATE) >= DATEADD(DAY, -((DATEPART(WEEKDAY, GETDATE()) + @@DATEFIRST - 2) % 7), CAST(GETDATE() AS DATE))
                          AND CAST(tt.ngay_thanh_toan AS DATE) <= CAST(GETDATE() AS DATE)
                    ), 0) AS phi_san_tuan_nay,
                    ISNULL((
                        SELECT SUM(ISNULL(tt.so_tien_phi_san, 0))
                        FROM Thanh_Toan tt
                        WHERE tt.trang_thai_gd = 'THANH_CONG'
                          AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                          AND YEAR(tt.ngay_thanh_toan) = YEAR(GETDATE())
                          AND MONTH(tt.ngay_thanh_toan) = MONTH(GETDATE())
                    ), 0) AS phi_san_thang_nay,
                    ISNULL((
                        SELECT SUM(ISNULL(dtt.so_tien, 0))
                        FROM Don_Thanh_Toan_Goi_Dich_Vu dtt
                        WHERE dtt.trang_thai = 'DA_THANH_TOAN'
                          AND CAST(ISNULL(dtt.ngay_thanh_toan, dtt.ngay_tao) AS DATE) BETWEEN @tu_ngay AND @den_ngay
                    ), 0) AS doanh_thu_goi_trong_ky,
                    ISNULL((
                        SELECT COUNT(*)
                        FROM Don_Thanh_Toan_Goi_Dich_Vu dtt
                        WHERE dtt.trang_thai = 'DA_THANH_TOAN'
                          AND CAST(ISNULL(dtt.ngay_thanh_toan, dtt.ngay_tao) AS DATE) BETWEEN @tu_ngay AND @den_ngay
                    ), 0) AS so_gd_goi_trong_ky
            `),
        pool.request()
            .input('tu_ngay', sql.Date, fromDate)
            .input('den_ngay', sql.Date, toDate)
            .query(`
                SELECT
                    COUNT(CASE WHEN d.trang_thai <> 'DA_HUY' THEN 1 END) AS tong_don_hop_le,
                    COUNT(CASE WHEN d.trang_thai = 'DA_COC' THEN 1 END) AS don_da_coc,
                    COUNT(CASE WHEN d.trang_thai IN ('DA_THANH_TOAN', 'HOAN_THANH', 'DA_CHOT') THEN 1 END) AS don_hoan_thanh,
                    COUNT(CASE WHEN d.trang_thai = 'DA_HUY' THEN 1 END) AS don_da_huy
                FROM Don_Dat_San d
                WHERE CAST(d.ngay_da AS DATE) BETWEEN @tu_ngay AND @den_ngay
            `),
        pool.request()
            .input('tu_ngay', sql.Date, fromDate)
            .input('den_ngay', sql.Date, toDate)
            .query(`
                SELECT
                    CAST(d.ngay_da AS DATE) AS ngay,
                    COUNT(*) AS so_don,
                    SUM(ISNULL(d.tong_tien, ISNULL(d.tien_san, 0))) AS gmv
                FROM Don_Dat_San d
                WHERE d.trang_thai <> 'DA_HUY'
                  AND CAST(d.ngay_da AS DATE) BETWEEN @tu_ngay AND @den_ngay
                GROUP BY CAST(d.ngay_da AS DATE)
            `),
        pool.request()
            .input('tu_ngay', sql.Date, fromDate)
            .input('den_ngay', sql.Date, toDate)
            .query(`
                SELECT
                    CAST(tt.ngay_thanh_toan AS DATE) AS ngay,
                    SUM(ISNULL(tt.so_tien_phi_san, 0)) AS phi_san
                FROM Thanh_Toan tt
                WHERE tt.trang_thai_gd = 'THANH_CONG'
                  AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                  AND CAST(tt.ngay_thanh_toan AS DATE) BETWEEN @tu_ngay AND @den_ngay
                GROUP BY CAST(tt.ngay_thanh_toan AS DATE)
            `),
        pool.request()
            .input('tu_ngay', sql.Date, fromDate)
            .input('den_ngay', sql.Date, toDate)
            .query(`
                SELECT
                    CAST(ISNULL(dtt.ngay_thanh_toan, dtt.ngay_tao) AS DATE) AS ngay,
                    COUNT(*) AS so_gd_goi,
                    SUM(ISNULL(dtt.so_tien, 0)) AS doanh_thu_goi
                FROM Don_Thanh_Toan_Goi_Dich_Vu dtt
                WHERE dtt.trang_thai = 'DA_THANH_TOAN'
                  AND CAST(ISNULL(dtt.ngay_thanh_toan, dtt.ngay_tao) AS DATE) BETWEEN @tu_ngay AND @den_ngay
                GROUP BY CAST(ISNULL(dtt.ngay_thanh_toan, dtt.ngay_tao) AS DATE)
            `),
        pool.request().query(`
            SELECT
                CASE WHEN ISNULL(cs.la_dung_thu, 0) = 1 THEN N'Dùng thử (30 ngày)' ELSE ISNULL(g.ten_goi, N'Gói khác') END AS ten_goi,
                COUNT(*) AS so_co_so
            FROM Co_So cs
            LEFT JOIN Goi_Dich_Vu g ON cs.ma_goi_dich_vu = g.id
            WHERE cs.trang_thai = 1
              AND cs.ma_goi_dich_vu IS NOT NULL
              AND (cs.ngay_het_han_goi IS NULL OR cs.ngay_het_han_goi >= GETDATE())
            GROUP BY
                CASE WHEN ISNULL(cs.la_dung_thu, 0) = 1 THEN N'Dùng thử (30 ngày)' ELSE ISNULL(g.ten_goi, N'Gói khác') END
            ORDER BY COUNT(*) DESC
        `),
        pool.request().query(`
            SELECT
                cs.id,
                cs.ten_co_so,
                ISNULL(nd.ho_ten, N'Chưa gán') AS ten_chu_san,
                ISNULL(cs.tinh_thanh, N'') AS tinh_thanh,
                ISNULL(g.ten_goi, N'Gói khác') AS ten_goi,
                CASE WHEN ISNULL(cs.la_dung_thu, 0) = 1 THEN N'Dùng thử' ELSE N'Trả phí' END AS hinh_thuc,
                cs.ngay_het_han_goi
            FROM Co_So cs
            LEFT JOIN Nguoi_Dung nd ON cs.ma_chu_san = nd.id
            LEFT JOIN Goi_Dich_Vu g ON cs.ma_goi_dich_vu = g.id
            WHERE cs.trang_thai = 1
              AND cs.ma_goi_dich_vu IS NOT NULL
              AND (cs.ngay_het_han_goi IS NULL OR cs.ngay_het_han_goi >= GETDATE())
            ORDER BY cs.ngay_het_han_goi ASC, cs.id ASC
        `),
        pool.request()
            .input('tu_ngay', sql.Date, fromDate)
            .input('den_ngay', sql.Date, toDate)
            .query(`
                SELECT
                    dtt.id,
                    ISNULL(dtt.ngay_thanh_toan, dtt.ngay_tao) AS ngay_tt,
                    ISNULL(cs.ten_co_so, N'Không rõ') AS ten_co_so,
                    ISNULL(nd.ho_ten, N'Không rõ') AS ten_chu_san,
                    ISNULL(g.ten_goi, N'Gói khác') AS ten_goi,
                    dtt.so_thang,
                    dtt.phuong_thuc,
                    dtt.so_tien
                FROM Don_Thanh_Toan_Goi_Dich_Vu dtt
                LEFT JOIN Co_So cs ON dtt.ma_co_so = cs.id
                LEFT JOIN Nguoi_Dung nd ON dtt.ma_chu_san = nd.id
                LEFT JOIN Goi_Dich_Vu g ON dtt.ma_goi_dich_vu = g.id
                WHERE dtt.trang_thai = 'DA_THANH_TOAN'
                  AND CAST(ISNULL(dtt.ngay_thanh_toan, dtt.ngay_tao) AS DATE) BETWEEN @tu_ngay AND @den_ngay
                ORDER BY ISNULL(dtt.ngay_thanh_toan, dtt.ngay_tao) DESC
            `)
    ]);

    const kpi = kpiRes.recordset?.[0] || {};
    const ord = ordersStatsRes.recordset?.[0] || {};
    const phiSanKy = toNumber(kpi.phi_san_trong_ky);
    const doanhThuGoiKy = toNumber(kpi.doanh_thu_goi_trong_ky);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Sport247 Admin';
    workbook.created = new Date();

    // Sheet 1: Tong_Quan_San
    const s1 = workbook.addWorksheet('Tong_Quan_San');
    s1.columns = [
        { header: 'Chỉ tiêu', key: 'metric', width: 42 },
        { header: 'Giá trị', key: 'value', width: 24 },
        { header: 'Ghi chú', key: 'note', width: 38 }
    ];
    styleTableHeader(s1, 1);
    const summaryRows: Array<[string, number | string | Date, string]> = [
        ['Kỳ báo cáo', `${fromDate} đến ${toDate}`, 'Khoảng thời gian Admin chọn xuất'],
        ['Ngày xuất báo cáo', new Date(), 'Thời điểm tạo file Excel'],
        ['Phí sàn thu được (Trong kỳ)', phiSanKy, 'Đơn thu hộ qua sàn thành công'],
        ['Phí sàn hôm nay', toNumber(kpi.phi_san_hom_nay), 'Tính theo ngày hiện tại'],
        ['Phí sàn tuần này', toNumber(kpi.phi_san_tuan_nay), 'Từ Thứ 2 đến hôm nay'],
        ['Phí sàn tháng này', toNumber(kpi.phi_san_thang_nay), 'Tháng hiện tại'],
        ['Doanh thu gói phần mềm (Trong kỳ)', doanhThuGoiKy, `${toNumber(kpi.so_gd_goi_trong_ky)} giao dịch thành công`],
        ['Tổng doanh thu sàn (Trong kỳ)', phiSanKy + doanhThuGoiKy, 'Phí sàn + Doanh thu gói phần mềm'],
        ['Tổng đơn đặt sân hợp lệ (Trong kỳ)', toNumber(ord.tong_don_hop_le), 'Không tính đơn đã hủy'],
        ['Đơn đã cọc (Trong kỳ)', toNumber(ord.don_da_coc), 'Trạng thái DA_COC'],
        ['Đơn đã thanh toán / hoàn thành (Trong kỳ)', toNumber(ord.don_hoan_thanh), 'DA_THANH_TOAN / HOAN_THANH / DA_CHOT'],
        ['Đơn đã hủy (Trong kỳ)', toNumber(ord.don_da_huy), 'Trạng thái DA_HUY'],
        ['Tổng cơ sở đối tác', toNumber(kpi.tong_co_so_doi_tac), 'Cơ sở đang hoạt động & liên kết online'],
        ['Tổng cơ sở tham khảo', toNumber(kpi.tong_co_so_tham_khao), 'Cơ sở hiển thị tham khảo trên bản đồ'],
        ['Tổng chủ sân', toNumber(kpi.tong_chu_san), 'Tài khoản vai trò CHU_SAN'],
        ['Tổng người dùng hệ thống', toNumber(kpi.tong_nguoi_dung), 'Tất cả tài khoản trên sàn']
    ];
    summaryRows.forEach(([metric, value, note]) => {
        s1.addRow({ metric, value, note });
    });
    s1.getCell(3, 2).numFmt = 'dd/mm/yyyy hh:mm';
    [4, 5, 6, 7, 8, 9].forEach((r) => {
        s1.getCell(r, 2).numFmt = '#,##0 "đ"';
    });
    [10, 11, 12, 13, 14, 15, 16, 17].forEach((r) => {
        s1.getCell(r, 2).numFmt = '#,##0';
    });

    // Sheet 2: Doanh_Thu_Theo_Ngay
    const s2 = workbook.addWorksheet('Doanh_Thu_Theo_Ngay');
    s2.columns = [
        { header: 'Ngày', key: 'ngay', width: 15 },
        { header: 'Số đơn đặt sân', key: 'so_don', width: 18 },
        { header: 'Tổng GMV đặt sân (đ)', key: 'gmv', width: 22 },
        { header: 'Phí sàn thu được (đ)', key: 'phi_san', width: 22 },
        { header: 'Số GD gói PM', key: 'so_gd_goi', width: 16 },
        { header: 'Doanh thu gói PM (đ)', key: 'doanh_thu_goi', width: 22 },
        { header: 'Tổng doanh thu sàn (đ)', key: 'tong_san', width: 24 }
    ];
    styleTableHeader(s2, 1);

    const bookingMap = new Map<string, { so_don: number; gmv: number }>();
    for (const r of dailyBookingRes.recordset || []) {
        bookingMap.set(dateKey(r.ngay), { so_don: toNumber(r.so_don), gmv: toNumber(r.gmv) });
    }
    const feeMap = new Map<string, number>();
    for (const r of dailyFeeRes.recordset || []) {
        feeMap.set(dateKey(r.ngay), toNumber(r.phi_san));
    }
    const pkgMap = new Map<string, { so_gd_goi: number; doanh_thu_goi: number }>();
    for (const r of dailyPkgRes.recordset || []) {
        pkgMap.set(dateKey(r.ngay), { so_gd_goi: toNumber(r.so_gd_goi), doanh_thu_goi: toNumber(r.doanh_thu_goi) });
    }

    let totDon = 0; let totGmv = 0; let totPhi = 0; let totGdGoi = 0; let totGoi = 0;
    const cur = new Date(`${fromDate}T00:00:00.000Z`);
    const end = new Date(`${toDate}T00:00:00.000Z`);
    while (cur <= end) {
        const key = cur.toISOString().slice(0, 10);
        const b = bookingMap.get(key) || { so_don: 0, gmv: 0 };
        const phi = feeMap.get(key) || 0;
        const p = pkgMap.get(key) || { so_gd_goi: 0, doanh_thu_goi: 0 };
        const tongSan = phi + p.doanh_thu_goi;

        totDon += b.so_don;
        totGmv += b.gmv;
        totPhi += phi;
        totGdGoi += p.so_gd_goi;
        totGoi += p.doanh_thu_goi;

        s2.addRow({
            ngay: new Date(`${key}T00:00:00.000Z`),
            so_don: b.so_don,
            gmv: b.gmv,
            phi_san: phi,
            so_gd_goi: p.so_gd_goi,
            doanh_thu_goi: p.doanh_thu_goi,
            tong_san: tongSan
        });
        cur.setUTCDate(cur.getUTCDate() + 1);
    }
    const totalRow2 = s2.addRow({
        ngay: 'TỔNG CỘNG',
        so_don: totDon,
        gmv: totGmv,
        phi_san: totPhi,
        so_gd_goi: totGdGoi,
        doanh_thu_goi: totGoi,
        tong_san: totPhi + totGoi
    });
    totalRow2.font = { bold: true };
    for (let r = 2; r < s2.rowCount; r += 1) {
        s2.getCell(r, 1).numFmt = 'dd/mm/yyyy';
    }
    setMoneyFormat(s2, [3, 4, 6, 7], 2);

    // Sheet 3: Co_Cau_Goi_Phan_Mem
    const s3 = workbook.addWorksheet('Co_Cau_Goi_Phan_Mem');
    s3.columns = [
        { header: 'Gói phần mềm / Mã CS', key: 'c1', width: 28 },
        { header: 'Số cơ sở / Tên cơ sở', key: 'c2', width: 30 },
        { header: 'Tỷ lệ (%) / Chủ sân', key: 'c3', width: 24 },
        { header: 'Tỉnh/Thành', key: 'c4', width: 18 },
        { header: 'Gói đang dùng', key: 'c5', width: 24 },
        { header: 'Hình thức', key: 'c6', width: 14 },
        { header: 'Ngày hết hạn', key: 'c7', width: 16 }
    ];
    styleTableHeader(s3, 1);
    const pkgSummaryRows = pkgSummaryRes.recordset || [];
    const totalPkgCs = pkgSummaryRows.reduce((s: number, r: any) => s + toNumber(r.so_co_so), 0);
    for (const r of pkgSummaryRows) {
        const cnt = toNumber(r.so_co_so);
        s3.addRow({
            c1: r.ten_goi,
            c2: cnt,
            c3: totalPkgCs > 0 ? Number(((cnt / totalPkgCs) * 100).toFixed(1)) : 0
        });
    }
    s3.addRow({ c1: 'Tổng cơ sở đang dùng gói', c2: totalPkgCs, c3: 100 }).font = { bold: true };
    s3.addRow({});
    const detailHeaderRow = s3.addRow({
        c1: 'Mã cơ sở',
        c2: 'Tên cơ sở',
        c3: 'Chủ sân',
        c4: 'Tỉnh/Thành',
        c5: 'Gói đang dùng',
        c6: 'Hình thức',
        c7: 'Ngày hết hạn'
    });
    styleTableHeader(s3, detailHeaderRow.number);
    for (const r of pkgFacilityListRes.recordset || []) {
        const row = s3.addRow({
            c1: r.id,
            c2: r.ten_co_so,
            c3: r.ten_chu_san,
            c4: r.tinh_thanh,
            c5: r.ten_goi,
            c6: r.hinh_thuc,
            c7: r.ngay_het_han_goi ? excelDate(r.ngay_het_han_goi) : 'Không thời hạn'
        });
        if (r.ngay_het_han_goi) {
            row.getCell(7).numFmt = 'dd/mm/yyyy';
        }
    }

    // Sheet 4: Giao_Dich_Goi_Phan_Mem
    const s4 = workbook.addWorksheet('Giao_Dich_Goi_Phan_Mem');
    s4.columns = [
        { header: 'Mã đơn', key: 'id', width: 12 },
        { header: 'Ngày thanh toán', key: 'ngay_tt', width: 18 },
        { header: 'Cơ sở', key: 'ten_co_so', width: 28 },
        { header: 'Chủ sân', key: 'ten_chu_san', width: 24 },
        { header: 'Gói phần mềm', key: 'ten_goi', width: 24 },
        { header: 'Số tháng', key: 'so_thang', width: 12 },
        { header: 'Phương thức', key: 'phuong_thuc', width: 18 },
        { header: 'Số tiền (đ)', key: 'so_tien', width: 18 }
    ];
    styleTableHeader(s4, 1);
    let totTx = 0;
    for (const r of pkgTxRes.recordset || []) {
        const amt = toNumber(r.so_tien);
        totTx += amt;
        const row = s4.addRow({
            id: r.id,
            ngay_tt: excelDate(r.ngay_tt),
            ten_co_so: r.ten_co_so,
            ten_chu_san: r.ten_chu_san,
            ten_goi: r.ten_goi,
            so_thang: toNumber(r.so_thang),
            phuong_thuc: r.phuong_thuc,
            so_tien: amt
        });
        row.getCell(2).numFmt = 'dd/mm/yyyy';
    }
    const totalRow4 = s4.addRow({ id: 'TỔNG CỘNG', so_tien: totTx });
    totalRow4.font = { bold: true };
    setMoneyFormat(s4, [8], 2);

    return workbook.xlsx.writeBuffer();
};

const dateKey = (value: Date | string) => {
    if (value instanceof Date) {
        return [
            value.getUTCFullYear(),
            String(value.getUTCMonth() + 1).padStart(2, '0'),
            String(value.getUTCDate()).padStart(2, '0')
        ].join('-');
    }
    return String(value).slice(0, 10);
};

const excelDate = (value: Date | string) => {
    const key = dateKey(value);
    return new Date(`${key}T00:00:00.000Z`);
};

const styleTableHeader = (worksheet: ExcelJS.Worksheet, rowNumber = 1) => {
    const row = worksheet.getRow(rowNumber);
    row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    row.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF047857' }
    };
    row.alignment = { vertical: 'middle', wrapText: true };
    row.height = 24;
};

const setMoneyFormat = (worksheet: ExcelJS.Worksheet, columns: number[], startRow = 2) => {
    for (let row = startRow; row <= worksheet.rowCount; row += 1) {
        for (const column of columns) {
            worksheet.getCell(row, column).numFmt = '#,##0 "đ"';
        }
    }
};

export const buildFacilityReportWorkbook = async (
    facilityId: number,
    facilityName: string,
    fromDate: string,
    toDate: string
) => {
    const pool = await poolPromise;
    const ordersResult = await pool.request()
        .input('ma_co_so', sql.Int, facilityId)
        .input('tu_ngay', sql.Date, fromDate)
        .input('den_ngay', sql.Date, toDate)
        .query<FacilityReportRow>(`
            SELECT
                d.id,
                d.ngay_da,
                CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
                CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
                ISNULL(s.ten_san, N'Quầy dịch vụ') AS ten_san,
                ISNULL(nd.ho_ten, N'Khách vãng lai') AS ten_khach_hang,
                d.trang_thai,
                d.phuong_thuc,
                ISNULL(d.tien_san, 0) AS tien_san,
                totals.tong_tien - ISNULL(d.tien_san, 0) AS tien_dich_vu,
                totals.tong_tien,
                ISNULL((
                    SELECT SUM(tt.so_tien)
                    FROM Thanh_Toan tt
                    WHERE tt.ma_don_dat = d.id
                      AND tt.trang_thai_gd = 'THANH_CONG'
                ), 0) AS so_tien_da_thu,
                CASE
                    WHEN d.trang_thai IN ('DA_CHOT', 'HOAN_THANH') THEN totals.tong_tien
                    ELSE 0
                END AS doanh_thu_ghi_nhan
            FROM Don_Dat_San d
            LEFT JOIN San s ON s.id = d.ma_san
            LEFT JOIN Nguoi_Dung nd ON nd.id = d.ma_nguoi_dung
            CROSS APPLY (
                SELECT COALESCE(
                    d.tong_tien,
                    ISNULL(d.tien_san, 0) + ISNULL((
                        SELECT SUM(ct.tongtien_dichvu)
                        FROM Chi_Tiet_Dich_Vu ct
                        WHERE ct.ma_don_dat = d.id
                    ), 0)
                ) AS tong_tien
            ) totals
            WHERE d.ngay_da BETWEEN @tu_ngay AND @den_ngay
              AND (
                    s.ma_co_so = @ma_co_so
                    OR (
                        d.ma_san IS NULL
                        AND EXISTS (
                            SELECT 1
                            FROM Thanh_Toan tt
                            WHERE tt.ma_don_dat = d.id
                              AND tt.ma_co_so = @ma_co_so
                        )
                    )
              )
              AND NOT (
                    d.trang_thai IN ('CHO_THANH_TOAN', 'CHUA_THANH_TOAN')
                    AND ISNULL(d.ghi_chu, N'') LIKE N'%PayOS%'
                    AND ISNULL(d.ghi_chu, N'') NOT LIKE N'%CẢNH BÁO%'
              )
              AND NOT (
                    d.trang_thai = 'DA_HUY'
                    AND (
                        ISNULL(d.ghi_chu, N'') LIKE N'%PayOS VietQR%'
                        OR ISNULL(d.ghi_chu, N'') LIKE N'%PayOS #%'
                    )
              )
            ORDER BY d.ngay_da, d.gio_bat_dau, d.id;
        `);

    const refundsResult = await pool.request()
        .input('ma_co_so', sql.Int, facilityId)
        .input('tu_ngay', sql.Date, fromDate)
        .input('den_ngay', sql.Date, toDate)
        .query<RefundReportRow>(`
            SELECT
                lh.id,
                lh.ma_don_dat,
                lh.ngay_hoan,
                lh.so_tien_hoan,
                lh.trang_thai_hoan,
                lh.ly_do_huy
            FROM Lich_Su_Hoan_Tien lh
            INNER JOIN Don_Dat_San d ON d.id = lh.ma_don_dat
            LEFT JOIN San s ON s.id = d.ma_san
            WHERE CAST(lh.ngay_hoan AS DATE) BETWEEN @tu_ngay AND @den_ngay
              AND lh.trang_thai_hoan = 'DA_HOAN'
              AND (
                    s.ma_co_so = @ma_co_so
                    OR (
                        d.ma_san IS NULL
                        AND EXISTS (
                            SELECT 1
                            FROM Thanh_Toan tt
                            WHERE tt.ma_don_dat = d.id
                              AND tt.ma_co_so = @ma_co_so
                        )
                    )
              )
            ORDER BY lh.ngay_hoan, lh.id;
        `);

    const orders = ordersResult.recordset || [];
    const refunds = refundsResult.recordset || [];
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Sport 247';
    workbook.created = new Date();

    const totalRevenue = orders.reduce(
        (sum, order) => sum + toNumber(order.doanh_thu_ghi_nhan),
        0
    );
    const courtRevenue = orders.reduce(
        (sum, order) => sum + (isRevenueRecognized(order.trang_thai) ? toNumber(order.tien_san) : 0),
        0
    );
    const serviceRevenue = orders.reduce(
        (sum, order) => sum + (isRevenueRecognized(order.trang_thai) ? toNumber(order.tien_dich_vu) : 0),
        0
    );
    const totalRefunds = refunds.reduce((sum, refund) => sum + toNumber(refund.so_tien_hoan), 0);

    const summary = workbook.addWorksheet('Tong quan');
    summary.addRows([
        ['BÁO CÁO DOANH THU THEO CƠ SỞ'],
        ['Cơ sở', facilityName],
        ['Từ ngày', excelDate(fromDate)],
        ['Đến ngày', excelDate(toDate)],
        ['Ngày xuất', new Date()],
        [],
        ['Chỉ tiêu', 'Giá trị'],
        ['Tổng số đơn', orders.length],
        ['Đơn hoàn thành', orders.filter((order) => order.trang_thai === 'HOAN_THANH').length],
        ['Đơn đã hủy', orders.filter((order) => order.trang_thai === 'DA_HUY').length],
        ['Đơn đã chốt', orders.filter((order) => order.trang_thai === 'DA_CHOT').length],
        ['Doanh thu tiền sân', courtRevenue],
        ['Doanh thu dịch vụ', serviceRevenue],
        ['Tổng doanh thu ghi nhận', totalRevenue],
        ['Tiền hoàn đã xử lý trong kỳ', totalRefunds],
        ['Doanh thu sau hoàn tiền', totalRevenue - totalRefunds]
    ]);
    summary.mergeCells('A1:B1');
    summary.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FF047857' } };
    summary.getCell('A1').alignment = { horizontal: 'center' };
    summary.getRow(7).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    summary.getRow(7).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF047857' } };
    summary.getCell('B3').numFmt = 'dd/mm/yyyy';
    summary.getCell('B4').numFmt = 'dd/mm/yyyy';
    summary.getCell('B5').numFmt = 'dd/mm/yyyy hh:mm';
    setMoneyFormat(summary, [2], 12);
    summary.columns = [{ width: 34 }, { width: 28 }];

    const dailyTotals = new Map<string, { orders: number; court: number; services: number; total: number }>();
    for (const order of orders) {
        if (!isRevenueRecognized(order.trang_thai)) continue;
        const key = dateKey(order.ngay_da);
        const totals = dailyTotals.get(key) || { orders: 0, court: 0, services: 0, total: 0 };
        totals.orders += 1;
        totals.court += toNumber(order.tien_san);
        totals.services += toNumber(order.tien_dich_vu);
        totals.total += toNumber(order.doanh_thu_ghi_nhan);
        dailyTotals.set(key, totals);
    }

    const daily = workbook.addWorksheet('Doanh thu ngay');
    daily.addRow(['Ngày', 'Số đơn ghi nhận', 'Tiền sân', 'Tiền dịch vụ', 'Tổng doanh thu']);
    const start = new Date(`${fromDate}T00:00:00.000Z`);
    const end = new Date(`${toDate}T00:00:00.000Z`);
    for (let day = new Date(start); day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
        const key = dateKey(day);
        const totals = dailyTotals.get(key) || { orders: 0, court: 0, services: 0, total: 0 };
        daily.addRow([new Date(`${key}T00:00:00.000Z`), totals.orders, totals.court, totals.services, totals.total]);
    }
    styleTableHeader(daily);
    daily.getColumn(1).numFmt = 'dd/mm/yyyy';
    daily.columns = [
        { width: 16 },
        { width: 22 },
        { width: 20 },
        { width: 20 },
        { width: 22 }
    ];
    daily.autoFilter = { from: 'A1', to: 'E1' };
    daily.views = [{ state: 'frozen', ySplit: 1 }];
    setMoneyFormat(daily, [3, 4, 5]);

    const details = workbook.addWorksheet('Chi tiet don');
    details.addRow([
        'Mã đơn',
        'Ngày đặt',
        'Giờ bắt đầu',
        'Giờ kết thúc',
        'Sân / quầy',
        'Khách hàng',
        'Trạng thái',
        'Phương thức thanh toán',
        'Tiền sân',
        'Tiền dịch vụ',
        'Tổng tiền đơn',
        'Đã thu thành công',
        'Doanh thu ghi nhận'
    ]);
    for (const order of orders) {
        details.addRow([
            order.id,
            excelDate(order.ngay_da),
            order.gio_bat_dau,
            order.gio_ket_thuc || '',
            order.ten_san,
            order.ten_khach_hang,
            order.trang_thai,
            order.phuong_thuc,
            toNumber(order.tien_san),
            toNumber(order.tien_dich_vu),
            toNumber(order.tong_tien),
            toNumber(order.so_tien_da_thu),
            toNumber(order.doanh_thu_ghi_nhan)
        ]);
    }
    styleTableHeader(details);
    details.getColumn(2).numFmt = 'dd/mm/yyyy';
    details.columns = [
        { width: 12 },
        { width: 15 },
        { width: 14 },
        { width: 14 },
        { width: 24 },
        { width: 26 },
        { width: 20 },
        { width: 24 },
        { width: 18 },
        { width: 18 },
        { width: 20 },
        { width: 22 },
        { width: 22 }
    ];
    details.autoFilter = { from: 'A1', to: 'M1' };
    details.views = [{ state: 'frozen', ySplit: 1 }];
    setMoneyFormat(details, [9, 10, 11, 12, 13]);

    const refundSheet = workbook.addWorksheet('Hoan tien');
    refundSheet.addRow(['Mã hoàn tiền', 'Mã đơn', 'Ngày hoàn', 'Số tiền hoàn', 'Trạng thái', 'Lý do']);
    for (const refund of refunds) {
        refundSheet.addRow([
            refund.id,
            refund.ma_don_dat,
            excelDate(refund.ngay_hoan),
            toNumber(refund.so_tien_hoan),
            refund.trang_thai_hoan,
            refund.ly_do_huy || ''
        ]);
    }
    styleTableHeader(refundSheet);
    refundSheet.getColumn(3).numFmt = 'dd/mm/yyyy';
    refundSheet.columns = [
        { width: 16 },
        { width: 12 },
        { width: 16 },
        { width: 20 },
        { width: 20 },
        { width: 42 }
    ];
    refundSheet.autoFilter = { from: 'A1', to: 'F1' };
    refundSheet.views = [{ state: 'frozen', ySplit: 1 }];
    setMoneyFormat(refundSheet, [4]);

    return workbook.xlsx.writeBuffer();
};
