interface UserRoleRecord {
    id?: number | string | null;
    MaVaiTro?: number | string | null;
    vai_tro?: string | null;
    TenVaiTro?: string | null;
    email?: string | null;
}

export const resolveDatabaseRole = (user: UserRoleRecord): string => {
    const role = String(user.vai_tro || user.TenVaiTro || '').trim();
    if (role) return role.toUpperCase().replace(/\s+/g, '_');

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

export const isSystemAdminAccount = (id: number | string | null | undefined): boolean =>
    Number(id) === 1;
