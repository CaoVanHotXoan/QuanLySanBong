"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getBoundarySyncStatus = getBoundarySyncStatus;
exports.updateBoundarySyncConfig = updateBoundarySyncConfig;
exports.syncAdminBoundariesFromOpenApi = syncAdminBoundariesFromOpenApi;
exports.startBoundarySyncScheduler = startBoundarySyncScheduler;
const db_1 = require("../config/db");
const cacheService_1 = __importDefault(require("./cacheService"));
const OPEN_BOUNDARY_SOURCES = [
    {
        name: 'vietnamese-provinces-database (GitHub)',
        url: 'https://raw.githubusercontent.com/thanglequoc/vietnamese-provinces-database/master/json/simplified_json_generated_data_vn_units.json',
    },
    {
        name: 'provinces.open-api.vn/api/v2',
        url: 'https://provinces.open-api.vn/api/v2/?depth=2',
    },
];
function stripProvincePrefix(name) {
    return String(name || '')
        .replace(/^(Thành phố|Tỉnh)\s+/i, '')
        .replace(/Hoà/g, 'Hòa')
        .replace(/Hoá/g, 'Hóa')
        .trim();
}
function normalizeOpenApiPayload(raw) {
    if (!Array.isArray(raw))
        return [];
    return raw
        .map((p) => {
        const rawName = String(p.Name ?? p.name ?? '').trim();
        const rawFull = String(p.FullName ?? p.fullName ?? p.name ?? '').trim();
        const code = String(p.Code ?? p.code ?? '').trim();
        const rawWards = Array.isArray(p.Wards ?? p.wards) ? (p.Wards ?? p.wards) : [];
        const wards = rawWards
            .map((w) => {
            const wName = String(w.Name ?? w.name ?? '').trim();
            const wFull = String(w.FullName ?? w.fullName ?? w.name ?? '').trim();
            const wCode = String(w.Code ?? w.code ?? '').trim();
            return {
                code: wCode || wFull,
                name: wName.replace(/^(Phường|Xã|Thị trấn|Đặc khu)\s+/i, '').trim() || wName,
                fullName: wFull || wName,
            };
        })
            .filter((w) => Boolean(w.name));
        return {
            code: code || rawName,
            name: stripProvincePrefix(rawName),
            fullName: rawFull || rawName,
            wards,
        };
    })
        .filter((p) => Boolean(p.name) && p.wards.length > 0);
}
async function getBoundarySyncStatus() {
    const pool = await db_1.poolPromise;
    const res = await pool.request().execute('dbo.sp_LayTrangThaiDongBoDiaGioi');
    return res.recordset?.[0] || null;
}
async function updateBoundarySyncConfig(tuDong, chuKyNgay) {
    const pool = await db_1.poolPromise;
    const res = await pool.request()
        .input('tu_dong', db_1.sql.Bit, tuDong ? 1 : 0)
        .input('chu_ky_ngay', db_1.sql.Int, Number(chuKyNgay || 7))
        .execute('dbo.sp_CapNhatCauHinhDongBoDiaGioi');
    return res.recordset?.[0] || null;
}
async function syncAdminBoundariesFromOpenApi(loaiDongBo = 'ADMIN_MANUAL') {
    const pool = await db_1.poolPromise;
    let lastError = 'Không thể kết nối tới API mở hành chính Việt Nam.';
    for (const src of OPEN_BOUNDARY_SOURCES) {
        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 15000);
            const resp = await fetch(src.url, { signal: controller.signal });
            clearTimeout(timer);
            if (!resp.ok) {
                lastError = `${src.name} trả về HTTP ${resp.status}`;
                continue;
            }
            const raw = await resp.json();
            const normalized = normalizeOpenApiPayload(raw);
            const totalWards = normalized.reduce((sum, p) => sum + p.wards.length, 0);
            if (normalized.length < 30 || totalWards < 3000) {
                lastError = `${src.name} trả về dữ liệu chưa đủ (${normalized.length} tỉnh, ${totalWards} phường/xã)`;
                continue;
            }
            const res = await pool.request()
                .input('json_data', db_1.sql.NVarChar(db_1.sql.MAX), JSON.stringify(normalized))
                .input('nguon_api', db_1.sql.NVarChar(255), src.name)
                .input('loai_dong_bo', db_1.sql.VarChar(30), loaiDongBo)
                .execute('dbo.sp_DongBoDiaGioiHanhChinh');
            cacheService_1.default.delPrefix('co_so');
            return res.recordset?.[0] || null;
        }
        catch (err) {
            lastError = `${src.name}: ${err?.message || 'Lỗi mạng'}`;
        }
    }
    // Ghi nhận lịch sử lỗi mà không làm ảnh hưởng dữ liệu cũ
    try {
        await pool.request()
            .input('nguon_api', db_1.sql.NVarChar(255), OPEN_BOUNDARY_SOURCES.map((s) => s.name).join(' / '))
            .input('loai_dong_bo', db_1.sql.VarChar(30), loaiDongBo)
            .input('ghi_chu', db_1.sql.NVarChar(500), lastError)
            .execute('dbo.sp_GhiLichSuLoiDongBoDiaGioi');
    }
    catch (_) { }
    throw new Error(lastError);
}
let boundarySchedulerStarted = false;
function startBoundarySyncScheduler() {
    if (boundarySchedulerStarted)
        return;
    boundarySchedulerStarted = true;
    const checkAndRun = async () => {
        try {
            const status = await getBoundarySyncStatus();
            if (!status)
                return;
            const autoEnabled = Boolean(status.tu_dong === true || status.tu_dong === 1);
            if (!autoEnabled)
                return;
            const intervalDays = Math.max(1, Number(status.chu_ky_ngay || 7));
            const lastOk = status.lan_thanh_cong_gan_nhat ? new Date(status.lan_thanh_cong_gan_nhat) : null;
            const shouldSync = !lastOk ||
                Date.now() - lastOk.getTime() >= intervalDays * 24 * 60 * 60 * 1000;
            if (shouldSync) {
                console.log(`🔄 [BoundarySync] Bắt đầu đồng bộ định kỳ địa giới 34 tỉnh & phường/xã (chu kỳ ${intervalDays} ngày)...`);
                await syncAdminBoundariesFromOpenApi('AUTO');
                console.log('✅ [BoundarySync] Đồng bộ định kỳ địa giới hành chính thành công!');
            }
        }
        catch (err) {
            console.warn('⚠️ [BoundarySync] Bỏ qua lượt đồng bộ định kỳ:', err?.message);
        }
    };
    // Kiểm tra lần đầu sau khi server khởi động 30 giây, sau đó mỗi 12 giờ
    setTimeout(checkAndRun, 30 * 1000);
    setInterval(checkAndRun, 12 * 60 * 60 * 1000);
}
