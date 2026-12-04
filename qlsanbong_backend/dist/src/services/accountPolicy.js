"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isSystemAdminAccount = exports.resolveDatabaseRole = void 0;
const resolveDatabaseRole = (user) => {
    const role = String(user.vai_tro || user.TenVaiTro || '').trim();
    if (role)
        return role.toUpperCase().replace(/\s+/g, '_');
    switch (Number(user.MaVaiTro)) {
        case 1:
            return 'ADMIN';
        case 2:
            return 'NHAN_VIEN';
        case 4:
            return 'CHU_SAN';
        default:
            return 'KHACH_HANG';
    }
};
exports.resolveDatabaseRole = resolveDatabaseRole;
const isSystemAdminAccount = (id) => Number(id) === 1;
exports.isSystemAdminAccount = isSystemAdminAccount;
