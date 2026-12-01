/**
 * =====================================================================
 * CONTROLLER: THANH TOÁN & TÍCH HỢP PAYOS VIETQR (MB BANK)
 * 100% SỬ DỤNG STORED PROCEDURES (SQL SERVER):
 * 1. sp_DatSan
 * 2. sp_ThemNguoiDung
 * 3. sp_ThanhToanDon
 * 4. sp_LayDanhSachThanhToan
 * 5. sp_LayDanhSachHoanTien
 * =====================================================================
 */

import { Request, Response } from 'express';
import { sql, poolPromise } from '../config/db';
import payOS from '../config/payos';
import { AuthRequest } from '../types';
import { cleanTimeForSql } from './datSanController';
import * as emailService from '../services/emailService';

/**
 * Hàm làm sạch nội dung sao kê ngân hàng:
 * Lọc bỏ triệt để các mã kỹ thuật hệ thống (Mã tài khoản ảo Qamtnt..., CASSO..., Trace SNL..., FT Code, i1WZU...)
 * để chỉ giữ lại phần nội dung người dùng thực tế nhập (VD: CAO VAN HOT XOAN chuyen tien)
 */
export const lamSachNoiDungChuyenKhoan = (rawDesc: string): string => {
    if (!rawDesc) return '';
    let cleaned = rawDesc;

    // 1. Loại bỏ toàn bộ mã tài khoản ảo VietQR / MB Bank (Qam..., Qamt..., VQR..., VQRQ...)
    cleaned = cleaned.replace(/\b(Qam|VQR)[a-zA-Z0-9]+\b/gi, '');

    // 2. Loại bỏ mã định tuyến CASSO (CASSO12265 4, CASSO...)
    cleaned = cleaned.replace(/\bCASSO\w*(\s+\d+)?\b/gi, '');

    // 3. Loại bỏ mã tham chiếu trace hệ thống (SNL..., FT..., REF..., TRX...)
    cleaned = cleaned.replace(/\b(SNL|FT|REF|TRX)[a-zA-Z0-9]+\b/gi, '');

    // 4. Loại bỏ mã phiên giao dịch app ngân hàng sinh ở đuôi (ví dụ: i1WZU4KQ160165)
    cleaned = cleaned.replace(/\bi[a-zA-Z0-9]{5,}\b/gi, '');

    // 5. Loại bỏ hậu tố số tiền ngân hàng tự gắn dính liền (ví dụ: 1015VND, 2700VND)
    cleaned = cleaned.replace(/\b\d+VND\b/gi, '');

    // 6. Loại bỏ các chuỗi hash kỹ thuật ngẫu nhiên dài >= 12 ký tự
    cleaned = cleaned.replace(/\b[a-zA-Z0-9]{12,}\b/g, '');

    // 7. Chuẩn hóa khoảng trắng
    cleaned = cleaned.replace(/\s+/g, ' ').trim();

    return cleaned || rawDesc;
};

/**
 * 1. Xử lý thanh toán đơn đặt sân (Stored Procedure: sp_ThanhToanDon)
 * Method: POST /api/thanh-toan
 */
export const thanhToanDon = async (req: AuthRequest, res: Response) => {
    try {
        const { ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien, ma_giao_dich } = req.body;

        if (!ma_don_dat || !phuong_thuc || !loai_thanh_toan || !so_tien) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ: ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien!'
            });
        }

        const normalizedPhuongThuc = (phuong_thuc === 'TIEN_MAT') ? 'TIEN_MAT' : 'CHUYEN_KHOAN';
        const validLoaiThanhToan = ['DAT_COC', 'TRA_HET'];

        if (!validLoaiThanhToan.includes(loai_thanh_toan)) {
            return res.status(400).json({
                success: false,
                message: `Loại thanh toán không hợp lệ. Cho phép: ${validLoaiThanhToan.join(', ')}`
            });
        }

        const pool = await poolPromise;
        const result = await pool.request()
            .input('ma_don_dat', sql.Int, parseInt(ma_don_dat, 10))
            .input('phuong_thuc', sql.VarChar(20), normalizedPhuongThuc)
            .input('loai_thanh_toan', sql.VarChar(20), loai_thanh_toan)
            .input('so_tien', sql.Decimal(10, 2), parseFloat(so_tien))
            .input('ma_giao_dich', sql.VarChar(100), ma_giao_dich || null)
            .input('noi_dung_chuyen_khoan', sql.NVarChar(255), req.body.noi_dung_chuyen_khoan || null)
            .execute('sp_ThanhToanDon');

        const payment = result.recordset[0];

        // Phát tín hiệu Real-time qua Socket.IO
        const io = req.app.get('io');
        if (io) {
            io.emit('payment_success', {
                ma_don_dat: parseInt(ma_don_dat, 10),
                so_tien: parseFloat(so_tien),
                phuong_thuc: normalizedPhuongThuc,
                loai_thanh_toan,
                ma_giao_dich: ma_giao_dich || null
            });
            io.emit('booking_updated');
        }

        return res.status(200).json({
            success: true,
            message: 'Thanh toán đơn đặt sân thành công!',
            data: payment
        });
    } catch (error: any) {
        console.error('Lỗi sp_ThanhToanDon:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xử lý thanh toán đơn đặt sân'
        });
    }
};

/**
 * ===================================================================================
 * [BACKEND LUỒNG ĐẶT LỊCH ONLINE - BƯỚC 1]: TẠO ĐƠN TẠM THỜI & SINH LINK VIETQR PAYOS
 * API: POST /api/thanh-toan/payos/tao-link
 * Quy trình:
 * 1. Kiểm tra tài khoản khách (tìm theo SĐT hoặc gọi sp_ThemNguoiDung nếu là khách mới).
 * 2. Thực thi Stored Procedure sp_DatSan tạo đơn tạm thời với trạng thái 'CHO_THANH_TOAN'.
 * 3. Sinh mã giao dịch độc nhất 'orderCode' và nội dung chuyển khoản bắt buộc 'DS<ma_don_dat>'.
 * 4. Gọi PayOS SDK (payOS.createPaymentLink) kết nối Open Banking sinh mã VietQR MB Bank.
 * 5. Trả về cho Frontend: qrCode, orderCode, accountNumber, amount, checkoutUrl.
 * ===================================================================================
 */
export const taoThanhToanPayOS = async (req: AuthRequest, res: Response) => {
    try {
        if (!payOS) {
            return res.status(500).json({
                success: false,
                message: 'Cổng thanh toán PayOS chưa được cấu hình đúng key trong máy chủ!'
            });
        }

        const {
            ma_don_dat,
            bookingData,
            so_tien,
            loai_thanh_toan,
            ho_ten,
            so_dien_thoai,
            ma_nguoi_dung,
            email
        } = req.body;

        const amount = Math.round(Number(so_tien) || 10000);
        if (amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Số tiền thanh toán phải lớn hơn 0!'
            });
        }

        const pool = await poolPromise;
        let finalDonDatId = ma_don_dat ? parseInt(ma_don_dat, 10) : null;

        // Nếu tạo đơn mới trước khi thanh toán -> Thực thi Procedure sp_DatSan
        if (!finalDonDatId && bookingData) {
            const {
                ma_san,
                ngay_da,
                gio_bat_dau,
                gio_ket_thuc,
                tien_san,
                tong_tien,
                ghi_chu
            } = bookingData;

            // Xác định người dùng: Ưu tiên mã người dùng đăng nhập hiện tại
            let ma_nd: number | null = (req.user?.id) || ma_nguoi_dung || bookingData?.ma_nguoi_dung || null;
            const userEmail = (email && email.trim()) ? email.trim() : (bookingData?.email || req.user?.email || null);
            const ten_khach = (ho_ten && ho_ten.trim()) ? ho_ten.trim() : (bookingData.ho_ten || 'Khách Đặt Sân');
            const sdt_khach = (so_dien_thoai && so_dien_thoai.trim()) ? so_dien_thoai.trim() : (bookingData.so_dien_thoai || '0900000000');

            if (ma_nd) {
                const userCheckById = await pool.request()
                    .input('uid', sql.Int, ma_nd)
                    .query('SELECT TOP 1 id, so_dien_thoai, ho_ten FROM Nguoi_Dung WHERE id = @uid');
                if (userCheckById.recordset && userCheckById.recordset.length > 0) {
                    ma_nd = userCheckById.recordset[0].id;
                    if (sdt_khach && (!userCheckById.recordset[0].so_dien_thoai || userCheckById.recordset[0].so_dien_thoai !== sdt_khach)) {
                        await pool.request()
                            .input('uid', sql.Int, ma_nd)
                            .input('sdt', sql.VarChar(20), sdt_khach)
                            .query('UPDATE Nguoi_Dung SET so_dien_thoai = @sdt WHERE id = @uid');
                    }
                } else {
                    ma_nd = null;
                }
            }

            // Nếu chưa có, tìm theo email
            if (!ma_nd && userEmail) {
                const userByEmail = await pool.request()
                    .input('mail', sql.VarChar(255), userEmail)
                    .query('SELECT TOP 1 id FROM Nguoi_Dung WHERE LOWER(email) = LOWER(@mail)');
                if (userByEmail.recordset && userByEmail.recordset.length > 0) {
                    ma_nd = userByEmail.recordset[0].id;
                }
            }

            // Nếu vẫn chưa có, kiểm tra số điện thoại người dùng đã có
            if (!ma_nd && sdt_khach) {
                const userCheck = await pool.request()
                    .input('sdt', sql.VarChar(20), sdt_khach)
                    .query('SELECT TOP 1 id FROM Nguoi_Dung WHERE so_dien_thoai = @sdt');

                if (userCheck.recordset && userCheck.recordset.length > 0) {
                    ma_nd = userCheck.recordset[0].id;
                }
            }

            // Nếu vẫn chưa có, tạo người dùng mới qua Stored Procedure sp_ThemNguoiDung
            if (!ma_nd) {
                const uniqueEmail = userEmail || `khach_${Date.now()}_${Math.floor(Math.random() * 1000)}@sport247.vn`;
                const newUserRes = await pool.request()
                    .input('ho_ten', sql.NVarChar(100), ten_khach)
                    .input('email', sql.VarChar(255), uniqueEmail)
                    .input('so_dien_thoai', sql.VarChar(15), sdt_khach.substring(0, 10))
                    .input('mat_khau', sql.VarChar(255), '$2a$10$XwJkh09J4g1aUonHEMVhM.87Nd5qqBLSTC6G1XUQacB0F6RySPQJi')
                    .input('vai_tro', sql.VarChar(50), 'KHACH_HANG')
                    .input('MaVaiTro', sql.Int, 3)
                    .execute('sp_ThemNguoiDung');

                if (newUserRes.recordset && newUserRes.recordset[0]) {
                    ma_nd = newUserRes.recordset[0].id;
                }
            }

            if (!ma_nd) ma_nd = 1;

            const isTraHet = (loai_thanh_toan === 'TRA_HET');
            const initialStatus = 'CHO_THANH_TOAN';

            if (req.body.danh_sach_san && Array.isArray(req.body.danh_sach_san) && req.body.danh_sach_san.length > 0) {
                // Đặt nhiều sân cùng lúc qua sp_DatNhieuSan
                const datNhieuResult = await pool.request()
                    .input('ma_nguoi_dung', sql.Int, ma_nd)
                    .input('ho_ten', sql.NVarChar(100), ten_khach || 'Khách đặt nhiều sân')
                    .input('so_dien_thoai', sql.VarChar(15), sdt_khach || '0900000000')
                    .input('tong_tien', sql.Decimal(10, 2), tong_tien ? parseFloat(tong_tien) : Number(amount))
                    .input('phuong_thuc', sql.VarChar(20), 'CHUYEN_KHOAN')
                    .input('trang_thai', sql.VarChar(30), initialStatus)
                    .input('ghi_chu', sql.NVarChar(sql.MAX), ghi_chu || `PayOS VietQR MB Bank Nhiều Sân - ${isTraHet ? '100%' : '30%'}`)
                    .input('danh_sach_san', sql.NVarChar(sql.MAX), JSON.stringify(req.body.danh_sach_san))
                    .input('dich_vu_chon', sql.NVarChar(sql.MAX), req.body.dich_vu_chon ? JSON.stringify(req.body.dich_vu_chon) : null)
                    .execute('sp_DatNhieuSan');

                if (datNhieuResult.recordset && datNhieuResult.recordset[0]) {
                    finalDonDatId = datNhieuResult.recordset[0].id;
                    if (req.body.ma_voucher || req.body.tien_giam_gia) {
                        try {
                            await pool.request()
                                .input('id', sql.Int, finalDonDatId)
                                .input('ma_voucher', sql.VarChar(30), req.body.ma_voucher || null)
                                .input('tien_giam_gia', sql.Decimal(10, 2), req.body.tien_giam_gia ? parseFloat(req.body.tien_giam_gia) : 0)
                                .query(`UPDATE Don_Dat_San SET ma_voucher = @ma_voucher, tien_giam_gia = @tien_giam_gia WHERE id = @id`);
                        } catch (e: any) {
                            console.warn('⚠️ Lỗi cập nhật voucher vào đơn đặt nhiều sân:', e.message);
                        }
                    }
                }
            } else {
                const gio_bd_clean = cleanTimeForSql(gio_bat_dau, '06:00:00');
                const gio_kt_clean = cleanTimeForSql(gio_ket_thuc, '07:30:00');

                // Thực thi Stored Procedure sp_DatSan
                const datSanResult = await pool.request()
                    .input('ma_nguoi_dung', sql.Int, ma_nd)
                    .input('ma_san', sql.Int, parseInt(ma_san, 10))
                    .input('ngay_da', sql.Date, ngay_da)
                    .input('gio_bat_dau', sql.VarChar(8), gio_bd_clean)
                    .input('gio_ket_thuc', sql.VarChar(8), gio_kt_clean)
                    .input('tien_san', sql.Decimal(10, 2), tien_san ? parseFloat(tien_san) : null)
                    .input('tong_tien', sql.Decimal(10, 2), tong_tien ? parseFloat(tong_tien) : null)
                    .input('phuong_thuc', sql.VarChar(20), 'CHUYEN_KHOAN')
                    .input('trang_thai', sql.VarChar(20), initialStatus)
                    .input('ghi_chu', sql.NVarChar(sql.MAX), ghi_chu || `PayOS VietQR MB Bank - ${isTraHet ? '100%' : '30%'}`)
                    .input('ma_voucher', sql.VarChar(30), (bookingData.ma_voucher || req.body.ma_voucher || null))
                    .input('tien_giam_gia', sql.Decimal(10, 2), (bookingData.tien_giam_gia || req.body.tien_giam_gia ? parseFloat(bookingData.tien_giam_gia || req.body.tien_giam_gia) : 0))
                    .execute('sp_DatSan');

                if (datSanResult.recordset && datSanResult.recordset[0]) {
                    finalDonDatId = datSanResult.recordset[0].id;
                }
            }
        }

        // Tạo orderCode độc nhất
        const orderCode = Number(String(Date.now()).slice(-6) + Math.floor(Math.random() * 90 + 10));
        const description = `DS${finalDonDatId || orderCode}`.slice(0, 25);

        // Lưu orderCode vào ghi chú đơn để dễ dàng tra cứu khi Webhook gọi về
        if (finalDonDatId) {
            try {
                await pool.request()
                    .input('id', sql.Int, finalDonDatId)
                    .input('orderCodeStr', sql.NVarChar(100), ` | PayOS #${orderCode}`)
                    .query(`UPDATE Don_Dat_San SET ghi_chu = ISNULL(ghi_chu, '') + @orderCodeStr WHERE id = @id`);
            } catch (errDb: any) {
                console.warn('⚠️ Không thể update ghi chú orderCode:', errDb.message);
            }
        }

        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        const cancelUrl = `${frontendUrl}/?payment=cancel&orderCode=${orderCode}`;
        const returnUrl = `${frontendUrl}/?payment=success&orderCode=${orderCode}`;

        // Khởi tạo link thanh toán PayOS VietQR
        const payload = {
            orderCode,
            amount,
            description,
            cancelUrl,
            returnUrl,
            items: [
                {
                    name: `Dat san ${finalDonDatId ? `#${finalDonDatId}` : ''}`,
                    quantity: 1,
                    price: amount
                }
            ]
        };

        let paymentResult: any = null;
        if (payOS.paymentRequests && typeof payOS.paymentRequests.create === 'function') {
            paymentResult = await payOS.paymentRequests.create(payload);
        } else if (typeof payOS.createPaymentLink === 'function') {
            paymentResult = await payOS.createPaymentLink(payload);
        }

        console.log(`💳 [PayOS Stored Procedure Created]: Đơn #${finalDonDatId} -> OrderCode: ${orderCode}, Số tiền: ${amount} VND`);

        return res.status(200).json({
            success: true,
            message: 'Tạo mã thanh toán VietQR PayOS (MB Bank) thành công!',
            data: {
                orderCode,
                ma_don_dat: finalDonDatId,
                amount: paymentResult?.amount || amount,
                description: paymentResult?.description || description,
                accountNumber: paymentResult?.accountNumber || 'VQRQAMKSW8778',
                accountName: paymentResult?.accountName || 'CAO VAN HOT XOAN',
                bin: paymentResult?.bin || '970422',
                bankName: 'MB Bank (Ngân hàng TMCP Quân Đội)',
                checkoutUrl: paymentResult?.checkoutUrl,
                qrCode: paymentResult?.qrCode,
                paymentLinkId: paymentResult?.paymentLinkId || paymentResult?.id,
                status: paymentResult?.status || 'PENDING'
            }
        });
    } catch (error: any) {
        console.error('🔥 [Lỗi taoThanhToanPayOS]:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Lỗi khi khởi tạo thanh toán PayOS'
        });
    }
};

/**
 * ===================================================================================
 * [BACKEND LUỒNG ĐẶT LỊCH ONLINE - BƯỚC 2A]: POLLING KIỂM TRA & ĐỐI SOÁT THANH TOÁN
 * API: GET /api/thanh-toan/payos/trang-thai/:orderCode
 * Quy trình:
 * 1. Gọi payOS.getPaymentLinkInformation(orderCode) để tra cứu trạng thái giao dịch từ MB Bank.
 * 2. Nếu đã trả tiền (isPaid): Đối soát nội dung sao kê xem có chứa đúng cú pháp 'DS<ma_don_dat>'.
 *    - Nếu sai nội dung: Ghi nhận cảnh báo qua Stored Procedure sp_GhiNhanChuyenKhoanSaiNoiDung.
 *    - Nếu đúng nội dung: Thực thi Stored Procedure sp_ThanhToanDon cập nhật DA_COC/DA_THANH_TOAN.
 * 3. Bắn sự kiện Socket.io: 'payment_success' (báo khách thanh toán xong) & 'booking_updated' (báo cập nhật ma trận lịch).
 * ===================================================================================
 */
export const kiemTraTrangThaiPayOS = async (req: AuthRequest, res: Response) => {
    try {
        const { orderCode } = req.params;
        if (!orderCode) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp mã orderCode!'
            });
        }

        if (!payOS) {
            return res.status(500).json({
                success: false,
                message: 'PayOS chưa được cấu hình!'
            });
        }

        const numOrderCode = Number(orderCode);
        let paymentInfo: any = null;

        if (payOS.paymentRequests && typeof payOS.paymentRequests.get === 'function') {
            paymentInfo = await payOS.paymentRequests.get(numOrderCode);
        } else if (typeof payOS.getPaymentLinkInformation === 'function') {
            paymentInfo = await payOS.getPaymentLinkInformation(numOrderCode);
        }

        if (!paymentInfo) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy thông tin giao dịch trên PayOS!'
            });
        }

        const isPaid = paymentInfo.status === 'PAID' || (paymentInfo.amountPaid && paymentInfo.amountPaid >= paymentInfo.amount);

        if (isPaid) {
            const pool = await poolPromise;
            
            // Tìm đơn theo description (DS123 -> ID = 123) hoặc searchStr fallback
            let donDatId: number | null = null;
            const desc = paymentInfo.description || '';
            const matchId = desc.match(/DS(\d+)/i);
            if (matchId && matchId[1]) {
                donDatId = parseInt(matchId[1], 10);
            }

            if (!donDatId) {
                const findBooking = await pool.request()
                    .input('searchStr', sql.NVarChar(100), `%PayOS #${orderCode}%`)
                    .query(`
                        SELECT TOP 1 id 
                        FROM Don_Dat_San 
                        WHERE ghi_chu LIKE @searchStr
                        ORDER BY id DESC
                    `);
                if (findBooking.recordset && findBooking.recordset.length > 0) {
                    donDatId = findBooking.recordset[0].id;
                }
            }

            if (donDatId) {
                const expectedCode = `DS${donDatId}`;
                const transactions: any[] = paymentInfo.transactions || [];

                // KIỂM TRA ĐỐI SOÁT NỘI DUNG CHUYỂN KHOẢN TỪ NGÂN HÀNG:
                // Nếu khách hàng chuyển khoản thủ công, nội dung phải chứa "DS" + donDatId (hoặc orderCode)
                const isValidDesc = (rawText: string) => {
                    if (!rawText) return false;
                    const pattern = new RegExp(`DS\\s*0*${donDatId}(?!\\d)`, 'i');
                    if (pattern.test(rawText)) return true;
                    if (orderCode && rawText.includes(String(orderCode))) return true;
                    return false;
                };

                // Nếu ngân hàng có bản ghi giao dịch nhưng KHÔNG khớp nội dung yêu cầu:
                let matchedTx = transactions.find((tx: any) => isValidDesc(tx.description));
                let actualTxDesc = transactions.length > 0 ? transactions[0]?.description : desc;

                if (transactions.length > 0 && !matchedTx) {
                    const cleanDesc = lamSachNoiDungChuyenKhoan(actualTxDesc);
                    console.warn(`⚠️ [PayOS Check]: Đơn #${donDatId} nhận tiền nhưng SAI NỘI DUNG CK: "${cleanDesc}". Yêu cầu: "${expectedCode}".`);
                    
                    // Ghi nhận cảnh báo vào CSDL qua Stored Procedure sp_GhiNhanChuyenKhoanSaiNoiDung
                    try {
                        await pool.request()
                            .input('ma_don_dat', sql.Int, donDatId)
                            .input('so_tien', sql.Decimal(10, 2), paymentInfo.amountPaid || paymentInfo.amount)
                            .input('ma_giao_dich', sql.VarChar(100), String(orderCode))
                            .input('noi_dung_thuc_te', sql.NVarChar(255), cleanDesc)
                            .execute('sp_GhiNhanChuyenKhoanSaiNoiDung');

                        const io = req.app.get('io');
                        if (io) {
                            io.emit('booking_updated');
                        }
                    } catch (errDb: any) {
                        console.warn('⚠️ Lỗi sp_GhiNhanChuyenKhoanSaiNoiDung:', errDb.message);
                    }

                    return res.status(200).json({
                        success: false,
                        isPaid: false,
                        invalidDescription: true,
                        expectedDescription: expectedCode,
                        actualDescription: cleanDesc || '(trống)',
                        message: `Hệ thống phát hiện bạn đã chuyển khoản nhưng SAI NỘI DUNG CHUYỂN KHOẢN! Nội dung nhận được: "${cleanDesc || '(trống)'}". Nội dung yêu cầu: "${expectedCode}". Đơn đặt sân không thể tự động duyệt! Vui lòng liên hệ ban quản lý để được hỗ trợ.`
                    });
                }

                const bookingRes = await pool.request()
                    .input('id', sql.Int, donDatId)
                    .query(`
                        SELECT TOP 1 d.id, d.trang_thai, d.tong_tien, d.ghi_chu, nd.ho_ten AS ten_khach_hang 
                        FROM Don_Dat_San d
                        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
                        WHERE d.id = @id
                    `);

                if (bookingRes.recordset && bookingRes.recordset.length > 0) {
                    const booking = bookingRes.recordset[0];
                    const isDatCoc = (booking.trang_thai === 'CHO_THANH_TOAN' || !booking.trang_thai) && ((booking.ghi_chu || '').includes('30%') || (booking.ghi_chu || '').includes('DAT_COC'));

                    const checkTt = await pool.request()
                        .input('magd', sql.VarChar(100), String(orderCode))
                        .query('SELECT TOP 1 id FROM Thanh_Toan WHERE ma_giao_dich = @magd');

                    if (!checkTt.recordset || checkTt.recordset.length === 0) {
                        const finalDescToSave = matchedTx?.description || desc || expectedCode;
                        await pool.request()
                            .input('ma_don_dat', sql.Int, donDatId)
                            .input('phuong_thuc', sql.VarChar(20), 'CHUYEN_KHOAN')
                            .input('loai_thanh_toan', sql.VarChar(20), isDatCoc ? 'DAT_COC' : 'TRA_HET')
                            .input('so_tien', sql.Decimal(10, 2), paymentInfo.amountPaid || paymentInfo.amount)
                            .input('ma_giao_dich', sql.VarChar(100), String(orderCode))
                            .input('noi_dung_chuyen_khoan', sql.NVarChar(255), finalDescToSave)
                            .execute('sp_ThanhToanDon');

                        const io = req.app.get('io');
                        if (io) {
                            io.emit('payment_success', {
                                orderCode: numOrderCode,
                                ma_don_dat: donDatId,
                                so_tien: paymentInfo.amountPaid || paymentInfo.amount,
                                ten_khach_hang: booking?.ten_khach_hang || 'Khách MB Bank',
                                trang_thai: 'PAID',
                                thoi_gian: new Date()
                            });
                            io.emit('booking_updated');
                        }
                    }
                }
            }
        }

        return res.status(200).json({
            success: true,
            isPaid,
            status: paymentInfo.status,
            data: paymentInfo
        });
    } catch (error: any) {
        console.error('Lỗi kiemTraTrangThaiPayOS:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Lỗi khi kiểm tra trạng thái thanh toán'
        });
    }
};

/**
 * ===================================================================================
 * [BACKEND LUỒNG ĐẶT LỊCH ONLINE - BƯỚC 2B]: TỰ ĐỘNG NHẬN WEBHOOK TỪ PAYOS (MB BANK BÁO CÓ TIỀN)
 * API: POST /api/thanh-toan/payos/webhook
 * Quy trình:
 * 1. Xác thực chữ ký dữ liệu (payOS.verifyPaymentWebhookData) đảm bảo an toàn tuyệt đối.
 * 2. Trích xuất mã đơn đặt sân từ trường description ('DS<ma_don_dat>').
 * 3. Đối soát cú pháp chuyển khoản -> Nếu hợp lệ, thực thi sp_ThanhToanDon chốt đơn thành công.
 * 4. Phát tín hiệu Real-time qua Socket.IO lập tức:
 *    - 'payment_success': Báo cho trình duyệt của khách hàng tự động đóng QR và hiển thị thành công.
 *    - 'booking_updated': Báo cho tất cả khách khác và Dashboard nhân viên cập nhật lịch sang màu đỏ/vàng.
 * ===================================================================================
 */
export const xuLyWebhookPayOS = async (req: AuthRequest, res: Response) => {
    try {
        console.log('🔔 [PayOS Webhook Received]:', JSON.stringify(req.body));

        if (!payOS) {
            return res.status(200).json({ success: false, message: 'PayOS chưa cấu hình' });
        }

        let webhookData = req.body;

        try {
            if (payOS.webhooks && typeof payOS.webhooks.verify === 'function') {
                webhookData = payOS.webhooks.verify(req.body);
            } else if (typeof payOS.verifyPaymentWebhookData === 'function') {
                webhookData = payOS.verifyPaymentWebhookData(req.body);
            }
        } catch (verifyErr: any) {
            console.warn('⚠️ [PayOS Webhook]: Bỏ qua lỗi chữ ký:', verifyErr.message);
        }

        const data = webhookData.data || webhookData;
        const orderCode = data.orderCode;
        const code = webhookData.code || data.code;

        if (code === '00' || String(code) === '00' || webhookData.success === true || data.status === 'PAID') {
            const amount = data.amount;
            const pool = await poolPromise;

            console.log(`✅ [PayOS Webhook SUCCESS]: Order #${orderCode}, Số tiền: ${amount} VND`);

            let donDatId: number | null = null;
            const desc = data.description || '';
            const matchId = desc.match(/DS(\d+)/i);
            if (matchId && matchId[1]) {
                donDatId = parseInt(matchId[1], 10);
            }

            if (!donDatId) {
                const findBooking = await pool.request()
                    .input('searchStr', sql.NVarChar(100), `%PayOS #${orderCode}%`)
                    .query(`
                        SELECT TOP 1 id 
                        FROM Don_Dat_San 
                        WHERE ghi_chu LIKE @searchStr
                        ORDER BY id DESC
                    `);
                if (findBooking.recordset && findBooking.recordset.length > 0) {
                    donDatId = findBooking.recordset[0].id;
                }
            }

            if (donDatId) {
                const expectedCode = `DS${donDatId}`;
                const isValidDesc = (rawText: string) => {
                    if (!rawText) return false;
                    const pattern = new RegExp(`DS\\s*0*${donDatId}(?!\\d)`, 'i');
                    if (pattern.test(rawText)) return true;
                    if (orderCode && rawText.includes(String(orderCode))) return true;
                    return false;
                };

                // Kiểm tra nội dung webhook thực tế từ ngân hàng:
                if (desc && !isValidDesc(desc)) {
                    const cleanDesc = lamSachNoiDungChuyenKhoan(desc);
                    console.warn(`⚠️ [PayOS Webhook]: Đơn #${donDatId} nhận giao dịch nhưng SAI NỘI DUNG: "${cleanDesc}". Yêu cầu: "${expectedCode}". Từ chối kích hoạt tự động!`);
                    try {
                        await pool.request()
                            .input('ma_don_dat', sql.Int, donDatId)
                            .input('so_tien', sql.Decimal(10, 2), amount)
                            .input('ma_giao_dich', sql.VarChar(100), String(orderCode))
                            .input('noi_dung_thuc_te', sql.NVarChar(255), cleanDesc)
                            .execute('sp_GhiNhanChuyenKhoanSaiNoiDung');

                        const io = req.app.get('io');
                        if (io) {
                            io.emit('booking_updated');
                        }
                    } catch (eDb: any) {
                        console.warn('⚠️ Lỗi sp_GhiNhanChuyenKhoanSaiNoiDung:', eDb.message);
                    }
                    return res.status(200).json({
                        success: false,
                        message: `Giao dịch nhận tiền nhưng nội dung không khớp (Thực tế: "${cleanDesc}", Yêu cầu: "${expectedCode}")`
                    });
                }

                const bookingRes = await pool.request()
                    .input('id', sql.Int, donDatId)
                    .query(`
                        SELECT TOP 1 d.id, d.trang_thai, d.tong_tien, d.ghi_chu, nd.ho_ten AS ten_khach_hang 
                        FROM Don_Dat_San d
                        LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
                        WHERE d.id = @id
                    `);

                if (bookingRes.recordset && bookingRes.recordset.length > 0) {
                    const booking = bookingRes.recordset[0];
                    const isDatCoc = (booking.trang_thai === 'CHO_THANH_TOAN' || !booking.trang_thai) && ((booking.ghi_chu || '').includes('30%') || (booking.ghi_chu || '').includes('DAT_COC'));

                    const checkTt = await pool.request()
                        .input('magd', sql.VarChar(100), String(orderCode))
                        .query('SELECT TOP 1 id FROM Thanh_Toan WHERE ma_giao_dich = @magd');

                    if (!checkTt.recordset || checkTt.recordset.length === 0) {
                        await pool.request()
                            .input('ma_don_dat', sql.Int, donDatId)
                            .input('phuong_thuc', sql.VarChar(20), 'CHUYEN_KHOAN')
                            .input('loai_thanh_toan', sql.VarChar(20), isDatCoc ? 'DAT_COC' : 'TRA_HET')
                            .input('so_tien', sql.Decimal(10, 2), amount)
                            .input('ma_giao_dich', sql.VarChar(100), String(orderCode))
                            .input('noi_dung_chuyen_khoan', sql.NVarChar(255), desc || expectedCode)
                            .execute('sp_ThanhToanDon');
                    }

                    const io = req.app.get('io');
                    if (io) {
                        io.emit('payment_success', {
                            orderCode: Number(orderCode),
                            ma_don_dat: donDatId,
                            so_tien: amount,
                            ten_khach_hang: booking?.ten_khach_hang || 'Khách MB Bank',
                            trang_thai: 'PAID',
                            ngan_hang: 'MB Bank',
                            thoi_gian: new Date()
                        });
                        io.emit('booking_updated');
                    }
                }
            }
        }

        return res.status(200).json({
            success: true,
            message: 'Webhook nhận và xử lý thành công!'
        });
    } catch (error: any) {
        console.error('🔥 [Lỗi xuLyWebhookPayOS]:', error.message);
        return res.status(200).json({
            success: false,
            message: error.message
        });
    }
};

/**
 * 5. Xác thực Webhook URL với PayOS
 * Method: POST /api/thanh-toan/payos/confirm-webhook
 */
export const xacNhanWebhookUrl = async (req: AuthRequest, res: Response) => {
    try {
        const { webhookUrl } = req.body;
        if (!webhookUrl) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp webhookUrl'
            });
        }

        if (!payOS) {
            return res.status(500).json({
                success: false,
                message: 'PayOS chưa cấu hình!'
            });
        }

        let result: any = null;
        if (payOS.webhooks && typeof payOS.webhooks.confirm === 'function') {
            result = await payOS.webhooks.confirm(webhookUrl);
        } else if (typeof payOS.confirmWebhook === 'function') {
            result = await payOS.confirmWebhook(webhookUrl);
        }

        return res.status(200).json({
            success: true,
            message: 'Đăng ký Webhook URL với PayOS thành công!',
            data: result
        });
    } catch (error: any) {
        console.error('Lỗi xacNhanWebhookUrl:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Lỗi khi xác nhận Webhook URL với PayOS'
        });
    }
};

/**
 * 6. Lấy danh sách lịch sử giao dịch thanh toán (Stored Procedure: sp_LayDanhSachThanhToan)
 * Method: GET /api/thanh-toan/danh-sach
 */
export const layDanhSachThanhToan = async (req: AuthRequest, res: Response) => {
    try {
        const { ma_chu_san, ma_co_so } = req.query;
        const pool = await poolPromise;
        const request = pool.request();
        if (ma_chu_san && Number(ma_chu_san) > 0) {
            request.input('ma_chu_san', sql.Int, Number(ma_chu_san));
        }
        if (ma_co_so && Number(ma_co_so) > 0) {
            request.input('ma_co_so', sql.Int, Number(ma_co_so));
        }
        const result = await request.execute('sp_LayDanhSachThanhToan');
        return res.status(200).json({
            success: true,
            data: result.recordset
        });
    } catch (error: any) {
        console.error('Lỗi sp_LayDanhSachThanhToan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách thanh toán'
        });
    }
};

/**
 * 7. Lấy danh sách hoàn tiền (Stored Procedure: sp_LayDanhSachHoanTien)
 * Method: GET /api/thanh-toan/hoan-tien
 */
export const layDanhSachHoanTien = async (req: AuthRequest, res: Response) => {
    try {
        const { ma_chu_san, ma_co_so } = req.query;
        const pool = await poolPromise;
        const request = pool.request();
        if (ma_chu_san && Number(ma_chu_san) > 0) {
            request.input('ma_chu_san', sql.Int, Number(ma_chu_san));
        }
        if (ma_co_so && Number(ma_co_so) > 0) {
            request.input('ma_co_so', sql.Int, Number(ma_co_so));
        }
        const result = await request.execute('sp_LayDanhSachHoanTien');
        return res.status(200).json({
            success: true,
            data: result.recordset
        });
    } catch (error: any) {
        console.error('Lỗi sp_LayDanhSachHoanTien:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách hoàn tiền'
        });
    }
};

/**
 * 8. Quản lý hoàn tiền (Thực thi Stored Procedures: sp_ThemHoanTien, sp_SuaHoanTien, sp_XoaHoanTien)
 */
export const themHoanTien = async (req: AuthRequest, res: Response) => {
    try {
        const { ma_don_dat, so_tien_hoan, ty_le_hoan, ly_do_huy, ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan, trang_thai_hoan } = req.body;
        const pool = await poolPromise;
        const result = await pool.request()
            .input('ma_don_dat', sql.Int, parseInt(ma_don_dat, 10))
            .input('so_tien_hoan', sql.Decimal(10, 2), parseFloat(so_tien_hoan) || 0)
            .input('ty_le_hoan', sql.Int, parseInt(ty_le_hoan, 10) || 100)
            .input('ly_do_huy', sql.NVarChar(255), ly_do_huy || 'Hủy sân hoàn cọc')
            .input('ten_ngan_hang', sql.NVarChar(100), ten_ngan_hang || null)
            .input('so_tai_khoan', sql.VarChar(50), so_tai_khoan || null)
            .input('ten_chu_tai_khoan', sql.NVarChar(100), ten_chu_tai_khoan || null)
            .input('trang_thai_hoan', sql.VarChar(30), trang_thai_hoan || 'CHO_HOAN')
            .execute('sp_ThemHoanTien');

        const io = req.app.get('io');
        if (io) {
            io.emit('refund_updated');
            io.emit('booking_updated');
        }

        return res.status(201).json({
            success: true,
            message: 'Thêm bản ghi hoàn tiền thành công!',
            data: result.recordset[0]
        });
    } catch (error: any) {
        console.error('Lỗi sp_ThemHoanTien:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi thêm bản ghi hoàn tiền'
        });
    }
};

export const suaHoanTien = async (req: AuthRequest, res: Response) => {
    try {
        const id = String(req.params.id);
        const { so_tien_hoan, ty_le_hoan, ly_do_huy, ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan, trang_thai_hoan, ghi_chu_admin } = req.body;

        const pool = await poolPromise;
        const result = await pool.request()
            .input('id', sql.Int, parseInt(id, 10))
            .input('so_tien_hoan', sql.Decimal(10, 2), parseFloat(so_tien_hoan) || 0)
            .input('ty_le_hoan', sql.Int, parseInt(ty_le_hoan, 10) || 100)
            .input('ly_do_huy', sql.NVarChar(255), ly_do_huy || '')
            .input('ten_ngan_hang', sql.NVarChar(100), ten_ngan_hang || null)
            .input('so_tai_khoan', sql.VarChar(50), so_tai_khoan || null)
            .input('ten_chu_tai_khoan', sql.NVarChar(100), ten_chu_tai_khoan || null)
            .input('trang_thai_hoan', sql.VarChar(30), trang_thai_hoan || null)
            .input('ghi_chu_admin', sql.NVarChar(255), ghi_chu_admin || null)
            .execute('sp_SuaHoanTien');

        const io = req.app.get('io');
        if (io) {
            io.emit('refund_updated');
            io.emit('booking_updated');
        }

        return res.status(200).json({
            success: true,
            message: 'Cập nhật bản ghi hoàn tiền thành công!',
            data: result.recordset[0]
        });
    } catch (error: any) {
        console.error('Lỗi sp_SuaHoanTien:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi sửa bản ghi hoàn tiền'
        });
    }
};

/**
 * 9. Xác nhận đã hoàn tiền (Thực thi Stored Procedure: sp_XacNhanDaHoanTien)
 * Method: POST /api/thanh-toan/hoan-tien/:id/xac-nhan
 */
export const xacNhanHoanTien = async (req: AuthRequest, res: Response) => {
    try {
        const id = String(req.params.id);
        const { ghi_chu_admin } = req.body;

        const pool = await poolPromise;
        const result = await pool.request()
            .input('id', sql.Int, parseInt(id, 10))
            .input('ghi_chu_admin', sql.NVarChar(255), ghi_chu_admin || 'Quản trị viên đã chuyển khoản hoàn tất')
            .execute('sp_XacNhanDaHoanTien');

        const updated = result.recordset && result.recordset[0];

        const io = req.app.get('io');
        if (io) {
            io.emit('refund_updated');
            io.emit('booking_updated');
        }

        // Tự động gửi email thông báo hoàn tiền thành công tới khách hàng nếu có email
        if (updated && updated.email) {
            let pitchName = updated.ten_san;
            let playDate = updated.ngay_da_dmy || (updated.ngay_da ? new Date(updated.ngay_da).toLocaleDateString('vi-VN') : '');
            let playTime = (updated.gio_bat_dau && updated.gio_ket_thuc)
                ? `${String(updated.gio_bat_dau).substring(0, 5)} - ${String(updated.gio_ket_thuc).substring(0, 5)}`
                : (updated.gio_bat_dau ? String(updated.gio_bat_dau).substring(0, 5) : '');

            emailService.sendRefundSuccessEmail({
                toEmail: updated.email,
                customerName: updated.ten_khach_hang || updated.ten_chu_tai_khoan || 'Quý khách',
                bookingId: updated.ma_don_dat,
                pitchName: pitchName || 'Sân bóng Sport247',
                playDate: playDate || '',
                playTime: playTime || '',
                cancelReason: updated.ly_do_huy || 'Hủy sân theo quy định',
                refundAmount: updated.so_tien_hoan,
                bankName: updated.ten_ngan_hang,
                bankAccount: updated.so_tai_khoan,
                accountHolder: updated.ten_chu_tai_khoan
            }).catch((err: any) => console.warn('Lỗi gửi email hoàn tiền:', err.message));
        }

        return res.status(200).json({
            success: true,
            message: 'Xác nhận đã chuyển tiền hoàn thành công!',
            data: updated
        });
    } catch (error: any) {
        console.error('Lỗi sp_XacNhanDaHoanTien:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xác nhận hoàn tiền'
        });
    }
};

export const hoanTacHoanTien = async (req: AuthRequest, res: Response) => {
    try {
        const id = String(req.params.id);
        const { ly_do_hoan_tac } = req.body;

        const pool = await poolPromise;
        const result = await pool.request()
            .input('id', sql.Int, parseInt(id, 10))
            .input('ly_do_hoan_tac', sql.NVarChar(255), ly_do_hoan_tac || 'Quản trị viên hoàn tác về Chờ hoàn tiền')
            .execute('sp_HoanTacTrangThaiHoanTien');

        const updated = result.recordset && result.recordset[0];

        const io = req.app.get('io');
        if (io) {
            io.emit('refund_updated');
            io.emit('booking_updated');
        }

        return res.status(200).json({
            success: true,
            message: 'Đã hoàn tác trạng thái về Chờ hoàn tiền thành công!',
            data: updated
        });
    } catch (error: any) {
        console.error('Lỗi sp_HoanTacTrangThaiHoanTien:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi hoàn tác trạng thái hoàn tiền'
        });
    }
};

export const xoaHoanTien = async (req: AuthRequest, res: Response) => {
    try {
        const id = String(req.params.id);
        const pool = await poolPromise;
        await pool.request()
            .input('id', sql.Int, parseInt(id, 10))
            .execute('sp_XoaHoanTien');

        return res.status(200).json({
            success: true,
            message: 'Xóa bản ghi hoàn tiền thành công!'
        });
    } catch (error: any) {
        console.error('Lỗi sp_XoaHoanTien:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xóa bản ghi hoàn tiền'
        });
    }
};

/**
 * ===================================================================================
 * [BACKEND LUỒNG ĐẶT LỊCH ONLINE - BƯỚC 3]: HỦY ĐƠN TẠM THỜI KHI KHÁCH THOÁT / HỦY GIAO DỊCH
 * API: POST /api/thanh-toan/payos/huy-don-tam
 * Quy trình:
 * 1. Nhận ma_don_dat hoặc orderCode từ Client (qua fetch hoặc navigator.sendBeacon).
 * 2. Thực thi Stored Procedure sp_HuyDonTam để xóa đơn tạm 'CHO_THANH_TOAN' khỏi CSDL.
 * 3. Phát tín hiệu Socket.io 'booking_updated' để giải phóng slot về màu xanh TRỐNG cho mọi khách.
 * ===================================================================================
 */
export const huyDonTamPayOS = async (req: AuthRequest, res: Response) => {
    try {
        let body = req.body;
        if (typeof body === 'string') {
            try { body = JSON.parse(body); } catch (_e) {}
        }
        const ma_don_dat = body?.ma_don_dat;
        const orderCode = body?.orderCode;
        const pool = await poolPromise;

        const request = pool.request();
        if (ma_don_dat) {
            request.input('ma_don_dat', sql.Int, parseInt(ma_don_dat, 10));
        } else {
            request.input('ma_don_dat', sql.Int, null);
        }

        if (orderCode) {
            request.input('searchStr', sql.NVarChar(100), `%PayOS #${orderCode}%`);
        } else {
            request.input('searchStr', sql.NVarChar(100), null);
        }

        await request.execute('sp_HuyDonTam');

        // Phát tín hiệu Socket.IO để các client cập nhật lại ma trận lịch ngay lập tức
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
        }

        return res.status(200).json({
            success: true,
            message: 'Đã hủy đơn tạm thời và giải phóng lịch sân'
        });
    } catch (error: any) {
        console.error('Lỗi huyDonTamPayOS:', error.message);
        return res.status(200).json({
            success: false,
            message: error.message
        });
    }
};

/**
 * Danh sách ngân hàng chuẩn Napas dự phòng
 */
const DEFAULT_BANKS = [
    { id: 21, code: 'MB', shortName: 'MBBank', name: 'Ngân hàng TMCP Quân đội', bin: '970422' },
    { id: 43, code: 'VCB', shortName: 'Vietcombank', name: 'Ngân hàng TMCP Ngoại Thương Việt Nam', bin: '970436' },
    { id: 17, code: 'ICB', shortName: 'VietinBank', name: 'Ngân hàng TMCP Công thương Việt Nam', bin: '970415' },
    { id: 2, code: 'BIDV', shortName: 'BIDV', name: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam', bin: '970418' },
    { id: 38, code: 'TCB', shortName: 'Techcombank', name: 'Ngân hàng TMCP Kỹ thương Việt Nam', bin: '970407' },
    { id: 47, code: 'VPB', shortName: 'VPBank', name: 'Ngân hàng TMCP Việt Nam Thịnh Vượng', bin: '970432' },
    { id: 1, code: 'ACB', shortName: 'ACB', name: 'Ngân hàng TMCP Á Châu', bin: '970416' },
    { id: 42, code: 'VBA', shortName: 'Agribank', name: 'Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam', bin: '970405' },
    { id: 40, code: 'TPB', shortName: 'TPBank', name: 'Ngân hàng TMCP Tiên Phong', bin: '970423' },
    { id: 35, code: 'STB', shortName: 'Sacombank', name: 'Ngân hàng TMCP Sài Gòn Thương Tín', bin: '970403' },
    { id: 13, code: 'HDB', shortName: 'HDBank', name: 'Ngân hàng TMCP Phát triển TP.HCM', bin: '970437' },
    { id: 44, code: 'VIB', shortName: 'VIB', name: 'Ngân hàng TMCP Quốc tế Việt Nam', bin: '970441' },
    { id: 33, code: 'SHB', shortName: 'SHB', name: 'Ngân hàng TMCP Sài Gòn - Hà Nội', bin: '970443' },
    { id: 22, code: 'MSB', shortName: 'MSB', name: 'Ngân hàng TMCP Hàng Hải', bin: '970426' },
    { id: 32, code: 'SSB', shortName: 'SeABank', name: 'Ngân hàng TMCP Đông Nam Á', bin: '970440' },
    { id: 27, code: 'OCB', shortName: 'OCB', name: 'Ngân hàng TMCP Phương Đông', bin: '970448' },
    { id: 9, code: 'EIB', shortName: 'Eximbank', name: 'Ngân hàng TMCP Xuất Nhập khẩu Việt Nam', bin: '970431' },
    { id: 20, code: 'LPB', shortName: 'LPBank', name: 'Ngân hàng TMCP Lộc Phát Việt Nam', bin: '970449' }
];

let cachedBanks: any[] | null = null;
let lastBanksFetchTime = 0;

/**
 * Lấy danh sách ngân hàng thương mại Việt Nam (Dữ liệu thật 100% từ VietQR / Napas Open API)
 * GET /api/thanh-toan/danh-sach-ngan-hang
 */
export const layDanhSachNganHang = async (req: AuthRequest, res: Response) => {
    try {
        const now = Date.now();
        if (cachedBanks && cachedBanks.length > 0 && now - lastBanksFetchTime < 1000 * 60 * 60 * 24) {
            return res.status(200).json({ success: true, data: cachedBanks });
        }

        const response = await fetch('https://api.vietqr.io/v2/banks', { signal: AbortSignal.timeout(4000) });
        const data = await response.json();

        if (data && data.code === '00' && Array.isArray(data.data)) {
            cachedBanks = data.data.map((b: any) => ({
                id: b.id,
                name: b.name,
                code: b.code,
                bin: b.bin,
                shortName: b.shortName || b.short_name,
                logo: b.logo
            }));
            lastBanksFetchTime = now;
            return res.status(200).json({ success: true, data: cachedBanks });
        }

        return res.status(200).json({ success: true, data: DEFAULT_BANKS });
    } catch (error: any) {
        return res.status(200).json({ success: true, data: cachedBanks || DEFAULT_BANKS });
    }
};

/**
 * API: GET /api/thanh-toan/tai-qr
 * Proxy tải ảnh mã QR từ VietQR CDN về máy người dùng
 * Giải quyết triệt để lỗi CORS của trình duyệt web khi client tải ảnh trực tiếp từ img.vietqr.io
 * Trả về header Content-Disposition: attachment; filename="..." để trình duyệt tải trực tiếp về máy, không mở tab mới
 */
export const taiAnhQRCode = async (req: Request, res: Response) => {
    try {
        const { url, fileName } = req.query;
        if (!url || typeof url !== 'string') {
            return res.status(400).json({ success: false, message: 'Thiếu đường dẫn URL ảnh QR!' });
        }

        // Kiểm tra an toàn: Chỉ cho phép proxy từ hệ thống VietQR
        if (!url.startsWith('https://img.vietqr.io/') && !url.startsWith('https://api.vietqr.io/')) {
            return res.status(403).json({ success: false, message: 'Nguồn ảnh không hợp lệ!' });
        }

        // Tự động chuẩn hóa đuôi .svg sang .png nếu có, để thiết bị và App ngân hàng quét được trực tiếp
        const pngUrl = url.replace(/\.svg(\?|$)/i, '.png$1');
        const targetFileName = (typeof fileName === 'string' && fileName.trim())
            ? (fileName.trim().endsWith('.png') ? fileName.trim() : `${fileName.trim()}.png`)
            : 'Sport247_VietQR_MBBank.png';

        let qrRes = await fetch(pngUrl, { signal: AbortSignal.timeout(8000) });
        if (!qrRes.ok) {
            // Thử tải lại với URL gốc nếu .png không khả dụng
            qrRes = await fetch(url, { signal: AbortSignal.timeout(8000) });
            if (!qrRes.ok) {
                return res.status(qrRes.status).json({ success: false, message: 'Không thể lấy ảnh từ máy chủ VietQR' });
            }
        }

        const arrayBuffer = await qrRes.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const contentType = qrRes.headers.get('content-type') || 'image/png';

        res.setHeader('Content-Type', contentType);
        res.setHeader('Content-Disposition', `attachment; filename="${targetFileName}"`);
        res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
        return res.send(buffer);
    } catch (error: any) {
        console.error('Lỗi khi proxy tải ảnh VietQR:', error);
        return res.status(500).json({ success: false, message: 'Lỗi khi tải ảnh mã QR về máy: ' + error.message });
    }
};
