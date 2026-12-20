"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.suaDanhGiaCoSo = exports.xoaDanhGiaCoSo = exports.themDanhGiaCoSo = exports.layDanhGiaTheoCoSo = void 0;
const db_1 = require("../config/db");
const getAuthenticatedUserId = (req) => {
    const userId = Number(req.user?.id);
    return Number.isSafeInteger(userId) && userId > 0 ? userId : null;
};
const parseMediaList = (raw) => {
    if (!raw)
        return [];
    try {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!Array.isArray(parsed))
            return [];
        return parsed
            .filter((m) => m && typeof m.url === 'string' && /^https?:\/\//i.test(m.url))
            .slice(0, 4)
            .map((m) => ({
            url: m.url,
            type: m.type === 'video' ? 'video' : 'image'
        }));
    }
    catch {
        return [];
    }
};
const buildCommentTree = (comments) => {
    const commentMap = new Map();
    comments.forEach((comment) => {
        commentMap.set(comment.id, { ...comment, media_list: parseMediaList(comment.media_urls), tra_loi: [] });
    });
    const rootComments = [];
    comments.forEach((comment) => {
        const item = commentMap.get(comment.id);
        const parent = comment.binh_luan_cha_id
            ? commentMap.get(comment.binh_luan_cha_id)
            : null;
        if (parent) {
            parent.tra_loi.push(item);
        }
        else {
            rootComments.push(item);
        }
    });
    rootComments.sort((a, b) => new Date(b.ngay_tao).getTime() - new Date(a.ngay_tao).getTime());
    return rootComments;
};
const layDanhGiaTheoCoSo = async (req, res) => {
    const coSoId = Number(req.params.coSoId);
    if (!Number.isSafeInteger(coSoId) || coSoId <= 0) {
        return res.status(400).json({ success: false, message: 'Mã cơ sở không hợp lệ.' });
    }
    try {
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_co_so', db_1.sql.Int, coSoId)
            .execute('sp_LayDanhGiaTheoCoSo');
        const coSo = result.recordsets[0]?.[0] || null;
        if (!coSo) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy cơ sở.' });
        }
        const comments = result.recordsets[1] || [];
        return res.status(200).json({
            success: true,
            data: {
                co_so: coSo,
                tong_binh_luan: comments.length,
                danh_sach: buildCommentTree(comments)
            }
        });
    }
    catch (error) {
        console.error('Lỗi layDanhGiaTheoCoSo:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy đánh giá cơ sở: ' + error.message
        });
    }
};
exports.layDanhGiaTheoCoSo = layDanhGiaTheoCoSo;
const themDanhGiaCoSo = async (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
        return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập để đánh giá cơ sở.' });
    }
    const coSoId = Number(req.body.ma_co_so);
    const parentId = req.body.binh_luan_cha_id == null ? null : Number(req.body.binh_luan_cha_id);
    const donDatId = req.body.ma_don_dat == null ? null : Number(req.body.ma_don_dat);
    const rating = req.body.so_sao == null ? null : Number(req.body.so_sao);
    const content = typeof req.body.noi_dung === 'string' ? req.body.noi_dung.trim() : '';
    const mediaList = parseMediaList(req.body.media_urls);
    const mediaJson = mediaList.length > 0 ? JSON.stringify(mediaList) : null;
    if (!Number.isSafeInteger(coSoId) || coSoId <= 0) {
        return res.status(400).json({ success: false, message: 'Mã cơ sở không hợp lệ.' });
    }
    if (parentId !== null && (!Number.isSafeInteger(parentId) || parentId <= 0)) {
        return res.status(400).json({ success: false, message: 'Mã bình luận cần trả lời không hợp lệ.' });
    }
    if (parentId === null && (!Number.isSafeInteger(donDatId) || donDatId <= 0)) {
        return res.status(400).json({ success: false, message: 'Vui lòng bấm nút Đánh giá từ đơn đặt sân trong Lịch sử đặt sân.' });
    }
    if (!content || content.length > 1000) {
        return res.status(400).json({ success: false, message: 'Nội dung phải có từ 1 đến 1000 ký tự.' });
    }
    if (parentId === null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
        return res.status(400).json({ success: false, message: 'Vui lòng chọn số sao từ 1 đến 5.' });
    }
    try {
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_co_so', db_1.sql.Int, coSoId)
            .input('ma_nguoi_dung', db_1.sql.Int, userId)
            .input('noi_dung', db_1.sql.NVarChar(1000), content)
            .input('so_sao', db_1.sql.Int, parentId === null ? rating : null)
            .input('binh_luan_cha_id', db_1.sql.Int, parentId)
            .input('media_urls', db_1.sql.NVarChar(db_1.sql.MAX), mediaJson)
            .input('ma_don_dat', db_1.sql.Int, parentId === null ? donDatId : null)
            .execute('sp_ThemDanhGiaCoSo');
        const created = result.recordset?.[0];
        const io = req.app.get('io');
        if (io) {
            io.emit('facility_review_updated', { ma_co_so: coSoId });
        }
        return res.status(201).json({
            success: true,
            message: parentId === null ? 'Đã gửi đánh giá cơ sở.' : 'Đã gửi câu trả lời.',
            data: created ? { ...created, media_list: parseMediaList(created.media_urls) } : null
        });
    }
    catch (error) {
        console.error('Lỗi themDanhGiaCoSo:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Không thể gửi đánh giá cơ sở.'
        });
    }
};
exports.themDanhGiaCoSo = themDanhGiaCoSo;
const xoaDanhGiaCoSo = async (req, res) => {
    const userId = getAuthenticatedUserId(req);
    const commentId = Number(req.params.id);
    if (!userId) {
        return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập để xóa bình luận.' });
    }
    if (!Number.isSafeInteger(commentId) || commentId <= 0) {
        return res.status(400).json({ success: false, message: 'Mã bình luận không hợp lệ.' });
    }
    try {
        const pool = await db_1.poolPromise;
        const delRes = await pool.request()
            .input('id', db_1.sql.Int, commentId)
            .input('ma_nguoi_dung', db_1.sql.Int, userId)
            .execute('sp_XoaDanhGiaCoSo');
        const deletedCoSoId = delRes.recordset?.[0]?.ma_co_so ?? null;
        const io = req.app.get('io');
        if (io) {
            io.emit('facility_review_updated', { ma_co_so: deletedCoSoId });
        }
        return res.status(200).json({ success: true, message: 'Đã xóa bình luận.' });
    }
    catch (error) {
        console.error('Lỗi xoaDanhGiaCoSo:', error.message);
        return res.status(400).json({ success: false, message: error.message || 'Không thể xóa bình luận.' });
    }
};
exports.xoaDanhGiaCoSo = xoaDanhGiaCoSo;
const suaDanhGiaCoSo = async (req, res) => {
    const userId = getAuthenticatedUserId(req);
    const commentId = Number(req.params.id);
    const content = typeof req.body.noi_dung === 'string' ? req.body.noi_dung.trim() : '';
    const rating = req.body.so_sao == null ? null : Number(req.body.so_sao);
    if (!userId) {
        return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập để sửa bình luận.' });
    }
    if (!Number.isSafeInteger(commentId) || commentId <= 0) {
        return res.status(400).json({ success: false, message: 'Mã bình luận không hợp lệ.' });
    }
    if (!content || content.length > 1000) {
        return res.status(400).json({ success: false, message: 'Nội dung phải có từ 1 đến 1000 ký tự.' });
    }
    if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
        return res.status(400).json({ success: false, message: 'Số sao phải nằm trong khoảng 1 đến 5.' });
    }
    try {
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, commentId)
            .input('ma_nguoi_dung', db_1.sql.Int, userId)
            .input('noi_dung', db_1.sql.NVarChar(1000), content)
            .input('so_sao', db_1.sql.Int, rating)
            .execute('sp_SuaDanhGiaCoSo');
        const updated = result.recordset?.[0];
        const io = req.app.get('io');
        if (io) {
            io.emit('facility_review_updated', { ma_co_so: updated?.ma_co_so ?? null });
        }
        return res.status(200).json({
            success: true,
            message: 'Đã cập nhật bình luận.',
            data: updated ? { ...updated, media_list: parseMediaList(updated.media_urls) } : null
        });
    }
    catch (error) {
        console.error('Lỗi suaDanhGiaCoSo:', error.message);
        return res.status(400).json({ success: false, message: error.message || 'Không thể sửa bình luận.' });
    }
};
exports.suaDanhGiaCoSo = suaDanhGiaCoSo;
