"use strict";
/**
 * Tiện ích bóc tách đường dẫn file video (.mp4) từ mã <iframe> hoặc link trang Pinterest.
 * Không làm ảnh hưởng đến các URL video trực tiếp (.mp4, .webm, Cloudinary...).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.isPinterestOrIframeInput = isPinterestOrIframeInput;
exports.extractMp4FromVideoInput = extractMp4FromVideoInput;
function extractIframeSrc(input) {
    const match = input.match(/<iframe\b[^>]*\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
    return match ? (match[1] || match[2] || match[3] || '').trim() : null;
}
function isPinterestOrIframeInput(rawInput) {
    const trimmed = (rawInput || '').trim();
    if (!trimmed)
        return false;
    if (/<iframe\b/i.test(trimmed))
        return true;
    return /^https?:\/\/([^/]+\.)?(pinterest\.com|pin\.it|pinimg\.com)\b/i.test(trimmed) && !/\.mp4(\?|$)/i.test(trimmed);
}
function normalizePinterestTargetUrl(rawUrl) {
    const trimmed = rawUrl.trim();
    try {
        const parsed = new URL(trimmed);
        // Nếu là link embed: https://assets.pinterest.com/ext/embed.html?id=1045538869754646289
        if (parsed.hostname.includes('pinterest.com') && parsed.pathname.includes('/ext/embed.html')) {
            const pinId = parsed.searchParams.get('id');
            if (pinId && /^\d+$/.test(pinId)) {
                return `https://www.pinterest.com/pin/${pinId}/`;
            }
        }
    }
    catch {
        // ignore
    }
    return trimmed;
}
function pickBestMp4Url(candidates) {
    const unique = Array.from(new Set(candidates.map((u) => u.trim()).filter(Boolean)));
    if (unique.length === 0)
        return null;
    // Ưu tiên video 720p hoặc thư mục /videos/mc/720p của Pinterest
    const score = (url) => {
        let s = 0;
        if (/pinimg\.com\/videos/i.test(url))
            s += 50;
        if (/720p/i.test(url))
            s += 30;
        else if (/480p|540p/i.test(url))
            s += 20;
        else if (/360p/i.test(url))
            s += 10;
        if (/\.mp4(\?|$)/i.test(url))
            s += 10;
        return s;
    };
    unique.sort((a, b) => score(b) - score(a));
    return unique[0];
}
async function extractMp4FromVideoInput(rawInput) {
    const trimmed = (rawInput || '').trim();
    if (!trimmed) {
        throw new Error('Vui lòng nhập đường dẫn video hoặc mã nhúng <iframe>.');
    }
    let candidateUrl = trimmed;
    if (/<iframe\b/i.test(trimmed)) {
        const src = extractIframeSrc(trimmed);
        if (!src) {
            throw new Error('Không tìm thấy thuộc tính src hợp lệ trong thẻ <iframe>.');
        }
        candidateUrl = src;
    }
    // Nếu bản thân đã là link video trực tiếp (.mp4/.webm/.mov) thì trả về luôn
    if (/^https?:\/\/.+\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(candidateUrl)) {
        return candidateUrl;
    }
    const targetUrl = normalizePinterestTargetUrl(candidateUrl);
    let parsed;
    try {
        parsed = new URL(targetUrl);
    }
    catch {
        throw new Error('Đường dẫn video không hợp lệ.');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Chỉ hỗ trợ đường dẫn HTTP hoặc HTTPS.');
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    let html = '';
    try {
        const response = await fetch(targetUrl, {
            method: 'GET',
            redirect: 'follow',
            signal: controller.signal,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
                Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
            },
        });
        if (!response.ok) {
            throw new Error(`Không thể truy cập đường dẫn (HTTP ${response.status}).`);
        }
        const contentType = response.headers.get('content-type') || '';
        if (contentType.startsWith('video/')) {
            return response.url || targetUrl;
        }
        html = await response.text();
    }
    catch (err) {
        if (err?.name === 'AbortError') {
            throw new Error('Quá thời gian chờ khi lấy video từ đường dẫn (12 giây).');
        }
        throw err;
    }
    finally {
        clearTimeout(timeout);
    }
    // Giải mã các ký tự escape trong JSON của trang (vd: \u002F, \/)
    const normalizedHtml = html
        .replace(/\\u002F/gi, '/')
        .replace(/\\\//g, '/')
        .replace(/&amp;/gi, '&');
    const mp4Matches = normalizedHtml.match(/https?:\/\/[^"'\\\s<>()]+?\.mp4(?:\?[^"'\\\s<>()]*)?/gi) || [];
    const bestMp4 = pickBestMp4Url(mp4Matches);
    if (bestMp4) {
        return bestMp4;
    }
    throw new Error('Không tìm thấy file video .mp4 trong đường dẫn/iframe này (trang có thể chỉ chứa ảnh hoặc chặn truy cập tự động).');
}
