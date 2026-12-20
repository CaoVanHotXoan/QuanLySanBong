import React from 'react';
import type { DashboardState } from './useDashboardState';
import { contentService, BannerItem, LienHePayload, LoaiTinTuc, TinTucItem, AboutUsData, VoucherAdminItem, CauHoiItem } from '../../services/contentService';
import {
  TabType, ConciergeRequest, AdminFacilityLocation, AdminFacilityForm, TIME_OPTIONS_24H,
  parseCleanNumberInput, SanBong, LoaiSan, KhungGio, DonDatSan, ChiTietDichVu, DichVu,
  PhieuNhapKho, ThanhToan, LichSuHoanTien, LichSuDoiSan, NguoiDung, CauHinhHeThong,
  VaiTro, API_BASE, getAuthHeaders, formatVNDate, formatTimeSlot
} from '../../types/dashboard';

export function createDashboardEntityActions(deps: DashboardState) {
  const {
    ownerCoSoList,
    selectedOwnerCoSoId,
    currentAdminUser,
    courtList,
    setCourtList,
    categoryList,
    setCategoryList,
    bookingList,
    setBookingList,
    serviceList,
    setServiceList,
    inventoryList,
    setInventoryList,
    roleList,
    setRoleList,
    setConfigList,
    setIsUpdatingConfig,
    setToastMessage,
    setIsUploadingImage,
    setIsUploadingLoaiSanIcon,
    loadAllDataFromBackend,
    courtModal,
    setCourtModal,
    loaiSanModal,
    setLoaiSanModal,
    serviceModal,
    setServiceModal,
    importStockModal,
    setImportStockModal,
    userModal,
    setUserModal,
    roleModal,
    setRoleModal,
    openDeleteConfirm,
    bookingForm,
    pendingCourtImageFile,
    setPendingCourtImageFile,
    portalMode
  } = deps;

  const handleSaveBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    const { ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, ten_khach_hang, so_dien_thoai, ghi_chu, tien_coc, isRealtimeCheckin, so_phut, tien_san } = bookingForm;

    try {
      if (isRealtimeCheckin) {
        const res = await fetch(`${API_BASE}/dat-san/checkin-linh-hoat`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ ma_san: Number(ma_san), ten_khach_hang, so_dien_thoai, ghi_chu })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `⏱️ Đã Check-in và bấm giờ thực tế cho ${ten_khach_hang}!` });
          loadAllDataFromBackend();
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/dat-san/dat-linh-hoat`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ ma_nguoi_dung: 3, ma_san: Number(ma_san), ngay_da, gio_bat_dau, gio_ket_thuc, ghi_chu, tien_coc: Number(tien_coc) })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `⚡ Đã tạo đơn đặt sân [${gio_bat_dau} - ${gio_ket_thuc}] (${so_phut} phút) thành công!` });
          loadAllDataFromBackend();
          return;
        }
      }
    } catch (err) { }

    const court = courtList.find((c) => c.id === Number(ma_san));
    const newB: DonDatSan = {
      id: Math.floor(Math.random() * 900) + 100,
      ma_nguoi_dung: 3,
      ten_khach_hang: ten_khach_hang || 'Khách Đặt Sân',
      so_dien_thoai: so_dien_thoai || '0900000000',
      ma_san: Number(ma_san),
      ten_san: court?.ten_san || 'Sân bóng',
      ngay_da,
      gio_bat_dau,
      gio_ket_thuc,
      tien_san,
      tong_tien: tien_san,
      tien_coc_da_tra: Number(tien_coc),
      kieu_dat: 'LINH_HOAT',
      so_phut_da: so_phut,
      ghi_chu,
      trang_thai: Number(tien_coc) > 0 || isRealtimeCheckin ? 'DA_CHOT' : 'CHO_XAC_NHAN',
      dich_vu_da_dung: []
    };
    setBookingList([newB, ...bookingList]);
    setToastMessage({ type: 'success', message: `⚡ Đã tạo đơn đặt sân [${so_phut} phút - ${tien_san.toLocaleString('vi-VN')} đ]!` });
  };

  // State ảnh chờ upload Cloudinary khi nhấn Lưu


  // 2. Thêm/Sửa Sân Bóng (San_Bong)
  const handleSaveCourt = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ten_san, ma_loai_san, don_gia_phut, trang_thai, hinh_anh } = courtModal.data;
    const effectiveMaLoaiSan = ma_loai_san || categoryList[0]?.id || 1;
    if (!ten_san || !ten_san.trim()) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập tên sân!' });
      return;
    }

    setIsUploadingImage(true);
    let finalImageUrl = hinh_anh || '';

    try {
      const oldCourt = courtList.find((c) => c.id === id);
      const oldImageUrl = oldCourt?.hinh_anh || '';

      // Trường hợp 1: Có File ảnh từ máy tính đang chờ Lưu -> Xóa ảnh cũ & Đẩy lên Cloudinary
      if (pendingCourtImageFile) {
        if (oldImageUrl && oldImageUrl.includes('cloudinary.com')) {
          try {
            await fetch(`${API_BASE}/upload/delete`, {
              method: 'POST',
              headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
              body: JSON.stringify({ url: oldImageUrl })
            });
          } catch (e) {
            console.warn('Lỗi xóa ảnh cũ Cloudinary:', e);
          }
        }

        const formData = new FormData();
        formData.append('image', pendingCourtImageFile);
        const token = typeof window !== 'undefined' ? (localStorage.getItem('auth_token') || localStorage.getItem('token') || '') : '';
        const uploadRes = await fetch(`${API_BASE}/upload`, {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: formData
        });
        const uploadData = await uploadRes.json();
        if (uploadData.success && uploadData.url) {
          finalImageUrl = uploadData.url;
        } else {
          setToastMessage({ type: 'error', message: uploadData.message || 'Lỗi tải ảnh lên Cloudinary!' });
          setIsUploadingImage(false);
          return;
        }
      }
      // Trường hợp 2: Có Link ảnh ngoài dán vào (chưa lên Cloudinary) -> Xóa ảnh cũ & Chuyển sang Cloudinary
      else if (finalImageUrl && !finalImageUrl.includes('cloudinary.com') && !finalImageUrl.startsWith('blob:')) {
        if (oldImageUrl && oldImageUrl.includes('cloudinary.com') && oldImageUrl !== finalImageUrl) {
          try {
            await fetch(`${API_BASE}/upload/delete`, {
              method: 'POST',
              headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
              body: JSON.stringify({ url: oldImageUrl })
            });
          } catch (e) {
            console.warn('Lỗi xóa ảnh cũ Cloudinary:', e);
          }
        }

        const uploadRes = await fetch(`${API_BASE}/upload`, {
          method: 'POST',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: finalImageUrl })
        });
        const uploadData = await uploadRes.json();
        if (uploadData.success && uploadData.url) {
          finalImageUrl = uploadData.url;
        }
      }
      // Trường hợp 3: Người dùng đã xóa ảnh -> Xóa ảnh cũ trên Cloudinary
      else if (!finalImageUrl && oldImageUrl && oldImageUrl.includes('cloudinary.com')) {
        try {
          await fetch(`${API_BASE}/upload/delete`, {
            method: 'POST',
            headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: oldImageUrl })
          });
        } catch (e) {
          console.warn('Lỗi xóa ảnh cũ Cloudinary:', e);
        }
      }

      setPendingCourtImageFile(null);

      if (courtModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/dat-san/san-bong`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ten_san: ten_san.trim(),
            ma_loai_san: Number(effectiveMaLoaiSan),
            don_gia_phut: Number((don_gia_phut as any) !== '' && don_gia_phut !== undefined ? don_gia_phut : 5000),
            hinh_anh: finalImageUrl,
            trang_thai: trang_thai || 'SAN_SANG',
            ...(portalMode === 'CHU_SAN' && selectedOwnerCoSoId ? { ma_co_so: selectedOwnerCoSoId } : {})
          })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `✅ Đã thêm sân [${ten_san}] & lưu ảnh Cloudinary thành công!` });
          loadAllDataFromBackend();
          setCourtModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: data.message || 'Lỗi khi thêm sân bóng' });
          setIsUploadingImage(false);
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/dat-san/san-bong/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ten_san: ten_san.trim(),
            ma_loai_san: Number(effectiveMaLoaiSan),
            don_gia_phut: Number((don_gia_phut as any) !== '' && don_gia_phut !== undefined ? don_gia_phut : 5000),
            hinh_anh: finalImageUrl,
            trang_thai: trang_thai || 'SAN_SANG',
            ...(portalMode === 'CHU_SAN' && selectedOwnerCoSoId ? { ma_co_so: selectedOwnerCoSoId } : {})
          })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `✅ Đã cập nhật sân [${ten_san}] & đồng bộ ảnh Cloudinary thành công!` });
          loadAllDataFromBackend();
          setCourtModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: data.message || 'Lỗi khi cập nhật sân bóng' });
          setIsUploadingImage(false);
          return;
        }
      }
    } catch (err: any) {
      console.error('Lỗi lưu sân bóng:', err);
      setToastMessage({ type: 'error', message: err.message || 'Lỗi hệ thống khi lưu sân bóng!' });
    } finally {
      setIsUploadingImage(false);
    }

    const loai = categoryList.find((l) => l.id === Number(ma_loai_san));
    if (courtModal.mode === 'ADD') {
      const newId = Math.max(...courtList.map((c) => c.id), 0) + 1;
      setCourtList([...courtList, { id: newId, ma_loai_san: Number(ma_loai_san), ten_san, ten_loai: loai?.ten_loai || '', don_gia_phut: Number(don_gia_phut || 5000), hinh_anh: finalImageUrl, trang_thai: (trang_thai as any) || 'SAN_SANG' }]);
      setToastMessage({ type: 'success', message: `✅ Đã thêm sân mới [${ten_san}]!` });
    } else {
      setCourtList(courtList.map((c) => (c.id === id ? { ...c, ten_san, ma_loai_san: Number(ma_loai_san), ten_loai: loai?.ten_loai || c.ten_loai, don_gia_phut: Number(don_gia_phut || c.don_gia_phut || 5000), hinh_anh: finalImageUrl, trang_thai: trang_thai as any } : c)));
      setToastMessage({ type: 'success', message: `✅ Đã cập nhật sân [${ten_san}]!` });
    }
    setCourtModal({ isOpen: false, mode: 'ADD', data: {} });
  };

  const handleDeleteCourt = (courtId: number, courtName?: string) => {
    const targetName = courtName || courtList.find((c) => c.id === courtId)?.ten_san || `ID #${courtId}`;
    openDeleteConfirm(
      'Xóa Sân Bóng',
      `Bạn có chắc chắn muốn xóa sân bóng [${targetName}] khỏi hệ thống? Dữ liệu lịch đặt và doanh thu liên quan sẽ được tự động đồng bộ.`,
      `⚽ Sân bóng: ${targetName}`,
      async () => {
        // Optimistic UI: Gỡ sân bóng khỏi giao diện ngay lập tức
        setCourtList((prev) => prev.filter((c) => c.id !== courtId));
        try {
          const res = await fetch(`${API_BASE}/dat-san/san-bong/${courtId}`, { method: 'DELETE', headers: getAuthHeaders() });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: `🗑️ Đã xóa sân bóng [${targetName}] thành công!` });
            loadAllDataFromBackend();
            return;
          } else {
            setToastMessage({ type: 'error', message: data.message || 'Lỗi khi xóa sân bóng!' });
            loadAllDataFromBackend();
            return;
          }
        } catch (err) {
          console.error('Lỗi xóa sân bóng:', err);
        }
        setToastMessage({ type: 'success', message: `🗑️ Đã xóa sân bóng [${targetName}]!` });
      }
    );
  };

  // 3. Thêm/Sửa Loại Sân (Loai_San - Chỉ Admin Sàn quản lý)
  const handleSaveLoaiSan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (portalMode !== 'ADMIN') {
      setToastMessage({ type: 'error', message: 'Chỉ Quản trị viên (Admin) mới có quyền quản lý Loại Sân!' });
      return;
    }
    const { id, ten_loai, mo_ta, icon } = loaiSanModal.data;
    if (!ten_loai || !ten_loai.trim()) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập tên loại sân!' });
      return;
    }

    setIsUploadingLoaiSanIcon(true);
    let finalIcon = icon ? icon.trim() : '';

    try {
      const oldLoai = categoryList.find((l) => l.id === id);
      const oldIconUrl = oldLoai?.icon ? oldLoai.icon.trim() : '';

      // Tình huống 1: Dán link ảnh trên mạng (http/https không phải cloudinary) -> Đẩy lên Cloudinary & Xóa ảnh cũ
      if (finalIcon && (finalIcon.startsWith('http://') || finalIcon.startsWith('https://')) && !finalIcon.includes('cloudinary.com')) {
        // Xóa ảnh cũ nếu từng có trên Cloudinary
        if (oldIconUrl && oldIconUrl.includes('cloudinary.com') && oldIconUrl !== finalIcon) {
          try {
            await fetch(`${API_BASE}/upload/delete`, {
              method: 'POST',
              headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
              body: JSON.stringify({ url: oldIconUrl })
            });
          } catch (e) {
            console.warn('Lỗi xóa icon cũ Cloudinary:', e);
          }
        }

        // Tải ảnh từ URL về và lưu trữ chính thức trên Cloudinary
        try {
          const uploadRes = await fetch(`${API_BASE}/upload`, {
            method: 'POST',
            headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: finalIcon })
          });
          const uploadData = await uploadRes.json();
          if (uploadData.success && uploadData.url) {
            finalIcon = uploadData.url;
            setToastMessage({ type: 'success', message: '☁️ Đã tải ảnh từ link và lưu trữ an toàn trên Cloudinary!' });
          }
        } catch (uploadErr) {
          console.warn('Lỗi đồng bộ URL lên Cloudinary:', uploadErr);
        }
      }
      // Tình huống 2: Người dùng đổi sang icon khác (Emoji hoặc URL mới) hoặc xóa icon -> Xóa ảnh cũ trên Cloudinary
      else if (oldIconUrl && oldIconUrl.includes('cloudinary.com') && oldIconUrl !== finalIcon) {
        try {
          await fetch(`${API_BASE}/upload/delete`, {
            method: 'POST',
            headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: oldIconUrl })
          });
        } catch (e) {
          console.warn('Lỗi xóa icon cũ Cloudinary:', e);
        }
      }

      if (loaiSanModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/dat-san/loai-san`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ ten_loai: ten_loai.trim(), mo_ta: mo_ta?.trim() || '', icon: finalIcon || null })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `✅ Đã thêm loại sân [${ten_loai.trim()}] thành công!` });
          loadAllDataFromBackend();
          setLoaiSanModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: data.message || 'Lỗi khi thêm loại sân' });
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/dat-san/loai-san/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ ten_loai: ten_loai.trim(), mo_ta: mo_ta?.trim() || '', icon: finalIcon || '' })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `✅ Đã cập nhật loại sân [${ten_loai.trim()}]!` });
          loadAllDataFromBackend();
          setLoaiSanModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: data.message || 'Lỗi khi cập nhật loại sân' });
          return;
        }
      }
    } catch (err) { } finally {
      setIsUploadingLoaiSanIcon(false);
    }

    if (loaiSanModal.mode === 'ADD') {
      const newId = Math.max(...categoryList.map(l => l.id), 0) + 1;
      setCategoryList([...categoryList, { id: newId, ten_loai: ten_loai.trim(), mo_ta: mo_ta?.trim() || '', icon: finalIcon || null }]);
      setToastMessage({ type: 'success', message: `✅ Đã thêm loại sân [${ten_loai.trim()}] thành công!` });
    } else {
      setCategoryList(categoryList.map(l => l.id === id ? { ...l, ten_loai: ten_loai.trim(), mo_ta: mo_ta?.trim() || '', icon: finalIcon || null } : l));
      setToastMessage({ type: 'success', message: `✅ Đã cập nhật loại sân [${ten_loai.trim()}]!` });
    }
    setLoaiSanModal({ isOpen: false, mode: 'ADD', data: {} });
  };

  const handleDeleteLoaiSan = (id: number, tenLoai?: string) => {
    if (portalMode !== 'ADMIN') {
      setToastMessage({ type: 'error', message: 'Chỉ Quản trị viên (Admin) mới có quyền xóa Loại Sân!' });
      return;
    }
    const targetTenLoai = tenLoai || categoryList.find((l) => l.id === id)?.ten_loai || `ID #${id}`;
    const relatedCourts = courtList.filter((c) => Number(c.ma_loai_san) === Number(id));
    const hasCourts = relatedCourts.length > 0;

    const confirmTitle = hasCourts ? 'Xác Nhận Xóa Loại Sân & Toàn Bộ Sân Bóng Trực Thuộc' : 'Xóa Loại Sân';
    const confirmMessage = hasCourts
      ? `⚠️ CẢNH BÁO NGUY HIỂM: Loại sân [${targetTenLoai}] hiện đang có ${relatedCourts.length} sân bóng trực thuộc (${relatedCourts.map((c) => c.ten_san).join(', ')}). Khi bạn xác nhận xóa, toàn bộ ${relatedCourts.length} sân bóng này cùng tất cả lịch đặt sân liên quan sẽ bị XÓA VĨNH VIỄN khỏi hệ thống CSDL! Bạn có chắc chắn muốn xóa không?`
      : `Bạn có chắc chắn muốn xóa loại sân [${targetTenLoai}] khỏi hệ thống không?`;
    const confirmDetail = `🏟️ Loại sân: ${targetTenLoai}${hasCourts ? ` • Bao gồm ${relatedCourts.length} sân bóng liên quan` : ''}`;

    openDeleteConfirm(
      confirmTitle,
      confirmMessage,
      confirmDetail,
      async () => {
        // Optimistic UI: Gỡ bỏ loại sân và tất cả các sân trực thuộc ngay lập tức
        const targetLoai = categoryList.find((l) => l.id === id);
        const iconUrl = targetLoai?.icon ? targetLoai.icon.trim() : '';

        // Xóa ảnh icon trên Cloudinary nếu có
        if (iconUrl && iconUrl.includes('cloudinary.com')) {
          try {
            await fetch(`${API_BASE}/upload/delete`, {
              method: 'POST',
              headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
              body: JSON.stringify({ url: iconUrl })
            });
          } catch (e) {
            console.warn('Lỗi xóa icon trên Cloudinary:', e);
          }
        }

        setCategoryList((prev) => prev.filter((l) => l.id !== id));
        if (hasCourts) {
          setCourtList((prev) => prev.filter((c) => Number(c.ma_loai_san) !== Number(id)));
        }

        try {
          const res = await fetch(`${API_BASE}/dat-san/loai-san/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({
              type: 'success',
              message: hasCourts
                ? `🗑️ Đã xóa loại sân [${targetTenLoai}] và toàn bộ ${relatedCourts.length} sân bóng liên quan thành công!`
                : `🗑️ Đã xóa loại sân [${targetTenLoai}] thành công!`
            });
            loadAllDataFromBackend();
            return;
          } else {
            setToastMessage({ type: 'error', message: data.message || 'Không thể xóa loại sân này!' });
            loadAllDataFromBackend();
            return;
          }
        } catch (err) {
          console.error('Lỗi xóa loại sân:', err);
        }

        setToastMessage({
          type: 'success',
          message: hasCourts
            ? `🗑️ Đã xóa loại sân [${targetTenLoai}] và ${relatedCourts.length} sân bóng liên quan!`
            : `🗑️ Đã xóa loại sân [${targetTenLoai}]!`
        });
      }
    );
  };

  // 4. Thêm/Sửa Dịch Vụ (Dich_Vu)
  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ten_dich_vu, don_gia, don_vi_tinh, tao_phieu_nhap, so_luong_nhap, gia_nhap, ngay_nhap, hinh_anh } = serviceModal.data;
    const finalDonViTinh = don_vi_tinh?.trim() || 'Chai';
    if (!ten_dich_vu || !don_gia) {
      setToastMessage({ type: 'error', message: 'Vui lòng điền đầy đủ tên dịch vụ và đơn giá bán!' });
      return;
    }

    const shouldCreatePhieuNhap = serviceModal.mode === 'ADD' && (tao_phieu_nhap ?? true) && Number(so_luong_nhap || 0) > 0;
    const finalTonKho = shouldCreatePhieuNhap ? Number(so_luong_nhap) : Number(serviceModal.data.ton_kho || 0);
    const activeOwnerId = portalMode === 'CHU_SAN'
      ? (ownerCoSoList.find((c: any) => c.id === selectedOwnerCoSoId)?.ma_chu_san || currentAdminUser?.id || null)
      : null;
    const activeFacilityId = portalMode === 'CHU_SAN' && selectedOwnerCoSoId ? selectedOwnerCoSoId : null;

    try {
      if (serviceModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/dich-vu`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ten_dich_vu: ten_dich_vu.trim(),
            don_gia: Number(don_gia),
            don_vi_tinh: finalDonViTinh,
            ton_kho: 0,
            hinh_anh: hinh_anh?.trim() || null,
            ma_chu_san: activeOwnerId,
            ma_co_so: activeFacilityId
          })
        });
        const data = await res.json();
        if (data.success) {
          const newId = Number(data.data?.id || data.data?.ma_dich_vu || (serviceList.length ? Math.max(...serviceList.map(s => s.id)) + 1 : 1));
          const newHinhAnh = data.data?.hinh_anh !== undefined ? data.data.hinh_anh : (hinh_anh?.trim() || null);
          const newDvItem: DichVu = {
            id: newId,
            ten_dich_vu: ten_dich_vu.trim(),
            don_gia: Number(don_gia),
            don_vi_tinh: finalDonViTinh,
            ton_kho: finalTonKho,
            hinh_anh: newHinhAnh
          };
          setServiceList((prev) => {
            const exists = prev.some(s => s.id === newId);
            return exists ? prev.map(s => s.id === newId ? newDvItem : s) : [...prev, newDvItem];
          });

          if (shouldCreatePhieuNhap && newId) {
            try {
              await fetch(`${API_BASE}/dich-vu/nhap-kho`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                  ma_dich_vu: Number(newId),
                  so_luong_nhap: Number(so_luong_nhap),
                  gia_nhap: Number(gia_nhap || 10000),
                  ma_chu_san: activeOwnerId,
                  ma_co_so: activeFacilityId
                })
              });
            } catch (errNhap) {
              console.warn('Lỗi tạo phiếu nhập kho ban đầu:', errNhap);
            }
          }
          setToastMessage({
            type: 'success',
            message: shouldCreatePhieuNhap
              ? `✅ Đã thêm dịch vụ [${ten_dich_vu}] và tạo phiếu nhập kho (${so_luong_nhap} ${finalDonViTinh})!`
              : `✅ Đã thêm dịch vụ [${ten_dich_vu}] thành công!`
          });
          setServiceModal({ isOpen: false, mode: 'ADD', data: { don_vi_tinh: 'Chai', ton_kho: 0 } });
          loadAllDataFromBackend(false);
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/dich-vu/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ten_dich_vu: ten_dich_vu.trim(),
            don_gia: Number(don_gia),
            don_vi_tinh: finalDonViTinh,
            ton_kho: Number(serviceModal.data.ton_kho || 0),
            hinh_anh: hinh_anh?.trim() || null,
            ...(activeFacilityId ? { ma_co_so: activeFacilityId } : {})
          })
        });
        const data = await res.json();
        if (data.success) {
          const updatedHinhAnh = data.data?.hinh_anh !== undefined ? data.data.hinh_anh : (hinh_anh?.trim() || null);
          const updatedDonViTinh = data.data?.don_vi_tinh || finalDonViTinh;
          const updatedDvItem: DichVu = {
            id: Number(id),
            ten_dich_vu: ten_dich_vu.trim(),
            don_gia: Number(don_gia),
            don_vi_tinh: updatedDonViTinh,
            ton_kho: Number(serviceModal.data.ton_kho || 0),
            hinh_anh: updatedHinhAnh
          };
          setServiceList((prev) => prev.map((s) => (s.id === Number(id) ? { ...s, ...updatedDvItem } : s)));
          setToastMessage({ type: 'success', message: `✅ Đã cập nhật dịch vụ [${ten_dich_vu}]!` });
          setServiceModal({ isOpen: false, mode: 'ADD', data: { don_vi_tinh: 'Chai', ton_kho: 0 } });
          loadAllDataFromBackend(false);
          return;
        }
      }
    } catch (err) { }

    // Fallback local update nếu chưa kết nối API
    if (serviceModal.mode === 'ADD') {
      const newId = Math.max(...serviceList.map((s) => s.id), 0) + 1;
      setServiceList([...serviceList, { id: newId, ten_dich_vu: ten_dich_vu.trim(), don_gia: Number(don_gia), don_vi_tinh: finalDonViTinh, ton_kho: finalTonKho, hinh_anh: hinh_anh?.trim() }]);
      if (shouldCreatePhieuNhap) {
        const newPhieu: PhieuNhapKho = {
          id: Math.max(...inventoryList.map((p) => p.id), 0) + 1,
          ma_dich_vu: newId,
          ten_dich_vu: ten_dich_vu.trim(),
          don_vi_tinh: finalDonViTinh,
          so_luong_nhap: Number(so_luong_nhap),
          gia_nhap: Number(gia_nhap || 10000),
          tong_tien_nhap: Number(so_luong_nhap) * Number(gia_nhap || 10000),
          ngay_nhap: ngay_nhap || new Date().toISOString().split('T')[0]
        };
        setInventoryList([newPhieu, ...inventoryList]);
        setToastMessage({ type: 'success', message: `✅ Đã thêm dịch vụ [${ten_dich_vu}] và tạo phiếu nhập kho (${so_luong_nhap} ${finalDonViTinh})!` });
      } else {
        setToastMessage({ type: 'success', message: `✅ Đã thêm dịch vụ [${ten_dich_vu}]!` });
      }
    } else {
      setServiceList(serviceList.map((s) => (s.id === id ? { ...s, ten_dich_vu: ten_dich_vu.trim(), don_gia: Number(don_gia), don_vi_tinh: finalDonViTinh, ton_kho: Number(serviceModal.data.ton_kho || 0), hinh_anh: hinh_anh?.trim() || null } : s)));
      setToastMessage({ type: 'success', message: `✅ Đã cập nhật dịch vụ [${ten_dich_vu}]!` });
    }
    setServiceModal({ isOpen: false, mode: 'ADD', data: { don_vi_tinh: 'Chai', ton_kho: 0 } });
  };

  const handleDeleteService = (id: number, tenDichVu?: string) => {
    openDeleteConfirm(
      'Xóa Mặt Hàng Dịch Vụ',
      'Bạn có chắc chắn muốn xóa mặt hàng dịch vụ này?',
      `🥤 Dịch vụ: ${tenDichVu || `ID #${id}`}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/dich-vu/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa dịch vụ!' });
            loadAllDataFromBackend();
            return;
          }
        } catch (err) { }

        setServiceList((prev) => prev.filter(s => s.id !== id));
        setToastMessage({ type: 'success', message: '🗑️ Đã xóa dịch vụ!' });
      }
    );
  };


  // 6. Nhập Kho Dịch Vụ (Phieu_Nhap_Kho)
  const handleSaveImportStock = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ma_dich_vu, so_luong_nhap, gia_nhap, ngay_nhap } = importStockModal.data;
    const dv = serviceList.find((s) => s.id === Number(ma_dich_vu || 1));

    if (importStockModal.mode === 'ADD') {
      const activeOwnerId = portalMode === 'CHU_SAN'
        ? (ownerCoSoList.find((c: any) => c.id === selectedOwnerCoSoId)?.ma_chu_san || currentAdminUser?.id || null)
        : null;
      try {
        const res = await fetch(`${API_BASE}/dich-vu/nhap-kho`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ma_dich_vu: Number(ma_dich_vu || 1),
            so_luong_nhap: Number(so_luong_nhap || 50),
            gia_nhap: Number(gia_nhap || 12000),
            ma_chu_san: activeOwnerId,
            ma_co_so: portalMode === 'CHU_SAN' && selectedOwnerCoSoId ? selectedOwnerCoSoId : null
          })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `📦 Đã nhập ${so_luong_nhap} [${dv?.ten_dich_vu}] vào kho!` });
          loadAllDataFromBackend();
          setImportStockModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
      } catch (err) { }

      const newPhieu: PhieuNhapKho = {
        id: Math.max(...inventoryList.map((p) => p.id), 0) + 1,
        ma_dich_vu: Number(ma_dich_vu || 1),
        ten_dich_vu: dv?.ten_dich_vu || 'Nước uống',
        don_vi_tinh: dv?.don_vi_tinh || 'Chai',
        so_luong_nhap: Number(so_luong_nhap || 50),
        gia_nhap: Number(gia_nhap || 12000),
        tong_tien_nhap: Number(so_luong_nhap || 50) * Number(gia_nhap || 12000),
        ngay_nhap: ngay_nhap || new Date().toISOString().split('T')[0]
      };
      setInventoryList([newPhieu, ...inventoryList]);
      setServiceList(serviceList.map((s) => (s.id === Number(ma_dich_vu || 1) ? { ...s, ton_kho: s.ton_kho + Number(so_luong_nhap || 50) } : s)));
      setToastMessage({ type: 'success', message: `📦 Đã nhập ${so_luong_nhap} [${dv?.ten_dich_vu}] vào kho!` });
    } else {
      setInventoryList(inventoryList.map(p => p.id === id ? { ...p, so_luong_nhap: Number(so_luong_nhap), gia_nhap: Number(gia_nhap), tong_tien_nhap: Number(so_luong_nhap) * Number(gia_nhap) } : p));
      setToastMessage({ type: 'success', message: `📦 Đã cập nhật phiếu nhập kho!` });
    }
    setImportStockModal({ isOpen: false, mode: 'ADD', data: {} });
  };

  const handleDeleteInventory = (id: number, tenDichVu?: string) => {
    openDeleteConfirm(
      'Xóa Phiếu Nhập Kho',
      'Bạn có chắc chắn muốn xóa phiếu nhập kho này?',
      `📦 Phiếu nhập: #${id} ${tenDichVu ? `(${tenDichVu})` : ''}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/dich-vu/phieu-nhap/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa phiếu nhập kho!' });
            loadAllDataFromBackend();
            return;
          }
        } catch (err) { }

        setInventoryList((prev) => prev.filter(p => p.id !== id));
        setToastMessage({ type: 'success', message: '🗑️ Đã xóa phiếu nhập kho!' });
      }
    );
  };

  // 7. Thêm/Sửa Người Dùng (Nguoi_Dung) - hỗ trợ Tên đăng nhập và/hoặc Gmail
  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ho_ten, ten_dang_nhap, email, so_dien_thoai, vai_tro, mat_khau, anh_dai_dien, ma_chu_san_quan_ly } = userModal.data;
    const cleanHoTen = ho_ten ? ho_ten.trim() : '';
    const cleanUsername = ten_dang_nhap ? ten_dang_nhap.trim() : '';
    const cleanEmail = email ? email.trim() : '';

    if (userModal.mode === 'EDIT' && Number(id) === 1) {
      if (!mat_khau?.trim()) {
        setToastMessage({ type: 'error', message: 'Vui lòng nhập mật khẩu mới cho tài khoản quản trị hệ thống.' });
        return;
      }
      try {
        const res = await fetch(`${API_BASE}/auth/users/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ mat_khau })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          setToastMessage({ type: 'error', message: data.message || 'Không thể đổi mật khẩu tài khoản quản trị hệ thống.' });
          return;
        }
        setToastMessage({ type: 'success', message: 'Đã đổi mật khẩu tài khoản quản trị hệ thống.' });
        setUserModal({ isOpen: false, mode: 'ADD', data: {} });
        return;
      } catch {
        setToastMessage({ type: 'error', message: 'Không thể kết nối máy chủ để đổi mật khẩu.' });
        return;
      }
    }

    if (!cleanHoTen || (!cleanUsername && !cleanEmail)) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập Họ tên và ít nhất Tên đăng nhập hoặc Gmail!' });
      return;
    }

    const defaultRole = portalMode === 'ADMIN' ? 'CHU_SAN' : 'NHAN_VIEN';
    const targetRole = vai_tro || defaultRole;
    const activeOwnerId = portalMode === 'CHU_SAN'
      ? (ownerCoSoList.find((c: any) => c.id === selectedOwnerCoSoId)?.ma_chu_san || currentAdminUser?.id || null)
      : null;
    const resolvedChuSanId = targetRole === 'NHAN_VIEN'
      ? (ma_chu_san_quan_ly ? Number(ma_chu_san_quan_ly) : (activeOwnerId ? Number(activeOwnerId) : 0))
      : 0;

    try {
      if (userModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/auth/users`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ho_ten: cleanHoTen,
            ten_dang_nhap: cleanUsername || null,
            email: cleanEmail || null,
            so_dien_thoai: so_dien_thoai || '',
            mat_khau: mat_khau || '123456',
            vai_tro: targetRole,
            ma_chu_san_quan_ly: resolvedChuSanId > 0 ? resolvedChuSanId : null,
            anh_dai_dien: anh_dai_dien || ''
          })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setToastMessage({ type: 'success', message: `👤 Đã tạo tài khoản [${cleanHoTen}] thành công!` });
          loadAllDataFromBackend();
          setUserModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
        setToastMessage({ type: 'error', message: data.message || 'Không thể tạo tài khoản người dùng!' });
        return;
      } else {
        const res = await fetch(`${API_BASE}/auth/users/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ho_ten: cleanHoTen,
            ten_dang_nhap: cleanUsername || null,
            email: cleanEmail || null,
            so_dien_thoai: so_dien_thoai || '',
            vai_tro: targetRole,
            ma_chu_san_quan_ly: resolvedChuSanId,
            mat_khau: mat_khau || '',
            anh_dai_dien: anh_dai_dien || ''
          })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setToastMessage({ type: 'success', message: `👤 Đã cập nhật tài khoản [${cleanHoTen}]!` });
          loadAllDataFromBackend();
          setUserModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
        setToastMessage({ type: 'error', message: data.message || 'Không thể cập nhật tài khoản người dùng!' });
        return;
      }
    } catch {
      setToastMessage({ type: 'error', message: 'Không thể kết nối máy chủ để lưu tài khoản.' });
    }
  };

  const handleDeleteUser = (id: number, userName?: string) => {
    openDeleteConfirm(
      'Xóa Tài Khoản Người Dùng',
      'Bạn có chắc chắn muốn xóa tài khoản này khỏi hệ thống? Hành động này không thể hoàn tác.',
      `👤 Người dùng: ${userName || `ID #${id}`}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/auth/users/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
          const data = await res.json();
          if (res.ok && data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa tài khoản người dùng!' });
            loadAllDataFromBackend();
            return;
          }
          setToastMessage({ type: 'error', message: data.message || 'Không thể xóa tài khoản người dùng.' });
        } catch {
          setToastMessage({ type: 'error', message: 'Không thể kết nối máy chủ để xóa tài khoản.' });
        }
      }
    );
  };

  // 8. Thêm/Sửa Vai Trò (Vai_Tro)
  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const { MaVaiTro, TenVaiTro, MoTa } = roleModal.data;
    if (!TenVaiTro) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập tên vai trò!' });
      return;
    }

    try {
      if (roleModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/auth/vai-tro`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ TenVaiTro, MoTa: MoTa || '' })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `🛡️ Đã thêm vai trò [${TenVaiTro}] thành công!` });
          loadAllDataFromBackend();
          setRoleModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/auth/vai-tro/${MaVaiTro}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ TenVaiTro, MoTa: MoTa || '' })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `🛡️ Đã cập nhật vai trò [${TenVaiTro}]!` });
          loadAllDataFromBackend();
          setRoleModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
      }
    } catch (err) { }

    if (roleModal.mode === 'ADD') {
      const newId = Math.max(...roleList.map((r) => r.MaVaiTro), 0) + 1;
      setRoleList([...roleList, { MaVaiTro: newId, TenVaiTro, MoTa: MoTa || '' }]);
      setToastMessage({ type: 'success', message: `🛡️ Đã thêm vai trò mới [${TenVaiTro}]!` });
    } else {
      setRoleList(roleList.map((r) => (r.MaVaiTro === MaVaiTro ? { ...r, TenVaiTro, MoTa: MoTa || '' } : r)));
      setToastMessage({ type: 'success', message: `🛡️ Đã cập nhật vai trò [${TenVaiTro}]!` });
    }
    setRoleModal({ isOpen: false, mode: 'ADD', data: {} });
  };

  const handleToggleConfig = async (ma_cau_hinh: string, currentGiaTri: string) => {
    const newGiaTri = currentGiaTri === '1' ? '0' : '1';
    setIsUpdatingConfig(ma_cau_hinh);
    setConfigList((prev) =>
      prev.map((c) => (c.ma_cau_hinh === ma_cau_hinh ? { ...c, gia_tri: newGiaTri } : c))
    );

    try {
      const res = await fetch(`${API_BASE}/auth/cau-hinh/${ma_cau_hinh}`, {
        method: 'PUT',
        headers: {
          ...getAuthHeaders()
        },
        body: JSON.stringify({ gia_tri: newGiaTri })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToastMessage({
          type: 'success',
          message: `⚙️ Đã ${newGiaTri === '1' ? 'BẬT' : 'TẮT'} thành công [${ma_cau_hinh}]!`
        });
      } else {
        setConfigList((prev) =>
          prev.map((c) => (c.ma_cau_hinh === ma_cau_hinh ? { ...c, gia_tri: currentGiaTri } : c))
        );
        setToastMessage({
          type: 'error',
          message: data.message || 'Lỗi khi cập nhật cấu hình hệ thống'
        });
      }
    } catch (err: any) {
      setConfigList((prev) =>
        prev.map((c) => (c.ma_cau_hinh === ma_cau_hinh ? { ...c, gia_tri: currentGiaTri } : c))
      );
      setToastMessage({
        type: 'error',
        message: err.message || 'Không thể kết nối máy chủ để cập nhật cấu hình!'
      });
    } finally {
      setIsUpdatingConfig(null);
    }
  };

  const handleDeleteRole = (id: number, roleName?: string) => {
    openDeleteConfirm(
      'Xóa Vai Trò Phân Quyền',
      'Bạn có chắc chắn muốn xóa vai trò này khỏi hệ thống?',
      `🛡️ Vai trò: ${roleName || `ID #${id}`}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/auth/vai-tro/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa vai trò!' });
            loadAllDataFromBackend();
            return;
          } else {
            setToastMessage({ type: 'error', message: data.message || 'Không thể xóa vai trò này!' });
            return;
          }
        } catch (err) { }

        setRoleList((prev) => prev.filter(r => r.MaVaiTro !== id));
        setToastMessage({ type: 'success', message: '🗑️ Đã xóa vai trò!' });
      }
    );
  };

  // 9. Quản lý Banner Quảng Cáo (Banner)

  return {
    handleSaveBooking,
    handleSaveCourt,
    handleDeleteCourt,
    handleSaveLoaiSan,
    handleDeleteLoaiSan,
    handleSaveService,
    handleDeleteService,
    handleSaveImportStock,
    handleDeleteInventory,
    handleSaveUser,
    handleDeleteUser,
    handleSaveRole,
    handleToggleConfig,
    handleDeleteRole
  };
}
