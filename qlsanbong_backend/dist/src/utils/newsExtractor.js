"use strict";
/**
 * Tiện ích bóc tách thông tin bài viết tin tức từ đường dẫn URL (OpenGraph + HTML).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractNewsFromUrl = extractNewsFromUrl;
const NAMED_ENTITIES = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
    ndash: '–',
    mdash: '—',
    hellip: '…',
    laquo: '«',
    raquo: '»',
    lsquo: '‘',
    rsquo: '’',
    ldquo: '“',
    rdquo: '”',
};
function decodeHtmlEntities(input) {
    return input.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (full, entity) => {
        if (entity.startsWith('#x') || entity.startsWith('#X')) {
            const code = parseInt(entity.slice(2), 16);
            return Number.isFinite(code) ? String.fromCodePoint(code) : full;
        }
        if (entity.startsWith('#')) {
            const code = parseInt(entity.slice(1), 10);
            return Number.isFinite(code) ? String.fromCodePoint(code) : full;
        }
        return NAMED_ENTITIES[entity] ?? full;
    });
}
function stripTags(html) {
    return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '))
        .replace(/\s+/g, ' ')
        .trim();
}
function parseAttributes(tag) {
    const attrs = {};
    const attrRegex = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
    let match;
    while ((match = attrRegex.exec(tag)) !== null) {
        const key = match[1].toLowerCase();
        const val = match[2] ?? match[3] ?? match[4] ?? '';
        attrs[key] = decodeHtmlEntities(val.trim());
    }
    return attrs;
}
function getMetaContent(html, keys) {
    const metaTags = html.match(/<meta\b[^>]*>/gi) || [];
    const normalizedKeys = keys.map((k) => k.toLowerCase());
    for (const key of normalizedKeys) {
        for (const tag of metaTags) {
            const attrs = parseAttributes(tag);
            const prop = (attrs.property || attrs.name || attrs.itemprop || '').toLowerCase();
            if (prop === key && attrs.content) {
                return attrs.content.trim();
            }
        }
    }
    return '';
}
function resolveUrl(candidate, baseUrl) {
    if (!candidate)
        return '';
    try {
        return new URL(candidate, baseUrl).toString();
    }
    catch {
        return candidate;
    }
}
function isBlockedHost(hostname) {
    const host = hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local')) {
        return true;
    }
    if (/^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host)) {
        return true;
    }
    const match172 = host.match(/^172\.(\d+)\./);
    if (match172) {
        const second = parseInt(match172[1], 10);
        if (second >= 16 && second <= 31)
            return true;
    }
    return false;
}
function extractArticleRegion(cleanedHtml) {
    const articleMatch = cleanedHtml.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
    if (articleMatch?.[1] && articleMatch[1].length > 200) {
        return articleMatch[1];
    }
    const mainMatch = cleanedHtml.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
    if (mainMatch?.[1] && mainMatch[1].length > 200) {
        return mainMatch[1];
    }
    const bodyMatch = cleanedHtml.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
    return bodyMatch?.[1] || cleanedHtml;
}
function extractParagraphs(regionHtml) {
    const blocks = [];
    const blockRegex = /<(p|h2|h3|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/gi;
    let match;
    const seen = new Set();
    while ((match = blockRegex.exec(regionHtml)) !== null) {
        const tag = match[1].toLowerCase();
        const text = stripTags(match[2]);
        if (text.length < 20 && tag !== 'h2' && tag !== 'h3')
            continue;
        if (seen.has(text))
            continue;
        seen.add(text);
        if (tag === 'h2' || tag === 'h3') {
            blocks.push(`## ${text}`);
        }
        else if (tag === 'li') {
            blocks.push(`• ${text}`);
        }
        else {
            blocks.push(text);
        }
        if (blocks.length >= 45)
            break;
    }
    return blocks.join('\n');
}
async function extractNewsFromUrl(rawUrl) {
    let parsedUrl;
    try {
        parsedUrl = new URL(rawUrl.trim());
    }
    catch {
        throw new Error('Đường dẫn URL không hợp lệ. Vui lòng nhập đầy đủ http:// hoặc https://');
    }
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        throw new Error('Chỉ hỗ trợ đường dẫn HTTP hoặc HTTPS.');
    }
    if (isBlockedHost(parsedUrl.hostname)) {
        throw new Error('Không được phép truy cập địa chỉ nội bộ.');
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    let html = '';
    let finalUrl = parsedUrl.toString();
    try {
        const response = await fetch(finalUrl, {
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
            throw new Error(`Không thể tải bài viết (HTTP ${response.status}).`);
        }
        finalUrl = response.url || finalUrl;
        const contentType = response.headers.get('content-type') || '';
        if (contentType && !contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
            throw new Error('Đường dẫn này không phải trang bài viết HTML.');
        }
        html = await response.text();
    }
    catch (err) {
        if (err?.name === 'AbortError') {
            throw new Error('Quá thời gian chờ tải trang (12 giây). Vui lòng thử lại hoặc nhập thủ công.');
        }
        throw err;
    }
    finally {
        clearTimeout(timeout);
    }
    if (!html || html.trim().length === 0) {
        throw new Error('Trang web trả về nội dung rỗng.');
    }
    // 1. Tiêu đề
    const ogTitle = getMetaContent(html, ['og:title', 'twitter:title']);
    const h1Match = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
    const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    const rawTitle = ogTitle || (h1Match?.[1] ? stripTags(h1Match[1]) : '') || (titleMatch?.[1] ? stripTags(titleMatch[1]) : '');
    const tieu_de = rawTitle.slice(0, 255).trim();
    // 2. Tóm tắt
    const rawDesc = getMetaContent(html, ['og:description', 'twitter:description', 'description']);
    const tom_tat = rawDesc.slice(0, 495).trim();
    // 3. Ảnh đại diện
    let rawImage = getMetaContent(html, ['og:image', 'og:image:secure_url', 'twitter:image', 'twitter:image:src']);
    if (!rawImage) {
        const imgMatch = html.match(/<article\b[\s\S]*?<img\b[^>]*\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/i);
        rawImage = imgMatch?.[1] || imgMatch?.[2] || '';
    }
    const hinh_anh = resolveUrl(rawImage, finalUrl);
    // 4. Nội dung bài viết
    const cleanedHtml = html
        .replace(/<(script|style|noscript|svg|iframe|header|footer|nav|aside)\b[\s\S]*?<\/\1>/gi, ' ')
        .replace(/<!--[\s\S]*?-->/g, ' ');
    const regionHtml = extractArticleRegion(cleanedHtml);
    let noi_dung = extractParagraphs(regionHtml);
    if (!noi_dung && tom_tat) {
        noi_dung = tom_tat;
    }
    if (noi_dung) {
        noi_dung = `${noi_dung}\nNguồn tham khảo: ${finalUrl}`;
    }
    if (!tieu_de && !noi_dung) {
        throw new Error('Không thể bóc tách nội dung từ đường dẫn này (trang có thể chặn bot hoặc render bằng JS).');
    }
    return {
        tieu_de,
        tom_tat,
        hinh_anh,
        noi_dung,
        source_url: finalUrl,
    };
}
