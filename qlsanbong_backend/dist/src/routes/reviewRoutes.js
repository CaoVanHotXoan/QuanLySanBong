"use strict";
/**
 * =====================================================================
 * ROUTES QUẢN LÝ ĐÁNH GIÁ VÀ BÌNH LUẬN THEO CƠ SỞ
 * =====================================================================
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const facilityReviewController = __importStar(require("../controllers/facilityReviewController"));
const authMiddleware_1 = require("../middlewares/authMiddleware");
const router = (0, express_1.Router)();
// Đánh giá theo cơ sở: đọc công khai, mọi thao tác ghi đều yêu cầu đăng nhập.
router.get('/co-so/:coSoId', facilityReviewController.layDanhGiaTheoCoSo);
router.post('/co-so', authMiddleware_1.verifyToken, facilityReviewController.themDanhGiaCoSo);
router.delete('/co-so/:id', authMiddleware_1.verifyToken, facilityReviewController.xoaDanhGiaCoSo);
router.put('/co-so/:id', authMiddleware_1.verifyToken, facilityReviewController.suaDanhGiaCoSo);
exports.default = router;
