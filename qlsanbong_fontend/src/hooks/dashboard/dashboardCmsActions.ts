import React from 'react';
import type { DashboardState } from './useDashboardState';
import { contentService, BannerItem, LienHePayload, LoaiTinTuc, TinTucItem, AboutUsData, VoucherAdminItem, CauHoiItem } from '../../services/contentService';
import {
  TabType, ConciergeRequest, AdminFacilityLocation, AdminFacilityForm, TIME_OPTIONS_24H,
  parseCleanNumberInput, SanBong, LoaiSan, KhungGio, DonDatSan, ChiTietDichVu, DichVu,
  PhieuNhapKho, ThanhToan, LichSuHoanTien, LichSuDoiSan, NguoiDung, CauHinhHeThong,
  VaiTro, API_BASE, getAuthHeaders, formatVNDate, formatTimeSlot
} from '../../types/dashboard';

export function createDashboardCmsActions(deps: DashboardState) {
  const {
    ownerCoSoList,
    selectedOwnerCoSoId,
    currentAdminUser,
    setLienHeList,
    loaiTinList,
    setLoaiTinList,
    newsList,
    setNewsList,
    setFaqList,
    setBoundarySyncStatus,
    isSyncingBoundaries,
    setIsSyncingBoundaries,
    aboutUsData,
    setAboutUsData,
    setIsSavingAboutUs,
    bannerModal,
    setBannerModal,
    loaiTinModal,
    setLoaiTinModal,
    faqModal,
    setFaqModal,
    newsModal,
    setNewsModal,
    replyLienHeModal,
    setReplyLienHeModal,
    voucherModal,
    setVoucherModal,
    setToastMessage,
    loadAllDataFromBackend,
    openDeleteConfirm,
    portalMode
  } = deps;

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isStatusActive = Number(bannerModal.data.trang_thai) === 1;
      const linkDieuHuong = bannerModal.data.link_dieu_huong ?? bannerModal.data.lien_ket ?? '';
      const data = {
        ...bannerModal.data,
        lien_ket: linkDieuHuong,
        link_dieu_huong: linkDieuHuong,
        trang_thai: isStatusActive ? 1 : 0
      };
      let successMessage: string;
      if (bannerModal.mode === 'ADD') {
        const res = await contentService.createBanner(data);
        if (!res.success) throw new Error('Không thể thêm banner.');
        successMessage = '🎉 Thêm Banner mới thành công!';
      } else if (data.id) {
        const res = await contentService.updateBanner(data.id, data);
        if (!res.success) throw new Error('Không thể cập nhật banner.');
        successMessage = '✅ Cập nhật Banner thành công!';
      } else {
        throw new Error('Không tìm thấy mã banner cần cập nhật.');
      }
      await loadAllDataFromBackend(false);
      setToastMessage({ type: 'success', message: successMessage });
      setBannerModal({ isOpen: false, mode: 'ADD', data: { loai_banner: 'IMAGE', thu_tu: 1, trang_thai: 1 } });
    } catch (error: unknown) {
      setToastMessage({
        type: 'error',
        message: error instanceof Error ? error.message : 'Lỗi lưu banner'
      });
    }
  };

  const handleDeleteBanner = (id: number, title?: string) => {
    openDeleteConfirm(
      'Xóa Banner Quảng Cáo',
      'Bạn có chắc chắn muốn xóa banner này khỏi hệ thống?',
      title || `#${id}`,
      async () => {
        try {
          await contentService.deleteBanner(id);
          setToastMessage({ type: 'success', message: '🗑️ Đã xóa Banner thành công!' });
          loadAllDataFromBackend();
        } catch (err: any) {
          setToastMessage({ type: 'error', message: err.message || 'Lỗi xóa banner' });
        }
      }
    );
  };

  const handleToggleBannerStatus = async (item: BannerItem) => {
    try {
      const isCurrentlyActive = (item.trang_thai as any) == 1 || (item.trang_thai as any) === true;
      const newStatus = isCurrentlyActive ? 0 : 1;
      await contentService.updateBanner(item.id, { ...item, trang_thai: newStatus });
      setToastMessage({ type: 'success', message: `Đã ${newStatus === 1 ? 'hiển thị trên trang chủ' : 'tạm ẩn'} banner!` });
      loadAllDataFromBackend();
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi cập nhật trạng thái banner' });
    }
  };

  // 9.1. Quản lý Mã Giảm Giá & Voucher (Khuyen_Mai)
  const handleSaveVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherModal.data.ma_code?.trim()) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập mã code voucher!' });
      return;
    }
    if (!voucherModal.data.tieu_de?.trim()) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập tiêu đề voucher!' });
      return;
    }

    try {
      setVoucherModal(prev => ({ ...prev, isSubmitting: true }));
      const isStatusActive = (voucherModal.data.trang_thai as any) == 1 || (voucherModal.data.trang_thai as any) === true;
      const isKhachMoi = (voucherModal.data.chi_danh_cho_khach_moi as any) == 1 || (voucherModal.data.chi_danh_cho_khach_moi as any) === true;

      const activeOwnerId = portalMode === 'CHU_SAN'
        ? (ownerCoSoList.find((c: any) => c.id === selectedOwnerCoSoId)?.ma_chu_san || currentAdminUser?.id || null)
        : null;

      const payload: Partial<VoucherAdminItem> = {
        ma_code: voucherModal.data.ma_code.trim().toUpperCase(),
        tieu_de: voucherModal.data.tieu_de.trim(),
        mo_ta: voucherModal.data.mo_ta?.trim() || '',
        loai_giam: voucherModal.data.loai_giam || 'PHAN_TRAM',
        gia_tri_giam: Number(voucherModal.data.gia_tri_giam) || 0,
        giam_toi_da: voucherModal.data.loai_giam === 'PHAN_TRAM' ? (voucherModal.data.giam_toi_da ? Number(voucherModal.data.giam_toi_da) : null) : null,
        don_toi_thieu: Number(voucherModal.data.don_toi_thieu) || 0,
        chi_danh_cho_khach_moi: isKhachMoi ? 1 : 0,
        chi_nhap_ma: Boolean(voucherModal.data.chi_nhap_ma) ? 1 : 0,
        gio_bat_dau: voucherModal.data.gio_bat_dau?.trim() || null,
        gio_ket_thuc: voucherModal.data.gio_ket_thuc?.trim() || null,
        thu_trong_tuan: voucherModal.data.thu_trong_tuan?.trim() || null,
        so_luong: (voucherModal.data.so_luong !== undefined && voucherModal.data.so_luong !== null && Number(voucherModal.data.so_luong) > 0) ? Number(voucherModal.data.so_luong) : null,
        ngay_bat_dau: voucherModal.data.ngay_bat_dau || null,
        ngay_ket_thuc: voucherModal.data.ngay_ket_thuc || null,
        trang_thai: isStatusActive ? 1 : 0,
        ma_chu_san: activeOwnerId,
        ma_co_so: portalMode === 'CHU_SAN'
          ? (voucherModal.data.ma_co_so || selectedOwnerCoSoId || null)
          : (voucherModal.data.ma_co_so || null)
      };

      if (voucherModal.mode === 'ADD') {
        const res = await contentService.createVoucher(payload);
        if (res.success) {
          setToastMessage({ type: 'success', message: '🎉 Tạo mã Voucher mới thành công!' });
        }
      } else if (voucherModal.data.id) {
        const res = await contentService.updateVoucher(voucherModal.data.id, payload);
        if (res.success) {
          setToastMessage({ type: 'success', message: '✅ Cập nhật mã Voucher thành công!' });
        }
      }

      setVoucherModal(prev => ({
        ...prev,
        isOpen: false,
        isSubmitting: false,
        data: {
          ma_code: '',
          tieu_de: '',
          mo_ta: '',
          loai_giam: 'PHAN_TRAM',
          gia_tri_giam: 10,
          giam_toi_da: 50000,
          don_toi_thieu: 0,
          chi_danh_cho_khach_moi: 0,
          chi_nhap_ma: 0,
          gio_bat_dau: '',
          gio_ket_thuc: '',
          thu_trong_tuan: '',
          so_luong: '' as any,
          trang_thai: 1
        }
      }));
      loadAllDataFromBackend(false);
    } catch (err: any) {
      setVoucherModal(prev => ({ ...prev, isSubmitting: false }));
      setToastMessage({ type: 'error', message: err.message || 'Lỗi lưu thông tin Voucher' });
    }
  };

  const handleDeleteVoucher = (id: number, maCode?: string) => {
    openDeleteConfirm(
      'Xóa Mã Ưu Đãi Voucher',
      'Bạn có chắc chắn muốn xóa mã voucher này? Nếu voucher đã từng được khách sử dụng, hệ thống sẽ tự động chuyển sang trạng thái Tắt/Ẩn an toàn.',
      maCode ? `Mã: ${maCode}` : `#${id}`,
      async () => {
        try {
          const res = await contentService.deleteVoucher(id);
          setToastMessage({ type: 'success', message: res.message || '🗑️ Đã xóa / tắt mã Voucher thành công!' });
          loadAllDataFromBackend(false);
        } catch (err: any) {
          setToastMessage({ type: 'error', message: err.message || 'Lỗi khi xóa voucher' });
        }
      }
    );
  };

  const handleToggleVoucherStatus = async (item: VoucherAdminItem) => {
    try {
      const isCurrentlyActive = (item.trang_thai as any) == 1 || (item.trang_thai as any) === true;
      const newStatus = isCurrentlyActive ? 0 : 1;
      await contentService.updateVoucher(item.id, { ...item, trang_thai: newStatus });
      setToastMessage({ type: 'success', message: `Đã ${newStatus === 1 ? 'bật kích hoạt' : 'tắt / ẩn'} voucher ${item.ma_code}!` });
      loadAllDataFromBackend(false);
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi cập nhật trạng thái voucher' });
    }
  };

  // 10. Quản lý Phản hồi & Liên hệ (Lien_He)
  const handleUpdateLienHeStatus = async (id?: number, currentStatus?: string) => {
    if (!id) return;
    try {
      const nextStatus = (currentStatus === 'DA_XU_LY') ? 'CHUA_XU_LY' : 'DA_XU_LY';
      await contentService.updateLienHeStatus(id, nextStatus as any);
      setLienHeList(prev => prev.map(item => item.id === id ? {
        ...item,
        trang_thai_xu_ly: nextStatus,
        trang_thai: nextStatus
      } : item));
      setToastMessage({ type: 'success', message: `✅ Đã chuyển trạng thái liên hệ sang ${nextStatus === 'DA_XU_LY' ? 'Đã xử lý' : 'Chưa xử lý'}!` });
      loadAllDataFromBackend();
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi cập nhật liên hệ' });
    }
  };

  const handleDeleteLienHe = (id?: number, sender?: string) => {
    if (!id) return;
    openDeleteConfirm(
      'Xóa Bản Ghi Liên Hệ',
      'Bạn có chắc chắn muốn xóa phản hồi liên hệ này?',
      sender || `#${id}`,
      async () => {
        try {
          await contentService.deleteLienHe(id);
          setToastMessage({ type: 'success', message: '🗑️ Đã xóa liên hệ thành công!' });
          loadAllDataFromBackend();
        } catch (err: any) {
          setToastMessage({ type: 'error', message: err.message || 'Lỗi xóa liên hệ' });
        }
      }
    );
  };

  const handleReplyLienHeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const replyId = replyLienHeModal.data?.id;
    if (!replyId || !replyLienHeModal.noi_dung_tra_loi.trim()) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập nội dung phản hồi!' });
      return;
    }
    setReplyLienHeModal(prev => ({ ...prev, isSubmitting: true }));
    try {
      const res = await contentService.replyLienHe(replyId, {
        tieu_de_tra_loi: replyLienHeModal.tieu_de_tra_loi.trim(),
        noi_dung_tra_loi: replyLienHeModal.noi_dung_tra_loi.trim(),
      });
      if (res?.success) {
        setToastMessage({ type: 'success', message: res.message || '✅ Đã gửi phản hồi thành công!' });
        // Cập nhật trạng thái ngay lập tức trên UI sang Đã xử lý (DA_XU_LY)
        setLienHeList(prev => prev.map(item => item.id === replyId ? {
          ...item,
          trang_thai_xu_ly: 'DA_XU_LY',
          trang_thai: 'DA_XU_LY',
          noi_dung_tra_loi: replyLienHeModal.noi_dung_tra_loi.trim(),
          ngay_tra_loi: new Date().toISOString()
        } : item));
        setReplyLienHeModal({ isOpen: false, data: null, tieu_de_tra_loi: '', noi_dung_tra_loi: '', isSubmitting: false });
        loadAllDataFromBackend();
      } else {
        setToastMessage({ type: 'error', message: res?.message || 'Lỗi khi gửi phản hồi' });
      }
    } catch (err: any) {
      console.error('Lỗi trả lời liên hệ:', err);
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối khi gửi phản hồi' });
    } finally {
      setReplyLienHeModal(prev => ({ ...prev, isSubmitting: false }));
    }
  };

  // 11b. Quản lý Câu Hỏi Thường Gặp (Cau_Hoi_Thuong_Gap)
  const handleSyncBoundariesNow = async () => {
    if (isSyncingBoundaries) return;
    setIsSyncingBoundaries(true);
    try {
      const resp = await fetch(`${API_BASE}/co-so/admin/dong-bo-dia-gioi/chay-ngay`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const res = await resp.json();
      if (res?.success) {
        if (res.data) setBoundarySyncStatus(res.data);
        setToastMessage({ type: 'success', message: res.message || '✅ Đồng bộ địa giới 34 tỉnh/thành & phường/xã thành công!' });
        loadAllDataFromBackend(false);
      } else {
        setToastMessage({ type: 'error', message: res?.message || 'Không thể đồng bộ địa giới từ API mở' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err?.message || 'Lỗi kết nối đồng bộ địa giới' });
    } finally {
      setIsSyncingBoundaries(false);
    }
  };

  const handleUpdateBoundarySyncConfig = async (tuDong: boolean, chuKyNgay: number) => {
    try {
      const resp = await fetch(`${API_BASE}/co-so/admin/dong-bo-dia-gioi/cau-hinh`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ tu_dong: tuDong, chu_ky_ngay: chuKyNgay }),
      });
      const res = await resp.json();
      if (res?.success) {
        if (res.data) setBoundarySyncStatus(res.data);
        setToastMessage({ type: 'success', message: res.message || 'Đã cập nhật cấu hình đồng bộ định kỳ!' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err?.message || 'Lỗi cập nhật cấu hình đồng bộ' });
    }
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = faqModal.data;
      if (!data.cau_hoi?.trim() || !data.cau_tra_loi?.trim()) {
        setToastMessage({ type: 'error', message: 'Vui lòng nhập đầy đủ câu hỏi và câu trả lời!' });
        return;
      }
      const isStatusActive = (data.trang_thai as any) == 1 || (data.trang_thai as any) === true || data.trang_thai === undefined;
      const isFeatured = (data.tieu_bieu as any) == 1 || (data.tieu_bieu as any) === true;
      const payload = {
        nhan: (data.nhan || 'Chung').trim(),
        cau_hoi: data.cau_hoi.trim(),
        cau_tra_loi: data.cau_tra_loi.trim(),
        thu_tu: Number(data.thu_tu || 1),
        trang_thai: isStatusActive ? 1 : 0,
        tieu_bieu: isFeatured ? 1 : 0
      };
      if (faqModal.mode === 'ADD') {
        const res = await contentService.createCauHoi(payload);
        if (res.success) {
          setToastMessage({ type: 'success', message: '🎉 Thêm câu hỏi mới thành công!' });
        }
      } else if (data.id) {
        const res = await contentService.updateCauHoi(data.id, payload);
        if (res.success) {
          setToastMessage({ type: 'success', message: '✅ Cập nhật câu hỏi thành công!' });
        }
      }
      loadAllDataFromBackend(false);
      setFaqModal({ isOpen: false, mode: 'ADD', data: { nhan: 'Đặt sân', thu_tu: 1, trang_thai: 1 } });
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi lưu câu hỏi' });
    }
  };

  const handleToggleFaqStatus = async (item: CauHoiItem) => {
    try {
      const isCurrentlyActive = (item.trang_thai as any) == 1 || (item.trang_thai as any) === true;
      const newStatus = isCurrentlyActive ? 0 : 1;
      setFaqList((prev) => prev.map((f) => f.id === item.id ? { ...f, trang_thai: newStatus } : f));
      await contentService.updateCauHoi(item.id, {
        nhan: item.nhan,
        cau_hoi: item.cau_hoi,
        cau_tra_loi: item.cau_tra_loi,
        thu_tu: item.thu_tu,
        trang_thai: newStatus,
        tieu_bieu: ((item.tieu_bieu as any) == 1 || (item.tieu_bieu as any) === true) ? 1 : 0
      });
      setToastMessage({ type: 'success', message: `Đã ${newStatus === 1 ? 'hiển thị' : 'tạm ẩn'} câu hỏi #${item.id}!` });
      loadAllDataFromBackend(false);
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi cập nhật trạng thái câu hỏi' });
      loadAllDataFromBackend(false);
    }
  };

  const handleToggleFaqFeatured = async (item: CauHoiItem) => {
    try {
      const isCurrentlyFeatured = (item.tieu_bieu as any) == 1 || (item.tieu_bieu as any) === true;
      const newFeatured = isCurrentlyFeatured ? 0 : 1;
      setFaqList((prev) => prev.map((f) => f.id === item.id ? { ...f, tieu_bieu: newFeatured } : f));
      await contentService.updateCauHoi(item.id, {
        nhan: item.nhan,
        cau_hoi: item.cau_hoi,
        cau_tra_loi: item.cau_tra_loi,
        thu_tu: item.thu_tu,
        trang_thai: ((item.trang_thai as any) == 1 || (item.trang_thai as any) === true) ? 1 : 0,
        tieu_bieu: newFeatured
      });
      setToastMessage({ type: 'success', message: `Đã ${newFeatured === 1 ? 'đặt làm câu hỏi Tiêu biểu' : 'chuyển về câu hỏi Thường (chỉ hiện khi tìm)'}!` });
      loadAllDataFromBackend(false);
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi cập nhật câu hỏi tiêu biểu' });
      loadAllDataFromBackend(false);
    }
  };

  const handleDeleteFaq = (id: number, title?: string) => {
    openDeleteConfirm(
      'Xác Nhận Xóa Câu Hỏi',
      `Bạn có chắc chắn muốn xóa câu hỏi [${title || `#${id}`}] không? Hành động này không thể hoàn tác.`,
      `Câu hỏi "${title || `#${id}`}"`,
      async () => {
        setFaqList((prev) => prev.filter((item) => item.id !== id));
        try {
          await contentService.deleteCauHoi(id);
          setToastMessage({ type: 'success', message: '🗑️ Đã xóa câu hỏi thành công!' });
          loadAllDataFromBackend(false);
        } catch (err: any) {
          setToastMessage({ type: 'error', message: err.message || 'Lỗi xóa câu hỏi' });
          loadAllDataFromBackend(false);
        }
      }
    );
  };

  // 11. Quản lý Loại Tin Tức (Loai_Tin_Tuc)
  const handleSaveLoaiTin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = loaiTinModal.data;
      if (!data.ten_loai?.trim()) return;
      const isStatusActive = (data.trang_thai as any) == 1 || (data.trang_thai as any) === true;
      const payload = {
        ten_loai: data.ten_loai.trim(),
        trang_thai: isStatusActive ? 1 : 0
      };
      if (loaiTinModal.mode === 'ADD') {
        const res = await contentService.createLoaiTin(payload);
        if (res.success) {
          setToastMessage({ type: 'success', message: '🎉 Thêm loại tin tức mới thành công!' });
        }
      } else if (data.id) {
        const res = await contentService.updateLoaiTin(data.id, payload);
        if (res.success) {
          setToastMessage({ type: 'success', message: '✅ Cập nhật loại tin tức thành công!' });
        }
      }
      loadAllDataFromBackend();
      setLoaiTinModal({ isOpen: false, mode: 'ADD', data: { trang_thai: 1 } });
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi lưu loại tin tức' });
    }
  };

  const handleToggleLoaiTinStatus = async (item: LoaiTinTuc) => {
    try {
      const isCurrentlyActive = (item.trang_thai as any) == 1 || (item.trang_thai as any) === true;
      const newStatus = isCurrentlyActive ? 0 : 1;
      // Cập nhật Optimistic tức thì
      setLoaiTinList((prev) => prev.map((lt) => lt.id === item.id ? { ...lt, trang_thai: newStatus } : lt));
      await contentService.updateLoaiTin(item.id, { ten_loai: item.ten_loai, trang_thai: newStatus });
      setToastMessage({ type: 'success', message: `Đã ${newStatus === 1 ? 'kích hoạt' : 'tạm ẩn'} danh mục [${item.ten_loai}]!` });
      loadAllDataFromBackend(false);
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi cập nhật trạng thái loại tin' });
      loadAllDataFromBackend(false);
    }
  };

  const handleDeleteLoaiTin = (id: number, name?: string) => {
    const relatedNews = newsList.filter((n) => Number(n.ma_loai_tin) === Number(id));
    const relatedCount = relatedNews.length;

    const modalTitle = relatedCount > 0
      ? '⚠️ CẢNH BÁO: XÓA LOẠI TIN TỨC VÀ BÀI VIẾT LIÊN QUAN'
      : 'Xác Nhận Xóa Loại Tin Tức';

    const modalMessage = relatedCount > 0
      ? `Loại tin tức [${name || `#${id}`}] hiện đang có ${relatedCount} bài viết trực thuộc! Nếu bạn xác nhận xóa, TOÀN BỘ ${relatedCount} bài viết tin tức này sẽ bị xóa vĩnh viễn khỏi hệ thống.`
      : `Bạn có chắc chắn muốn xóa danh mục loại tin [${name || `#${id}`}] không? Hành động này không thể hoàn tác.`;

    const modalItemDesc = relatedCount > 0
      ? `Danh mục "${name || `#${id}`}" và ${relatedCount} bài viết tin tức liên quan`
      : `Danh mục "${name || `#${id}`}"`;

    openDeleteConfirm(
      modalTitle,
      modalMessage,
      modalItemDesc,
      async () => {
        // Optimistic UI: Lập tức xóa danh mục và bài viết liên quan khỏi giao diện người dùng
        setLoaiTinList((prev) => prev.filter((item) => item.id !== id));
        if (relatedCount > 0) {
          setNewsList((prev) => prev.filter((item) => Number(item.ma_loai_tin) !== Number(id)));
        }

        try {
          await contentService.deleteLoaiTin(id);
          setToastMessage({
            type: 'success',
            message: relatedCount > 0
              ? `🗑️ Đã xóa loại tin [${name || `#${id}`}] và ${relatedCount} bài viết liên quan thành công!`
              : '🗑️ Đã xóa loại tin tức thành công!'
          });
          loadAllDataFromBackend(false);
        } catch (err: any) {
          setToastMessage({ type: 'error', message: err.message || 'Lỗi xóa loại tin tức' });
          loadAllDataFromBackend(false);
        }
      }
    );
  };

  // 12. Quản lý Bài Viết Tin Tức (Tin_Tuc)
  const handleSaveTinTuc = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = newsModal.data;
      if (!data.tieu_de?.trim() || !data.noi_dung?.trim()) {
        setToastMessage({ type: 'error', message: 'Vui lòng nhập đầy đủ Tiêu đề và Nội dung bài viết!' });
        return;
      }

      // Xác thực mã loại tin hợp lệ, nếu không có hoặc không tồn tại thì tự động lấy danh mục đầu tiên
      const validMaLoai = Number(data.ma_loai_tin) > 0 && loaiTinList.some(lt => Number(lt.id) === Number(data.ma_loai_tin))
        ? Number(data.ma_loai_tin)
        : (loaiTinList[0]?.id ?? 1);

      const isStatusActive = (data.trang_thai as any) == 1 || (data.trang_thai as any) === true;
      const payload = {
        ...data,
        tieu_de: data.tieu_de.trim(),
        tom_tat: data.tom_tat?.trim() || '',
        noi_dung: data.noi_dung,
        ma_loai_tin: validMaLoai,
        trang_thai: isStatusActive ? 1 : 0
      };

      if (newsModal.mode === 'ADD') {
        const res = await contentService.createTinTuc(payload);
        if (res.success) {
          setToastMessage({ type: 'success', message: '🎉 Thêm bài viết tin tức mới thành công!' });
        }
      } else if (data.id) {
        const res = await contentService.updateTinTuc(data.id, payload);
        if (res.success) {
          setToastMessage({ type: 'success', message: '✅ Cập nhật bài viết tin tức thành công!' });
        }
      }
      setNewsModal({ isOpen: false, mode: 'ADD', data: { ma_loai_tin: loaiTinList[0]?.id || 1, trang_thai: 1 } });
      loadAllDataFromBackend(false);
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi lưu tin tức' });
    }
  };

  const handleToggleTinTucStatus = async (item: TinTucItem) => {
    try {
      const isCurrentlyActive = (item.trang_thai as any) == 1 || (item.trang_thai as any) === true;
      const newStatus = isCurrentlyActive ? 0 : 1;
      // Optimistic UI
      setNewsList((prev) => prev.map((nw) => nw.id === item.id ? { ...nw, trang_thai: newStatus } : nw));
      await contentService.updateTinTuc(item.id, { ...item, trang_thai: newStatus });
      setToastMessage({ type: 'success', message: `Đã ${newStatus === 1 ? 'xuất bản bài viết' : 'chuyển bài viết về bản nháp'}!` });
      loadAllDataFromBackend(false);
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi cập nhật trạng thái bài viết' });
      loadAllDataFromBackend(false);
    }
  };

  const handleDeleteTinTuc = (id: number, title?: string) => {
    openDeleteConfirm(
      'Xóa Bài Viết Tin Tức',
      'Bạn có chắc chắn muốn xóa bài viết này không? Bài viết sẽ bị xóa vĩnh viễn khỏi website.',
      title || `#${id}`,
      async () => {
        // Optimistic UI
        setNewsList((prev) => prev.filter((item) => item.id !== id));
        try {
          await contentService.deleteTinTuc(id);
          setToastMessage({ type: 'success', message: '🗑️ Đã xóa bài viết tin tức thành công!' });
          loadAllDataFromBackend(false);
        } catch (err: any) {
          setToastMessage({ type: 'error', message: err.message || 'Lỗi xóa tin tức' });
          loadAllDataFromBackend(false);
        }
      }
    );
  };

  // 13. Quản lý Thông Tin Về Chúng Tôi (About_Us)
  const handleSaveAboutUs = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingAboutUs(true);
    try {
      // Tự động bóc tách link src chuẩn nếu dán cả thẻ <iframe ...>
      let cleanMap = aboutUsData.link_map ? aboutUsData.link_map.trim() : '';
      const iframeMatch = cleanMap.match(/src=["']([^"']+)["']/i);
      if (iframeMatch && iframeMatch[1]) {
        cleanMap = iframeMatch[1];
      }

      const payload = {
        ...aboutUsData,
        link_map: cleanMap
      };

      const res = await contentService.updateAboutUs(payload);
      if (res?.success) {
        setToastMessage({ type: 'success', message: '💾 Đã lưu thông tin About Us thành công!' });
        // Tải lại dữ liệu mới nhất
        const fresh = await contentService.getAboutUs();
        if (fresh?.success && fresh.data) {
          setAboutUsData(fresh.data);
        }
      } else {
        setToastMessage({ type: 'error', message: res?.message || 'Lỗi khi lưu thông tin About Us' });
      }
    } catch (err: any) {
      console.error('Lỗi cập nhật About Us:', err);
      setToastMessage({ type: 'error', message: err.message || 'Không thể kết nối máy chủ để lưu About Us' });
    } finally {
      setIsSavingAboutUs(false);
    }
  };

  // Helper chuyển đổi giờ "HH:MM" thành số phút trong ngày

  return {
    handleSaveBanner,
    handleDeleteBanner,
    handleToggleBannerStatus,
    handleSaveVoucher,
    handleDeleteVoucher,
    handleToggleVoucherStatus,
    handleUpdateLienHeStatus,
    handleDeleteLienHe,
    handleReplyLienHeSubmit,
    handleSyncBoundariesNow,
    handleUpdateBoundarySyncConfig,
    handleSaveFaq,
    handleToggleFaqStatus,
    handleToggleFaqFeatured,
    handleDeleteFaq,
    handleSaveLoaiTin,
    handleToggleLoaiTinStatus,
    handleDeleteLoaiTin,
    handleSaveTinTuc,
    handleToggleTinTucStatus,
    handleDeleteTinTuc,
    handleSaveAboutUs
  };
}
