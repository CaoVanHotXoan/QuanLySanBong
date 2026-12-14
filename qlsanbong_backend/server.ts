/**
 * =====================================================================
 * MÁY CHỦ CHÍNH (EXPRESS + SOCKET.IO REALTIME) - QUẢN LÝ SÂN BÓNG BACKEND
 * =====================================================================
 */

import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import compression from 'compression';
import path from 'path';
import fs from 'fs';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';

dotenv.config();

// Khởi chạy kết nối CSDL
import './src/config/db';

// Import các routes
import authRoutes from './src/routes/authRoutes';
import datSanRoutes from './src/routes/datSanRoutes';
import dichVuRoutes from './src/routes/dichVuRoutes';
import thanhToanRoutes from './src/routes/thanhToanRoutes';
import baoCaoRoutes from './src/routes/baoCaoRoutes';
import uploadRoutes from './src/routes/uploadRoutes';
import contentRoutes from './src/routes/contentRoutes';
import reviewRoutes from './src/routes/reviewRoutes';
import thongBaoRoutes from './src/routes/thongBaoRoutes';
import khuyenMaiRoutes from './src/routes/khuyenMaiRoutes';
import coSoRoutes from './src/routes/coSoRoutes';
import { startBookingReminderCron } from './src/services/reminderService';
import { startBoundarySyncScheduler } from './src/services/adminBoundarySyncService';
import { setSocketIO } from './src/services/realtimeService';

const app = express();
const PORT = process.env.PORT || 5000;

// Ẩn thông tin framework và thêm các HTTP Security Headers
app.disable('x-powered-by');
app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
    if (process.env.NODE_ENV === 'production') {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
});

// Cấu hình CORS chỉ cho phép các origin hợp lệ (vẫn cho phép server-to-server không có Origin như PayOS webhook)
const allowedOrigins = new Set(
    [
        process.env.FRONTEND_URL,
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'https://sport247.vn',
        'https://www.sport247.vn'
    ]
        .filter(Boolean)
        .map((u) => String(u).replace(/\/+$/, ''))
);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin) return callback(null, true);
            const cleanOrigin = origin.replace(/\/+$/, '');
            if (allowedOrigins.has(cleanOrigin) || cleanOrigin.endsWith('.vercel.app')) {
                return callback(null, true);
            }
            return callback(new Error(`Origin ${origin} không được phép truy cập API`));
        },
        credentials: true
    })
);
app.use(compression()); // Nén toàn bộ dữ liệu phản hồi API (Gzip/Brotli) giúp giảm 60-80% băng thông
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ limit: '5mb', extended: true }));
app.use(express.text({ type: ['text/plain', 'text/*'], limit: '5mb' }));

// Trang chào mừng & Kiểm tra trạng thái máy chủ
app.get('/', (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: '🚀 Hệ thống API Quản lý Sân bóng đá đang hoạt động!',
        version: '1.0.0',
        endpoints: {
            swagger_ui: '/api-docs',
            openapi_spec: '/OpenAPI.yaml',
            auth: '/api/auth',
            dat_san: '/api/dat-san',
            dich_vu: '/api/dich-vu',
            thanh_toan: '/api/thanh-toan',
            bao_cao: '/api/bao-cao',
            upload: '/api/upload',
            reviews: '/api/reviews',
            content: '/api (tin-tuc, about-us, lien-he, banner)'
        }
    });
});

// Đăng ký các Routes chính
app.use('/api/auth', authRoutes);
app.use('/api/dat-san', datSanRoutes);
app.use('/api/dich-vu', dichVuRoutes);
app.use('/api/thanh-toan', thanhToanRoutes);
app.use('/api/bao-cao', baoCaoRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/thong-bao', thongBaoRoutes);
app.use('/api/khuyen-mai', khuyenMaiRoutes);
app.use('/api/co-so', coSoRoutes);
app.use('/api', contentRoutes);

// Cung cấp giao diện Swagger UI trực quan tương tác (/api-docs)
try {
    const candidates = [
        path.join(__dirname, 'OpenAPI.yaml'),
        path.join(__dirname, '..', 'OpenAPI.yaml'),
        path.join(process.cwd(), 'OpenAPI.yaml')
    ];
    const yamlPath = candidates.find(p => fs.existsSync(p));
    if (yamlPath) {
        const swaggerDocument = YAML.load(yamlPath);
        app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
        console.log('📖 [Swagger UI] Đã kích hoạt giao diện tài liệu API tại http://localhost:' + PORT + '/api-docs');
    }
} catch (err: any) {
    console.error('⚠️ [Swagger UI] Lỗi cấu hình Swagger UI:', err.message);
}

// Cung cấp tài liệu OpenAPI Specification dạng file thô (YAML)
app.get(['/OpenAPI.yaml', '/openapi.yaml'], (req: Request, res: Response) => {
    const candidates = [
        path.join(__dirname, 'OpenAPI.yaml'),
        path.join(__dirname, '..', 'OpenAPI.yaml'),
        path.join(process.cwd(), 'OpenAPI.yaml')
    ];
    const yamlPath = candidates.find(p => fs.existsSync(p));
    if (yamlPath) {
        res.setHeader('Content-Type', 'text/yaml; charset=utf-8');
        return res.sendFile(path.resolve(yamlPath));
    }
    return res.status(404).send('OpenAPI.yaml not found');
});

// Middleware xử lý 404 - Không tìm thấy Endpoint
app.use((req: Request, res: Response, next: NextFunction) => {
    res.status(404).json({
        success: false,
        message: `Endpoint ${req.originalUrl} không tồn tại trên hệ thống!`
    });
});

// Middleware xử lý lỗi toàn cục (Global Error Handler)
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    console.error('🔥 [Lỗi Hệ Thống]:', err.stack || err.message);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Đã có lỗi xảy ra từ máy chủ nội bộ!'
    });
});

// =====================================================================
// KHỞI TẠO HTTP SERVER & SOCKET.IO CHO TÍNH NĂNG GIỮ CHỖ REAL-TIME
// =====================================================================
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});
setSocketIO(io);

// Gán socket.io vào app để các controller (PayOS webhook, đặt sân, thanh toán) có thể emit realtime
app.set('io', io);

/**
 * =====================================================================
 * [LUỒNG ĐẶT LỊCH ONLINE - KHÓA SLOT REAL-TIME CHỐNG XUNG ĐỘT TRÙNG GIỜ]
 * SOCKET.IO: HỆ THỐNG GIỮ CHỖ THỜI GIAN THỰC (REAL-TIME COURT LOCKING)
 * In-memory Map lưu danh sách các ô slot đang bị giữ chỗ tạm thời trên RAM
 * Key: slotId (Ví dụ: "2026-10-16_1_17:30")
 * Value: { socketId: string, timestamp: number }
 * - Khách click chọn sân -> emit('lock_slots') -> Server broadcast 'slots_updated'
 *   -> Khách khác nhìn thấy ô slot chuyển sang màu CAM và bị khóa, không thể click.
 * - Tự động dọn dẹp các socket đã ngắt kết nối hoặc các slot giữ quá 10 phút.
 * =====================================================================
 */
interface LockRecord {
    socketId: string;
    timestamp: number;
}
const lockedSlots = new Map<string, LockRecord>();

const cleanDeadAndExpiredLocks = (ioInstance: Server) => {
    const now = Date.now();
    let hasChanges = false;
    for (const [slotId, record] of lockedSlots.entries()) {
        const isSocketAlive = ioInstance.sockets?.sockets?.has(record.socketId);
        const isExpired = now - record.timestamp > 10 * 60 * 1000; // 10 phút giữ sân
        if (!isSocketAlive || isExpired) {
            lockedSlots.delete(slotId);
            hasChanges = true;
            console.log(`🧹 [Auto-Release]: Đã tự động nhả slot ${slotId} (socket sống: ${isSocketAlive}, hết hạn: ${isExpired})`);
        }
    }
    if (hasChanges) {
        ioInstance.emit('slots_updated', Array.from(lockedSlots.keys()));
    }
};

// Định kỳ quét dọn slot rác / socket chết mỗi 5 giây
setInterval(() => {
    cleanDeadAndExpiredLocks(io);
}, 5000);

// Endpoint API dự phòng giải phóng toàn bộ ô giữ chỗ
app.post('/api/thanh-toan/force-unlock-all', (req: Request, res: Response) => {
    lockedSlots.clear();
    io.emit('slots_updated', []);
    console.log('🧹 [API force-unlock-all]: Toàn bộ ô giữ chỗ đã được giải phóng');
    res.json({ success: true, message: 'Đã giải phóng toàn bộ ô giữ chỗ' });
});

io.on('connection', (socket) => {
    console.log(`⚡ [Socket Connected]: ${socket.id}`);

    // Dọn dẹp socket chết trước khi gửi danh sách
    cleanDeadAndExpiredLocks(io);

    // Gửi danh sách toàn bộ các ô đang bị khóa cho Client vừa kết nối
    socket.emit('slots_updated', Array.from(lockedSlots.keys()));

    // 1. SỰ KIỆN KHÓA NHIỀU Ô CÙNG LÚC (lock_slots)
    socket.on('lock_slots', (slotIds: string[]) => {
        if (!Array.isArray(slotIds)) return;

        cleanDeadAndExpiredLocks(io);

        // Xóa các ô cũ do chính socket này đang giữ trước đó
        for (const [id, record] of lockedSlots.entries()) {
            if (record.socketId === socket.id) {
                lockedSlots.delete(id);
            }
        }

        const now = Date.now();
        if (slotIds.length > 0) {
            slotIds.forEach((slotId) => {
                if (slotId && !lockedSlots.has(slotId)) {
                    lockedSlots.set(slotId, { socketId: socket.id, timestamp: now });
                }
            });
        }

        console.log(`🔒 [Lock Slots Multi]: Socket ${socket.id} cập nhật các ô:`, slotIds);
        io.emit('slots_updated', Array.from(lockedSlots.keys()));
    });

    // 2. SỰ KIỆN KHÓA 1 Ô ĐƠN LẺ (lock_slot)
    socket.on('lock_slot', (slotId: string) => {
        if (!slotId) return;
        cleanDeadAndExpiredLocks(io);
        if (!lockedSlots.has(slotId)) {
            lockedSlots.set(slotId, { socketId: socket.id, timestamp: Date.now() });
            console.log(`🔒 [Lock Slot]: Slot ${slotId} được giữ bởi ${socket.id}`);
            io.emit('slots_updated', Array.from(lockedSlots.keys()));
        }
    });

    // 3. SỰ KIỆN GIẢI PHÓNG TOÀN BỘ Ô CỦA USER NÀY (unlock_all)
    socket.on('unlock_all', () => {
        let hasChanges = false;
        for (const [slotId, record] of lockedSlots.entries()) {
            if (record.socketId === socket.id) {
                lockedSlots.delete(slotId);
                hasChanges = true;
            }
        }
        if (hasChanges) {
            console.log(`🔓 [Unlock All]: Đã nhả toàn bộ ô giữ chỗ của socket ${socket.id}`);
            io.emit('slots_updated', Array.from(lockedSlots.keys()));
        }
    });

    // 3.5 SỰ KIỆN NHẢ NHIỀU Ô CỤ THỂ HOẶC TOÀN BỘ CỦA USER (unlock_slots)
    socket.on('unlock_slots', (slotIds?: string[]) => {
        let hasChanges = false;
        if (Array.isArray(slotIds) && slotIds.length > 0) {
            slotIds.forEach((slotId) => {
                const record = lockedSlots.get(slotId);
                if (record && record.socketId === socket.id) {
                    lockedSlots.delete(slotId);
                    hasChanges = true;
                }
            });
        } else {
            for (const [slotId, record] of lockedSlots.entries()) {
                if (record.socketId === socket.id) {
                    lockedSlots.delete(slotId);
                    hasChanges = true;
                }
            }
        }
        if (hasChanges) {
            console.log(`🔓 [Unlock Slots]: Socket ${socket.id} đã nhả các ô:`, slotIds);
            io.emit('slots_updated', Array.from(lockedSlots.keys()));
        }
    });

    // 4. SỰ KIỆN NHẢ 1 Ô CỤ THỂ (unlock_slot & force_unlock_slot)
    socket.on('unlock_slot', (slotId: string) => {
        if (!slotId) return;
        if (lockedSlots.has(slotId)) {
            lockedSlots.delete(slotId);
            console.log(`🔓 [Unlock]: Slot ${slotId} đã được nhả`);
            io.emit('slots_updated', Array.from(lockedSlots.keys()));
        }
    });

    socket.on('force_unlock_slot', (slotId: string) => {
        if (!slotId) return;
        if (lockedSlots.has(slotId)) {
            lockedSlots.delete(slotId);
            console.log(`🔓 [Force Unlock]: Slot ${slotId} đã được Admin/POS mở khóa`);
            io.emit('slots_updated', Array.from(lockedSlots.keys()));
        }
    });

    socket.on('force_unlock_all', () => {
        lockedSlots.clear();
        console.log(`🔓 [Force Unlock All]: Đã xóa toàn bộ khóa giữ chỗ trên hệ thống`);
        io.emit('slots_updated', []);
    });

    // 5. SỰ KIỆN ĐỒNG BỘ ĐƠN ĐẶT SÂN REAL-TIME (Relay giữa POS Management System và Trang Chủ)
    socket.on('booking_updated', (data: any) => {
        console.log(`📢 [Socket Relay]: Nhận booking_updated từ ${socket.id}, broadcast tới toàn bộ client.`);
        io.emit('booking_updated', data);
    });

    socket.on('payment_success', (data: any) => {
        console.log(`💰 [Socket Relay]: Nhận payment_success từ ${socket.id}, broadcast tới toàn bộ client.`);
        io.emit('payment_success', data);
    });

    // 5. SỰ KIỆN NGẮT KẾT NỐI (disconnect)
    socket.on('disconnect', () => {
        console.log(`❌ [Socket Disconnected]: ${socket.id}`);
        let hasChanges = false;

        for (const [slotId, record] of lockedSlots.entries()) {
            if (record.socketId === socket.id) {
                lockedSlots.delete(slotId);
                hasChanges = true;
                console.log(`🧹 [Auto-Release]: Đã nhả slot ${slotId} do ${socket.id} ngắt kết nối.`);
            }
        }

        if (hasChanges) {
            io.emit('slots_updated', Array.from(lockedSlots.keys()));
        }
    });
});

// Khởi chạy máy chủ HTTP + Socket.io
server.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🚀 Máy chủ Backend + Socket.io đang lắng nghe tại: http://localhost:${PORT}`);
    console.log(`📌 Môi trường: ${process.env.NODE_ENV || 'development'}`);
    console.log(`====================================================`);

    // Khởi động Background Cron tự động gửi email và thông báo nhắc lịch đá bóng trước 1 tiếng
    startBookingReminderCron(io);
    // Khởi động tác vụ nền tự động đồng bộ định kỳ địa giới 34 tỉnh & phường/xã từ API mở
    startBoundarySyncScheduler();
});
