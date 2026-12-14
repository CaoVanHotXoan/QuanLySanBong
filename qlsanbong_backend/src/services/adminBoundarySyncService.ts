import { sql, poolPromise } from '../config/db';
import memoryCache from './cacheService';

interface NormalizedWard {
    code: string;
    name: string;
    fullName: string;
}

interface NormalizedProvince {
    code: string;
    name: string;
    fullName: string;
    wards: NormalizedWard[];
}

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

function stripProvincePrefix(name: string): string {
    return String(name || '')
        .replace(/^(Thành phố|Tỉnh)\s+/i, '')
        .replace(/Hoà/g, 'Hòa')
        .replace(/Hoá/g, 'Hóa')
        .trim();
}

function normalizeOpenApiPayload(raw: any): NormalizedProvince[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .map((p: any) => {
            const rawName = String(p.Name ?? p.name ?? '').trim();
            const rawFull = String(p.FullName ?? p.fullName ?? p.name ?? '').trim();
            const code = String(p.Code ?? p.code ?? '').trim();
            const rawWards = Array.isArray(p.Wards ?? p.wards) ? (p.Wards ?? p.wards) : [];
            const wards: NormalizedWard[] = rawWards
                .map((w: any) => {
                    const wName = String(w.Name ?? w.name ?? '').trim();
                    const wFull = String(w.FullName ?? w.fullName ?? w.name ?? '').trim();
                    const wCode = String(w.Code ?? w.code ?? '').trim();
                    return {
                        code: wCode || wFull,
                        name: wName.replace(/^(Phường|Xã|Thị trấn|Đặc khu)\s+/i, '').trim() || wName,
                        fullName: wFull || wName,
                    };
                })
                .filter((w: NormalizedWard) => Boolean(w.name));

            return {
                code: code || rawName,
                name: stripProvincePrefix(rawName),
                fullName: rawFull || rawName,
                wards,
            };
        })
        .filter((p) => Boolean(p.name) && p.wards.length > 0);
}

export async function getBoundarySyncStatus() {
    const pool = await poolPromise;
    const res = await pool.request().execute('dbo.sp_LayTrangThaiDongBoDiaGioi');
    return res.recordset?.[0] || null;
}

export async function updateBoundarySyncConfig(tuDong: boolean, chuKyNgay: number) {
    const pool = await poolPromise;
    const res = await pool.request()
        .input('tu_dong', sql.Bit, tuDong ? 1 : 0)
        .input('chu_ky_ngay', sql.Int, Number(chuKyNgay || 7))
        .execute('dbo.sp_CapNhatCauHinhDongBoDiaGioi');
    return res.recordset?.[0] || null;
}

export async function syncAdminBoundariesFromOpenApi(loaiDongBo: 'AUTO' | 'ADMIN_MANUAL' = 'ADMIN_MANUAL') {
    const pool = await poolPromise;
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
                .input('json_data', sql.NVarChar(sql.MAX), JSON.stringify(normalized))
                .input('nguon_api', sql.NVarChar(255), src.name)
                .input('loai_dong_bo', sql.VarChar(30), loaiDongBo)
                .execute('dbo.sp_DongBoDiaGioiHanhChinh');

            memoryCache.delPrefix('co_so');
            return res.recordset?.[0] || null;
        } catch (err: any) {
            lastError = `${src.name}: ${err?.message || 'Lỗi mạng'}`;
        }
    }

    // Ghi nhận lịch sử lỗi mà không làm ảnh hưởng dữ liệu cũ
    try {
        await pool.request()
            .input('nguon_api', sql.NVarChar(255), OPEN_BOUNDARY_SOURCES.map((s) => s.name).join(' / '))
            .input('loai_dong_bo', sql.VarChar(30), loaiDongBo)
            .input('ghi_chu', sql.NVarChar(500), lastError)
            .execute('dbo.sp_GhiLichSuLoiDongBoDiaGioi');
    } catch (_) {}

    throw new Error(lastError);
}

let boundarySchedulerStarted = false;

export function startBoundarySyncScheduler() {
    if (boundarySchedulerStarted) return;
    boundarySchedulerStarted = true;

    const checkAndRun = async () => {
        try {
            const status = await getBoundarySyncStatus();
            if (!status) return;
            const autoEnabled = Boolean(status.tu_dong === true || status.tu_dong === 1);
            if (!autoEnabled) return;

            const intervalDays = Math.max(1, Number(status.chu_ky_ngay || 7));
            const lastOk = status.lan_thanh_cong_gan_nhat ? new Date(status.lan_thanh_cong_gan_nhat) : null;
            const shouldSync =
                !lastOk ||
                Date.now() - lastOk.getTime() >= intervalDays * 24 * 60 * 60 * 1000;

            if (shouldSync) {
                console.log(`🔄 [BoundarySync] Bắt đầu đồng bộ định kỳ địa giới 34 tỉnh & phường/xã (chu kỳ ${intervalDays} ngày)...`);
                await syncAdminBoundariesFromOpenApi('AUTO');
                console.log('✅ [BoundarySync] Đồng bộ định kỳ địa giới hành chính thành công!');
            }
        } catch (err: any) {
            console.warn('⚠️ [BoundarySync] Bỏ qua lượt đồng bộ định kỳ:', err?.message);
        }
    };

    // Kiểm tra lần đầu sau khi server khởi động 30 giây, sau đó mỗi 12 giờ
    setTimeout(checkAndRun, 30 * 1000);
    setInterval(checkAndRun, 12 * 60 * 60 * 1000);
}
