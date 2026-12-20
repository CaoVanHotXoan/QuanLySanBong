import { sql } from '../../config/db';
import payOS from '../../config/payos';

export const xuLyHetHanGoiHelper = async (pool: any, maCoSo?: number | null) => {
    try {
        const reqDb = pool.request();
        if (maCoSo && !isNaN(Number(maCoSo))) {
            reqDb.input('ma_co_so', sql.Int, Number(maCoSo));
        }
        await reqDb.execute('dbo.sp_XuLyHetHanGoiCoSo');
    } catch {
        // Bỏ qua an toàn nếu procedure chưa có
    }
};

export const createPayOSPkgLink = async (payload: any) => {
    const client: any = payOS;
    if (!client) return null;
    if (client.paymentRequests && typeof client.paymentRequests.create === 'function') {
        return client.paymentRequests.create(payload);
    }
    if (typeof client.createPaymentLink === 'function') {
        return client.createPaymentLink(payload);
    }
    return null;
};

export const getPayOSPkgLink = async (numOrderCode: number) => {
    const client: any = payOS;
    if (!client) return null;
    if (client.paymentRequests && typeof client.paymentRequests.get === 'function') {
        return client.paymentRequests.get(numOrderCode);
    }
    if (typeof client.getPaymentLinkInformation === 'function') {
        return client.getPaymentLinkInformation(numOrderCode);
    }
    return null;
};

export const parseNullableNumber = (value: unknown): number | null => {
    if (value === undefined || value === null || value === '') return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
};

export const parseBoolean = (value: unknown): boolean =>
    value === true || value === 1 || value === '1' || value === 'true';

export const isValidFacilityHours = (open: unknown, close: unknown): boolean => {
    const opening = String(open || '06:00');
    const closing = String(close || '23:00');
    const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/;
    if (!validTime.test(opening) || !validTime.test(closing)) return false;
    const toMinutes = (value: string) => value === '24:00'
        ? 24 * 60
        : Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
    return toMinutes(opening) < toMinutes(closing);
};

export const extractCoordsFromText = (raw: string): { vi_do: number; kinh_do: number; place_name?: string } | null => {
    if (!raw) return null;
    // 1. Google Maps exact pin (!3dLAT!4dLNG)
    const d3d4 = raw.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
    // 2. Viewport / center (@LAT,LNG)
    const atMatch = raw.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
    // 3. Query string (q=LAT,LNG / ll=LAT,LNG / center=LAT,LNG)
    const qMatch = raw.match(/[?&](?:q|query|ll|center)=(-?\d{1,2}\.\d+)(?:,|%2C|\s+)(-?\d{1,3}\.\d+)/i);
    // 4. Plain "LAT, LNG" string
    const plainMatch = raw.trim().match(/^(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)$/);

    const m = d3d4 || atMatch || qMatch || plainMatch;
    if (!m) return null;

    const vi_do = Number(m[1]);
    const kinh_do = Number(m[2]);
    if (!Number.isFinite(vi_do) || !Number.isFinite(kinh_do) || vi_do < -90 || vi_do > 90 || kinh_do < -180 || kinh_do > 180) {
        return null;
    }

    let place_name: string | undefined;
    const placeMatch = raw.match(/\/maps\/place\/([^/@?]+)/);
    if (placeMatch?.[1]) {
        try {
            place_name = decodeURIComponent(placeMatch[1]).replace(/\+/g, ' ');
        } catch (_e) {}
    }
    return { vi_do, kinh_do, place_name };
};

export const isDemoTransferEnabled = async (pool: sql.ConnectionPool): Promise<boolean> => {
    try {
        const cfgRes = await pool.request()
            .input('ma_cau_hinh', sql.VarChar(50), 'DEMO_CHUYEN_KHOAN')
            .execute('sp_LayGiaTriCauHinh');
        return String(cfgRes.recordset?.[0]?.gia_tri || '0') === '1';
    } catch {
        return false;
    }
};
