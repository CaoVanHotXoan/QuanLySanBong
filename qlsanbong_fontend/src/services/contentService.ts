/**
 * =====================================================================
 * SERVICE: NỘI DUNG (TIN TỨC, ABOUT US, LIÊN HỆ, BANNER)
 * =====================================================================
 */

import { api } from './apiClient';

export interface LoaiTinTuc {
  id: number;
  ten_loai: string;
  trang_thai: number;
  so_luong_tin?: number;
}

export interface TinTucItem {
  id: number;
  ma_loai_tin: number;
  ten_loai?: string;
  tieu_de: string;
  tom_tat?: string;
  noi_dung: string;
  hinh_anh?: string;
  luot_xem: number;
  ngay_dang: string;
  trang_thai: number;
}

export interface AboutUsData {
  id?: number;
  ten_trung_tam: string;
  hotline: string;
  email?: string;
  dia_chi: string;
  link_map?: string;
  gioi_thieu_ngan?: string;
  bai_viet_about_us?: string;
  link_facebook?: string;
  link_zalo?: string;
}

export interface LienHePayload {
  id?: number;
  ho_ten: string;
  email?: string;
  so_dien_thoai: string;
  tieu_de?: string;
  noi_dung: string;
  trang_thai_xu_ly?: 'CHUA_XU_LY' | 'DA_XU_LY';
  trang_thai?: 'CHUA_XU_LY' | 'DA_XU_LY' | string;
  ngay_gui?: string;
  noi_dung_tra_loi?: string;
  ngay_tra_loi?: string;
}

export interface BannerItem {
  id: number;
  tieu_de?: string;
  loai_banner: 'IMAGE' | 'VIDEO';
  hinh_anh?: string;
  video_url?: string;
  lien_ket?: string;
  link_dieu_huong?: string;
  thu_tu: number;
  trang_thai: number;
}

export interface CauHoiItem {
  id: number;
  nhan: string;
  cau_hoi: string;
  cau_tra_loi: string;
  thu_tu: number;
  trang_thai: number | boolean;
  tieu_bieu?: number | boolean;
  ngay_tao?: string;
  ngay_cap_nhat?: string;
}

export const contentService = {
  // --- LOẠI TIN TỨC ---
  getLoaiTin: async () => {
    return api.get<{ success: boolean; data: LoaiTinTuc[] }>('/tin-tuc/loai-tin');
  },
  getLoaiTinAdmin: async () => {
    return api.get<{ success: boolean; data: LoaiTinTuc[] }>('/tin-tuc/loai-tin/admin');
  },
  createLoaiTin: async (data: { ten_loai: string; trang_thai?: number | boolean }) => {
    return api.post<{ success: boolean; message: string; data?: any }>('/tin-tuc/loai-tin', data);
  },
  updateLoaiTin: async (id: number, data: { ten_loai: string; trang_thai?: number | boolean }) => {
    return api.put<{ success: boolean; message: string }>(`/tin-tuc/loai-tin/${id}`, data);
  },
  deleteLoaiTin: async (id: number) => {
    return api.delete<{ success: boolean; message: string }>(`/tin-tuc/loai-tin/${id}`);
  },

  // --- TIN TỨC ---
  getTinTucList: async (params?: { ma_loai_tin?: number; tu_khoa?: string; page?: number; limit?: number }) => {
    return api.get<{
      success: boolean;
      pagination?: { page: number; limit: number; total: number; totalPages: number };
      data: TinTucItem[];
    }>('/tin-tuc', params);
  },
  getTinTucAdmin: async () => {
    return api.get<{ success: boolean; data: TinTucItem[] }>('/tin-tuc/admin');
  },
  getTinTucDetail: async (id: number | string) => {
    return api.get<{ success: boolean; data: TinTucItem }>(`/tin-tuc/${id}`);
  },
  extractTinTucFromUrl: async (url: string) => {
    return api.post<{
      success: boolean;
      message?: string;
      data?: {
        tieu_de: string;
        tom_tat: string;
        hinh_anh: string;
        noi_dung: string;
        source_url: string;
      };
    }>('/tin-tuc/extract-url', { url });
  },
  createTinTuc: async (data: Partial<TinTucItem>) => {
    return api.post<{ success: boolean; message: string; data?: any }>('/tin-tuc', data);
  },
  updateTinTuc: async (id: number, data: Partial<TinTucItem>) => {
    return api.put<{ success: boolean; message: string }>(`/tin-tuc/${id}`, data);
  },
  deleteTinTuc: async (id: number) => {
    return api.delete<{ success: boolean; message: string }>(`/tin-tuc/${id}`);
  },

  // --- ABOUT US ---
  getAboutUs: async () => {
    return api.get<{ success: boolean; data: AboutUsData }>('/about-us');
  },
  updateAboutUs: async (data: Partial<AboutUsData>) => {
    return api.put<{ success: boolean; message: string }>('/about-us', data);
  },

  // --- LIÊN HỆ ---
  sendLienHe: async (data: LienHePayload) => {
    return api.post<{ success: boolean; message: string }>('/lien-he', data);
  },
  getLienHeList: async (params?: { trang_thai_xu_ly?: string }) => {
    return api.get<{ success: boolean; data: LienHePayload[] }>('/lien-he', params);
  },
  updateLienHeStatus: async (id: number, trang_thai_xu_ly: 'CHUA_XU_LY' | 'DA_XU_LY') => {
    return api.put<{ success: boolean; message: string }>(`/lien-he/${id}/trang-thai`, { trang_thai_xu_ly });
  },
  replyLienHe: async (id: number, data: { tieu_de_tra_loi?: string; noi_dung_tra_loi: string }) => {
    return api.post<{ success: boolean; message: string; data?: { sentToCustomer: boolean; sentToAdminFallback: boolean } }>(`/lien-he/${id}/tra-loi`, data);
  },
  deleteLienHe: async (id: number) => {
    return api.delete<{ success: boolean; message: string }>(`/lien-he/${id}`);
  },

  // --- BANNER ---
  getBanners: async () => {
    return api.get<{ success: boolean; data: BannerItem[] }>('/banner');
  },
  getBannersAdmin: async () => {
    return api.get<{ success: boolean; data: BannerItem[] }>('/banner/admin');
  },
  extractBannerVideoUrl: async (input: string) => {
    return api.post<{ success: boolean; message?: string; data?: { video_url: string } }>('/banner/extract-video', { input });
  },
  createBanner: async (data: Partial<BannerItem>) => {
    return api.post<{ success: boolean; message: string; data?: any }>('/banner', data);
  },
  updateBanner: async (id: number, data: Partial<BannerItem>) => {
    return api.put<{ success: boolean; message: string }>(`/banner/${id}`, data);
  },
  deleteBanner: async (id: number) => {
    return api.delete<{ success: boolean; message: string }>(`/banner/${id}`);
  },

  // --- VOUCHER & KHUYẾN MÃI (ADMIN / CHỦ SÂN) ---
  getVouchersAdmin: async (params?: { tu_khoa?: string; trang_thai?: number; ma_chu_san?: number; ma_co_so?: number }) => {
    return api.get<{ success: boolean; message?: string; data: VoucherAdminItem[] }>('/khuyen-mai/admin', params);
  },
  createVoucher: async (data: Partial<VoucherAdminItem>) => {
    return api.post<{ success: boolean; message: string; data?: any }>('/khuyen-mai', data);
  },
  updateVoucher: async (id: number, data: Partial<VoucherAdminItem>) => {
    return api.put<{ success: boolean; message: string; data?: any }>(`/khuyen-mai/${id}`, data);
  },
  deleteVoucher: async (id: number) => {
    return api.delete<{ success: boolean; message: string; action?: string }>(`/khuyen-mai/${id}`);
  },

  // --- CÂU HỎI THƯỜNG GẶP (FAQ) ---
  getCauHoiList: async () => {
    return api.get<{ success: boolean; data: CauHoiItem[] }>('/cau-hoi');
  },
  getCauHoiAdmin: async () => {
    return api.get<{ success: boolean; data: CauHoiItem[] }>('/cau-hoi/admin');
  },
  createCauHoi: async (data: Partial<CauHoiItem>) => {
    return api.post<{ success: boolean; message: string; data?: CauHoiItem }>('/cau-hoi', data);
  },
  updateCauHoi: async (id: number, data: Partial<CauHoiItem>) => {
    return api.put<{ success: boolean; message: string; data?: CauHoiItem }>(`/cau-hoi/${id}`, data);
  },
  deleteCauHoi: async (id: number) => {
    return api.delete<{ success: boolean; message: string }>(`/cau-hoi/${id}`);
  },
};

export interface VoucherAdminItem {
  id: number;
  ma_code: string;
  tieu_de: string;
  mo_ta?: string;
  loai_giam: 'PHAN_TRAM' | 'SO_TIEN';
  gia_tri_giam: number;
  giam_toi_da?: number | null;
  don_toi_thieu: number;
  chi_danh_cho_khach_moi: boolean | number;
  chi_nhap_ma?: boolean | number;
  gio_bat_dau?: string | null;
  gio_ket_thuc?: string | null;
  thu_trong_tuan?: string | null;
  so_luong?: number | null;
  so_luong_da_dung: number;
  ngay_bat_dau?: string | null;
  ngay_ket_thuc?: string | null;
  trang_thai: boolean | number;
  ma_chu_san?: number | null;
  ma_co_so?: number | null;
  ten_co_so?: string | null;
}

export default contentService;
