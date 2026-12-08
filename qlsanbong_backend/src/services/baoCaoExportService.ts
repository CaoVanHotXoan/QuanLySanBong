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
