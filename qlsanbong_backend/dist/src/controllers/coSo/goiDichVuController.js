"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.capNhatTuDongGiaHan = exports.kiemTraQRThanhToanGoi = exports.kiemTraThanhToanDangKyGoi = exports.taoQRDangKyGoi = exports.taoQRThanhToanGoi = exports.giaHanGoiBangVi = exports.kiemTraQuyenPOS = exports.capNhatGoiDichVuCoSo = exports.layDanhSachCoSoGoiDichVu = void 0;
const db_1 = require("../../config/db");
const helpers_1 = require("./helpers");
/**
 * 20. Lấy danh sách Cơ sở Đối tác kèm Gói phần mềm & Lịch sử cấp gói (Admin)
 * GET /api/co-so/admin/goi-dich-vu
 */
const layDanhSachCoSoGoiDichVu = async (req, res) => {
    try {
        const { tu_khoa } = req.query;
        const pool = await db_1.poolPromise;
        await (0, helpers_1.xuLyHetHanGoiHelper)(pool, null);
        const reqDb = pool.request();
        if (tu_khoa && String(tu_khoa).trim() !== '') {
            reqDb.input('tu_khoa', db_1.sql.NVarChar(100), String(tu_khoa).trim());
        }
        const result = await reqDb.execute('dbo.sp_LayDanhSachCoSoGoiDichVu');
        const recordsets = result.recordsets || [];
        return res.status(200).json({
            success: true,
            data: {
                facilities: recordsets[0] || [],
                history: recordsets[1] || []
            }
        });
    }
    catch (error) {
        console.error('Lỗi layDanhSachCoSoGoiDichVu:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.layDanhSachCoSoGoiDichVu = layDanhSachCoSoGoiDichVu;
/**
 * 21. Cấp / Đổi / Gia hạn Gói phần mềm cho 1 Cơ sở (Admin)
 * PUT /api/co-so/:id/goi-dich-vu
 */
const capNhatGoiDichVuCoSo = async (req, res) => {
    try {
        const coSoId = parseInt(String(req.params.id), 10);
        const { ma_goi_dich_vu, so_thang, gia_thuc_thu, ghi_chu } = req.body;
        if (isNaN(coSoId) || !ma_goi_dich_vu) {
            return res.status(400).json({ success: false, message: 'Vui lòng chọn cơ sở và gói dịch vụ hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const reqDb = pool.request()
            .input('ma_co_so', db_1.sql.Int, coSoId)
            .input('ma_goi_dich_vu', db_1.sql.Int, Number(ma_goi_dich_vu))
            .input('so_thang', db_1.sql.Int, so_thang !== undefined && so_thang !== null ? Number(so_thang) : 1);
        if (gia_thuc_thu !== undefined && gia_thuc_thu !== null && gia_thuc_thu !== '') {
            reqDb.input('gia_thuc_thu', db_1.sql.Decimal(12, 0), Number(gia_thuc_thu));
        }
        if (ghi_chu && String(ghi_chu).trim() !== '') {
            reqDb.input('ghi_chu', db_1.sql.NVarChar(300), String(ghi_chu).trim());
        }
        const result = await reqDb.execute('dbo.sp_CapNhatGoiDichVuCoSo');
        return res.status(200).json({
            success: true,
            message: 'Đã cập nhật gói dịch vụ cho cơ sở thành công!',
            data: result.recordset?.[0] || null
        });
    }
    catch (error) {
        console.error('Lỗi capNhatGoiDichVuCoSo:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.capNhatGoiDichVuCoSo = capNhatGoiDichVuCoSo;
/**
 * 22. Kiểm tra quyền truy cập Màn hình quầy POS theo gói dịch vụ của Cơ sở
 * GET /api/co-so/kiem-tra-pos
 */
const kiemTraQuyenPOS = async (req, res) => {
    try {
        const maNguoiDung = req.query.ma_nguoi_dung ? Number(req.query.ma_nguoi_dung) : (req.user?.id ? Number(req.user.id) : null);
        const maCoSo = req.query.ma_co_so && req.query.ma_co_so !== 'ALL' ? Number(req.query.ma_co_so) : null;
        const pool = await db_1.poolPromise;
        await (0, helpers_1.xuLyHetHanGoiHelper)(pool, maCoSo && !isNaN(maCoSo) ? maCoSo : null);
        const reqDb = pool.request()
            .input('ma_nguoi_dung', db_1.sql.Int, maNguoiDung && !isNaN(maNguoiDung) ? maNguoiDung : null)
            .input('ma_co_so', db_1.sql.Int, maCoSo && !isNaN(maCoSo) ? maCoSo : null);
        const result = await reqDb.execute('dbo.sp_KiemTraQuyenPOS');
        const row = result.recordset?.[0] || { duoc_truy_cap: false, duoc_dung_voucher: false, ten_goi: null, ly_do: 'Không có quyền truy cập POS.' };
        return res.status(200).json({
            success: true,
            data: {
                duoc_truy_cap: Boolean(row.duoc_truy_cap),
                duoc_dung_voucher: row.duoc_dung_voucher === undefined ? Boolean(row.duoc_truy_cap) : Boolean(row.duoc_dung_voucher),
                ten_goi: row.ten_goi || null,
                ly_do: row.ly_do || ''
            }
        });
    }
    catch (error) {
        console.error('Lỗi kiemTraQuyenPOS:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.kiemTraQuyenPOS = kiemTraQuyenPOS;
/**
 * 25. Cách 3: Gia hạn / Nâng cấp gói bằng Số dư Ví Thu Hộ của Chủ Sân
 * POST /api/co-so/:id/goi-dich-vu/gia-han-vi
 */
const giaHanGoiBangVi = async (req, res) => {
    try {
        const coSoId = parseInt(String(req.params.id), 10);
        const { ma_goi_dich_vu, so_thang } = req.body || {};
        if (isNaN(coSoId)) {
            return res.status(400).json({ success: false, message: 'ID cơ sở không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        await (0, helpers_1.xuLyHetHanGoiHelper)(pool, coSoId);
        const reqDb = pool.request()
            .input('ma_co_so', db_1.sql.Int, coSoId)
            .input('so_thang', db_1.sql.Int, so_thang !== undefined && so_thang !== null ? Math.max(1, Number(so_thang)) : 1);
        if (ma_goi_dich_vu !== undefined && ma_goi_dich_vu !== null && ma_goi_dich_vu !== '') {
            reqDb.input('ma_goi_dich_vu', db_1.sql.Int, Number(ma_goi_dich_vu));
        }
        if (req.user?.id) {
            reqDb.input('ma_chu_san', db_1.sql.Int, Number(req.user.id));
        }
        const result = await reqDb.execute('dbo.sp_GiaHanGoiBangViThuHo');
        const row = result.recordset?.[0] || null;
        const io = req.app.get('io');
        if (io)
            io.emit('payout_updated');
        return res.status(200).json({
            success: true,
            message: `Thanh toán ${row?.ten_goi || 'gói phần mềm'} (${row?.so_thang || 1} tháng) bằng Số dư Thu Hộ thành công!`,
            data: row
        });
    }
    catch (error) {
        console.error('Lỗi giaHanGoiBangVi:', error.message);
        const insufficient = String(error.message || '').includes('không đủ');
        return res.status(400).json({
            success: false,
            insufficientBalance: insufficient,
            message: error.message || 'Không thể thanh toán gói bằng số dư thu hộ.'
        });
    }
};
exports.giaHanGoiBangVi = giaHanGoiBangVi;
/**
 * 26. Cách 1: Tạo mã QR PayOS để Chủ sân thanh toán / gia hạn / nâng cấp gói
 * POST /api/co-so/:id/goi-dich-vu/tao-qr
 */
const taoQRThanhToanGoi = async (req, res) => {
    try {
        const coSoId = parseInt(String(req.params.id), 10);
        const { ma_goi_dich_vu, so_thang, returnUrl: clientReturnUrl, cancelUrl: clientCancelUrl } = req.body || {};
        if (isNaN(coSoId) || !ma_goi_dich_vu) {
            return res.status(400).json({ success: false, message: 'Vui lòng chọn cơ sở và gói dịch vụ hợp lệ.' });
        }
        const months = so_thang !== undefined && so_thang !== null ? Math.max(1, Number(so_thang)) : 1;
        const orderCode = Number(`${Date.now().toString().slice(-7)}${Math.floor(1000 + Math.random() * 9000)}`);
        const pool = await db_1.poolPromise;
        const reqDb = pool.request()
            .input('order_code', db_1.sql.BigInt, orderCode)
            .input('ma_co_so', db_1.sql.Int, coSoId)
            .input('ma_goi_dich_vu', db_1.sql.Int, Number(ma_goi_dich_vu))
            .input('so_thang', db_1.sql.Int, months);
        if (req.user?.id) {
            reqDb.input('ma_chu_san', db_1.sql.Int, Number(req.user.id));
        }
        const dbRes = await reqDb.execute('dbo.sp_TaoDonThanhToanGoiPayOS');
        const orderRow = dbRes.recordset?.[0];
        if (!orderRow) {
            return res.status(400).json({ success: false, message: 'Không thể khởi tạo đơn thanh toán gói.' });
        }
        const amount = Math.round(Number(orderRow.so_tien || 0));
        const origin = req.headers.origin || process.env.FRONTEND_URL || 'http://localhost:3000';
        const returnUrl = clientReturnUrl || `${origin}/chusan-dashboard?pkg_paid=${orderCode}`;
        const cancelUrl = clientCancelUrl || `${origin}/chusan-dashboard?pkg_cancel=${orderCode}`;
        const description = `GOI CS${coSoId} G${ma_goi_dich_vu} ${months}T`.slice(0, 25);
        const demoEnabled = await (0, helpers_1.isDemoTransferEnabled)(pool);
        const paymentResult = demoEnabled
            ? {
                amount,
                description,
                accountNumber: 'VQRQAMKSW8778',
                accountName: 'CAO VAN HOT XOAN',
                bin: '970422',
                checkoutUrl: null,
                qrCode: null,
                paymentLinkId: null,
                id: null,
                status: 'PENDING'
            }
            : await (0, helpers_1.createPayOSPkgLink)({
                orderCode,
                amount,
                description,
                cancelUrl,
                returnUrl,
                items: [
                    {
                        name: `${orderRow.ten_goi || 'Goi phan mem'} (${months} thang)`.slice(0, 50),
                        quantity: 1,
                        price: amount
                    }
                ]
            });
        return res.status(200).json({
            success: true,
            message: 'Tạo mã QR PayOS thanh toán gói thành công!',
            data: {
                orderCode,
                ma_co_so: coSoId,
                ten_co_so: orderRow.ten_co_so,
                ma_goi_dich_vu: Number(ma_goi_dich_vu),
                ten_goi: orderRow.ten_goi,
                so_thang: months,
                amount: paymentResult?.amount || amount,
                description: paymentResult?.description || description,
                accountNumber: paymentResult?.accountNumber || 'VQRQAMKSW8778',
                accountName: paymentResult?.accountName || 'CAO VAN HOT XOAN',
                bin: paymentResult?.bin || '970422',
                bankName: 'MB Bank (Sport247)',
                checkoutUrl: paymentResult?.checkoutUrl || null,
                qrCode: paymentResult?.qrCode || null,
                paymentLinkId: paymentResult?.paymentLinkId || paymentResult?.id || null,
                status: paymentResult?.status || 'PENDING',
                isDemo: demoEnabled
            }
        });
    }
    catch (error) {
        console.error('Lỗi taoQRThanhToanGoi:', error.message);
        return res.status(400).json({ success: false, message: error.message || 'Không thể tạo mã QR thanh toán gói.' });
    }
};
exports.taoQRThanhToanGoi = taoQRThanhToanGoi;
const taoQRDangKyGoi = async (req, res) => {
    try {
        const userId = Number(req.user?.id);
        const { ma_co_so, ma_yeu_cau_chu_san, ma_goi_dich_vu, so_thang, ho_ten, so_dien_thoai, ghi_chu_xac_minh } = req.body || {};
        const facilityId = Number(ma_co_so);
        const packageId = Number(ma_goi_dich_vu);
        const claimId = ma_yeu_cau_chu_san === undefined || ma_yeu_cau_chu_san === null || ma_yeu_cau_chu_san === ''
            ? null
            : Number(ma_yeu_cau_chu_san);
        const months = Number(so_thang || 1);
        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập trước khi mua gói.' });
        }
        if (!Number.isInteger(facilityId) || facilityId <= 0
            || !Number.isInteger(packageId) || packageId <= 0
            || !Number.isInteger(months) || months < 1 || months > 12
            || (claimId !== null && (!Number.isInteger(claimId) || claimId <= 0))) {
            return res.status(400).json({ success: false, message: 'Cơ sở, gói dịch vụ hoặc thời hạn đăng ký không hợp lệ.' });
        }
        if (typeof ho_ten !== 'string' || !ho_ten.trim()
            || typeof so_dien_thoai !== 'string' || !so_dien_thoai.trim()) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập họ tên và số điện thoại liên hệ.' });
        }
        const orderCode = Number(`${Date.now().toString().slice(-7)}${Math.floor(1000 + Math.random() * 9000)}`);
        const pool = await db_1.poolPromise;
        const createOrder = async (requestedOrderCode) => pool.request()
            .input('order_code', db_1.sql.BigInt, requestedOrderCode)
            .input('ma_nguoi_dung', db_1.sql.Int, userId)
            .input('ma_co_so', db_1.sql.Int, facilityId)
            .input('ma_yeu_cau_chu_san', db_1.sql.Int, claimId)
            .input('ma_goi_dich_vu', db_1.sql.Int, packageId)
            .input('so_thang', db_1.sql.Int, months)
            .input('ho_ten', db_1.sql.NVarChar(100), ho_ten.trim())
            .input('so_dien_thoai', db_1.sql.VarChar(20), so_dien_thoai.trim())
            .input('ghi_chu_xac_minh', db_1.sql.NVarChar(500), ghi_chu_xac_minh ? String(ghi_chu_xac_minh).trim() : null)
            .execute('dbo.sp_TaoDonDangKyGoiPayOS');
        let order = (await createOrder(orderCode)).recordset?.[0];
        if (!order) {
            return res.status(500).json({ success: false, message: 'Không thể khởi tạo đơn đăng ký trong cơ sở dữ liệu.' });
        }
        const io = req.app.get('io');
        if (io)
            io.emit('owner_claim_updated');
        const demoEnabled = await (0, helpers_1.isDemoTransferEnabled)(pool);
        let actualOrderCode = Number(order.order_code || orderCode);
        const amount = Math.round(Number(order.so_tien));
        const origin = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, '');
        const description = `DANG KY CS${facilityId} G${order.ma_goi_dich_vu} ${order.so_thang}T`.slice(0, 25);
        let paymentResult = null;
        let alreadyPaid = false;
        if (demoEnabled) {
            paymentResult = {
                checkoutUrl: null,
                qrCode: null,
                bin: '970422',
                accountNumber: 'VQRQAMKSW8778',
                accountName: 'CAO VAN HOT XOAN',
                paymentLinkId: null,
                status: 'PENDING'
            };
        }
        else {
            paymentResult = actualOrderCode === orderCode ? null : await (0, helpers_1.getPayOSPkgLink)(actualOrderCode);
            const externalStatus = String(paymentResult?.status || '').toUpperCase();
            if (['CANCELLED', 'CANCELED', 'EXPIRED'].includes(externalStatus)) {
                await pool.request()
                    .input('order_code', db_1.sql.BigInt, actualOrderCode)
                    .input('ma_nguoi_dung', db_1.sql.Int, userId)
                    .execute('dbo.sp_HuyDonDangKyGoiPayOS');
                order = (await createOrder(orderCode)).recordset?.[0];
                actualOrderCode = Number(order?.order_code || orderCode);
                paymentResult = null;
            }
            alreadyPaid = String(paymentResult?.status || '').toUpperCase() === 'PAID';
            if (alreadyPaid) {
                await pool.request()
                    .input('order_code', db_1.sql.BigInt, actualOrderCode)
                    .input('ma_nguoi_dung', db_1.sql.Int, userId)
                    .input('so_tien', db_1.sql.Decimal(12, 0), Number(paymentResult.amountPaid ?? paymentResult.amount))
                    .execute('dbo.sp_XacNhanDonDangKyGoiPayOS');
            }
            paymentResult = paymentResult || await (0, helpers_1.createPayOSPkgLink)({
                orderCode: actualOrderCode,
                amount,
                description,
                cancelUrl: `${origin}/phan-mem?pkg_cancel=${actualOrderCode}`,
                returnUrl: `${origin}/phan-mem?pkg_paid=${actualOrderCode}`,
                items: [{
                        name: `${String(order.ten_goi || 'Goi phan mem')} (${order.so_thang} thang)`.slice(0, 50),
                        quantity: 1,
                        price: amount
                    }]
            });
            if (!paymentResult?.checkoutUrl && !alreadyPaid) {
                return res.status(502).json({ success: false, message: 'PayOS chưa trả về đường dẫn thanh toán. Vui lòng thử lại.' });
            }
        }
        return res.status(201).json({
            success: true,
            message: 'Đã tạo đơn thanh toán PayOS. Sau khi thanh toán, Admin sẽ duyệt và gửi tài khoản qua Gmail.',
            data: {
                orderCode: actualOrderCode,
                ma_yeu_cau_chu_san: Number(order.ma_yeu_cau_chu_san),
                ma_co_so: facilityId,
                ten_co_so: order.ten_co_so,
                ma_goi_dich_vu: packageId,
                ten_goi: order.ten_goi,
                so_thang: months,
                amount,
                description,
                checkoutUrl: paymentResult.checkoutUrl,
                qrCode: paymentResult.qrCode || null,
                bin: paymentResult.bin || null,
                accountNumber: paymentResult.accountNumber || null,
                accountName: paymentResult.accountName || null,
                paymentLinkId: paymentResult.paymentLinkId || paymentResult.id || null,
                status: alreadyPaid ? 'PAID' : paymentResult.status || 'PENDING',
                isDemo: demoEnabled
            }
        });
    }
    catch (error) {
        console.error('Lỗi taoQRDangKyGoi:', error.message);
        return res.status(400).json({ success: false, message: error.message || 'Không thể tạo đơn PayOS đăng ký gói.' });
    }
};
exports.taoQRDangKyGoi = taoQRDangKyGoi;
const kiemTraThanhToanDangKyGoi = async (req, res) => {
    try {
        const userId = Number(req.user?.id);
        const orderCode = Number(req.params.orderCode);
        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập lại để kiểm tra đơn thanh toán.' });
        }
        if (!Number.isSafeInteger(orderCode) || orderCode <= 0) {
            return res.status(400).json({ success: false, message: 'Mã đơn PayOS không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const orderResult = await pool.request()
            .input('order_code', db_1.sql.BigInt, orderCode)
            .input('ma_nguoi_dung', db_1.sql.Int, userId)
            .execute('dbo.sp_LayDonDangKyGoiPayOS');
        const order = orderResult.recordset?.[0];
        if (!order) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy đơn thanh toán của tài khoản này.' });
        }
        if (order.trang_thai === 'DA_THANH_TOAN') {
            return res.status(200).json({
                success: true,
                isPaid: true,
                status: 'PAID',
                message: 'Đã thanh toán. Admin sẽ duyệt và gửi thông tin tài khoản qua Gmail.'
            });
        }
        const demoEnabled = await (0, helpers_1.isDemoTransferEnabled)(pool);
        const manualConfirm = String(req.query.manual || '') === '1';
        const paymentInfo = demoEnabled
            ? { status: manualConfirm ? 'PAID' : 'PENDING', amountPaid: Number(order.so_tien || 0) }
            : await (0, helpers_1.getPayOSPkgLink)(orderCode);
        const isPaid = demoEnabled ? manualConfirm : paymentInfo?.status === 'PAID';
        if (isPaid) {
            const amountPaid = Number(paymentInfo?.amountPaid ?? paymentInfo?.amount ?? order.so_tien ?? 0);
            await pool.request()
                .input('order_code', db_1.sql.BigInt, orderCode)
                .input('ma_nguoi_dung', db_1.sql.Int, userId)
                .input('so_tien', db_1.sql.Decimal(12, 0), amountPaid)
                .execute('dbo.sp_XacNhanDonDangKyGoiPayOS');
            const io = req.app.get('io');
            if (io)
                io.emit('owner_claim_updated');
        }
        else if (!demoEnabled && ['CANCELLED', 'CANCELED', 'EXPIRED'].includes(String(paymentInfo?.status || '').toUpperCase())) {
            await pool.request()
                .input('order_code', db_1.sql.BigInt, orderCode)
                .input('ma_nguoi_dung', db_1.sql.Int, userId)
                .execute('dbo.sp_HuyDonDangKyGoiPayOS');
        }
        return res.status(200).json({
            success: true,
            isPaid,
            status: paymentInfo?.status || order.trang_thai,
            message: isPaid
                ? 'Đã thanh toán. Yêu cầu đang chờ Admin cấp tài khoản qua Gmail.'
                : 'PayOS chưa xác nhận thanh toán. Đơn hàng vẫn đang chờ thanh toán.'
        });
    }
    catch (error) {
        console.error('Lỗi kiemTraThanhToanDangKyGoi:', error.message);
        return res.status(502).json({ success: false, message: error.message || 'Không kiểm tra được trạng thái đơn PayOS.' });
    }
};
exports.kiemTraThanhToanDangKyGoi = kiemTraThanhToanDangKyGoi;
/**
 * 27. Kiểm tra trạng thái đơn QR PayOS mua/gia hạn gói & tự động kích hoạt
 * GET /api/co-so/goi-dich-vu/kiem-tra-qr/:orderCode
 */
const kiemTraQRThanhToanGoi = async (req, res) => {
    try {
        const orderCodeNum = Number(req.params.orderCode);
        if (!orderCodeNum || isNaN(orderCodeNum)) {
            return res.status(400).json({ success: false, message: 'Mã đơn PayOS không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const demoEnabled = await (0, helpers_1.isDemoTransferEnabled)(pool);
        const manualConfirm = String(req.query.manual || '') === '1';
        const paymentInfo = demoEnabled ? { status: manualConfirm ? 'PAID' : 'PENDING' } : await (0, helpers_1.getPayOSPkgLink)(orderCodeNum);
        const isPaid = demoEnabled
            ? manualConfirm
            : Boolean(paymentInfo &&
                (paymentInfo.status === 'PAID' || (paymentInfo.amountPaid && Number(paymentInfo.amountPaid) >= Number(paymentInfo.amount || 0))));
        let activated = null;
        if (isPaid) {
            const confirmRes = await pool.request()
                .input('order_code', db_1.sql.BigInt, orderCodeNum)
                .input('so_tien', db_1.sql.Decimal(12, 0), demoEnabled ? null : Number(paymentInfo?.amountPaid || paymentInfo?.amount || 0))
                .execute('dbo.sp_XacNhanThanhToanGoiPayOS');
            activated = confirmRes.recordset?.[0] || null;
            const io = req.app.get('io');
            if (io && activated?.found)
                io.emit('payout_updated');
        }
        return res.status(200).json({
            success: true,
            isPaid,
            status: paymentInfo?.status || 'PENDING',
            activated,
            message: isPaid
                ? `Thanh toán thành công! Gói ${activated?.ten_goi || ''} đã được kích hoạt.`
                : 'Đang chờ chủ sân quét mã QR thanh toán...'
        });
    }
    catch (error) {
        console.error('Lỗi kiemTraQRThanhToanGoi:', error.message);
        return res.status(400).json({ success: false, message: error.message || 'Lỗi kiểm tra thanh toán gói PayOS.' });
    }
};
exports.kiemTraQRThanhToanGoi = kiemTraQRThanhToanGoi;
/**
 * 28. Bật / Tắt tự động gia hạn gói bằng Ví Thu Hộ khi tới hạn
 * PUT /api/co-so/:id/goi-dich-vu/tu-dong-gia-han
 */
const capNhatTuDongGiaHan = async (req, res) => {
    try {
        const coSoId = parseInt(String(req.params.id), 10);
        const { tu_dong_gia_han } = req.body || {};
        if (isNaN(coSoId) || tu_dong_gia_han === undefined) {
            return res.status(400).json({ success: false, message: 'Dữ liệu cập nhật không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, coSoId)
            .input('tu_dong_gia_han', db_1.sql.Bit, Boolean(tu_dong_gia_han) ? 1 : 0)
            .execute('dbo.sp_CapNhatTuDongGiaHanGoi');
        return res.status(200).json({
            success: true,
            data: result.recordset?.[0] || null,
            message: Boolean(tu_dong_gia_han)
                ? 'Đã bật tự động gia hạn gói bằng Số dư Thu Hộ!'
                : 'Đã tắt tự động gia hạn (gói sẽ bị hủy nếu không gia hạn trước ngày hết hạn).'
        });
    }
    catch (error) {
        console.error('Lỗi capNhatTuDongGiaHan:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.capNhatTuDongGiaHan = capNhatTuDongGiaHan;
