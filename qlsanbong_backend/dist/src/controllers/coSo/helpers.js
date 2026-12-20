"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isDemoTransferEnabled = exports.extractCoordsFromText = exports.isValidFacilityHours = exports.parseBoolean = exports.parseNullableNumber = exports.getPayOSPkgLink = exports.createPayOSPkgLink = exports.xuLyHetHanGoiHelper = void 0;
const db_1 = require("../../config/db");
const payos_1 = __importDefault(require("../../config/payos"));
const xuLyHetHanGoiHelper = async (pool, maCoSo) => {
    try {
        const reqDb = pool.request();
        if (maCoSo && !isNaN(Number(maCoSo))) {
            reqDb.input('ma_co_so', db_1.sql.Int, Number(maCoSo));
        }
        await reqDb.execute('dbo.sp_XuLyHetHanGoiCoSo');
    }
    catch {
        // Bỏ qua an toàn nếu procedure chưa có
    }
};
exports.xuLyHetHanGoiHelper = xuLyHetHanGoiHelper;
const createPayOSPkgLink = async (payload) => {
    const client = payos_1.default;
    if (!client)
        return null;
    if (client.paymentRequests && typeof client.paymentRequests.create === 'function') {
        return client.paymentRequests.create(payload);
    }
    if (typeof client.createPaymentLink === 'function') {
        return client.createPaymentLink(payload);
    }
    return null;
};
exports.createPayOSPkgLink = createPayOSPkgLink;
const getPayOSPkgLink = async (numOrderCode) => {
    const client = payos_1.default;
    if (!client)
        return null;
    if (client.paymentRequests && typeof client.paymentRequests.get === 'function') {
        return client.paymentRequests.get(numOrderCode);
    }
    if (typeof client.getPaymentLinkInformation === 'function') {
        return client.getPaymentLinkInformation(numOrderCode);
    }
    return null;
};
exports.getPayOSPkgLink = getPayOSPkgLink;
const parseNullableNumber = (value) => {
    if (value === undefined || value === null || value === '')
        return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
};
exports.parseNullableNumber = parseNullableNumber;
const parseBoolean = (value) => value === true || value === 1 || value === '1' || value === 'true';
exports.parseBoolean = parseBoolean;
const isValidFacilityHours = (open, close) => {
    const opening = String(open || '06:00');
    const closing = String(close || '23:00');
    const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/;
    if (!validTime.test(opening) || !validTime.test(closing))
        return false;
    const toMinutes = (value) => value === '24:00'
        ? 24 * 60
        : Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
    return toMinutes(opening) < toMinutes(closing);
};
exports.isValidFacilityHours = isValidFacilityHours;
const extractCoordsFromText = (raw) => {
    if (!raw)
        return null;
    // 1. Google Maps exact pin (!3dLAT!4dLNG)
    const d3d4 = raw.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
    // 2. Viewport / center (@LAT,LNG)
    const atMatch = raw.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
    // 3. Query string (q=LAT,LNG / ll=LAT,LNG / center=LAT,LNG)
    const qMatch = raw.match(/[?&](?:q|query|ll|center)=(-?\d{1,2}\.\d+)(?:,|%2C|\s+)(-?\d{1,3}\.\d+)/i);
    // 4. Plain "LAT, LNG" string
    const plainMatch = raw.trim().match(/^(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)$/);
    const m = d3d4 || atMatch || qMatch || plainMatch;
    if (!m)
        return null;
    const vi_do = Number(m[1]);
    const kinh_do = Number(m[2]);
    if (!Number.isFinite(vi_do) || !Number.isFinite(kinh_do) || vi_do < -90 || vi_do > 90 || kinh_do < -180 || kinh_do > 180) {
        return null;
    }
    let place_name;
    const placeMatch = raw.match(/\/maps\/place\/([^/@?]+)/);
    if (placeMatch?.[1]) {
        try {
            place_name = decodeURIComponent(placeMatch[1]).replace(/\+/g, ' ');
        }
        catch (_e) { }
    }
    return { vi_do, kinh_do, place_name };
};
exports.extractCoordsFromText = extractCoordsFromText;
const isDemoTransferEnabled = async (pool) => {
    try {
        const cfgRes = await pool.request()
            .input('ma_cau_hinh', db_1.sql.VarChar(50), 'DEMO_CHUYEN_KHOAN')
            .execute('sp_LayGiaTriCauHinh');
        return String(cfgRes.recordset?.[0]?.gia_tri || '0') === '1';
    }
    catch {
        return false;
    }
};
exports.isDemoTransferEnabled = isDemoTransferEnabled;
