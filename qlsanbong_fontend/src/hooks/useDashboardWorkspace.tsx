import { useState, useMemo, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { io, Socket } from 'socket.io-client';
import { useAppTheme } from './useAppTheme';
import { AuthUser } from '../pages/Login/login';
import { contentService, BannerItem, LienHePayload, LoaiTinTuc, TinTucItem, AboutUsData, VoucherAdminItem, CauHoiItem } from '../services/contentService';
import {
  TabType, ConciergeRequest, AdminFacilityLocation, FacilityFilterDropdownOption,
  FacilityFilterDropdownProps, FacilityFilterDropdown, AdminFacilityForm, TIME_OPTIONS_24H,
  parseCleanNumberInput, SanBong, LoaiSan, KhungGio, DonDatSan, ChiTietDichVu, DichVu,
  PhieuNhapKho, ThanhToan, LichSuHoanTien, LichSuDoiSan, NguoiDung, CauHinhHeThong,
  VaiTro, API_BASE, getAuthHeaders, formatVNDate, formatTimeSlot, SidebarItem,
  SidebarGroup, ADMIN_SIDEBAR_GROUPS, CHU_SAN_SIDEBAR_GROUPS
} from '../types/dashboard';

export function useDashboardWorkspace(portalMode: 'ADMIN' | 'CHU_SAN' = 'ADMIN') {
  const router = useRouter();
  const { isDarkMode, setIsDarkMode, toggleTheme } = useAppTheme(true);
  const [activeTab, setActiveTab] = useState<TabType>('OVERVIEW');

  // State Đa Chủ Sân & Quản trị Sàn
  const [ownerCoSoList, setOwnerCoSoList] = useState<any[]>([]);
  const [selectedOwnerCoSoId, setSelectedOwnerCoSoId] = useState<number | null>(1);
  const [reportStartDate, setReportStartDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [reportEndDate, setReportEndDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });
  const [reportFacilityId, setReportFacilityId] = useState<number | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isExportingReport, setIsExportingReport] = useState(false);
  const [adminSanStats, setAdminSanStats] = useState<any>(null);
  const [adminChuSanList, setAdminChuSanList] = useState<any[]>([]);
  const [adminYeuCauChuSan, setAdminYeuCauChuSan] = useState<any[]>([]);
  const [adminYeuCauDatHo, setAdminYeuCauDatHo] = useState<ConciergeRequest[]>([]);
  const [adminFacilityLocations, setAdminFacilityLocations] = useState<AdminFacilityLocation[]>([]);
  const [isLoadingAdminFacilityList, setIsLoadingAdminFacilityList] = useState(false);
  const [facilitySearch, setFacilitySearch] = useState('');
  const [isFacilitySearchExpanded, setIsFacilitySearchExpanded] = useState(false);
  const [facilityTypeFilter, setFacilityTypeFilter] = useState('ALL');
  const [facilityStatusFilter, setFacilityStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [facilityOnlineFilter, setFacilityOnlineFilter] = useState<'ALL' | 'ONLINE' | 'OFFLINE'>('ALL');
  const [facilityPage, setFacilityPage] = useState(1);
  const [facilityEditModal, setFacilityEditModal] = useState<{
    isOpen: boolean;
    facility: AdminFacilityForm | null;
    isSaving: boolean;
  }>({ isOpen: false, facility: null, isSaving: false });
  const [facilityCoordinateModal, setFacilityCoordinateModal] = useState<{
    isOpen: boolean;
    facility: AdminFacilityLocation | null;
    vi_do: number | string;
    kinh_do: number | string;
    isSaving: boolean;
  }>({ isOpen: false, facility: null, vi_do: '', kinh_do: '', isSaving: false });
  useEffect(() => {
    setFacilityPage(1);
  }, [facilitySearch, facilityTypeFilter, facilityStatusFilter, facilityOnlineFilter]);
  const [ownerApprovalModal, setOwnerApprovalModal] = useState<any>(null);
  const [ownerEditModal, setOwnerEditModal] = useState<any>(null);
  const [partnerActionsMenu, setPartnerActionsMenu] = useState<{ ma_co_so: number; top: number; left: number } | null>(null);
  const partnerActionsCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [claimEditModal, setClaimEditModal] = useState<any>(null);
  const [chuSanCustomers, setChuSanCustomers] = useState<any[]>([]);
  const [customerSearchKeyword, setCustomerSearchKeyword] = useState<string>('');
  const [coSoEditForm, setCoSoEditForm] = useState<any>(null);
  const [isSavingCoSo, setIsSavingCoSo] = useState<boolean>(false);

  // Quản Lý 3 Gói Phần Mềm Chủ Sân theo Cơ Sở (Admin) & Phân Quyền Theo Gói (Chủ Sân)
  const [goiDichVuList, setGoiDichVuList] = useState<any[]>([]);
  const [adminCoSoPackages, setAdminCoSoPackages] = useState<any[]>([]);
  const [adminAvailablePartnerFacilities, setAdminAvailablePartnerFacilities] = useState<any[]>([]);
  const [isLoadingPartnerFacilities, setIsLoadingPartnerFacilities] = useState(false);
  const [partnerFacilitiesLoadError, setPartnerFacilitiesLoadError] = useState('');
  const [adminPackageHistory, setAdminPackageHistory] = useState<any[]>([]);
  const [packageSearch, setPackageSearch] = useState<string>('');
  const [isOwnerRequestsModalOpen, setIsOwnerRequestsModalOpen] = useState<boolean>(false);
  const [ownerRequestsFilter, setOwnerRequestsFilter] = useState<'ALL' | 'PENDING' | 'DA_DUYET' | 'TU_CHOI'>('ALL');
  const [ownerRequestsSearch, setOwnerRequestsSearch] = useState<string>('');
  const [partnerFacilitySportFilter, setPartnerFacilitySportFilter] = useState<string>('ALL');
  const [partnerFacilityProvinceFilter, setPartnerFacilityProvinceFilter] = useState<string>('ALL');
  const partnerFacilityDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        partnerFacilityDropdownRef.current &&
        !partnerFacilityDropdownRef.current.contains(event.target as Node)
      ) {
        setOwnerEditModal((current: any) =>
          current && current.showFacilitySuggestions
            ? { ...current, showFacilitySuggestions: false }
            : current
        );
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const [claimSelectedPackages, setClaimSelectedPackages] = useState<Record<number, { ma_goi_dich_vu: number; so_thang: number }>>({});
  const [editGoiModal, setEditGoiModal] = useState<{ isOpen: boolean; isNew?: boolean; data: any; isSaving?: boolean }>({
    isOpen: false,
    data: {}
  });
  const [deleteGoiModal, setDeleteGoiModal] = useState<{ isOpen: boolean; data: any; isDeleting?: boolean }>({
    isOpen: false,
    data: null
  });
  const [assignCoSoPackageModal, setAssignCoSoPackageModal] = useState<{
    isOpen: boolean;
    coSo: any;
    ma_goi_dich_vu: number;
    so_thang: number;
    gia_thuc_thu: string;
    ghi_chu: string;
    isSaving?: boolean;
  }>({
    isOpen: false,
    coSo: null,
    ma_goi_dich_vu: 1,
    so_thang: 1,
    gia_thuc_thu: '',
    ghi_chu: ''
  });
  const [ownerPackageModal, setOwnerPackageModal] = useState<{
    isOpen: boolean;
    ma_goi_dich_vu: number;
    so_thang: number;
    isSubmittingWallet: boolean;
    isCreatingQR: boolean;
    isTogglingAutoRenew: boolean;
    qrData: any | null;
  }>({
    isOpen: false,
    ma_goi_dich_vu: 1,
    so_thang: 1,
    isSubmittingWallet: false,
    isCreatingQR: false,
    isTogglingAutoRenew: false,
    qrData: null
  });

  // Cấu hình tài khoản ngân hàng và Ví Đối Soát / Rút Tiền
  const [bankList, setBankList] = useState<any[]>([]);
  const [paymentConfigForm, setPaymentConfigForm] = useState<any>({
    ty_le_phi_san: 0,
    ten_ngan_hang: '',
    ma_bin_ngan_hang: '',
    so_tai_khoan: '',
    ten_chu_tai_khoan: ''
  });
  const [isSavingPaymentCfg, setIsSavingPaymentCfg] = useState<boolean>(false);
  const [payoutOverview, setPayoutOverview] = useState<{
    summary: {
      doanh_thu_truc_tiep: number;
      tong_san_thu_ho: number;
      tong_phi_san: number;
      so_du_kha_dung: number;
      dang_cho_chi_tra: number;
      da_chi_tra: number;
      so_giao_dich_chua_rut: number;
    };
    requests: any[];
  }>({
    summary: {
      doanh_thu_truc_tiep: 0,
      tong_san_thu_ho: 0,
      tong_phi_san: 0,
      so_du_kha_dung: 0,
      dang_cho_chi_tra: 0,
      da_chi_tra: 0,
      so_giao_dich_chua_rut: 0
    },
    requests: []
  });
  const [payoutNote, setPayoutNote] = useState<string>('');
  const [isCreatingPayoutReq, setIsCreatingPayoutReq] = useState<boolean>(false);
  const [adminCoSoPayConfigs, setAdminCoSoPayConfigs] = useState<any[]>([]);
  const [payoutProcessModal, setPayoutProcessModal] = useState<{
    isOpen: boolean;
    item: any | null;
    ma_giao_dich_chi: string;
    ghi_chu_admin: string;
  }>({ isOpen: false, item: null, ma_giao_dich_chi: '', ghi_chu_admin: '' });
  const [isProcessingPayout, setIsProcessingPayout] = useState<boolean>(false);

  // Quản lý phân trang cho từng Tab (10 bản ghi/trang)
  const [tabPages, setTabPages] = useState<Record<string, number>>({});
  const getTabPage = (tabKey: string) => tabPages[tabKey] || 1;
  const setTabPage = (tabKey: string, page: number) => {
    setTabPages((prev) => ({ ...prev, [tabKey]: page }));
  };

  const getPaginatedData = <T,>(list: T[], tabKey: string, pageSize = 10) => {
    const rawPage = getTabPage(tabKey);
    const total = (list || []).length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(Math.max(1, rawPage), totalPages);
    const startIndex = (currentPage - 1) * pageSize;
    return {
      items: (list || []).slice(startIndex, startIndex + pageSize),
      currentPage,
      totalItems: total,
      pageSize,
    };
  };

  // Quản lý xác thực & Phân quyền Admin
  const [currentAdminUser, setCurrentAdminUser] = useState<AuthUser | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);

  // Dữ liệu 11 Bảng CSDL từ SQL Server (100% Real Database Data)
  const [courtList, setCourtList] = useState<SanBong[]>([]);
  const [categoryList, setCategoryList] = useState<LoaiSan[]>([]);
  const [bookingList, setBookingList] = useState<DonDatSan[]>([]);
  const [fixedScheduleList, setFixedScheduleList] = useState<any[]>([]);
  const [fixedScheduleModal, setFixedScheduleModal] = useState<{
    isOpen: boolean;
    data: {
      ma_nguoi_dung?: number | '' | 'NEW';
      ma_san: number | '';
      ten_doi_bong: string;
      so_dien_thoai: string;
      cac_thu_trong_tuan: string[];
      gio_bat_dau: string;
      gio_ket_thuc: string;
      tu_ngay: string;
      den_ngay: string;
      don_gia_moi_buoi: number;
      tien_coc: number;
      bo_qua_ngay_trung: boolean;
      ghi_chu: string;
    };
    checkResult: {
      checked: boolean;
      loading: boolean;
      tong_so_buoi_du_kien?: number;
      so_buoi_hop_le?: number;
      so_buoi_bi_trung?: number;
      tong_tien_du_kien?: number;
      hop_le_hoan_toan?: boolean;
      chi_tiet_ngay?: any[];
      error?: string;
    };
  }>({
    isOpen: false,
    data: {
      ma_nguoi_dung: '',
      ma_san: '',
      ten_doi_bong: '',
      so_dien_thoai: '',
      cac_thu_trong_tuan: ['2', '4', '6'],
      gio_bat_dau: '18:30',
      gio_ket_thuc: '20:00',
      tu_ngay: '',
      den_ngay: '',
      don_gia_moi_buoi: 300000,
      tien_coc: 1000000,
      bo_qua_ngay_trung: false,
      ghi_chu: ''
    },
    checkResult: {
      checked: false,
      loading: false
    }
  });
  const [viewScheduleSessionsModal, setViewScheduleSessionsModal] = useState<{
    isOpen: boolean;
    schedule: any | null;
    sessions: any[];
    loading: boolean;
  }>({
    isOpen: false,
    schedule: null,
    sessions: [],
    loading: false
  });
  const [editFixedScheduleModal, setEditFixedScheduleModal] = useState<{
    isOpen: boolean;
    submitting: boolean;
    data: {
      id: number;
      ma_nguoi_dung?: number | '';
      ten_doi_bong: string;
      so_dien_thoai: string;
      don_gia_moi_buoi: number;
      tien_coc: number;
      trang_thai: string;
      ghi_chu: string;
      ten_san?: string;
      gio_bat_dau?: string;
      gio_ket_thuc?: string;
      cac_thu_trong_tuan?: string;
      tu_ngay?: string;
      den_ngay?: string;
      tong_so_buoi?: number;
    };
  }>({
    isOpen: false,
    submitting: false,
    data: {
      id: 0,
      ma_nguoi_dung: '',
      ten_doi_bong: '',
      so_dien_thoai: '',
      don_gia_moi_buoi: 0,
      tien_coc: 0,
      trang_thai: 'DANG_HIEU_LUC',
      ghi_chu: ''
    }
  });
  const [fixedScheduleSearch, setFixedScheduleSearch] = useState<string>('');
  const [fixedScheduleStatusFilter, setFixedScheduleStatusFilter] = useState<string>('ALL');
  const [fixedScheduleCourtFilter, setFixedScheduleCourtFilter] = useState<string>('ALL');
  const [serviceDetailList, setServiceDetailList] = useState<ChiTietDichVu[]>([]);
  const [serviceList, setServiceList] = useState<DichVu[]>([]);
  const [inventoryList, setInventoryList] = useState<PhieuNhapKho[]>([]);
  const [paymentList, setPaymentList] = useState<ThanhToan[]>([]);
  const [refundList, setRefundList] = useState<LichSuHoanTien[]>([]);
  const [exchangeList, setExchangeList] = useState<LichSuDoiSan[]>([]);
  const [cancelExchangeSubTab, setCancelExchangeSubTab] = useState<'HUY_SAN' | 'DOI_SAN'>('HUY_SAN');
  const [exchangeSearch, setExchangeSearch] = useState<string>('');
  const [exchangeModal, setExchangeModal] = useState<{
    isOpen: boolean;
    mode: 'ADD' | 'EDIT';
    data: any;
  }>({
    isOpen: false,
    mode: 'ADD',
    data: {}
  });
  const [adminRefundQRModal, setAdminRefundQRModal] = useState<LichSuHoanTien | null>(null);
  const [confirmRefundModal, setConfirmRefundModal] = useState<{
    isOpen: boolean;
    data: LichSuHoanTien | null;
    ghiChuAdmin: string;
    isSubmitting: boolean;
  }>({
    isOpen: false,
    data: null,
    ghiChuAdmin: '',
    isSubmitting: false
  });
  const [revertRefundModal, setRevertRefundModal] = useState<{
    isOpen: boolean;
    data: LichSuHoanTien | null;
    lyDoHoanTac: string;
    isSubmitting: boolean;
  }>({
    isOpen: false,
    data: null,
    lyDoHoanTac: '',
    isSubmitting: false
  });
  const [khungGioList, setKhungGioList] = useState<KhungGio[]>([]);
  const [userList, setUserList] = useState<NguoiDung[]>([]);
  const [roleList, setRoleList] = useState<VaiTro[]>([]);
  const [configList, setConfigList] = useState<CauHinhHeThong[]>([
    {
      ma_cau_hinh: 'GMAIL_SMTP_ENABLED',
      ten_cau_hinh: 'Gửi Email & OTP qua Gmail SMTP',
      gia_tri: '1',
      mo_ta: 'Bật/Tắt chức năng gửi mã OTP và email thông báo qua máy chủ Google Gmail SMTP'
    }
  ]);
  const [isUpdatingConfig, setIsUpdatingConfig] = useState<string | null>(null);
  const [lockedSlots, setLockedSlots] = useState<string[]>([]);

  // Dữ liệu mở rộng: Banner, Liên Hệ, Loại Tin Tức, Tin Tức, About Us
  const [bannerList, setBannerList] = useState<BannerItem[]>([]);
  const [lienHeList, setLienHeList] = useState<LienHePayload[]>([]);
  const [loaiTinList, setLoaiTinList] = useState<LoaiTinTuc[]>([]);
  const [newsList, setNewsList] = useState<TinTucItem[]>([]);
  const [faqList, setFaqList] = useState<CauHoiItem[]>([]);
  const [boundarySyncStatus, setBoundarySyncStatus] = useState<any>(null);
  const [isSyncingBoundaries, setIsSyncingBoundaries] = useState<boolean>(false);
  const [aboutUsData, setAboutUsData] = useState<AboutUsData>({
    ten_trung_tam: 'Trung Tâm Thể Thao Sport247',
    hotline: '0816344504',
    email: 'sinhvienxoan@gmail.com',
    dia_chi: 'Biên Hòa - Đồng Nai',
    link_map: '',
    gioi_thieu_ngan: '',
    bai_viet_about_us: '',
    link_facebook: '',
    link_zalo: ''
  });
  const [isSavingAboutUs, setIsSavingAboutUs] = useState<boolean>(false);

  const [bannerModal, setBannerModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<BannerItem> }>({
    isOpen: false,
    mode: 'ADD',
    data: { loai_banner: 'IMAGE', thu_tu: 1, trang_thai: 1 }
  });
  const [loaiTinModal, setLoaiTinModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<LoaiTinTuc> }>({
    isOpen: false,
    mode: 'ADD',
    data: { trang_thai: 1 }
  });
  const [faqModal, setFaqModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<CauHoiItem> }>({
    isOpen: false,
    mode: 'ADD',
    data: { nhan: 'Đặt sân', thu_tu: 1, trang_thai: 1 }
  });
  const [newsModal, setNewsModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<TinTucItem> }>({
    isOpen: false,
    mode: 'ADD',
    data: { ma_loai_tin: 1, trang_thai: 1 }
  });
  const [lienHeDetailModal, setLienHeDetailModal] = useState<{ isOpen: boolean; data: LienHePayload | null }>({
    isOpen: false,
    data: null
  });
  const [replyLienHeModal, setReplyLienHeModal] = useState<{
    isOpen: boolean;
    data: LienHePayload | null;
    tieu_de_tra_loi: string;
    noi_dung_tra_loi: string;
    isSubmitting: boolean;
  }>({
    isOpen: false,
    data: null,
    tieu_de_tra_loi: '',
    noi_dung_tra_loi: '',
    isSubmitting: false,
  });

  // Quản lý Voucher & Khuyến Mãi
  const [voucherList, setVoucherList] = useState<VoucherAdminItem[]>([]);
  const [voucherSearch, setVoucherSearch] = useState<string>('');
  const [voucherFilterStatus, setVoucherFilterStatus] = useState<string>('ALL');
  const [voucherModal, setVoucherModal] = useState<{
    isOpen: boolean;
    mode: 'ADD' | 'EDIT';
    data: Partial<VoucherAdminItem>;
    isSubmitting?: boolean;
  }>({
    isOpen: false,
    mode: 'ADD',
    data: {
      ma_code: '',
      tieu_de: '',
      mo_ta: '',
      loai_giam: 'PHAN_TRAM',
      gia_tri_giam: 10,
      giam_toi_da: 50000,
      don_toi_thieu: 0,
      chi_danh_cho_khach_moi: 0,
      gio_bat_dau: '',
      gio_ket_thuc: '',
      thu_trong_tuan: '',
      so_luong: '' as any,
      trang_thai: 1
    }
  });

  // Bộ lọc cho Đơn Đặt Sân & Thanh Toán
  const [filterCourtType, setFilterCourtType] = useState<string>('ALL');
  const [filterCourtId, setFilterCourtId] = useState<string>('ALL');
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<'ALL' | 'TIEN_MAT' | 'CHUYEN_KHOAN'>('ALL');
  const [filterBookingStatus, setFilterBookingStatus] = useState<'ALL' | 'DA_THANH_TOAN' | 'DA_COC' | 'CHUA_THANH_TOAN' | 'DA_HUY'>('ALL');
  const [filterCustomerType, setFilterCustomerType] = useState<'ALL' | 'KHACH_LE' | 'KHACH_DAT'>('ALL');

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);
  const [isUploadingCoSoImage, setIsUploadingCoSoImage] = useState<boolean>(false);
  const [isUploadingLoaiSanIcon, setIsUploadingLoaiSanIcon] = useState<boolean>(false);
  const [isUploadingServiceImage, setIsUploadingServiceImage] = useState<boolean>(false);

  useEffect(() => {
    if (toastMessage) {
      const t = setTimeout(() => setToastMessage(null), 3800);
      return () => clearTimeout(t);
    }
  }, [toastMessage]);

  // Xử lý tải ảnh từ File máy tính lên Cloudinary
  const handleUploadImageFile = async (file: File) => {
    setIsUploadingImage(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });
      const data = await res.json();
      if (data.success && data.url) {
        setCourtModal((prev) => ({ ...prev, data: { ...prev.data, hinh_anh: data.url } }));
        setToastMessage({ type: 'success', message: '☁️ Đã tải ảnh lên Cloudinary thành công!' });
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi tải ảnh lên Cloudinary' });
      }
    } catch (err: any) {
      console.error('Lỗi upload file:', err);
      setToastMessage({ type: 'error', message: err.message || 'Không thể kết nối máy chủ để upload ảnh' });
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Xử lý Dán link ảnh và chuyển sang lưu trữ trên Cloudinary
  const handleUploadImageUrl = async (url: string) => {
    if (!url || !url.trim()) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập đường link ảnh!' });
      return;
    }
    if (url.includes('cloudinary.com')) {
      setToastMessage({ type: 'info', message: 'Link ảnh này đã nằm trên Cloudinary!' });
      return;
    }
    setIsUploadingImage(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ url: url.trim() })
      });
      const data = await res.json();
      if (data.success && data.url) {
        setCourtModal((prev) => ({ ...prev, data: { ...prev.data, hinh_anh: data.url } }));
        setToastMessage({ type: 'success', message: '☁️ Đã chuyển đổi và lưu ảnh lên Cloudinary!' });
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi chuyển đổi link ảnh sang Cloudinary' });
      }
    } catch (err: any) {
      console.error('Lỗi upload url:', err);
      setToastMessage({ type: 'error', message: err.message || 'Không thể kết nối máy chủ để upload ảnh từ link' });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleUploadCoSoImage = async (file: File) => {
    setIsUploadingCoSoImage(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.url) {
        throw new Error(data.message || 'Không thể tải ảnh cơ sở lên.');
      }

      setCoSoEditForm((prev: Record<string, unknown> | null) => prev ? { ...prev, hinh_anh: data.url } : prev);
      setToastMessage({ type: 'success', message: 'Đã tải ảnh cơ sở lên thành công.' });
    } catch (error: unknown) {
      console.error('Lỗi upload ảnh cơ sở:', error);
      setToastMessage({
        type: 'error',
        message: error instanceof Error ? error.message : 'Không thể kết nối máy chủ để tải ảnh cơ sở.'
      });
    } finally {
      setIsUploadingCoSoImage(false);
    }
  };

  // Xử lý tải file trực tiếp từ máy tính (ảnh hoặc video) cho Banner Modal
  const handleUploadBannerFile = async (file: File, type: 'IMAGE' | 'VIDEO') => {
    setIsUploadingImage(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });
      const data = await res.json();
      if (data.success && data.url) {
        if (type === 'VIDEO') {
          setBannerModal((prev) => ({
            ...prev,
            data: { ...prev.data, video_url: data.url, loai_banner: 'VIDEO' }
          }));
          setToastMessage({ type: 'success', message: '🎥 Đã tải file video lên Cloudinary thành công!' });
        } else {
          setBannerModal((prev) => ({
            ...prev,
            data: { ...prev.data, hinh_anh: data.url, loai_banner: 'IMAGE' }
          }));
          setToastMessage({ type: 'success', message: '🖼️ Đã tải file ảnh lên Cloudinary thành công!' });
        }
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi tải file lên máy chủ' });
      }
    } catch (err: any) {
      console.error('Lỗi upload banner file:', err);
      setToastMessage({ type: 'error', message: err.message || 'Không thể kết nối máy chủ để upload file' });
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Xử lý tải file ảnh trực tiếp từ máy tính cho Tin Tức Modal
  const handleUploadNewsImageFile = async (file: File) => {
    setIsUploadingImage(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });
      const data = await res.json();
      if (data.success && data.url) {
        setNewsModal((prev) => ({
          ...prev,
          data: { ...prev.data, hinh_anh: data.url }
        }));
        setToastMessage({ type: 'success', message: '🖼️ Đã tải ảnh bài viết lên Cloudinary thành công!' });
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi tải ảnh bài viết' });
      }
    } catch (err: any) {
      console.error('Lỗi upload news image:', err);
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ upload' });
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Hàm kiểm tra linh hoạt vai trò Admin
  const checkIsAdmin = (user: any): boolean => {
    if (!user) return false;
    const role = (user.vai_tro || user.TenVaiTro || user.role || '').trim().toUpperCase();
    const maVaiTro = Number(user.MaVaiTro);
    return (
      role === 'ADMIN' ||
      role === 'QUAN_TRI_VIEN' ||
      role === 'QUANTRIVIEN' ||
      maVaiTro === 1
    );
  };

  // Hàm kiểm tra vai trò Chủ Sân hoặc Admin (cho /chusan-dashboard)
  const checkIsAuthorizedForPortal = (user: any): boolean => {
    if (!user) return false;
    if (checkIsAdmin(user)) return true;
    if (portalMode === 'CHU_SAN') {
      const role = (user.vai_tro || user.TenVaiTro || user.role || '').trim().toUpperCase();
      const maVaiTro = Number(user.MaVaiTro);
      return role === 'CHU_SAN' || maVaiTro === 4;
    }
    return false;
  };

  // Kiểm tra quyền Admin khi tải trang (Bảo mật 2 lớp: Local + Xác thực Backend)
  const verifyAdminRole = async (silent: boolean = false): Promise<boolean> => {
    if (!silent) setIsAuthChecking(true);
    try {
      const token = typeof window !== 'undefined'
        ? (localStorage.getItem('auth_token') || localStorage.getItem('token') || '')
        : '';
      const savedUserStr = typeof window !== 'undefined'
        ? (localStorage.getItem('auth_user') || localStorage.getItem('soccer_current_user') || '')
        : '';

      if (!token && !savedUserStr) {
        setCurrentAdminUser(null);
        setIsAuthorized(false);
        return false;
      }

      let parsedUser: any = null;
      if (savedUserStr) {
        try {
          parsedUser = JSON.parse(savedUserStr);
        } catch (err) {
          console.error('Lỗi parse saved user:', err);
        }
      }

      // Xác minh lại với server nếu có token
      if (token) {
        try {
          const res = await fetch(`${API_BASE}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const data = await res.json();
          if (res.ok && data.success && data.data) {
            const serverUser = data.data;
            if (checkIsAuthorizedForPortal(serverUser)) {
              const userObj: AuthUser = {
                ...(parsedUser || {}),
                ...serverUser,
                id: serverUser.id || parsedUser?.id,
                ho_ten: serverUser.ho_ten || parsedUser?.ho_ten || 'Quản Trị Viên',
                email: serverUser.email || parsedUser?.email || 'Admin@gmail.com',
                so_dien_thoai: serverUser.so_dien_thoai || parsedUser?.so_dien_thoai || '',
                vai_tro: serverUser.vai_tro || parsedUser?.vai_tro || 'ADMIN',
                anh_dai_dien: serverUser.anh_dai_dien || parsedUser?.anh_dai_dien
              };
              const nextStr = JSON.stringify(userObj);
              if (nextStr !== savedUserStr) {
                localStorage.setItem('auth_user', nextStr);
              }
              setCurrentAdminUser((prev) => (prev && JSON.stringify(prev) === nextStr ? prev : userObj));
              setIsAuthorized(true);
              return true;
            } else {
              setCurrentAdminUser(serverUser);
              setIsAuthorized(false);
              return false;
            }
          }
        } catch (serverErr) {
          console.warn('Lỗi kết nối server xác thực, kiểm tra qua local storage:', serverErr);
        }
      }

      // Fallback kiểm tra từ local storage
      if (parsedUser && checkIsAuthorizedForPortal(parsedUser)) {
        setCurrentAdminUser((prev) => (prev && JSON.stringify(prev) === JSON.stringify(parsedUser) ? prev : parsedUser));
        setIsAuthorized(true);
        return true;
      }

      setCurrentAdminUser(parsedUser);
      setIsAuthorized(false);
      return false;
    } catch (e) {
      console.error('Lỗi xác thực Admin:', e);
      setCurrentAdminUser(null);
      setIsAuthorized(false);
      return false;
    } finally {
      if (!silent) setIsAuthChecking(false);
    }
  };

  useEffect(() => {
    verifyAdminRole().then((isOk) => {
      if (isOk) {
        loadAllDataFromBackend();
      } else {
        // Chưa đăng nhập hoặc không phải ADMIN -> Chuyển hướng ngay về Trang chủ và bật modal đăng nhập
        router.replace('/?login=true&requireAdmin=true');
      }
    });

    const authKeys = new Set(['auth_user', 'auth_token', 'token', 'soccer_current_user']);
    const handleUserUpdated = (ev?: Event) => {
      if (ev && ev.type === 'storage') {
        const key = (ev as StorageEvent).key;
        if (key !== null && !authKeys.has(key)) return;
      }
      verifyAdminRole(true);
    };
    window.addEventListener('app:user-updated', handleUserUpdated);
    window.addEventListener('storage', handleUserUpdated);
    return () => {
      window.removeEventListener('app:user-updated', handleUserUpdated);
      window.removeEventListener('storage', handleUserUpdated);
    };
  }, []);

  // Lắng nghe Socket Real-time đồng bộ các khung giờ đang chọn và dữ liệu mới
  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || (typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.hostname}:5000` : 'http://localhost:5000');
    const socket: Socket = io(socketUrl, { transports: ['websocket', 'polling'] });

    socket.on('slots_updated', (updatedSlots: string[]) => {
      setLockedSlots(updatedSlots || []);
    });

    socket.on('booking_updated', () => {
      loadAllDataFromBackend(false);
    });

    socket.on('payment_success', () => {
      loadAllDataFromBackend(false);
    });

    socket.on('service_updated', (payload?: any) => {
      if (payload?.data && payload.action === 'update') {
        setServiceList((prev) => prev.map((s) => (s.id === payload.data.id ? { ...s, ...payload.data } : s)));
      } else if (payload?.data && payload.action === 'create') {
        setServiceList((prev) => {
          const exists = prev.some(s => s.id === payload.data.id);
          return exists ? prev.map(s => s.id === payload.data.id ? payload.data : s) : [...prev, payload.data];
        });
      } else if (payload?.id && payload.action === 'delete') {
        setServiceList((prev) => prev.filter(s => s.id !== payload.id));
      }
      loadAllDataFromBackend(false);
    });

    socket.on('data_updated', () => {
      loadAllDataFromBackend(false);
    });

    socket.on('pitch_updated', () => {
      loadAllDataFromBackend(false);
    });

    socket.on('payout_updated', () => {
      loadPaymentAndPayoutData();
    });

    socket.on('owner_claim_updated', () => {
      if (portalMode === 'ADMIN') loadAllDataFromBackend(false);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Bảo vệ tab Quản Lý Loại Sân & Khung Giờ Hệ Thống: Chỉ Admin Sàn (/Dashboard) được phép mở
  useEffect(() => {
    if (portalMode === 'CHU_SAN' && (activeTab === 'LOAI_SAN_GIA' || activeTab === 'KHUNG_GIO')) {
      setActiveTab('OVERVIEW');
    }
  }, [portalMode, activeTab]);

  useEffect(() => {
    if (portalMode !== 'ADMIN' || activeTab !== 'QUAN_LY_CO_SO') return;

    let cancelled = false;
    const loadFacilityLocations = async () => {
      setIsLoadingAdminFacilityList(true);
      try {
        const response = await fetch(`${API_BASE}/co-so/admin/co-so`, { headers: getAuthHeaders() });
        const result = await response.json();
        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error(result.message || 'Không thể tải danh sách cơ sở.');
        }
        if (!cancelled) setAdminFacilityLocations(result.data);
      } catch (error: unknown) {
        if (!cancelled) {
          setToastMessage({
            type: 'error',
            message: error instanceof Error ? error.message : 'Không thể tải danh sách cơ sở.'
          });
        }
      } finally {
        if (!cancelled) setIsLoadingAdminFacilityList(false);
      }
    };

    loadFacilityLocations();
    return () => {
      cancelled = true;
    };
  }, [portalMode, activeTab]);

  // Xử lý Đăng xuất Admin -> Chuyển hướng ngay về Trang chủ Khách hàng
  const handleAdminLogout = () => {
    localStorage.removeItem('auth_user');
    localStorage.removeItem('auth_token');
    localStorage.removeItem('token');
    localStorage.removeItem('soccer_current_user');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('app:logout'));
    }
    setCurrentAdminUser(null);
    setIsAuthorized(false);
    router.replace('/');
  };

  const handleExportFacilityReport = async () => {
    if (!reportFacilityId) {
      setToastMessage({ type: 'error', message: 'Vui lòng chọn cơ sở cần xuất báo cáo.' });
      return;
    }
    if (!reportStartDate || !reportEndDate || reportStartDate > reportEndDate) {
      setToastMessage({ type: 'error', message: 'Vui lòng chọn khoảng ngày hợp lệ.' });
      return;
    }

    setIsExportingReport(true);
    try {
      const params = new URLSearchParams({
        ma_co_so: String(reportFacilityId),
        tu_ngay: reportStartDate,
        den_ngay: reportEndDate
      });
      const response = await fetch(`${API_BASE}/bao-cao/xuat-excel?${params.toString()}`, {
        method: 'GET',
        headers: getAuthHeaders()
      });
      if (!response.ok) {
        let errorMessage = `Không thể xuất báo cáo (HTTP ${response.status}).`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch {
          // Keep the HTTP error message when the server does not return JSON.
        }
        throw new Error(errorMessage);
      }
      if (!response.headers.get('content-type')?.includes('spreadsheetml')) {
        throw new Error('Máy chủ không trả về file Excel hợp lệ.');
      }

      const file = await response.blob();
      const disposition = response.headers.get('content-disposition') || '';
      const filename = disposition.match(/filename="?([^";]+)"?/i)?.[1]
        || `BaoCao_CoSo_${reportFacilityId}_${reportStartDate}_${reportEndDate}.xlsx`;
      const downloadUrl = window.URL.createObjectURL(file);
      const downloadLink = document.createElement('a');
      downloadLink.href = downloadUrl;
      downloadLink.download = filename;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 1000);
      setIsReportModalOpen(false);
      setToastMessage({ type: 'success', message: 'Đã tải báo cáo Excel của cơ sở.' });
    } catch (error: unknown) {
      setToastMessage({
        type: 'error',
        message: error instanceof Error ? error.message : 'Không thể xuất báo cáo Excel.'
      });
    } finally {
      setIsExportingReport(false);
    }
  };

  // Đồng bộ toàn bộ các bảng từ Backend CSDL Stored Procedures (Hỗ trợ Multi-Tenant Chủ Sân)
  const loadAllDataFromBackend = async (showSpinner: boolean = true, overrideCoSoId?: number) => {
    if (showSpinner) setIsLoading(true);
    try {
      // Xác định cơ sở & chủ sân đang hoạt động nếu ở chế độ CHU_SAN
      let activeCoSoId: number | null = overrideCoSoId || selectedOwnerCoSoId || null;
      let activeChuSanId: number | null = null;
      let isNonAdminChuSan = false;
      let savedUser: any = null;
      try {
        savedUser = JSON.parse(localStorage.getItem('auth_user') || 'null');
        if (savedUser?.id && !checkIsAdmin(savedUser)) {
          activeChuSanId = Number(savedUser.id);
          isNonAdminChuSan = true;
        }
      } catch (_e) {}

      let hasOwnerFacilities = true;
      if (portalMode === 'CHU_SAN') {
        const coSoUrl = activeChuSanId
          ? `${API_BASE}/co-so?ma_chu_san=${activeChuSanId}`
          : `${API_BASE}/co-so?da_lien_ket=1`;
        const csRes = await fetch(coSoUrl).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        if (csRes?.success && Array.isArray(csRes.data) && csRes.data.length > 0) {
          setOwnerCoSoList(csRes.data);
          const matched = csRes.data.find((c: any) => c.id === activeCoSoId) || csRes.data[0];
          activeCoSoId = matched.id;
          activeChuSanId = matched.ma_chu_san || activeChuSanId;
          setSelectedOwnerCoSoId(matched.id);
          setCoSoEditForm({ ...matched });
        } else {
          hasOwnerFacilities = false;
          activeCoSoId = null;
          setOwnerCoSoList([]);
          setSelectedOwnerCoSoId(null);
          setCoSoEditForm({
            ten_co_so: '',
            dia_chi: '',
            quan_huyen: '',
            tinh_thanh: 'Đồng Nai',
            so_dien_thoai: savedUser?.so_dien_thoai || '',
            hinh_anh: '',
            gio_mo_cua: '06:00',
            gio_dong_cua: '23:00',
            mo_ta: ''
          });
        }
      }

      // Nếu là Chủ sân mới chưa có cơ sở nào: Cô lập hoàn toàn, trả về rỗng toàn bộ dữ liệu vận hành (không rò rỉ dữ liệu sàn)
      const isChuSanEmpty = portalMode === 'CHU_SAN' && isNonAdminChuSan && !hasOwnerFacilities;
      const coSoParam = portalMode === 'CHU_SAN' && activeCoSoId ? `ma_co_so=${activeCoSoId}` : '';
      const chuSanParam = portalMode === 'CHU_SAN' && activeChuSanId ? `ma_chu_san=${activeChuSanId}` : '';
      const ownerQuery = [chuSanParam, coSoParam].filter(Boolean).join('&');
      const ownerQuerySuffix = ownerQuery ? `?${ownerQuery}` : '';
      const sanQuery = portalMode === 'CHU_SAN' && activeCoSoId ? `?ma_co_so=${activeCoSoId}` : '';
      const donQuery = portalMode === 'CHU_SAN' && activeCoSoId ? `?ma_co_so=${activeCoSoId}` : '';
      const chuSanOnlySuffix = chuSanParam ? `?${chuSanParam}` : '';
      const emptySuccess = Promise.resolve({ success: true, data: [] });

      const results = await Promise.allSettled([
        // 0: Sân bóng (lọc theo cơ sở nếu ở trang Chủ Sân)
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/dat-san/san-bong${sanQuery}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 1: Loại sân (danh mục dùng chung)
        fetch(`${API_BASE}/dat-san/loai-san`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 2: Tất cả đơn đặt sân (lọc theo cơ sở nếu ở trang Chủ Sân)
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/dat-san/tat-ca-don${donQuery}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 3: Chi tiết bán hàng dịch vụ
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/dich-vu/chi-tiet-ban-hang${ownerQuerySuffix}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 4: Danh mục dịch vụ
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/dich-vu${ownerQuerySuffix}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 5: Phiếu nhập kho
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/dich-vu/phieu-nhap${ownerQuerySuffix}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 6: Giao dịch thanh toán
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/thanh-toan/danh-sach${ownerQuerySuffix}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 7: Lịch sử hoàn tiền
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/thanh-toan/hoan-tien${ownerQuerySuffix}`, { headers: getAuthHeaders() }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 8: Khung giờ (danh mục dùng chung)
        fetch(`${API_BASE}/dat-san/khung-gio/all`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 9: Người dùng (Users - tách rõ portal Admin vs Chủ Sân)
        isChuSanEmpty
          ? emptySuccess
          : fetch(
              `${API_BASE}/auth/users?portal_mode=${portalMode}${portalMode === 'CHU_SAN' && activeChuSanId ? `&ma_chu_san=${activeChuSanId}` : ''}`,
              { headers: getAuthHeaders() }
            ).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 10: Vai trò (Roles)
        fetch(`${API_BASE}/auth/vai-tro`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 11: Banners quảng cáo
        fetch(`${API_BASE}/banner/admin`, { headers: getAuthHeaders() }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 12: Liên hệ khách hàng
        fetch(`${API_BASE}/lien-he`, { headers: getAuthHeaders() }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 13: Loại tin tức
        fetch(`${API_BASE}/tin-tuc/loai-tin/admin`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 14: Danh sách tin tức
        fetch(`${API_BASE}/tin-tuc/admin`, { headers: getAuthHeaders() }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 15: Cấu hình hệ thống Bật/Tắt
        fetch(`${API_BASE}/auth/cau-hinh`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 16: Nội dung About Us
        contentService.getAboutUs().catch(() => null),
        // 17: Hợp đồng Lịch cố định
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/dat-san/lich-co-dinh${ownerQuerySuffix}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 18: Danh sách Lịch sử Đổi Sân & Dời Giờ
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/dat-san/doi-san/danh-sach${ownerQuerySuffix}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 19: Danh sách Voucher Khuyến Mãi (lọc theo cơ sở khi ở portal Chủ Sân)
        isChuSanEmpty
          ? emptySuccess
          : contentService.getVouchersAdmin(
              portalMode === 'CHU_SAN'
                ? {
                    ...(activeChuSanId ? { ma_chu_san: activeChuSanId } : {}),
                    ...(activeCoSoId ? { ma_co_so: activeCoSoId } : {})
                  }
                : undefined
            ).catch(() => null),
        // 20: Dữ liệu Quản trị Sàn Admin (hoặc Khách hàng đặt sân tại cơ sở đang chọn của Chủ sân)
        portalMode === 'ADMIN'
          ? fetch(`${API_BASE}/co-so/admin/thong-ke`).then((r) => (r.ok ? r.json() : null)).catch(() => null)
          : (isChuSanEmpty
            ? emptySuccess
            : fetch(`${API_BASE}/co-so/chu-san/khach-hang${ownerQuerySuffix}`).then((r) => (r.ok ? r.json() : null)).catch(() => null)),
        // 21: Danh sách Chủ Sân (Admin)
        portalMode === 'ADMIN'
          ? fetch(`${API_BASE}/co-so/admin/chu-san`, { headers: getAuthHeaders() }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
          : Promise.resolve(null),
        // 22: Yêu cầu xác nhận Chủ Sân (Admin)
        portalMode === 'ADMIN'
          ? fetch(`${API_BASE}/co-so/yeu-cau-chu-san`, { headers: getAuthHeaders() }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
          : Promise.resolve(null),
        // 23: Yêu cầu đặt hộ từ Bản Đồ (Admin)
        portalMode === 'ADMIN'
          ? fetch(`${API_BASE}/co-so/yeu-cau-dat-ho`).then((r) => (r.ok ? r.json() : null)).catch(() => null)
          : Promise.resolve(null),
        // 24: Câu hỏi thường gặp (FAQ - Admin)
        portalMode === 'ADMIN'
          ? contentService.getCauHoiAdmin().catch(() => null)
          : Promise.resolve(null),
        // 25: Trạng thái đồng bộ địa giới hành chính 34 tỉnh & phường/xã (Admin)
        portalMode === 'ADMIN'
          ? fetch(`${API_BASE}/co-so/admin/dong-bo-dia-gioi/trang-thai`, { headers: getAuthHeaders() }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
          : Promise.resolve(null),
      ]);

      // 0. Sân bóng
      let loadedCourts: SanBong[] = [];
      if (results[0].status === 'fulfilled' && results[0].value?.success && Array.isArray(results[0].value.data)) {
        loadedCourts = results[0].value.data;
        setCourtList(loadedCourts);
      }
      const ownerCourtIds = new Set(loadedCourts.map((c: any) => Number(c.id)));

      // 1. Loại sân
      if (results[1].status === 'fulfilled' && results[1].value?.success && Array.isArray(results[1].value.data)) {
        setCategoryList(results[1].value.data);
      }
      // 2. Tất cả đơn đặt sân
      let loadedBookings: any[] = [];
      if (results[2].status === 'fulfilled' && results[2].value?.success && Array.isArray(results[2].value.data)) {
        loadedBookings = results[2].value.data.map((b: any) => ({ ...b, dich_vu_da_dung: b.dich_vu_da_dung || b.chi_tiet_dich_vu || [] }));
        setBookingList(loadedBookings);
      }
      const ownerBookingIds = new Set(loadedBookings.map((b: any) => Number(b.id)));
      // 3. Chi tiết bán hàng dịch vụ
      if (results[3].status === 'fulfilled' && results[3].value?.success && Array.isArray(results[3].value.data)) {
        setServiceDetailList(results[3].value.data);
      }
      // 4. Danh mục dịch vụ
      if (results[4].status === 'fulfilled' && results[4].value?.success && Array.isArray(results[4].value.data)) {
        setServiceList(results[4].value.data);
      }
      // 5. Phiếu nhập kho
      if (results[5].status === 'fulfilled' && results[5].value?.success && Array.isArray(results[5].value.data)) {
        setInventoryList(results[5].value.data);
      }
      // 6. Giao dịch thanh toán
      if (results[6].status === 'fulfilled' && results[6].value?.success && Array.isArray(results[6].value.data)) {
        setPaymentList(results[6].value.data);
      }
      // 7. Lịch sử hoàn tiền
      if (results[7].status === 'fulfilled' && results[7].value?.success && Array.isArray(results[7].value.data)) {
        setRefundList(results[7].value.data);
      }
      // 8. Khung giờ
      if (results[8].status === 'fulfilled' && results[8].value?.success && Array.isArray(results[8].value.data)) {
        setKhungGioList(results[8].value.data);
      }
      // 9. Người dùng (Users)
      if (results[9].status === 'fulfilled' && results[9].value?.success && Array.isArray(results[9].value.data)) {
        const uData: NguoiDung[] = results[9].value.data;
        setUserList(uData);
        // Tự động đồng bộ ảnh đại diện và họ tên mới nhất cho tài khoản Admin đang đăng nhập
        setCurrentAdminUser((prevAdmin) => {
          if (!prevAdmin) return prevAdmin;
          const matched = uData.find((u) => u.id === prevAdmin.id || (u.email && prevAdmin.email && u.email.toLowerCase() === prevAdmin.email.toLowerCase()));
          if (matched && (matched.anh_dai_dien !== prevAdmin.anh_dai_dien || matched.ho_ten !== prevAdmin.ho_ten)) {
            const updated = {
              ...prevAdmin,
              ho_ten: matched.ho_ten || prevAdmin.ho_ten,
              anh_dai_dien: matched.anh_dai_dien || prevAdmin.anh_dai_dien
            };
            try {
              if (localStorage.getItem('auth_user')) {
                localStorage.setItem('auth_user', JSON.stringify(updated));
              }
            } catch (e) {}
            return updated;
          }
          return prevAdmin;
        });
      }
      // 10. Vai trò (Roles)
      if (results[10].status === 'fulfilled' && results[10].value?.success && Array.isArray(results[10].value.data)) {
        setRoleList(results[10].value.data);
      }
      // 11. Banners quảng cáo
      if (results[11].status === 'fulfilled' && results[11].value?.success && Array.isArray(results[11].value.data)) {
        setBannerList(results[11].value.data);
      }
      // 12. Liên hệ khách hàng
      if (results[12].status === 'fulfilled' && results[12].value?.success && Array.isArray(results[12].value.data)) {
        setLienHeList(results[12].value.data);
      }
      // 13. Loại tin tức
      if (results[13].status === 'fulfilled' && results[13].value?.success && Array.isArray(results[13].value.data)) {
        setLoaiTinList(results[13].value.data);
      }
      // 14. Danh sách tin tức
      if (results[14].status === 'fulfilled' && results[14].value?.success && Array.isArray(results[14].value.data)) {
        setNewsList(results[14].value.data);
      }
      // 15. Cấu hình hệ thống Bật/Tắt
      const res15: any = results[15];
      if (res15 && res15.status === 'fulfilled' && res15.value?.success && Array.isArray(res15.value.data)) {
        setConfigList(res15.value.data);
      }
      // 16. Nội dung About Us
      const res16: any = results[16];
      if (res16 && res16.status === 'fulfilled' && res16.value?.success && res16.value.data) {
        setAboutUsData(res16.value.data);
      }
      // 17. Hợp đồng Lịch Cố Định
      const res17: any = results[17];
      if (res17 && res17.status === 'fulfilled' && res17.value?.success && Array.isArray(res17.value.data)) {
        const rawFixed = res17.value.data;
        setFixedScheduleList(portalMode === 'CHU_SAN' && ownerCourtIds.size > 0
          ? rawFixed.filter((f: any) => ownerCourtIds.has(Number(f.ma_san)))
          : rawFixed);
      }
      // 18. Lịch Sử Đổi Sân & Dời Giờ
      const res18: any = results[18];
      if (res18 && res18.status === 'fulfilled' && res18.value?.success && Array.isArray(res18.value.data)) {
        const rawEx = res18.value.data;
        setExchangeList(portalMode === 'CHU_SAN' && ownerBookingIds.size > 0
          ? rawEx.filter((ex: any) => ownerBookingIds.has(Number(ex.ma_don_dat)))
          : rawEx);
      }
      // 19. Voucher Khuyến Mãi
      const res19: any = results[19];
      if (res19 && res19.status === 'fulfilled' && res19.value?.success && Array.isArray(res19.value.data)) {
        setVoucherList(res19.value.data);
      }
      // 20. Thống kê Admin hoặc Khách hàng của Chủ sân
      const res20: any = results[20];
      if (res20 && res20.status === 'fulfilled' && res20.value?.success) {
        if (portalMode === 'ADMIN') {
          setAdminSanStats(res20.value.data);
        } else if (Array.isArray(res20.value.data)) {
          setChuSanCustomers(res20.value.data);
        }
      }
      // 21-23. Dữ liệu Quản trị Chủ Sân & Duyệt Yêu Cầu (Admin)
      const res21: any = results[21];
      if (res21 && res21.status === 'fulfilled' && res21.value?.success && Array.isArray(res21.value.data)) {
        setAdminChuSanList(res21.value.data);
      }
      const res22: any = results[22];
      if (res22 && res22.status === 'fulfilled' && res22.value?.success && Array.isArray(res22.value.data)) {
        setAdminYeuCauChuSan(res22.value.data);
      }
      const res23: any = results[23];
      if (res23 && res23.status === 'fulfilled' && res23.value?.success && Array.isArray(res23.value.data)) {
        setAdminYeuCauDatHo(res23.value.data);
      }
      const res24: any = results[24];
      if (res24 && res24.status === 'fulfilled' && res24.value?.success && Array.isArray(res24.value.data)) {
        setFaqList(res24.value.data);
      }
      const res25: any = results[25];
      if (res25 && res25.status === 'fulfilled' && res25.value?.success && res25.value.data) {
        setBoundarySyncStatus(res25.value.data);
      }

      // Đồng bộ tài khoản ngân hàng và đối soát Chủ Sân
      await loadPaymentAndPayoutData(activeCoSoId, activeChuSanId);
      if (portalMode === 'ADMIN') {
        await loadPackageAdminData();
      } else {
        try {
          const gRes = await fetch(`${API_BASE}/goi-dich-vu`, { headers: getAuthHeaders() }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
          if (gRes?.success && Array.isArray(gRes.data)) {
            setGoiDichVuList(gRes.data);
          }
        } catch {}
      }
    } catch (err) {
      console.warn('Lỗi tải dữ liệu từ CSDL:', err);
    } finally {
      if (showSpinner) setIsLoading(false);
    }
  };

  const loadPaymentAndPayoutData = async (overrideCoSoId?: number | null, overrideChuSanId?: number | null) => {
    try {
      const headers = getAuthHeaders();
      const targetCoSoId = overrideCoSoId !== undefined ? overrideCoSoId : selectedOwnerCoSoId;
      const targetChuSanId = overrideChuSanId !== undefined ? overrideChuSanId : currentAdminUser?.id;

      const jobs: Promise<any>[] = [
        bankList.length > 0
          ? Promise.resolve({ success: true, data: bankList })
          : fetch(`${API_BASE}/thanh-toan/danh-sach-ngan-hang`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(
          `${API_BASE}/thanh-toan/doi-soat${
            portalMode === 'CHU_SAN'
              ? `?${[targetChuSanId ? `ma_chu_san=${targetChuSanId}` : '', targetCoSoId ? `ma_co_so=${targetCoSoId}` : ''].filter(Boolean).join('&')}`
              : ''
          }`,
          { headers }
        ).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        portalMode === 'CHU_SAN' && targetCoSoId
          ? fetch(`${API_BASE}/thanh-toan/cau-hinh-co-so/${targetCoSoId}`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
          : portalMode === 'ADMIN'
            ? fetch(`${API_BASE}/thanh-toan/cau-hinh-co-so`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
            : Promise.resolve(null)
      ];

      const [bRes, dsRes, cfgRes] = await Promise.all(jobs);
      if (bRes?.success && Array.isArray(bRes.data)) {
        setBankList(bRes.data);
      }
      if (dsRes?.success && dsRes.data) {
        setPayoutOverview({
          summary: dsRes.data.summary || {
            doanh_thu_truc_tiep: 0,
            tong_san_thu_ho: 0,
            tong_phi_san: 0,
            so_du_kha_dung: 0,
            dang_cho_chi_tra: 0,
            da_chi_tra: 0,
            so_giao_dich_chua_rut: 0
          },
          requests: Array.isArray(dsRes.data.requests) ? dsRes.data.requests : []
        });
      }
      if (portalMode === 'CHU_SAN' && cfgRes?.success && cfgRes.data) {
        setPaymentConfigForm((prev: any) => ({
          ...prev,
          ...cfgRes.data,
          che_do_thanh_toan: 'SAN_THU_HO'
        }));
      } else if (portalMode === 'ADMIN' && cfgRes?.success && Array.isArray(cfgRes.data)) {
        setAdminCoSoPayConfigs(cfgRes.data);
      }
    } catch (e) {
      console.warn('Lỗi tải dữ liệu đối soát/ngân hàng:', e);
    }
  };

  const loadPackageAdminData = async () => {
    setIsLoadingPartnerFacilities(true);
    try {
      const headers = getAuthHeaders();
      const [gRes, csRes, partnerFacilitiesRes] = await Promise.all([
        fetch(`${API_BASE}/goi-dich-vu?all=1`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(`${API_BASE}/co-so/admin/goi-dich-vu`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(`${API_BASE}/co-so/admin/co-so-co-the-gan-chu-san`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      ]);
      if (gRes?.success && Array.isArray(gRes.data)) {
        setGoiDichVuList(gRes.data);
      }
      if (csRes?.success && csRes.data) {
        setAdminCoSoPackages(Array.isArray(csRes.data.facilities) ? csRes.data.facilities : []);
        setAdminPackageHistory(Array.isArray(csRes.data.history) ? csRes.data.history : []);
      }
      if (partnerFacilitiesRes?.success && Array.isArray(partnerFacilitiesRes.data)) {
        setAdminAvailablePartnerFacilities(partnerFacilitiesRes.data);
        setPartnerFacilitiesLoadError('');
      } else {
        setPartnerFacilitiesLoadError(partnerFacilitiesRes?.message || 'Không thể tải danh sách cơ sở có thể liên kết.');
      }
    } catch (e) {
      console.warn('Lỗi tải dữ liệu gói dịch vụ:', e);
      setPartnerFacilitiesLoadError('Không thể tải danh sách cơ sở có thể liên kết.');
    } finally {
      setIsLoadingPartnerFacilities(false);
    }
  };

  const handleSaveGoiDichVu = async (e: React.FormEvent) => {
    e.preventDefault();
    const isNew = editGoiModal.isNew === true;
    if (!isNew && !editGoiModal.data?.id) return;
    setEditGoiModal((p) => ({ ...p, isSaving: true }));
    try {
      const url = isNew
        ? `${API_BASE}/goi-dich-vu`
        : `${API_BASE}/goi-dich-vu/${editGoiModal.data.id}`;
      const res = await fetch(url, {
        method: isNew ? 'POST' : 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ...editGoiModal.data,
          ma_goi: String(editGoiModal.data.ma_goi || '').trim().toUpperCase(),
          gia_thang: Number(editGoiModal.data.gia_thang),
          so_san_toi_da:
            editGoiModal.data.so_san_toi_da === '' ||
            editGoiModal.data.so_san_toi_da === null ||
            editGoiModal.data.so_san_toi_da === undefined
              ? null
              : Number(editGoiModal.data.so_san_toi_da),
          danh_sach_tinh_nang: String(editGoiModal.data.features_text || '')
            .split(/\r?\n/)
            .map((feature: string) => feature.trim())
            .filter(Boolean)
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setToastMessage({
          type: 'success',
          message: isNew
            ? `✅ Đã thêm ${editGoiModal.data.ten_goi} thành công!`
            : `✅ Đã cập nhật ${editGoiModal.data.ten_goi} thành công!`
        });
        setEditGoiModal({ isOpen: false, isNew: false, data: {} });
        await loadPackageAdminData();
      } else {
        setToastMessage({ type: 'error', message: json.message || 'Không thể lưu gói dịch vụ' });
      }
    } catch (error: unknown) {
      setToastMessage({
        type: 'error',
        message: error instanceof Error ? error.message : 'Không thể kết nối máy chủ để lưu gói dịch vụ.'
      });
    } finally {
      setEditGoiModal((p) => ({ ...p, isSaving: false }));
    }
  };

  const handleDeleteGoiDichVu = async () => {
    if (!deleteGoiModal.data?.id) return;
    setDeleteGoiModal((p) => ({ ...p, isDeleting: true }));
    try {
      const res = await fetch(`${API_BASE}/goi-dich-vu/${deleteGoiModal.data.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Không thể xóa gói dịch vụ.');
      }
      setToastMessage({ type: 'success', message: `Đã ngừng gói ${deleteGoiModal.data.ten_goi}.` });
      setDeleteGoiModal({ isOpen: false, data: null, isDeleting: false });
      await loadPackageAdminData();
    } catch (error: unknown) {
      setToastMessage({
        type: 'error',
        message: error instanceof Error ? error.message : 'Không thể xóa gói dịch vụ.'
      });
      setDeleteGoiModal((p) => ({ ...p, isDeleting: false }));
    }
  };

  const handleAssignCoSoPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignCoSoPackageModal.coSo?.ma_co_so) return;
    setAssignCoSoPackageModal((p) => ({ ...p, isSaving: true }));
    try {
      const res = await fetch(`${API_BASE}/co-so/${assignCoSoPackageModal.coSo.ma_co_so}/goi-dich-vu`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_goi_dich_vu: Number(assignCoSoPackageModal.ma_goi_dich_vu),
          so_thang: Number(assignCoSoPackageModal.so_thang),
          gia_thuc_thu: assignCoSoPackageModal.gia_thuc_thu !== '' ? Number(assignCoSoPackageModal.gia_thuc_thu) : undefined,
          ghi_chu: assignCoSoPackageModal.ghi_chu
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setToastMessage({
          type: 'success',
          message: `👑 Đã cập nhật gói cho cơ sở [${assignCoSoPackageModal.coSo.ten_co_so}]!`
        });
        setAssignCoSoPackageModal({
          isOpen: false,
          coSo: null,
          ma_goi_dich_vu: 1,
          so_thang: 1,
          gia_thuc_thu: '',
          ghi_chu: ''
        });
        await loadPackageAdminData();
      } else {
        setToastMessage({ type: 'error', message: json.message || 'Không thể gán gói cho cơ sở' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    } finally {
      setAssignCoSoPackageModal((p) => ({ ...p, isSaving: false }));
    }
  };

  const openOwnerPackageModal = (preferredGoiId?: number) => {
    const fallbackGoi = preferredGoiId || Number(activeOwnerCoSo?.ma_goi_dich_vu || goiDichVuList[0]?.id || 1);
    setOwnerPackageModal({
      isOpen: true,
      ma_goi_dich_vu: fallbackGoi,
      so_thang: 1,
      isSubmittingWallet: false,
      isCreatingQR: false,
      isTogglingAutoRenew: false,
      qrData: null
    });
  };

  const handleOwnerRenewByWallet = async () => {
    const coSoId = Number(activeOwnerCoSo?.id || selectedOwnerCoSoId);
    if (!coSoId) return;
    setOwnerPackageModal((p) => ({ ...p, isSubmittingWallet: true }));
    try {
      const res = await fetch(`${API_BASE}/co-so/${coSoId}/goi-dich-vu/gia-han-vi`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_goi_dich_vu: Number(ownerPackageModal.ma_goi_dich_vu),
          so_thang: Number(ownerPackageModal.so_thang || 1)
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setToastMessage({ type: 'success', message: `👑 ${json.message || 'Thanh toán gói bằng Số dư Thu Hộ thành công!'}` });
        setOwnerPackageModal((p) => ({ ...p, isOpen: false, qrData: null }));
        await loadAllDataFromBackend(true);
      } else {
        setToastMessage({ type: 'error', message: json.message || 'Số dư thu hộ không đủ, vui lòng tạo mã QR PayOS để thanh toán!' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi thanh toán bằng số dư thu hộ' });
    } finally {
      setOwnerPackageModal((p) => ({ ...p, isSubmittingWallet: false }));
    }
  };

  const handleOwnerCreatePackageQR = async () => {
    const coSoId = Number(activeOwnerCoSo?.id || selectedOwnerCoSoId);
    if (!coSoId) return;
    setOwnerPackageModal((p) => ({ ...p, isCreatingQR: true }));
    try {
      const res = await fetch(`${API_BASE}/co-so/${coSoId}/goi-dich-vu/tao-qr`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_goi_dich_vu: Number(ownerPackageModal.ma_goi_dich_vu),
          so_thang: Number(ownerPackageModal.so_thang || 1)
        })
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setOwnerPackageModal((p) => ({ ...p, qrData: json.data }));
        setToastMessage({ type: 'info', message: '📱 Đã tạo mã QR PayOS! Quét mã bằng app ngân hàng để kích hoạt gói tự động.' });
      } else {
        setToastMessage({ type: 'error', message: json.message || 'Không thể tạo mã QR thanh toán gói' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi tạo mã QR PayOS' });
    } finally {
      setOwnerPackageModal((p) => ({ ...p, isCreatingQR: false }));
    }
  };

  const handleToggleAutoRenew = async (nextVal: boolean) => {
    const coSoId = Number(activeOwnerCoSo?.id || selectedOwnerCoSoId);
    if (!coSoId) return;
    setOwnerPackageModal((p) => ({ ...p, isTogglingAutoRenew: true }));
    try {
      const res = await fetch(`${API_BASE}/co-so/${coSoId}/goi-dich-vu/tu-dong-gia-han`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ tu_dong_gia_han: nextVal })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setToastMessage({ type: 'success', message: json.message || 'Đã cập nhật cài đặt tự động gia hạn!' });
        await loadAllDataFromBackend(true);
      } else {
        setToastMessage({ type: 'error', message: json.message || 'Không thể cập nhật tự động gia hạn' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    } finally {
      setOwnerPackageModal((p) => ({ ...p, isTogglingAutoRenew: false }));
    }
  };

  useEffect(() => {
    if (!ownerPackageModal.isOpen || !ownerPackageModal.qrData?.orderCode) return;
    const orderCode = ownerPackageModal.qrData.orderCode;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE}/co-so/goi-dich-vu/kiem-tra-qr/${orderCode}`, { headers: getAuthHeaders() });
        const json = await res.json();
        if (json?.success && json?.isPaid) {
          clearInterval(timer);
          setToastMessage({ type: 'success', message: `🎉 ${json.message || 'Thanh toán QR thành công! Gói phần mềm đã được kích hoạt.'}` });
          setOwnerPackageModal((p) => ({ ...p, isOpen: false, qrData: null }));
          await loadAllDataFromBackend(true);
        }
      } catch {}
    }, 3000);
    return () => clearInterval(timer);
  }, [ownerPackageModal.isOpen, ownerPackageModal.qrData?.orderCode]);

  useEffect(() => {
    const paidOrder = router.query?.pkg_paid;
    if (!paidOrder || portalMode !== 'CHU_SAN') return;
    fetch(`${API_BASE}/co-so/goi-dich-vu/kiem-tra-qr/${paidOrder}`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((json) => {
        if (json?.isPaid) {
          setToastMessage({ type: 'success', message: `🎉 ${json.message || 'Gói phần mềm đã được gia hạn thành công!'}` });
          loadAllDataFromBackend(true);
        }
      })
      .catch(() => {});
  }, [router.query?.pkg_paid]);

  useEffect(() => {
    loadAllDataFromBackend();
  }, []);

  // =====================================================================
  // MODAL STATES (ĐẦY ĐỦ THÊM / SỬA / XÓA CHO TẤT CẢ CÁC BẢNG)
  // =====================================================================

  const [courtModal, setCourtModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<SanBong> }>({ isOpen: false, mode: 'ADD', data: {} });
  const [courtAmenitiesList, setCourtAmenitiesList] = useState<string[]>([]);

  useEffect(() => {
    if (courtModal.isOpen) {
      const raw = courtModal.data.tien_ich;
      if (raw && typeof raw === 'string' && raw.trim()) {
        const trimmed = raw.trim();
        if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
          try {
            const arr = JSON.parse(trimmed);
            if (Array.isArray(arr) && arr.length > 0) {
              setCourtAmenitiesList(arr.map((s: any) => String(s).trim()).filter(Boolean));
              return;
            }
          } catch {}
        }
        if (trimmed.includes('\n')) {
          setCourtAmenitiesList(trimmed.split('\n').map((s: string) => s.trim().replace(/^[-*•]\s*/, '')).filter(Boolean));
          return;
        }
        if (trimmed.includes(';')) {
          setCourtAmenitiesList(trimmed.split(';').map((s: string) => s.trim()).filter(Boolean));
          return;
        }
        setCourtAmenitiesList([trimmed]);
      } else {
        setCourtAmenitiesList([]);
      }
    }
  }, [courtModal.isOpen, courtModal.data.id, courtModal.data.tien_ich]);

  const handleAddAmenityRow = () => {
    setCourtAmenitiesList((prev) => [...prev, '']);
  };

  const handleUpdateAmenityRow = (index: number, val: string) => {
    setCourtAmenitiesList((prev) => {
      const next = [...prev];
      next[index] = val;
      return next;
    });
  };

  const handleDeleteAmenityRow = (index: number) => {
    setCourtAmenitiesList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddTemplateAmenity = (text: string) => {
    setCourtAmenitiesList((prev) => {
      if (prev.some((item) => item.trim().toLowerCase() === text.trim().toLowerCase())) return prev;
      return [...prev, text];
    });
  };
  const [courtCategoryFilter, setCourtCategoryFilter] = useState<string>('ALL');
  const [courtStatusFilter, setCourtStatusFilter] = useState<string>('ALL');
  const [isCourtCategoryDropdownOpen, setIsCourtCategoryDropdownOpen] = useState<boolean>(false);
  const [isCourtStatusDropdownOpen, setIsCourtStatusDropdownOpen] = useState<boolean>(false);
  const [loaiSanModal, setLoaiSanModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<LoaiSan> }>({ isOpen: false, mode: 'ADD', data: {} });
  const [serviceModal, setServiceModal] = useState<{
    isOpen: boolean;
    mode: 'ADD' | 'EDIT';
    data: Partial<DichVu> & {
      tao_phieu_nhap?: boolean;
      so_luong_nhap?: number;
      gia_nhap?: number;
      ngay_nhap?: string;
    };
  }>({
    isOpen: false,
    mode: 'ADD',
    data: { don_vi_tinh: 'Chai', ton_kho: 0, tao_phieu_nhap: true, so_luong_nhap: 50, gia_nhap: 10000, ngay_nhap: new Date().toISOString().split('T')[0] }
  });
  const [importStockModal, setImportStockModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<PhieuNhapKho> }>({ isOpen: false, mode: 'ADD', data: { ma_dich_vu: 1, so_luong_nhap: 50, gia_nhap: 12000 } });
  const [bookingModal, setBookingModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: any }>({
    isOpen: false,
    mode: 'ADD',
    data: { ma_san: 1, ma_nguoi_dung: 1, ngay_da: new Date().toISOString().split('T')[0], gio_bat_dau: '17:00', gio_ket_thuc: '18:30', tien_san: 350000, tong_tien: 350000, trang_thai: 'DA_CHOT', phuong_thuc: 'TIEN_MAT', loai_thanh_toan: 'TRA_HET', so_tien: 350000, trang_thai_gd: 'THANH_CONG', thu_ho_web: false }
  });
  const [modalLockedTimeSlots, setModalLockedTimeSlots] = useState<any[]>([]);
  const [modalCoSoList, setModalCoSoList] = useState<any[]>([]);

  useEffect(() => {
    if (!bookingModal.isOpen) return;
    const modalDate = bookingModal.data?.ngay_da
      ? String(bookingModal.data.ngay_da).substring(0, 10)
      : new Date().toISOString().substring(0, 10);

    fetch(`${API_BASE}/dat-san/khoa-khung-gio?ngay_khoa=${encodeURIComponent(modalDate)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setModalLockedTimeSlots(res.data);
        } else {
          setModalLockedTimeSlots([]);
        }
      })
      .catch(() => setModalLockedTimeSlots([]));

    if (ownerCoSoList.length === 0 && modalCoSoList.length === 0) {
      fetch(`${API_BASE}/co-so`)
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          if (res?.success && Array.isArray(res.data)) {
            setModalCoSoList(res.data);
          }
        })
        .catch(() => {});
    }
  }, [bookingModal.isOpen, bookingModal.data?.ngay_da, ownerCoSoList.length, modalCoSoList.length]);
  const [refundModal, setRefundModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<LichSuHoanTien> }>({ isOpen: false, mode: 'ADD', data: { ty_le_hoan: 100, ly_do_huy: 'Báo hủy trước 24h' } });
  const [khungGioModal, setKhungGioModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<KhungGio> }>({
    isOpen: false,
    mode: 'ADD',
    data: { gio_bat_dau: '19:30', gio_ket_thuc: '20:00', nhan_hien_thi: '19h30', thu_tu: 28, trang_thai: true }
  });
  const [userModal, setUserModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<NguoiDung> }>({ isOpen: false, mode: 'ADD', data: {} });
  const [roleModal, setRoleModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<VaiTro> }>({ isOpen: false, mode: 'ADD', data: {} });
  const [bookingEditModal, setBookingEditModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<DonDatSan> }>({ isOpen: false, mode: 'ADD', data: {} });

  // State tìm kiếm & chọn khách hàng và hóa đơn trong Modal Hoàn Tiền (Thêm / Sửa)
  const [refundCustomerSearch, setRefundCustomerSearch] = useState<string>('');
  const [refundSelectedCustomerPhone, setRefundSelectedCustomerPhone] = useState<string>('');
  const [refundIsChoosingCustomer, setRefundIsChoosingCustomer] = useState<boolean>(false);
  const [refundIsChoosingOrder, setRefundIsChoosingOrder] = useState<boolean>(false);

  // Danh sách khách hàng duy nhất tổng hợp từ bookingList và userList cho Modal Hoàn Tiền
  const refundUniqueCustomers = useMemo(() => {
    const map = new Map<string, {
      key: string;
      ten_khach_hang: string;
      so_dien_thoai: string;
      email?: string;
      ma_nguoi_dung?: number;
      totalBookings: number;
    }>();

    bookingList.forEach((b) => {
      const phone = (b.so_dien_thoai || '').trim();
      const name = (b.ten_khach_hang || '').trim();
      const key = phone || name || `user_${b.ma_nguoi_dung}`;
      if (!key) return;

      if (!map.has(key)) {
        map.set(key, {
          key,
          ten_khach_hang: name || 'Khách vãng lai',
          so_dien_thoai: phone || 'Chưa có SĐT',
          ma_nguoi_dung: b.ma_nguoi_dung,
          totalBookings: 1
        });
      } else {
        const existing = map.get(key)!;
        existing.totalBookings += 1;
        if ((!existing.so_dien_thoai || existing.so_dien_thoai === 'Chưa có SĐT') && phone) existing.so_dien_thoai = phone;
        if (existing.ten_khach_hang === 'Khách vãng lai' && name) existing.ten_khach_hang = name;
      }
    });

    userList.forEach((u) => {
      const phone = (u.so_dien_thoai || '').trim();
      const name = (u.ho_ten || '').trim();
      const key = phone || name || `user_${u.id}`;
      if (!key) return;

      if (!map.has(key)) {
        map.set(key, {
          key,
          ten_khach_hang: name || 'Khách hàng',
          so_dien_thoai: phone || 'Chưa có SĐT',
          email: u.email || undefined,
          ma_nguoi_dung: u.id,
          totalBookings: 0
        });
      } else {
        const existing = map.get(key)!;
        if (u.email && !existing.email) existing.email = u.email;
        if (u.id && !existing.ma_nguoi_dung) existing.ma_nguoi_dung = u.id;
      }
    });

    return Array.from(map.values()).sort((a, b) => b.totalBookings - a.totalBookings);
  }, [bookingList, userList]);

  // Lọc danh sách khách hàng theo từ khóa tìm kiếm
  const refundFilteredCustomers = useMemo(() => {
    if (!refundCustomerSearch.trim()) return refundUniqueCustomers;
    const kw = refundCustomerSearch.toLowerCase().trim();
    return refundUniqueCustomers.filter(c =>
      c.ten_khach_hang.toLowerCase().includes(kw) ||
      c.so_dien_thoai.toLowerCase().includes(kw) ||
      (c.email && c.email.toLowerCase().includes(kw))
    );
  }, [refundUniqueCustomers, refundCustomerSearch]);

  // Khách hàng hiện được chọn trong Modal Hoàn Tiền
  const refundSelectedCustomer = useMemo(() => {
    if (refundSelectedCustomerPhone) {
      const found = refundUniqueCustomers.find(c => c.key === refundSelectedCustomerPhone);
      if (found) return found;
    }
    if (refundModal.data.ma_don_dat) {
      const foundB = bookingList.find(b => b.id === Number(refundModal.data.ma_don_dat));
      if (foundB) {
        const phone = (foundB.so_dien_thoai || '').trim();
        const name = (foundB.ten_khach_hang || '').trim();
        const key = phone || name || `user_${foundB.ma_nguoi_dung}`;
        return refundUniqueCustomers.find(c => c.key === key) || {
          key,
          ten_khach_hang: name || 'Khách đặt sân',
          so_dien_thoai: phone || 'Chưa có SĐT',
          ma_nguoi_dung: foundB.ma_nguoi_dung,
          totalBookings: 1
        };
      }
    }
    return null;
  }, [refundUniqueCustomers, refundSelectedCustomerPhone, refundModal.data.ma_don_dat, bookingList]);

  // Danh sách các đơn đặt sân / hóa đơn của khách hàng đang chọn
  const refundCustomerInvoices = useMemo(() => {
    if (!refundSelectedCustomer) return [];
    const customerKey = refundSelectedCustomer.key;
    const userId = refundSelectedCustomer.ma_nguoi_dung;
    return bookingList.filter(b => {
      const phone = (b.so_dien_thoai || '').trim();
      const name = (b.ten_khach_hang || '').trim();
      const key = phone || name || `user_${b.ma_nguoi_dung}`;
      if (key === customerKey) return true;
      if (userId && b.ma_nguoi_dung && userId === b.ma_nguoi_dung) return true;
      if (refundSelectedCustomer.so_dien_thoai && phone && refundSelectedCustomer.so_dien_thoai === phone && phone !== 'Chưa có SĐT') return true;
      return false;
    }).sort((a, b) => (b.id || 0) - (a.id || 0));
  }, [bookingList, refundSelectedCustomer]);

  // Đơn đặt sân / hóa đơn hiện đang được chọn
  const refundSelectedBooking = useMemo(() => {
    if (!refundModal.data.ma_don_dat) return null;
    return bookingList.find(b => b.id === Number(refundModal.data.ma_don_dat)) || null;
  }, [bookingList, refundModal.data.ma_don_dat]);

  // Helper định dạng ngày tháng DD/MM/YYYY cho đặt sân & hoàn tiền
  const formatBookingDateDMY = (dateVal?: string | Date) => {
    if (!dateVal) return '';
    const s = String(dateVal).split('T')[0];
    const p = s.split('-');
    return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : s;
  };
  const formatBookingTimeRange = (start?: string, end?: string) => {
    const s = start ? String(start).substring(0, 5) : '';
    const e = end ? String(end).substring(0, 5) : '';
    if (s && e) return `(${s} - ${e})`;
    if (s) return `(${s})`;
    return '';
  };

  // Helper lấy icon theo môn thể thao cho Loại sân (Hỗ trợ URL ảnh / SVG hoặc Emoji)
  const getSportIcon = (name?: string, customIcon?: string | null) => {
    const raw = (customIcon || '').trim();
    if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/') || raw.startsWith('data:image')) {
      return (
        <img
          src={raw}
          alt={name || 'Icon'}
          className="w-full h-full object-contain p-0.5"
          onError={(e) => {
            (e.currentTarget as HTMLElement).style.display = 'none';
          }}
        />
      );
    }

    const c = raw.toLowerCase();
    if (c === 'pickleball') return '🏓';
    if (c === 'bong-da' || c === 'soccer' || c === 'football') return '⚽';
    if (c === 'quan-vot' || c === 'tennis') return '🎾';
    if (c === 'cau-long' || c === 'badminton') return '🏸';
    if (c === 'bong-ro' || c === 'basketball') return '🏀';
    if (c === 'bong-ban' || c === 'table-tennis' || c === 'ping-pong') return '🏓';
    if (c === 'bong-chuyen' || c === 'volleyball') return '🏐';

    if (raw && !raw.includes('?') && !raw.includes('đŸ') && !raw.includes('â')) {
      return raw;
    }

    const n = (name || '')
      .toLowerCase()
      .replace(/[đĐ]/g, 'd')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
    if (n.includes('pickleball')) return '🏓';
    if (n.includes('bong da') || n.includes('san 5') || n.includes('san 7') || n.includes('futsal')) return '⚽';
    if (n.includes('cau long') || n.includes('badminton')) return '🏸';
    if (n.includes('quan vot') || n.includes('tennis')) return '🎾';
    if (n.includes('bong ro') || n.includes('basketball')) return '🏀';
    if (n.includes('bong chuyen') || n.includes('volleyball')) return '🏐';
    if (n.includes('bong ban') || n.includes('table tennis') || n.includes('ping pong')) return '🏓';
    return '🏟️';
  };

  // Kiểm tra đơn hoàn tiền hiện tại có liên quan đến Đổi Sân sang sân giá thấp hơn không
  const refundRelatedExchange = useMemo(() => {
    if (!refundModal.data.ma_don_dat) return null;
    return exchangeList.find(ex => ex.ma_don_dat === Number(refundModal.data.ma_don_dat)) || null;
  }, [exchangeList, refundModal.data.ma_don_dat]);

  const refundIsExchangeRefund = useMemo(() => {
    if (refundRelatedExchange && (Number(refundRelatedExchange.tien_thua_hoan || 0) > 0 || Number(refundRelatedExchange.tien_chenh_lech || 0) < 0)) {
      return true;
    }
    const reason = (refundModal.data.ly_do_huy || '').toLowerCase();
    return reason.includes('đổi sang sân giá thấp') || reason.includes('tiền thừa khi đổi') || reason.includes('tiền thừa');
  }, [refundRelatedExchange, refundModal.data.ly_do_huy]);

  const refundBaseAmount = useMemo(() => {
    if (refundIsExchangeRefund) {
      if (refundRelatedExchange?.tien_thua_hoan) return Number(refundRelatedExchange.tien_thua_hoan);
      if (refundRelatedExchange?.tien_chenh_lech && Number(refundRelatedExchange.tien_chenh_lech) < 0) return Math.abs(Number(refundRelatedExchange.tien_chenh_lech));
      if (refundModal.data.so_tien_hoan) return Number(refundModal.data.so_tien_hoan);
    }
    if (refundSelectedBooking) {
      const tienCoc = refundSelectedBooking.tien_coc_da_tra !== undefined && refundSelectedBooking.tien_coc_da_tra !== null
        ? Number(refundSelectedBooking.tien_coc_da_tra)
        : (refundSelectedBooking.so_tien_da_tra !== undefined && refundSelectedBooking.so_tien_da_tra !== null
          ? Number(refundSelectedBooking.so_tien_da_tra)
          : (refundSelectedBooking.trang_thai === 'DA_COC' ? Math.round((refundSelectedBooking.tong_tien || 0) * 0.3) : Number(refundSelectedBooking.tong_tien || 0)));
      return tienCoc > 0 ? tienCoc : Number(refundSelectedBooking.tong_tien || 0);
    }
    return Number(refundModal.data.so_tien_hoan || 0);
  }, [refundIsExchangeRefund, refundRelatedExchange, refundSelectedBooking, refundModal.data.so_tien_hoan]);

  // Chọn khách hàng trong Modal Hoàn tiền
  const handleSelectCustomerForRefund = (customer: any) => {
    setRefundSelectedCustomerPhone(customer.key);
    setRefundIsChoosingCustomer(false);
    setRefundCustomerSearch('');

    const invoices = bookingList.filter(b => {
      const phone = (b.so_dien_thoai || '').trim();
      const name = (b.ten_khach_hang || '').trim();
      const key = phone || name || `user_${b.ma_nguoi_dung}`;
      if (key === customer.key) return true;
      if (customer.ma_nguoi_dung && b.ma_nguoi_dung && customer.ma_nguoi_dung === b.ma_nguoi_dung) return true;
      if (customer.so_dien_thoai && phone && customer.so_dien_thoai === phone && phone !== 'Chưa có SĐT') return true;
      return false;
    });

    if (invoices.length === 1) {
      handleSelectBookingForRefund(invoices[0]);
    } else {
      setRefundIsChoosingOrder(true);
    }
  };

  // Chọn đơn đặt sân / hóa đơn của khách trong Modal Hoàn tiền
  const handleSelectBookingForRefund = (booking: DonDatSan) => {
    const ex = exchangeList.find(e => e.ma_don_dat === booking.id);
    const isExWithRefund = ex && (Number(ex.tien_thua_hoan || 0) > 0 || Number(ex.tien_chenh_lech || 0) < 0);
    const excessMoney = isExWithRefund ? (Number(ex.tien_thua_hoan) || Math.abs(Number(ex.tien_chenh_lech) || 0)) : 0;

    const tienCoc = booking.tien_coc_da_tra !== undefined && booking.tien_coc_da_tra !== null
      ? Number(booking.tien_coc_da_tra)
      : (booking.so_tien_da_tra !== undefined && booking.so_tien_da_tra !== null
        ? Number(booking.so_tien_da_tra)
        : (booking.trang_thai === 'DA_COC' ? Math.round((booking.tong_tien || 0) * 0.3) : Number(booking.tong_tien || 0)));

    const baseAmount = isExWithRefund ? excessMoney : (tienCoc > 0 ? tienCoc : Number(booking.tong_tien || 0));
    const currentRatio = Number(refundModal.data.ty_le_hoan !== undefined && refundModal.data.ty_le_hoan !== null ? refundModal.data.ty_le_hoan : 100);
    const suggestedRefund = Math.round(baseAmount * (currentRatio / 100));

    setRefundModal(prev => ({
      ...prev,
      data: {
        ...prev.data,
        ma_don_dat: booking.id,
        so_tien_hoan: suggestedRefund > 0 ? suggestedRefund : baseAmount,
        ly_do_huy: isExWithRefund
          ? `Hoàn tiền thừa khi đổi sang sân giá thấp hơn (Đơn #${booking.id})`
          : (prev.data.ly_do_huy || `Khách báo hủy đơn #${booking.id} (${booking.ten_san})`)
      }
    }));

    setRefundIsChoosingOrder(false);
  };

  // Đồng bộ khách hàng khi mở modal Hoàn tiền (EDIT hoặc ADD)
  useEffect(() => {
    if (refundModal.isOpen) {
      if (refundModal.data.ma_don_dat) {
        const foundBooking = bookingList.find(b => b.id === Number(refundModal.data.ma_don_dat));
        if (foundBooking) {
          const phone = (foundBooking.so_dien_thoai || '').trim();
          const name = (foundBooking.ten_khach_hang || '').trim();
          const key = phone || name || `user_${foundBooking.ma_nguoi_dung}`;
          setRefundSelectedCustomerPhone(key);
        } else {
          setRefundSelectedCustomerPhone('');
        }
        setRefundIsChoosingCustomer(false);
        setRefundIsChoosingOrder(false);
      } else {
        setRefundSelectedCustomerPhone('');
        setRefundIsChoosingCustomer(true);
        setRefundIsChoosingOrder(false);
      }
      setRefundCustomerSearch('');
    }
  }, [refundModal.isOpen]);

  // Bộ lọc vai trò người dùng trong tab NGUOI_DUNG
  const [userRoleFilter, setUserRoleFilter] = useState<'ALL' | 'ADMIN' | 'NHAN_VIEN' | 'CHU_SAN' | 'KHACH_HANG'>('ALL');

  // Modal xác nhận xóa chuẩn đẹp cho TẤT CẢ các bảng
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    itemDescription?: string;
    itemDescriptionLabel?: string;
    warningMessage?: string;
    confirmButtonLabel?: string;
    actionType?: 'DELETE' | 'DEACTIVATE';
    onConfirm: () => void | Promise<void>;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => { }
  });

  const openDeleteConfirm = (
    title: string,
    message: string,
    itemDescription: string,
    onConfirm: () => void | Promise<void>,
    options: {
      itemDescriptionLabel?: string;
      warningMessage?: string;
      confirmButtonLabel?: string;
      actionType?: 'DELETE' | 'DEACTIVATE';
    } = {}
  ) => {
    setDeleteConfirmModal({
      isOpen: true,
      title,
      message,
      itemDescription,
      ...options,
      onConfirm
    });
  };

  const [checkoutModal, setCheckoutModal] = useState<{ isOpen: boolean; booking: DonDatSan | null; paymentMethod: 'TIEN_MAT' | 'CHUYEN_KHOAN'; discount: number }>({ isOpen: false, booking: null, paymentMethod: 'TIEN_MAT', discount: 0 });
  const [miniPosModal, setMiniPosModal] = useState<{ isOpen: boolean; booking: DonDatSan | null; maDichVuChon: number; soLuong: number }>({ isOpen: false, booking: null, maDichVuChon: 1, soLuong: 1 });

  // Form Đặt Sân Tính Giờ Linh Hoạt & Cố Định
  const [bookingForm, setBookingForm] = useState<{
    ma_san: number;
    ngay_da: string;
    gio_bat_dau: string;
    gio_ket_thuc: string;
    ten_khach_hang: string;
    so_dien_thoai: string;
    ghi_chu: string;
    tien_coc: number;
    isRealtimeCheckin: boolean;
    so_phut: number;
    don_gia_gio: number;
    don_gia_phut: number;
    tien_san: number;
    cong_thuc: string;
  }>({
    ma_san: 1,
    ngay_da: new Date().toISOString().split('T')[0],
    gio_bat_dau: '17:15',
    gio_ket_thuc: '18:40',
    ten_khach_hang: 'Khách Vãng Lai (Đá Linh Hoạt)',
    so_dien_thoai: '0909000888',
    ghi_chu: 'Khách đá linh hoạt theo phút',
    tien_coc: 0,
    isRealtimeCheckin: false,
    so_phut: 85,
    don_gia_gio: 350000,
    don_gia_phut: 5833,
    tien_san: 496000,
    cong_thuc: '85 phút × 350.000 đ / 60 = 496.000 đ'
  });

  const recalculateBookingPrice = (maSan: number, ngayDa: string, gioBat: string, gioKet: string) => {
    const [h1, m1] = (gioBat || '17:15').split(':').map(Number);
    const [h2, m2] = (gioKet || '18:40').split(':').map(Number);
    let totalMinutes = (h2 * 60 + m2) - (h1 * 60 + m1);
    if (isNaN(totalMinutes) || totalMinutes <= 0) totalMinutes = 60;

    const selectedCourt = courtList.find((c) => c.id === Number(maSan)) || courtList[0];
    const donGiaPhut = Number(selectedCourt?.don_gia_phut || 5000);
    const calcPrice = totalMinutes * donGiaPhut;

    return {
      so_phut: totalMinutes,
      don_gia_gio: donGiaPhut * 60,
      don_gia_phut: donGiaPhut,
      tien_san: calcPrice,
      cong_thuc: `${totalMinutes} phút × ${donGiaPhut.toLocaleString('vi-VN')} đ/phút = ${calcPrice.toLocaleString('vi-VN')} đ`
    };
  };

  // State chuyển đổi bộ lọc cho 4 Widgets Dashboard
  const [revenuePeriod, setRevenuePeriod] = useState<'NGAY' | 'TUAN' | 'THANG'>('NGAY');
  const [revenueChartType, setRevenueChartType] = useState<'BAR' | 'LINE'>('BAR');
  const [serviceViewMode, setServiceViewMode] = useState<'LIST' | 'DONUT'>('LIST');
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);

  // KPI Stats
  const kpiStats = useMemo(() => {
    const curDate = selectedDate
      ? (String(selectedDate).includes('T') ? String(selectedDate).split('T')[0] : String(selectedDate).substring(0, 10))
      : (() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      })();

    // Lọc tất cả đơn đặt sân / hóa đơn trong ngày đó (không tính đơn hủy)
    const todayOrders = bookingList.filter((b) => {
      const bDate = b.ngay_da ? (String(b.ngay_da).includes('T') ? String(b.ngay_da).split('T')[0] : String(b.ngay_da).substring(0, 10)) : '';
      const st = (b.trang_thai || '').toUpperCase();
      return bDate === curDate && st !== 'DA_HUY';
    });

    // Doanh thu ngày hôm nay: Chỉ cộng tiền vào cho trạng thái ĐÃ THANH TOÁN (100% tổng tiền hóa đơn) và ĐÃ CỌC (số tiền cọc tương ứng)
    // Các đơn CHƯA THANH TOÁN / CHỜ THANH TOÁN / CHỜ XÁC NHẬN / ĐÃ HỦY: Không cộng vào (0 đ)
    // Nếu tổng tiền trong hóa đơn thay đổi thì doanh thu tự động thay đổi theo
    const totalRevenue = todayOrders.reduce((sum, b) => {
      const raw = String(b.trang_thai || '').toUpperCase();
      const isCancelled = raw === 'DA_HUY' || raw.includes('HUY') || raw.includes('HỦY');
      if (isCancelled) return sum;

      const soTienDaTra = Number(b.so_tien_da_tra || b.tien_coc_da_tra || 0);

      // Tính tổng tiền hóa đơn hiện tại (tiền sân + dịch vụ)
      let orderTotal = Number(b.tong_tien);
      if (isNaN(orderTotal) || orderTotal === 0) {
        const dvList = b.dich_vu_da_dung || b.chi_tiet_dich_vu || [];
        const dvSum = Array.isArray(dvList)
          ? dvList.reduce((s: number, d: any) => s + (Number(d.so_luong || 0) * Number(d.gia_luc_ban || d.don_gia || 0)), 0)
          : 0;
        orderTotal = Number(b.tien_san || 0) + dvSum;
      }

      const isFullyPaid = (orderTotal > 0 && soTienDaTra >= orderTotal) ||
        raw === 'DA_THANH_TOAN' ||
        raw === 'HOAN_THANH' ||
        raw === 'DA_CHOT' ||
        raw.includes('DA_THANH_TOAN') ||
        raw.includes('ĐÃ THANH TOÁN') ||
        raw.includes('ĐÃ_THANH_TOÁN');

      const isDeposit = !isFullyPaid && (
        (soTienDaTra > 0 && soTienDaTra < orderTotal) ||
        raw === 'DA_COC' ||
        raw.includes('COC') ||
        raw.includes('CỌC')
      );

      // 1. ĐÃ THANH TOÁN: Cộng toàn bộ tổng tiền hóa đơn (nếu hóa đơn thay đổi thì cộng theo số mới)
      if (isFullyPaid) {
        return sum + Math.max(orderTotal, soTienDaTra);
      }

      // 2. ĐÃ CỌC: Cộng số tiền cọc tương ứng (soTienDaTra thực tế hoặc 30% tổng tiền hóa đơn)
      if (isDeposit) {
        const depositAmount = soTienDaTra > 0 ? soTienDaTra : Math.round(orderTotal * 0.3);
        return sum + depositAmount;
      }

      // 3. CHƯA THANH TOÁN / CHỜ THANH TOÁN / CHỜ XÁC NHẬN: Không cộng (0 đ)
      return sum;
    }, 0);

    const totalOrders = bookingList.length;

    // Đếm số sân đang có người đá thực tế tại thời điểm hiện tại (Đồng bộ tuyệt đối với Quản lý sân và CSDL)
    const now = new Date();
    const currentTotalMin = now.getHours() * 60 + now.getMinutes();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const isCurDateToday = curDate === todayStr;

    const activeCourtsCount = courtList.filter(c => {
      // Chỉ tính sân đang đá nếu ngày xem là ngày hôm nay
      if (!isCurDateToday) return false;

      return bookingList.some(b => {
        const bDate = b.ngay_da ? (String(b.ngay_da).includes('T') ? String(b.ngay_da).split('T')[0] : String(b.ngay_da).substring(0, 10)) : '';
        if (bDate !== curDate) return false;
        if (Number(b.ma_san) !== c.id) return false;

        const st = (b.trang_thai || '').toUpperCase();
        if (st === 'DA_HUY' || st.includes('HUY') || st === 'HOAN_THANH' || st === 'KET_THUC') return false;

        const isDangDa = (b as any).da_vao_san === 1 || (b as any).da_vao_san === true || st === 'DANG_DA' || (b as any).trang_thai_vao_san === 'DANG_DA';
        if (!isDangDa) return false;

        // Kiểm tra khung giờ kết thúc: nếu đã quá giờ kết thúc thì trận đấu đã xong, sân đã giải phóng
        const endTimeStr = String((b as any).khung_gio || '').match(/\d{1,2}:\d{2}\s*-\s*(\d{1,2}:\d{2})/)?.[1] ||
          String(b.gio_ket_thuc || '').match(/\d{1,2}:\d{2}/)?.[0];
        if (endTimeStr) {
          const [endH, endM] = endTimeStr.split(':').map(Number);
          if (Number.isInteger(endH) && Number.isInteger(endM)) {
            if (currentTotalMin >= endH * 60 + endM) {
              return false; // Đã hết giờ thi đấu
            }
          }
        }
        return true;
      });
    }).length;

    return { totalRevenue, totalOrders, activeCourtsCount };
  }, [bookingList, courtList, selectedDate]);

  // 1. Dữ liệu Biểu đồ Doanh thu (Theo Ngày / Tuần / Tháng)
  const revenueAnalytics = useMemo(() => {
    if (revenuePeriod === 'NGAY') {
      // 7 ngày gần nhất tính từ ngày được chọn
      const baseDate = selectedDate ? new Date(selectedDate) : new Date();
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(baseDate);
        d.setDate(baseDate.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const dayLabel = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;

        const ordersOnDay = bookingList.filter(b => {
          const bDate = b.ngay_da ? String(b.ngay_da).split('T')[0] : '';
          const st = (b.trang_thai || '').toUpperCase();
          return bDate === dateStr && st !== 'DA_HUY';
        });

        const tienSan = ordersOnDay.reduce((sum, b) => sum + Number(b.tien_san || 0), 0);
        const tongTien = ordersOnDay.reduce((sum, b) => sum + Number(b.tong_tien || b.tien_san || 0), 0);
        const tienDichVu = Math.max(0, tongTien - tienSan);

        days.push({
          label: dayLabel,
          fullDate: dateStr,
          tienSan,
          tienDichVu,
          tongTien,
          soDon: ordersOnDay.length
        });
      }
      return days;
    } else if (revenuePeriod === 'TUAN') {
      // 4 tuần gần nhất
      const weeks = [];
      const baseDate = selectedDate ? new Date(selectedDate) : new Date();
      for (let w = 3; w >= 0; w--) {
        const startWeek = new Date(baseDate);
        startWeek.setDate(baseDate.getDate() - w * 7 - 6);
        const endWeek = new Date(baseDate);
        endWeek.setDate(baseDate.getDate() - w * 7);

        const startStr = startWeek.toISOString().split('T')[0];
        const endStr = endWeek.toISOString().split('T')[0];

        const ordersInWeek = bookingList.filter(b => {
          const bDate = b.ngay_da ? String(b.ngay_da).split('T')[0] : '';
          const st = (b.trang_thai || '').toUpperCase();
          return bDate >= startStr && bDate <= endStr && st !== 'DA_HUY';
        });

        const tienSan = ordersInWeek.reduce((sum, b) => sum + Number(b.tien_san || 0), 0);
        const tongTien = ordersInWeek.reduce((sum, b) => sum + Number(b.tong_tien || b.tien_san || 0), 0);
        const tienDichVu = Math.max(0, tongTien - tienSan);

        weeks.push({
          label: `Tuần ${4 - w}`,
          subLabel: `${startWeek.getDate()}/${startWeek.getMonth() + 1} - ${endWeek.getDate()}/${endWeek.getMonth() + 1}`,
          tienSan,
          tienDichVu,
          tongTien,
          soDon: ordersInWeek.length
        });
      }
      return weeks;
    } else {
      // 12 tháng của năm hiện tại
      const year = selectedDate ? new Date(selectedDate).getFullYear() : new Date().getFullYear();
      const months = [];
      for (let m = 0; m < 12; m++) {
        const monthNum = m + 1;
        const monthStr = `${year}-${String(monthNum).padStart(2, '0')}`;

        const ordersInMonth = bookingList.filter(b => {
          const bDate = b.ngay_da ? String(b.ngay_da).split('T')[0] : '';
          const st = (b.trang_thai || '').toUpperCase();
          return bDate.startsWith(monthStr) && st !== 'DA_HUY';
        });

        const tienSan = ordersInMonth.reduce((sum, b) => sum + Number(b.tien_san || 0), 0);
        const tongTien = ordersInMonth.reduce((sum, b) => sum + Number(b.tong_tien || b.tien_san || 0), 0);
        const tienDichVu = Math.max(0, tongTien - tienSan);

        months.push({
          label: `Thg ${monthNum}`,
          tienSan,
          tienDichVu,
          tongTien,
          soDon: ordersInMonth.length
        });
      }
      return months;
    }
  }, [revenuePeriod, selectedDate, bookingList]);

  // 2. Top Dịch Vụ Bán Chạy Nhất (Pie Chart / Donut Chart / List)
  const topServicesAnalytics = useMemo(() => {
    const mapCount = new Map<number, { id: number; name: string; unit: string; price: number; quantity: number; revenue: number }>();

    serviceList.forEach(s => {
      mapCount.set(s.id, {
        id: s.id,
        name: s.ten_dich_vu,
        unit: s.don_vi_tinh || 'Món',
        price: Number(s.don_gia || 0),
        quantity: 0,
        revenue: 0
      });
    });

    serviceDetailList.forEach(d => {
      const exist = mapCount.get(Number(d.ma_dich_vu));
      if (exist) {
        exist.quantity += Number(d.so_luong || 0);
        exist.revenue += Number(d.thanh_tien || (d.so_luong * (d.gia_luc_ban || exist.price)));
      }
    });

    bookingList.forEach(b => {
      const services = (b.dich_vu_da_dung && b.dich_vu_da_dung.length > 0)
        ? b.dich_vu_da_dung
        : (b.chi_tiet_dich_vu || []);
      services.forEach((s: any) => {
        const exist = mapCount.get(Number(s.ma_dich_vu));
        if (exist && serviceDetailList.length === 0) {
          exist.quantity += Number(s.so_luong || 0);
          exist.revenue += Number(s.so_luong || 0) * Number(s.gia_luc_ban || s.don_gia || exist.price);
        }
      });
    });

    const list = Array.from(mapCount.values())
      .filter(item => item.quantity > 0 || item.revenue > 0)
      .sort((a, b) => b.revenue - a.revenue || b.quantity - a.quantity)
      .slice(0, 5);

    if (list.length === 0 && serviceList.length > 0) {
      serviceList.slice(0, 5).forEach((s, idx) => {
        list.push({
          id: s.id,
          name: s.ten_dich_vu,
          unit: s.don_vi_tinh || 'Chai',
          price: Number(s.don_gia || 0),
          quantity: Math.max(1, 15 - idx * 3),
          revenue: Math.max(1, 15 - idx * 3) * Number(s.don_gia || 0)
        });
      });
    }

    const totalRevenue = list.reduce((sum, item) => sum + item.revenue, 0) || 1;
    return list.map((item, idx) => ({
      ...item,
      percentage: Math.round((item.revenue / totalRevenue) * 100),
      color: ['#10b981', '#0ea5e9', '#f59e0b', '#ec4899', '#8b5cf6'][idx % 5]
    }));
  }, [serviceList, serviceDetailList, bookingList]);

  // 3. Đơn Đặt Sân Mới Nhất (Recent Bookings - 5 dòng)
  const recentBookingsAnalytics = useMemo(() => {
    return [...bookingList]
      .sort((a, b) => Number(b.id || 0) - Number(a.id || 0))
      .slice(0, 5);
  }, [bookingList]);

  // 4. Trạng Thái Sân Trực Quan (Live Pitch Status Matrix)
  const livePitchStatusAnalytics = useMemo(() => {
    const curDateStr = selectedDate ? String(selectedDate).split('T')[0] : new Date().toISOString().split('T')[0];
    const now = new Date();
    const currentTotalMin = now.getHours() * 60 + now.getMinutes();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const isCurDateToday = curDateStr === todayStr;

    return courtList.map(court => {
      const courtBookings = bookingList.filter(b => {
        const bDate = b.ngay_da ? String(b.ngay_da).split('T')[0] : '';
        const st = (b.trang_thai || '').toUpperCase();
        return Number(b.ma_san) === court.id && bDate === curDateStr && st !== 'DA_HUY';
      });

      if (court.trang_thai === 'BAO_TRI') {
        return {
          court,
          statusType: 'BAO_TRI' as const,
          label: 'Bảo trì',
          activeBooking: null,
          todayBookingsCount: courtBookings.length,
          courtBookings
        };
      }

      // Tìm ca đá đang diễn ra thực tế tại thời điểm hiện tại
      const activeBooking = courtBookings.find(b => {
        const st = (b.trang_thai || '').toUpperCase();
        if (st === 'DA_HUY' || st === 'HOAN_THANH' || st === 'KET_THUC') return false;
        const isDangDa = (b as any).da_vao_san === 1 || (b as any).da_vao_san === true || st === 'DANG_DA' || (b as any).trang_thai_vao_san === 'DANG_DA';
        if (!isDangDa) return false;

        if (isCurDateToday) {
          const endTimeStr = String((b as any).khung_gio || '').match(/\d{1,2}:\d{2}\s*-\s*(\d{1,2}:\d{2})/)?.[1] ||
            String(b.gio_ket_thuc || '').match(/\d{1,2}:\d{2}/)?.[0];
          if (endTimeStr) {
            const [endH, endM] = endTimeStr.split(':').map(Number);
            if (Number.isInteger(endH) && Number.isInteger(endM)) {
              if (currentTotalMin >= endH * 60 + endM) {
                return false;
              }
            }
          }
        } else {
          return false;
        }
        return true;
      });

      if (activeBooking) {
        return {
          court,
          statusType: 'DANG_DA' as const,
          label: 'Đang có trận',
          activeBooking,
          todayBookingsCount: courtBookings.length,
          courtBookings
        };
      }

      if (courtBookings.length > 0) {
        // Kiểm tra xem có ca nào sắp đá trong ngày hôm nay hoặc các ca của ngày được chọn
        const upcomingBookings = courtBookings.filter(b => {
          if (!isCurDateToday) return true;
          const endTimeStr = String((b as any).khung_gio || '').match(/\d{1,2}:\d{2}\s*-\s*(\d{1,2}:\d{2})/)?.[1] ||
            String(b.gio_ket_thuc || '').match(/\d{1,2}:\d{2}/)?.[0];
          if (endTimeStr) {
            const [endH, endM] = endTimeStr.split(':').map(Number);
            if (Number.isInteger(endH) && Number.isInteger(endM)) {
              return currentTotalMin < endH * 60 + endM;
            }
          }
          return true;
        });

        if (upcomingBookings.length > 0) {
          return {
            court,
            statusType: 'DA_DAT' as const,
            label: 'Đã có lịch',
            activeBooking: upcomingBookings[0],
            todayBookingsCount: courtBookings.length,
            courtBookings
          };
        }
      }

      return {
        court,
        statusType: 'SAN_SANG' as const,
        label: 'Sẵn sàng',
        activeBooking: null,
        todayBookingsCount: 0,
        courtBookings: []
      };
    });
  }, [courtList, bookingList, selectedDate]);

  // Danh sách Đơn Đặt Sân & Thanh Toán theo các Bộ Lọc: Loại Sân, Sân Bóng, Phương Thức, Trạng Thái, Khách Lẻ Quầy
  const filteredBookingList = useMemo(() => {
    return bookingList.filter((b) => {
      // 1. Lọc Loại Sân
      if (filterCourtType !== 'ALL') {
        const court = courtList.find((c) => Number(c.id) === Number(b.ma_san));
        const courtTypeId = court ? String(court.ma_loai_san) : String(b.ma_loai_san || '');
        const courtTypeName = (b.ten_loai || '').toLowerCase();
        const targetType = String(filterCourtType).toLowerCase();
        if (courtTypeId !== filterCourtType && !courtTypeName.includes(targetType)) {
          return false;
        }
      }

      // 2. Lọc Sân Bóng Cụ Thể
      if (filterCourtId !== 'ALL') {
        if (Number(b.ma_san) !== Number(filterCourtId)) return false;
      }

      // 3. Lọc Phương Thức
      if (filterPaymentMethod !== 'ALL') {
        const pm = (b.phuong_thuc || 'TIEN_MAT').toUpperCase();
        if (filterPaymentMethod === 'CHUYEN_KHOAN' && pm !== 'CHUYEN_KHOAN') return false;
        if (filterPaymentMethod === 'TIEN_MAT' && pm === 'CHUYEN_KHOAN') return false;
      }

      // 4. Lọc Trạng Thái
      if (filterBookingStatus !== 'ALL') {
        const soTienDaTra = Number(b.so_tien_da_tra || b.tien_coc_da_tra || 0);
        const tongTien = Number(b.tong_tien || b.tien_san || 0);
        const raw = String(b.trang_thai || '').toUpperCase();

        const isCancelled = raw === 'DA_HUY' || raw.includes('HUY') || raw.includes('HỦY');

        const isFullyPaid = !isCancelled && ((tongTien > 0 && soTienDaTra >= tongTien) ||
          raw === 'DA_THANH_TOAN' ||
          raw === 'HOAN_THANH' ||
          raw.includes('DA_THANH_TOAN') ||
          raw.includes('ĐÃ THANH TOÁN') ||
          raw.includes('ĐÃ_THANH_TOÁN'));

        const isDeposit = !isCancelled && !isFullyPaid && (
          (soTienDaTra > 0 && soTienDaTra < tongTien) ||
          raw === 'DA_COC' ||
          raw.includes('COC') ||
          raw.includes('CỌC')
        );

        const isUnpaid = !isCancelled && !isFullyPaid && !isDeposit;

        if (filterBookingStatus === 'DA_THANH_TOAN' && !isFullyPaid) return false;
        if (filterBookingStatus === 'DA_COC' && !isDeposit) return false;
        if (filterBookingStatus === 'CHUA_THANH_TOAN' && !isUnpaid) return false;
        if (filterBookingStatus === 'DA_HUY' && !isCancelled) return false;
      }

      // 5. Lọc Khách Lẻ Quầy
      if (filterCustomerType !== 'ALL') {
        const name = (b.ten_khach_hang || '').toLowerCase();
        const san = (b.ten_san || '').toLowerCase();
        const isKhachLe = name.includes('khách lẻ') || san.includes('quầy nước') || san.includes('dịch vụ lẻ') || !b.ma_san || b.ma_san === 0;

        if (filterCustomerType === 'KHACH_LE' && !isKhachLe) return false;
        if (filterCustomerType === 'KHACH_DAT' && isKhachLe) return false;
      }

      return true;
    });
  }, [bookingList, courtList, filterCourtType, filterCourtId, filterPaymentMethod, filterBookingStatus, filterCustomerType]);

  // =====================================================================
  // HANDLERS CRUD CHO TẤT CẢ CÁC BẢNG (GỌI STORED PROCEDURES)
  // =====================================================================

  // 1. Lưu Đặt Sân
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
  const [pendingCourtImageFile, setPendingCourtImageFile] = useState<File | null>(null);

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
  const timeToMinutes = (t?: string): number => {
    if (!t) return 0;
    const clean = String(t).substring(0, 5);
    const [h, m] = clean.split(':').map(Number);
    return (isNaN(h) ? 0 : h) * 60 + (isNaN(m) ? 0 : m);
  };

  // Helper kiểm tra trạng thái khung giờ trong Modal Đặt Sân & Thanh Toán
  const getCourtOperatingHours = (courtIds: number[]) => {
    const allFacilities = ownerCoSoList.length > 0 ? ownerCoSoList : modalCoSoList;
    const selectedCourts = courtList.filter((c) => courtIds.includes(Number(c.id)));
    const hourPairs: Array<{ open: string; close: string }> = [];

    selectedCourts.forEach((c: any) => {
      const fac = allFacilities.find((cs: any) => Number(cs.id) === Number(c.ma_co_so));
      const open = fac?.gio_mo_cua || c?.gio_mo_cua;
      const close = fac?.gio_dong_cua || c?.gio_dong_cua;
      if (open || close) {
        hourPairs.push({ open: open || '05:00', close: close || '23:00' });
      }
    });

    if (hourPairs.length === 0) {
      return { openMin: 5 * 60, closeMin: 23 * 60, openStr: '05:00', closeStr: '23:00' };
    }

    const openMins = hourPairs.map((p) => timeToMinutes(p.open));
    const closeMins = hourPairs.map((p) => {
      const m = timeToMinutes(p.close);
      const o = timeToMinutes(p.open);
      return m <= o ? 24 * 60 : m;
    });

    const openMin = Math.max(...openMins);
    const closeMin = Math.min(...closeMins);
    const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    return { openMin, closeMin, openStr: fmt(openMin), closeStr: fmt(closeMin) };
  };

  const getBookingModalSlotStatus = (
    timeStr: string,
    isEndTime: boolean = false,
    targetSanId?: number,
    targetDateStr?: string
  ) => {
    const selectedSanIds: number[] = targetSanId
      ? [Number(targetSanId)]
      : (Array.isArray(bookingModal.data.danh_sach_ma_san) && bookingModal.data.danh_sach_ma_san.length > 0
          ? bookingModal.data.danh_sach_ma_san.map(Number)
          : [Number(bookingModal.data.ma_san || courtList[0]?.id || 1)]);

    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const selectedDateStr = targetDateStr
      ? String(targetDateStr).substring(0, 10)
      : (bookingModal.data.ngay_da
          ? String(bookingModal.data.ngay_da).substring(0, 10)
          : (selectedDate ? String(selectedDate).substring(0, 10) : todayStr));

    let curStartTime = (bookingModal.data.gio_bat_dau || '17:00').substring(0, 5);
    if (targetSanId && Array.isArray(bookingModal.data.chi_tiet_san)) {
      const match = bookingModal.data.chi_tiet_san.find((d: any) => Number(d.ma_san) === Number(targetSanId));
      if (match?.gio_bat_dau) curStartTime = match.gio_bat_dau.substring(0, 5);
    }
    const curStartMin = timeToMinutes(curStartTime);
    const tMin = timeToMinutes(timeStr);

    const { openMin, closeMin } = getCourtOperatingHours(selectedSanIds);
    const isOutOfHours = isEndTime
      ? (tMin <= openMin || tMin > closeMin)
      : (tMin < openMin || tMin + 60 > closeMin);

    // 1. Kiểm tra xem thời gian này đã qua trong quá khứ chưa
    const isPastDate = selectedDateStr < todayStr;
    const isTodayPastTime = (selectedDateStr === todayStr && tMin < currentMinutes);
    const isPast = isPastDate || isTodayPastTime;

    // Giờ kết thúc nhỏ hơn hoặc bằng giờ bắt đầu
    if (isEndTime && tMin <= curStartMin) {
      return {
        disabled: true,
        isHidden: true, // Ẩn đi vì <= giờ bắt đầu
        isPast: false,
        isLockedByOwner: false,
        label: `${timeStr} (<= giờ bắt đầu)`,
        isBooked: false,
        isHolding: false,
        isOccupied: false
      };
    }

    // Kiểm tra xem đây có phải là giờ cũ của chính đơn đặt này đang được sửa không
    const savedTime = isEndTime
      ? (bookingModal.data.gio_ket_thuc || '').substring(0, 5)
      : (bookingModal.data.gio_bat_dau || '').substring(0, 5);
    const isCurrentBookingSavedSlot = (bookingModal.mode === 'EDIT' && savedTime === timeStr);

    // Ngoài giờ mở/đóng cửa của cơ sở -> ẩn đi (trừ khi đang giữ giờ cũ lúc sửa)
    if (isOutOfHours && !isCurrentBookingSavedSlot) {
      return {
        disabled: true,
        isHidden: true,
        isPast: false,
        isLockedByOwner: false,
        label: `${timeStr} (Ngoài giờ cơ sở)`,
        isBooked: false,
        isHolding: false,
        isOccupied: false
      };
    }

    // Kiểm tra sân có đang bị khóa/bảo trì hoặc chủ sân khóa khung giờ này không
    const isCourtDisabled = selectedSanIds.some((sId) => {
      const c = courtList.find((x) => Number(x.id) === Number(sId));
      return Boolean(c && c.trang_thai && c.trang_thai !== 'SAN_SANG');
    });

    const lockedMatch = modalLockedTimeSlots.find((k: any) => {
      if (!selectedSanIds.includes(Number(k.ma_san))) return false;
      const kDate = k.ngay_khoa ? String(k.ngay_khoa).substring(0, 10) : null;
      if (kDate && kDate !== selectedDateStr) return false;
      const kStart = timeToMinutes(k.gio_bat_dau);
      const kEnd = timeToMinutes(k.gio_ket_thuc);
      if (!isEndTime) {
        return tMin >= kStart && tMin < kEnd;
      }
      return (tMin > kStart && tMin <= kEnd) || (curStartMin < kStart && tMin > kStart);
    });

    if (isCourtDisabled || lockedMatch) {
      const lockReason = lockedMatch?.ly_do ? ` - ${lockedMatch.ly_do}` : '';
      return {
        disabled: true,
        isHidden: false,
        isPast: false,
        isLockedByOwner: true,
        label: `${timeStr} (🔒 Đã khóa${lockReason})`,
        isBooked: false,
        isHolding: false,
        isOccupied: true
      };
    }

    // 2. Kiểm tra trong danh sách đơn đã đặt trong CSDL (bookingList) cho TẤT CẢ các sân đang chọn
    const currentBookingId = bookingModal.mode === 'EDIT' ? Number(bookingModal.data.id) : null;

    let bookedCustomerName = '';
    const isBooked = bookingList.some((b) => {
      if (currentBookingId && Number(b.id) === currentBookingId) return false;
      if (!selectedSanIds.includes(Number(b.ma_san))) return false;
      const bDate = b.ngay_da ? String(b.ngay_da).substring(0, 10) : '';
      if (bDate !== selectedDateStr) return false;
      if (['DA_HUY', 'Da Huy', 'Đã hủy', 'DA_HUY_DON'].includes(b.trang_thai)) return false;

      const bStartMin = timeToMinutes(b.gio_bat_dau);
      const bEndMin = timeToMinutes(b.gio_ket_thuc);

      const courtName = courtList.find((c) => c.id === Number(b.ma_san))?.ten_san || `Sân #${b.ma_san}`;

      if (!isEndTime) {
        // Giờ bắt đầu trùng với khoảng thời gian đã đặt [bStart, bEnd)
        const inRange = tMin >= bStartMin && tMin < bEndMin;
        if (inRange) bookedCustomerName = `${b.ten_khach_hang || 'Khách đặt'} (${courtName})`;
        return inRange;
      } else {
        // Giờ kết thúc nằm trong khoảng (bStart, bEnd] HOẶC khoảng [curStart, tMin] bao trùm qua đơn đặt của người khác
        const inSlot = tMin > bStartMin && tMin <= bEndMin;
        const overlaps = curStartMin < bStartMin && tMin > bStartMin;
        if (inSlot || overlaps) bookedCustomerName = `${b.ten_khach_hang || 'Khách đặt'} (${courtName})`;
        return inSlot || overlaps;
      }
    });

    // 3. Kiểm tra xem có người đang giữ chỗ realtime không (lockedSlots)
    const isHolding = selectedSanIds.some((sId) => lockedSlots.includes(`${selectedDateStr}_${sId}_${timeStr}`));

    const isOccupied = isBooked || isHolding;

    // Thời gian nào qua rồi thì ẩn đi (trừ khi đang sửa chính đơn đó với giờ cũ)
    if (isPast && !isCurrentBookingSavedSlot) {
      return {
        disabled: true,
        isHidden: true, // Ẩn đi
        isPast: true,
        isLockedByOwner: false,
        label: `${timeStr} (Đã qua giờ)`,
        isBooked: false,
        isHolding: false,
        isOccupied: false
      };
    }

    // Thời gian nào đang có người chọn/đặt thì hiện màu cam
    if (isOccupied) {
      return {
        disabled: true,
        isHidden: false,
        isPast: false,
        isLockedByOwner: false,
        label: isHolding
          ? `${timeStr} (🟠 Đang có người chọn)`
          : `${timeStr} (🟠 Đã có người đặt${bookedCustomerName ? ` - ${bookedCustomerName}` : ''})`,
        isBooked: isBooked,
        isHolding: isHolding,
        isOccupied: true
      };
    }

    return {
      disabled: false,
      isHidden: false,
      isPast: false,
      isLockedByOwner: false,
      label: `${timeStr} (🟢 Trống)`,
      isBooked: false,
      isHolding: false,
      isOccupied: false
    };
  };

  // Helper tính tiền sân tự động = đơn giá phút * (giờ kết thúc - giờ bắt đầu)
  const calculateBookingPitchPrice = (maSan: number, start: string, end: string): number => {
    if (!start || !end) return 0;
    const court = courtList.find((c) => c.id === Number(maSan));
    const donGiaPhut = Number(court?.don_gia_phut || 0);
    if (!donGiaPhut) return 0;

    const [sh, sm] = (start || '').substring(0, 5).split(':').map(Number);
    const [eh, em] = (end || '').substring(0, 5).split(':').map(Number);

    if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return 0;

    const startMinutes = sh * 60 + sm;
    const endMinutes = eh * 60 + em;
    const diffMinutes = endMinutes - startMinutes;

    if (diffMinutes <= 0) return 0;
    return Math.round(diffMinutes * donGiaPhut);
  };

  // Helper tính số tiền giảm giá của voucher
  const calculateVoucherDiscount = (voucherCode: string, subtotal: number): number => {
    if (!voucherCode || !voucherCode.trim()) return 0;
    const v = voucherList.find(
      (x) => x.ma_code.toUpperCase() === voucherCode.trim().toUpperCase()
    );
    if (!v) return 0;
    if (v.don_toi_thieu && subtotal < Number(v.don_toi_thieu)) return 0;
    let discount = 0;
    if (v.loai_giam === 'PHAN_TRAM') {
      discount = Math.round((subtotal * Number(v.gia_tri_giam)) / 100);
      if (v.giam_toi_da && discount > Number(v.giam_toi_da)) {
        discount = Number(v.giam_toi_da);
      }
    } else {
      discount = Number(v.gia_tri_giam || 0);
    }
    return Math.min(discount, subtotal);
  };

  // Helper cập nhật tổng tiền & tiền giảm giá trong bookingModal
  const updateBookingModalTotals = (prevData: any, newTienSan?: number, newDichVuList?: any[], newVoucherCode?: string) => {
    const ts = newTienSan !== undefined ? Number(newTienSan || 0) : Number(prevData.tien_san || 0);
    const dvList = newDichVuList !== undefined ? newDichVuList : (prevData.dich_vu_list || []);
    const totalDv = dvList.reduce((sum: number, it: any) => sum + Number(it.so_luong || 0) * Number(it.don_gia || 0), 0);
    const vCode = newVoucherCode !== undefined ? newVoucherCode : (prevData.ma_voucher || '');
    const subtotal = ts + totalDv;
    const discount = calculateVoucherDiscount(vCode, subtotal);
    const finalTongTien = Math.max(0, subtotal - discount);

    let nextSoTien = prevData.so_tien;
    if (prevData.trang_thai === 'DA_THANH_TOAN') {
      nextSoTien = finalTongTien;
    } else if (prevData.trang_thai === 'DA_COC') {
      nextSoTien = Math.round(finalTongTien * 0.3);
    }

    return {
      ...prevData,
      tien_san: ts,
      dich_vu_list: dvList,
      ma_voucher: vCode,
      tien_giam_gia: discount,
      tong_tien: finalTongTien,
      so_tien: nextSoTien,
    };
  };

  // Helper tính lại tiền và đồng bộ danh sách sân đã chọn trong bookingModal
  const findValidEndForStart = (
    startStr: string,
    preferredDurationMin: number,
    targetSanId?: number,
    targetDateStr?: string
  ): string => {
    const startMin = timeToMinutes(startStr);
    const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    const candidates = Array.from(new Set([preferredDurationMin > 0 ? preferredDurationMin : 90, 60, 90, 120]));
    for (const dur of candidates) {
      const endMin = startMin + dur;
      if (endMin > 24 * 60) continue;
      const endStr = fmt(endMin);
      const st = getBookingModalSlotStatus(endStr, true, targetSanId, targetDateStr);
      if (!st.disabled) return endStr;
    }
    return fmt(Math.min(24 * 60, startMin + (preferredDurationMin > 0 ? preferredDurationMin : 60)));
  };

  const recalculateBookingWithCourts = (newCourtIds: number[], overrideData?: any, updatedChiTiet?: any[]) => {
    const curData = overrideData ? { ...bookingModal.data, ...overrideData } : bookingModal.data;
    const ids = newCourtIds.length > 0 ? newCourtIds : [courtList[0]?.id || 1];
    let curStart = (curData.gio_bat_dau || '17:00').substring(0, 5);
    let curEnd = (curData.gio_ket_thuc || '18:30').substring(0, 5);
    const curDate = curData.ngay_da ? String(curData.ngay_da).substring(0, 10) : (selectedDate ? String(selectedDate).substring(0, 10) : new Date().toISOString().substring(0, 10));
    const modeGio = curData.che_do_gio || 'CHUNG';

    // Nếu người dùng đổi giờ bắt đầu mà chưa chỉ định giờ kết thúc mới -> giữ nguyên thời lượng nếu hợp lệ, hoặc chọn thời lượng hợp lệ đầu tiên
    if (overrideData?.gio_bat_dau && !overrideData?.gio_ket_thuc) {
      const prevStartMin = timeToMinutes((bookingModal.data.gio_bat_dau || '17:00').substring(0, 5));
      const prevEndMin = timeToMinutes((bookingModal.data.gio_ket_thuc || '18:30').substring(0, 5));
      const prevDur = prevEndMin > prevStartMin ? prevEndMin - prevStartMin : 90;
      curEnd = findValidEndForStart(curStart, prevDur, undefined, curDate);
      curData.gio_ket_thuc = curEnd;
    }

    // Xây dựng hoặc duy trì chi_tiet_san cho từng sân
    const prevDetails: any[] = updatedChiTiet || curData.chi_tiet_san || [];
    const nextDetails = ids.map((cId: number) => {
      const existing = prevDetails.find((d: any) => Number(d.ma_san) === Number(cId));
      const sStart = (modeGio === 'RIENG' && existing?.gio_bat_dau) ? existing.gio_bat_dau.substring(0, 5) : curStart;
      const sEnd = (modeGio === 'RIENG' && existing?.gio_ket_thuc) ? existing.gio_ket_thuc.substring(0, 5) : curEnd;
      const sDate = (modeGio === 'RIENG' && existing?.ngay_da) ? String(existing.ngay_da).substring(0, 10) : curDate;
      const sPrice = calculateBookingPitchPrice(cId, sStart, sEnd);
      return {
        ma_san: cId,
        ngay_da: sDate,
        gio_bat_dau: sStart,
        gio_ket_thuc: sEnd,
        tien_san: sPrice
      };
    });

    const autoPrice = nextDetails.reduce((sum, item) => sum + (item.tien_san || 0), 0);
    const totalDv = (curData.dich_vu_list || []).reduce(
      (sum: number, it: any) => sum + Number(it.so_luong || 0) * Number(it.don_gia || 0),
      0
    );
    const primaryCourt = courtList.find((c) => c.id === ids[0]);
    const finalPrice = autoPrice > 0 ? autoPrice : (curData.tien_san || 0);
    const discount = calculateVoucherDiscount(curData.ma_voucher, finalPrice + totalDv);
    const finalTongTien = Math.max(0, finalPrice + totalDv - discount);

    let nextSoTien = curData.so_tien;
    if (curData.trang_thai === 'DA_THANH_TOAN') {
      nextSoTien = finalTongTien;
    } else if (curData.trang_thai === 'DA_COC') {
      nextSoTien = Math.round(finalTongTien * 0.3);
    }

    setBookingModal((prev) => ({
      ...prev,
      data: {
        ...prev.data,
        ...curData,
        ma_san: ids[0],
        danh_sach_ma_san: ids,
        chi_tiet_san: nextDetails,
        ten_san: primaryCourt?.ten_san,
        tien_san: finalPrice,
        tien_giam_gia: discount,
        tong_tien: finalTongTien,
        so_tien: nextSoTien
      }
    }));
  };

  const handleUpdateCourtTime = (courtId: number, field: 'ngay_da' | 'gio_bat_dau' | 'gio_ket_thuc', value: string) => {
    const curData = bookingModal.data;
    const ids = Array.isArray(curData.danh_sach_ma_san) && curData.danh_sach_ma_san.length > 0
      ? curData.danh_sach_ma_san.map(Number)
      : [Number(curData.ma_san || 1)];
    const curDetails: any[] = curData.chi_tiet_san || [];
    
    const updatedDetails = ids.map((cId: number) => {
      const existing = curDetails.find((d: any) => Number(d.ma_san) === Number(cId)) || {
        ma_san: cId,
        ngay_da: curData.ngay_da,
        gio_bat_dau: curData.gio_bat_dau || '17:00',
        gio_ket_thuc: curData.gio_ket_thuc || '18:30'
      };
      if (cId === courtId) {
        const nextDate = field === 'ngay_da' ? value : existing.ngay_da;
        const nextStart = field === 'gio_bat_dau' ? value : existing.gio_bat_dau;
        let nextEnd = field === 'gio_ket_thuc' ? value : existing.gio_ket_thuc;
        if (field === 'gio_bat_dau') {
          const prevDur = Math.max(60, timeToMinutes(existing.gio_ket_thuc) - timeToMinutes(existing.gio_bat_dau));
          nextEnd = findValidEndForStart(nextStart, prevDur, cId, nextDate);
        }
        const nextPrice = calculateBookingPitchPrice(cId, nextStart, nextEnd);
        return {
          ...existing,
          ngay_da: nextDate,
          gio_bat_dau: nextStart,
          gio_ket_thuc: nextEnd,
          tien_san: nextPrice
        };
      }
      return existing;
    });

    recalculateBookingWithCourts(ids, { che_do_gio: 'RIENG' }, updatedDetails);
  };

  const handleCopyFirstCourtTimeToAll = () => {
    const curData = bookingModal.data;
    const ids = Array.isArray(curData.danh_sach_ma_san) && curData.danh_sach_ma_san.length > 0
      ? curData.danh_sach_ma_san.map(Number)
      : [Number(curData.ma_san || 1)];
    const curDetails: any[] = curData.chi_tiet_san || [];
    const firstDetail = curDetails[0] || {
      ngay_da: curData.ngay_da,
      gio_bat_dau: curData.gio_bat_dau || '17:00',
      gio_ket_thuc: curData.gio_ket_thuc || '18:30'
    };

    recalculateBookingWithCourts(ids, {
      gio_bat_dau: firstDetail.gio_bat_dau,
      gio_ket_thuc: firstDetail.gio_ket_thuc,
      ngay_da: firstDetail.ngay_da
    });
  };

  const handleAddOrToggleCourt = (courtId: number) => {
    const current = Array.isArray(bookingModal.data.danh_sach_ma_san) && bookingModal.data.danh_sach_ma_san.length > 0
      ? [...bookingModal.data.danh_sach_ma_san]
      : [Number(bookingModal.data.ma_san || courtList[0]?.id || 1)];

    let next: number[];
    if (current.includes(courtId)) {
      if (current.length > 1) {
        next = current.filter((id) => id !== courtId);
      } else {
        next = current;
      }
    } else {
      next = [...current, courtId];
    }
    recalculateBookingWithCourts(next);
  };

  const handleRemoveCourt = (courtId: number) => {
    const current = Array.isArray(bookingModal.data.danh_sach_ma_san) && bookingModal.data.danh_sach_ma_san.length > 0
      ? [...bookingModal.data.danh_sach_ma_san]
      : [Number(bookingModal.data.ma_san || 1)];
    if (current.length <= 1) return;
    const next = current.filter((id) => id !== courtId);
    recalculateBookingWithCourts(next);
  };

  // 9. Thêm/Sửa Đơn Đặt Sân & Thanh Toán (Don_Dat_San & Thanh_Toan)
  const handleSaveDonDatThanhToan = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ma_san, danh_sach_ma_san, ma_nguoi_dung, ngay_da, gio_bat_dau, gio_ket_thuc, tien_san, tong_tien, ghi_chu, trang_thai, phuong_thuc, loai_thanh_toan, so_tien, trang_thai_gd, dich_vu_list, ma_voucher, tien_giam_gia, ten_khach_hang, so_dien_thoai } = bookingModal.data;

    const selectedSanIds = Array.isArray(danh_sach_ma_san) && danh_sach_ma_san.length > 0
      ? danh_sach_ma_san.map(Number)
      : [Number(ma_san || courtList[0]?.id || 1)];

    const requestedFacilityId = Number(bookingModal.data.ma_co_so_dat_ho || 0);
    if (requestedFacilityId && selectedSanIds.some((courtId) =>
      Number(courtList.find((court) => Number(court.id) === courtId)?.ma_co_so) !== requestedFacilityId
    )) {
      setToastMessage({ type: 'error', message: 'Đơn đặt hộ chỉ được tạo với sân thuộc đúng cơ sở trong yêu cầu.' });
      return;
    }

    const cleanNgayDa = ngay_da ? String(ngay_da).substring(0, 10) : new Date().toISOString().substring(0, 10);
    const cleanGioBatDau = (gio_bat_dau && gio_bat_dau.length === 5) ? `${gio_bat_dau}:00` : (gio_bat_dau || '17:00:00');
    const cleanGioKetThuc = (gio_ket_thuc && gio_ket_thuc.length === 5) ? `${gio_ket_thuc}:00` : (gio_ket_thuc || '18:30:00');

    const timeSlotsToSave = selectedSanIds.map((courtId) => {
      const courtDetails = Array.isArray(bookingModal.data.chi_tiet_san)
        ? bookingModal.data.chi_tiet_san.find((detail: any) => Number(detail.ma_san) === courtId)
        : undefined;
      return {
        courtId,
        date: String(courtDetails?.ngay_da || cleanNgayDa).substring(0, 10),
        start: String(courtDetails?.gio_bat_dau || gio_bat_dau || '17:00').substring(0, 5),
        end: String(courtDetails?.gio_ket_thuc || gio_ket_thuc || '18:30').substring(0, 5),
      };
    });
    const invalidTimeSlot = timeSlotsToSave.find((slot) => timeToMinutes(slot.start) >= timeToMinutes(slot.end));
    if (invalidTimeSlot) {
      setToastMessage({ type: 'error', message: 'Giờ bắt đầu phải sớm hơn giờ kết thúc.' });
      return;
    }

    const currentBookingId = bookingModal.mode === 'EDIT' ? Number(id) : 0;
    const occupiedTimeSlot = timeSlotsToSave.find((slot) => {
      const startMinute = timeToMinutes(slot.start);
      const endMinute = timeToMinutes(slot.end);
      const hasBookingOverlap = bookingList.some((booking) => {
        const status = String(booking.trang_thai || '').trim().toUpperCase();
        if (currentBookingId && Number(booking.id) === currentBookingId) return false;
        if (Number(booking.ma_san) !== slot.courtId) return false;
        if (String(booking.ngay_da || '').substring(0, 10) !== slot.date) return false;
        if (['DA_HUY', 'DA_HUY_DON', 'DA HUY', 'ĐÃ HỦY'].includes(status)) return false;

        const bookingStart = timeToMinutes(booking.gio_bat_dau);
        const bookingEnd = timeToMinutes(booking.gio_ket_thuc);
        return startMinute < bookingEnd && endMinute > bookingStart;
      });
      const lockPrefix = `${slot.date}_${slot.courtId}_`;
      const hasActiveHold = lockedSlots.some((lockedSlot) => {
        if (!lockedSlot.startsWith(lockPrefix)) return false;
        const lockedMinute = timeToMinutes(lockedSlot.slice(lockPrefix.length));
        return lockedMinute >= startMinute && lockedMinute < endMinute;
      });
      return hasBookingOverlap || hasActiveHold;
    });
    if (occupiedTimeSlot) {
      const courtName = courtList.find((court) => court.id === occupiedTimeSlot.courtId)?.ten_san || `Sân #${occupiedTimeSlot.courtId}`;
      setToastMessage({
        type: 'error',
        message: `${courtName} đã có người đặt hoặc đang được chọn trong khung ${occupiedTimeSlot.start} - ${occupiedTimeSlot.end}. Vui lòng chọn giờ khác.`,
      });
      return;
    }

    const totalTienSan = Number(tien_san || 0);
    const totalTongTien = Number(tong_tien || totalTienSan || 0);
    const statusVal = trang_thai || 'CHO_THANH_TOAN';

    let finalLoaiTT = loai_thanh_toan;
    let finalSoTien = (so_tien !== undefined && so_tien !== null) ? Number(so_tien) : undefined;
    let finalTrangThaiGd = 'DANG_CHO';

    if (statusVal === 'DA_THANH_TOAN') {
      finalLoaiTT = 'TRA_HET';
      if (finalSoTien === undefined) finalSoTien = totalTongTien;
      finalTrangThaiGd = 'THANH_CONG';
    } else if (statusVal === 'DA_COC') {
      finalLoaiTT = 'DAT_COC';
      if (finalSoTien === undefined || finalSoTien === 0) {
        finalSoTien = Math.round(totalTongTien * 0.3);
      }
      finalTrangThaiGd = 'THANH_CONG';
    } else {
      finalLoaiTT = null as any;
      finalSoTien = 0;
      finalTrangThaiGd = (trang_thai_gd && trang_thai_gd !== 'CHO_XU_LY') ? trang_thai_gd : 'DANG_CHO';
    }

    try {
      if (bookingModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/dat-san/don-dat-thanh-toan`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ma_san: selectedSanIds[0],
            danh_sach_ma_san: selectedSanIds,
            chi_tiet_san: bookingModal.data.chi_tiet_san || [],
            ma_nguoi_dung: Number(ma_nguoi_dung || 1),
            ten_khach_hang: ten_khach_hang || null,
            so_dien_thoai: so_dien_thoai || null,
            ngay_da: cleanNgayDa,
            gio_bat_dau: cleanGioBatDau,
            gio_ket_thuc: cleanGioKetThuc,
            tien_san: totalTienSan,
            tong_tien: totalTongTien,
            ghi_chu: ghi_chu || null,
            trang_thai: statusVal,
            phuong_thuc: phuong_thuc || 'TIEN_MAT',
            loai_thanh_toan: finalLoaiTT,
            so_tien: finalSoTien,
            trang_thai_gd: finalTrangThaiGd,
            thu_ho_web: bookingModal.data.thu_ho_web === true,
            dich_vu_list: dich_vu_list || [],
            ma_voucher: ma_voucher || null,
            tien_giam_gia: Number(tien_giam_gia || 0)
          })
        });
        const data = await res.json();
        if (data.success) {
          const msg = selectedSanIds.length > 1
            ? `✅ Đã tạo thành công ${selectedSanIds.length} đơn đặt sân & lưu CSDL SQL Server!`
            : '✅ Đã tạo đơn đặt sân & lưu CSDL SQL Server thành công!';
          let requestUpdateError = '';
          const conciergeRequestId = Number(bookingModal.data.yeu_cau_dat_ho_id || 0);
          if (conciergeRequestId) {
            try {
              const requestResponse = await fetch(`${API_BASE}/co-so/yeu-cau-dat-ho/${conciergeRequestId}`, {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                  trang_thai: 'DA_DAT_THANH_CONG',
                  ghi_chu: `${bookingModal.data.yeu_cau_dat_ho_ghi_chu || ''}${bookingModal.data.yeu_cau_dat_ho_ghi_chu ? ' | ' : ''}Đã tạo đơn #${data.data?.id || ''}`
                })
              });
              const requestResult = await requestResponse.json();
              if (!requestResponse.ok || !requestResult.success) {
                throw new Error(requestResult.message || 'Không thể cập nhật trạng thái yêu cầu đặt hộ.');
              }
            } catch (error: unknown) {
              requestUpdateError = error instanceof Error ? error.message : 'Không thể cập nhật trạng thái yêu cầu đặt hộ.';
            }
          }
          setToastMessage(requestUpdateError
            ? { type: 'error', message: `${msg} Tuy nhiên yêu cầu đặt hộ chưa được cập nhật: ${requestUpdateError}` }
            : { type: 'success', message: conciergeRequestId ? `${msg} Yêu cầu đặt hộ đã chuyển sang đã xử lý.` : msg });
          loadAllDataFromBackend();
          setBookingModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: data.message || 'Lỗi khi thêm đơn đặt sân vào CSDL!' });
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/dat-san/don-dat-thanh-toan/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ma_san: selectedSanIds[0],
            danh_sach_ma_san: selectedSanIds,
            chi_tiet_san: bookingModal.data.chi_tiet_san || [],
            ma_nguoi_dung: ma_nguoi_dung ? Number(ma_nguoi_dung) : undefined,
            ten_khach_hang: ten_khach_hang || null,
            so_dien_thoai: so_dien_thoai || null,
            ngay_da: cleanNgayDa,
            gio_bat_dau: cleanGioBatDau,
            gio_ket_thuc: cleanGioKetThuc,
            tien_san: totalTienSan,
            tong_tien: totalTongTien,
            ghi_chu: ghi_chu || null,
            trang_thai: statusVal,
            phuong_thuc: phuong_thuc || 'TIEN_MAT',
            loai_thanh_toan: finalLoaiTT,
            so_tien: finalSoTien,
            trang_thai_gd: finalTrangThaiGd,
            thu_ho_web: bookingModal.data.thu_ho_web === true,
            dich_vu_list: dich_vu_list || [],
            ma_voucher: ma_voucher || null,
            tien_giam_gia: Number(tien_giam_gia || 0)
          })
        });
        const data = await res.json();
        if (data.success) {
          const msg = selectedSanIds.length > 1
            ? `✅ Đã cập nhật đơn #${id} và tạo thêm các sân bổ sung thành công!`
            : '✅ Đã cập nhật đơn đặt sân trong CSDL SQL Server!';
          setToastMessage({ type: 'success', message: msg });
          loadAllDataFromBackend();
          setBookingModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: data.message || 'Lỗi khi cập nhật đơn đặt sân trong CSDL!' });
          return;
        }
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ' });
    }
  };

  const handleDeleteDonDatThanhToan = (id: number, info?: string) => {
    openDeleteConfirm(
      'Xóa Đơn Đặt Sân & Thanh Toán',
      'Bạn có chắc chắn muốn xóa đơn đặt sân này cùng toàn bộ giao dịch thanh toán liên quan?',
      `📋 Đơn đặt sân: #${id} ${info ? `(${info})` : ''}`,
      async () => {
        // CÁCH 1: Optimistic UI - Gỡ đơn ra khỏi bảng ngay lập tức (0.05 giây)
        setBookingList((prev) => prev.filter(b => b.id !== id));
        setPaymentList((prev) => prev.filter(p => p.ma_don_dat !== id));
        setToastMessage({ type: 'success', message: `🗑️ Đã xóa đơn đặt sân #${id}!` });

        try {
          const res = await fetch(`${API_BASE}/dat-san/don-dat-thanh-toan/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            // Tải ngầm đồng bộ song song không làm đơ/chặn màn hình
            loadAllDataFromBackend(false);
            return;
          } else {
            setToastMessage({ type: 'error', message: data.message || 'Lỗi khi xóa đơn đặt sân' });
            loadAllDataFromBackend(false);
          }
        } catch (err) {
          console.error('Lỗi khi xóa đơn đặt sân:', err);
          loadAllDataFromBackend(false);
        }
      }
    );
  };

  // 10. Thêm/Sửa Hoàn Tiền (Lich_Su_Hoan_Tien)
  const handleSaveRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ma_don_dat, so_tien_hoan, ty_le_hoan, ly_do_huy } = refundModal.data;

    try {
      if (refundModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/thanh-toan/hoan-tien`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ ma_don_dat, so_tien_hoan, ty_le_hoan, ly_do_huy })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: '✅ Đã tạo phiếu hoàn tiền cọc!' });
          loadAllDataFromBackend();
          setRefundModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/thanh-toan/hoan-tien/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ so_tien_hoan, ty_le_hoan, ly_do_huy })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: '✅ Đã cập nhật phiếu hoàn tiền!' });
          loadAllDataFromBackend();
          setRefundModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
      }
    } catch (err) { }

    if (refundModal.mode === 'ADD') {
      const newRef: LichSuHoanTien = {
        id: Math.max(...refundList.map(r => r.id), 0) + 1,
        ma_don_dat: Number(ma_don_dat || 101),
        ten_khach_hang: 'Khách Hủy Sân',
        so_tien_hoan: Number(so_tien_hoan || 100000),
        ty_le_hoan: Number(ty_le_hoan || 100),
        ly_do_huy: ly_do_huy || 'Hủy theo yêu cầu khách',
        ngay_hoan: new Date().toISOString().replace('T', ' ').substring(0, 16)
      };
      setRefundList([newRef, ...refundList]);
      setToastMessage({ type: 'success', message: '✅ Đã tạo phiếu hoàn tiền cọc!' });
    } else {
      setRefundList(refundList.map(r => r.id === id ? { ...r, so_tien_hoan: Number(so_tien_hoan), ty_le_hoan: Number(ty_le_hoan), ly_do_huy: ly_do_huy || r.ly_do_huy } : r));
      setToastMessage({ type: 'success', message: '✅ Đã cập nhật phiếu hoàn tiền!' });
    }
    setRefundModal({ isOpen: false, mode: 'ADD', data: {} });
  };

  const handleConfirmRefundPaid = (refundItem: LichSuHoanTien) => {
    handleOpenConfirmPaidModal(refundItem);
  };

  const handleOpenConfirmPaidModal = (refundItem: LichSuHoanTien) => {
    setConfirmRefundModal({
      isOpen: true,
      data: refundItem,
      ghiChuAdmin: 'Chuyển khoản VietQR thành công qua Ngân hàng',
      isSubmitting: false
    });
  };

  const handleExecuteConfirmPaid = async () => {
    if (!confirmRefundModal.data) return;
    try {
      setConfirmRefundModal(prev => ({ ...prev, isSubmitting: true }));
      const res = await fetch(`${API_BASE}/thanh-toan/hoan-tien/${confirmRefundModal.data.id}/xac-nhan`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ghi_chu_admin: confirmRefundModal.ghiChuAdmin.trim() || 'Quản trị viên đã chuyển khoản hoàn tất'
        })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({
          type: 'success',
          message: `✅ Đã xác nhận hoàn tiền #${confirmRefundModal.data.id} thành công! Hệ thống đã gửi email biên lai cho khách.`
        });
        setConfirmRefundModal({ isOpen: false, data: null, ghiChuAdmin: '', isSubmitting: false });
        setAdminRefundQRModal(null);
        loadAllDataFromBackend();
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi xác nhận hoàn tiền' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối khi xác nhận hoàn tiền' });
    } finally {
      setConfirmRefundModal(prev => ({ ...prev, isSubmitting: false }));
    }
  };

  const handleOpenRevertModal = (refundItem: LichSuHoanTien) => {
    setRevertRefundModal({
      isOpen: true,
      data: refundItem,
      lyDoHoanTac: 'Quản trị viên chưa thực chuyển hoặc hoàn tác để kiểm tra lại',
      isSubmitting: false
    });
  };

  const handleExecuteRevertRefund = async () => {
    if (!revertRefundModal.data) return;
    try {
      setRevertRefundModal(prev => ({ ...prev, isSubmitting: true }));
      const res = await fetch(`${API_BASE}/thanh-toan/hoan-tien/${revertRefundModal.data.id}/hoan-tac`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ly_do_hoan_tac: revertRefundModal.lyDoHoanTac.trim() || 'Quản trị viên hoàn tác về Chờ hoàn tiền'
        })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({
          type: 'success',
          message: `🔄 Đã hoàn tác phiếu #${revertRefundModal.data.id} về trạng thái "Chờ chuyển tiền"! Bạn có thể mở VietQR để chuyển lại.`
        });
        setRevertRefundModal({ isOpen: false, data: null, lyDoHoanTac: '', isSubmitting: false });
        loadAllDataFromBackend();
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi hoàn tác phiếu hoàn tiền' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối khi hoàn tác phiếu' });
    } finally {
      setRevertRefundModal(prev => ({ ...prev, isSubmitting: false }));
    }
  };

  const handleDeleteRefund = (id: number, info?: string) => {
    openDeleteConfirm(
      'Xóa Phiếu Hoàn Tiền',
      'Bạn có chắc chắn muốn xóa bản ghi lịch sử hoàn tiền này?',
      `💸 Phiếu hoàn tiền: #${id} ${info ? `(${info})` : ''}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/thanh-toan/hoan-tien/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa phiếu hoàn tiền!' });
            loadAllDataFromBackend();
            return;
          }
        } catch (err) { }

        setRefundList((prev) => prev.filter(r => r.id !== id));
        setToastMessage({ type: 'success', message: '🗑️ Đã xóa phiếu hoàn tiền!' });
      }
    );
  };

  // 10.1. Thêm/Sửa Lịch Sử Đổi Sân & Dời Giờ (Lich_Su_Doi_San)
  const handleSaveExchangeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const d = exchangeModal.data;
    try {
      if (exchangeModal.mode === 'ADD') {
        const payload = {
          ma_don_dat: Number(d.ma_don_dat),
          ma_san_cu: Number(d.ma_san_cu),
          ma_san_moi: Number(d.ma_san_moi),
          ngay_da_cu: d.ngay_da_cu,
          gio_bat_dau_cu: d.gio_bat_dau_cu,
          gio_ket_thuc_cu: d.gio_ket_thuc_cu,
          ngay_da_moi: d.ngay_da_moi,
          gio_bat_dau_moi: d.gio_bat_dau_moi,
          gio_ket_thuc_moi: d.gio_ket_thuc_moi,
          tien_san_cu: Number(d.tien_san_cu || 0),
          tien_san_moi: Number(d.tien_san_moi || 0),
          tien_chenh_lech: Number(d.tien_chenh_lech || 0),
          hinh_thuc_xu_ly: d.hinh_thuc_xu_ly || 'NHAN_TAI_QUAY',
          so_tai_khoan_nhan: d.so_tai_khoan_nhan || null,
          ten_chu_tai_khoan: d.ten_chu_tai_khoan || null,
          ngan_hang_nhan: d.ngan_hang_nhan || null,
          ly_do_doi: d.ly_do_doi || 'Khách yêu cầu đổi sân',
          nguoi_thuc_hien: currentAdminUser?.ho_ten || 'Quản Trị Viên'
        };
        const res = await fetch(`${API_BASE}/dat-san/doi-san/admin`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(payload)
        });
        const resJson = await res.json();
        if (resJson.success) {
          setToastMessage({ type: 'success', message: '✅ Đã thêm đơn đổi sân & cập nhật lịch thành công!' });
          loadAllDataFromBackend();
          setExchangeModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: resJson.message || 'Lỗi khi tạo đơn đổi sân' });
        }
      } else {
        const payload = {
          hinh_thuc_xu_ly: d.hinh_thuc_xu_ly,
          so_tai_khoan_nhan: d.so_tai_khoan_nhan,
          ten_chu_tai_khoan: d.ten_chu_tai_khoan,
          ngan_hang_nhan: d.ngan_hang_nhan,
          ly_do_doi: d.ly_do_doi,
          ghi_chu: d.ghi_chu
        };
        const res = await fetch(`${API_BASE}/dat-san/doi-san/admin/${d.id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify(payload)
        });
        const resJson = await res.json();
        if (resJson.success) {
          setToastMessage({ type: 'success', message: '✅ Đã cập nhật đơn đổi sân thành công!' });
          loadAllDataFromBackend();
          setExchangeModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: resJson.message || 'Lỗi khi cập nhật đơn đổi sân' });
        }
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối khi lưu đơn đổi sân' });
    }
  };

  const handleDeleteExchangeOrder = (id: number, info?: string) => {
    openDeleteConfirm(
      'Xóa Đơn Đổi Sân',
      'Bạn có chắc chắn muốn xóa bản ghi lịch sử đổi sân này?',
      `🔄 Đổi sân: #${id} ${info ? `(${info})` : ''}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/dat-san/doi-san/admin/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa bản ghi đổi sân!' });
            loadAllDataFromBackend();
            return;
          } else {
            setToastMessage({ type: 'error', message: data.message || 'Lỗi khi xóa' });
          }
        } catch (err: any) {
          setToastMessage({ type: 'error', message: 'Lỗi kết nối khi xóa' });
        }
      }
    );
  };

  // 11. Thêm/Sửa Khung Giờ (Khung_Gio - Chỉ Admin hệ thống)
  const handleSaveKhungGio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (portalMode !== 'ADMIN') {
      setToastMessage({ type: 'error', message: 'Chủ sân quản lý giờ mở/đóng cửa tại mục Thông Tin Cơ Sở Sân!' });
      return;
    }
    const { id, gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai } = khungGioModal.data;

    try {
      if (khungGioModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/dat-san/khung-gio`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `⏰ Đã thêm khung giờ [${nhan_hien_thi}]!` });
          loadAllDataFromBackend();
          setKhungGioModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/dat-san/khung-gio/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `⏰ Đã cập nhật khung giờ [${nhan_hien_thi}]!` });
          loadAllDataFromBackend();
          setKhungGioModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
      }
    } catch (err) { }

    if (khungGioModal.mode === 'ADD') {
      const newId = Math.max(...khungGioList.map(k => k.id), 0) + 1;
      const newKG: KhungGio = {
        id: newId,
        gio_bat_dau: gio_bat_dau || '19:30',
        gio_ket_thuc: gio_ket_thuc || '20:00',
        nhan_hien_thi: nhan_hien_thi || '19h30',
        thu_tu: Number(thu_tu || 28),
        trang_thai: trang_thai !== false
      };
      setKhungGioList([...khungGioList, newKG]);
      setToastMessage({ type: 'success', message: `⏰ Đã thêm khung giờ [${nhan_hien_thi}]!` });
    } else {
      setKhungGioList(khungGioList.map(k => k.id === id ? {
        ...k,
        gio_bat_dau: gio_bat_dau || k.gio_bat_dau,
        gio_ket_thuc: gio_ket_thuc || k.gio_ket_thuc,
        nhan_hien_thi: nhan_hien_thi || k.nhan_hien_thi,
        thu_tu: Number(thu_tu ?? k.thu_tu),
        trang_thai: trang_thai !== false
      } : k));
      setToastMessage({ type: 'success', message: `⏰ Đã cập nhật khung giờ [${nhan_hien_thi}]!` });
    }
    setKhungGioModal({ isOpen: false, mode: 'ADD', data: {} });
  };

  const handleDeleteKhungGio = (id: number, slotName?: string) => {
    if (portalMode !== 'ADMIN') return;
    openDeleteConfirm(
      'Xóa Khung Giờ',
      'Bạn có chắc chắn muốn xóa khung giờ này khỏi hệ thống CSDL?',
      `⏰ Khung giờ: ${slotName || `ID #${id}`}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/dat-san/khung-gio/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa khung giờ!' });
            loadAllDataFromBackend();
            return;
          }
        } catch (err) { }

        setKhungGioList((prev) => prev.filter(k => k.id !== id));
        setToastMessage({ type: 'success', message: '🗑️ Đã xóa khung giờ!' });
      }
    );
  };

  // Nạp lại danh sách 27 khung giờ mặc định
  const handleResetKhungGio = () => {
    if (portalMode !== 'ADMIN') return;
    openDeleteConfirm(
      'Khôi Phục Khung Giờ Mặc Định',
      'Hệ thống sẽ nạp lại toàn bộ 27 mốc thời gian chuẩn từ 6h00 đến 19h30.',
      '🔄 27 Khung giờ từ 06:00 đến 19:30',
      async () => {
        try {
          const res = await fetch(`${API_BASE}/dat-san/khung-gio/reset`, {
            method: 'POST',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🔄 Đã khôi phục 27 khung giờ mặc định!' });
            loadAllDataFromBackend();
            return;
          }
        } catch (err) {
          setToastMessage({ type: 'error', message: 'Không thể kết nối máy chủ để đặt lại khung giờ!' });
        }
      }
    );
  };

  // 11. Bán Thêm Dịch Vụ POS (Chi_Tiet_Dich_Vu)
  const handleConfirmAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!miniPosModal.booking) return;

    const orderId = miniPosModal.booking.id;
    const dv = serviceList.find((s) => s.id === Number(miniPosModal.maDichVuChon));
    if (!dv) return;

    try {
      const res = await fetch(`${API_BASE}/dich-vu/them-vao-don`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_don_dat: orderId,
          dich_vu_list: [{ ma_dich_vu: dv.id, so_luong: miniPosModal.soLuong }]
        })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({ type: 'success', message: `🥤 Đã thêm ${miniPosModal.soLuong} [${dv.ten_dich_vu}] vào đơn #${orderId}!` });
        loadAllDataFromBackend();
        setMiniPosModal({ isOpen: false, booking: null, maDichVuChon: 1, soLuong: 1 });
        return;
      }
    } catch (err) { }

    const itemThanhTien = miniPosModal.soLuong * dv.don_gia;
    const newDetail: ChiTietDichVu = {
      id: Math.max(...serviceDetailList.map((d) => d.id), 0) + 1,
      ma_don_dat: orderId,
      ten_khach_hang: miniPosModal.booking.ten_khach_hang,
      ten_san: miniPosModal.booking.ten_san,
      ma_dich_vu: dv.id,
      ten_dich_vu: dv.ten_dich_vu,
      don_vi_tinh: dv.don_vi_tinh,
      so_luong: miniPosModal.soLuong,
      gia_luc_ban: dv.don_gia,
      thanh_tien: itemThanhTien,
      ngay_tao: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    setServiceDetailList([newDetail, ...serviceDetailList]);
    setBookingList(
      bookingList.map((b) => {
        if (b.id === orderId) {
          const curServices = [...(b.dich_vu_da_dung || [])];
          const existIdx = curServices.findIndex((s) => s.ma_dich_vu === dv.id);
          if (existIdx >= 0) {
            curServices[existIdx].so_luong += miniPosModal.soLuong;
          } else {
            curServices.push({ ma_dich_vu: dv.id, ten_dich_vu: dv.ten_dich_vu, so_luong: miniPosModal.soLuong, gia_luc_ban: dv.don_gia });
          }
          return { ...b, tong_tien: b.tong_tien + itemThanhTien, dich_vu_da_dung: curServices };
        }
        return b;
      })
    );
    setServiceList(serviceList.map((s) => (s.id === dv.id ? { ...s, ton_kho: Math.max(0, s.ton_kho - miniPosModal.soLuong) } : s)));
    setToastMessage({ type: 'success', message: `🥤 Đã thêm ${miniPosModal.soLuong} [${dv.ten_dich_vu}] vào đơn #${orderId}!` });
    setMiniPosModal({ isOpen: false, booking: null, maDichVuChon: 1, soLuong: 1 });
  };

  const handleDeleteServiceDetail = (id: number, info?: string) => {
    openDeleteConfirm(
      'Xóa Chi Tiết Dịch Vụ',
      'Bạn có chắc chắn muốn xóa chi tiết dịch vụ này khỏi hóa đơn?',
      `🥤 Chi tiết dịch vụ #${id} ${info ? `(${info})` : ''}`,
      () => {
        setServiceDetailList((prev) => prev.filter(d => d.id !== id));
        setToastMessage({ type: 'success', message: '🗑️ Đã xóa chi tiết dịch vụ!' });
      }
    );
  };

  // 12. Trả Sân & Xuất Hóa Đơn (Thanh_Toan)
  const handleConfirmCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutModal.booking) return;

    const b = checkoutModal.booking;
    const conLai = Math.max(0, (b.tong_tien || 0) - (b.tien_coc_da_tra || 0) - (checkoutModal.discount || 0));

    try {
      const res = await fetch(`${API_BASE}/thanh-toan`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_don_dat: b.id,
          phuong_thuc: checkoutModal.paymentMethod,
          loai_thanh_toan: 'TRA_HET',
          so_tien: conLai > 0 ? conLai : 1000,
          ma_giao_dich: `GD_PAY_${Date.now()}`
        })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({ type: 'success', message: `🧾 Trả sân & xuất hóa đơn hoàn tất cho đơn #${b.id}!` });
        loadAllDataFromBackend();
        setCheckoutModal({ isOpen: false, booking: null, paymentMethod: 'TIEN_MAT', discount: 0 });
        return;
      }
    } catch (err) { }

    const newPay: ThanhToan = {
      id: Math.max(...paymentList.map((p) => p.id), 0) + 1,
      ma_don_dat: b.id,
      ten_khach_hang: b.ten_khach_hang,
      so_dien_thoai: b.so_dien_thoai,
      ten_san: b.ten_san,
      ngay_da: b.ngay_da,
      so_tien: conLai,
      phuong_thuc: checkoutModal.paymentMethod,
      loai_thanh_toan: 'TRA_HET',
      ma_giao_dich: `PAY_${Date.now()}`,
      ngay_thanh_toan: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    setPaymentList([newPay, ...paymentList]);
    setBookingList(bookingList.map((item) => (item.id === b.id ? { ...item, trang_thai: 'HOAN_THANH' } : item)));
    setToastMessage({ type: 'success', message: `🧾 Trả sân & xuất hóa đơn thành công cho đơn #${b.id}!` });
    setCheckoutModal({ isOpen: false, booking: null, paymentMethod: 'TIEN_MAT', discount: 0 });
  };

  // =====================================================================
  // CÁC HÀM XỬ LÝ LỊCH CỐ ĐỊNH (FIXED / RECURRING BOOKING HANDLERS)
  // =====================================================================

  const handleOpenAddFixedScheduleModal = () => {
    const today = new Date();
    const nextMonth = new Date(today);
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    const pad = (n: number) => String(n).padStart(2, '0');
    const tuNgay = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
    const denNgay = `${nextMonth.getFullYear()}-${pad(nextMonth.getMonth() + 1)}-${pad(nextMonth.getDate())}`;

    const defaultCourtId = courtList[0]?.id || '';
    const defaultCourt = courtList[0];
    const defaultPrice = defaultCourt ? Number(defaultCourt.don_gia_phut || 5000) * 90 : 350000;
    const defaultCustomer = userList.find((u) => u.vai_tro === 'KHACH_HANG') || userList[0];

    setFixedScheduleModal({
      isOpen: true,
      data: {
        ma_nguoi_dung: defaultCustomer ? defaultCustomer.id : '',
        ma_san: defaultCourtId,
        ten_doi_bong: defaultCustomer ? defaultCustomer.ho_ten : '',
        so_dien_thoai: defaultCustomer ? defaultCustomer.so_dien_thoai || '' : '',
        cac_thu_trong_tuan: ['2', '4', '6'],
        gio_bat_dau: '18:30',
        gio_ket_thuc: '20:00',
        tu_ngay: tuNgay,
        den_ngay: denNgay,
        don_gia_moi_buoi: defaultPrice,
        tien_coc: 1000000,
        bo_qua_ngay_trung: false,
        ghi_chu: ''
      },
      checkResult: {
        checked: false,
        loading: false
      }
    });
  };

  const handleToggleWeekdayInModal = (day: string) => {
    setFixedScheduleModal((prev) => {
      const current = prev.data.cac_thu_trong_tuan || [];
      const exists = current.includes(day);
      const nextDays = exists ? current.filter((d) => d !== day) : [...current, day].sort();
      return {
        ...prev,
        data: { ...prev.data, cac_thu_trong_tuan: nextDays },
        checkResult: { checked: false, loading: false }
      };
    });
  };

  const handleCheckFixedSchedule = async () => {
    const { ma_san, cac_thu_trong_tuan, gio_bat_dau, gio_ket_thuc, tu_ngay, den_ngay, don_gia_moi_buoi } = fixedScheduleModal.data;
    if (!ma_san || cac_thu_trong_tuan.length === 0 || !gio_bat_dau || !gio_ket_thuc || !tu_ngay || !den_ngay) {
      setToastMessage({ type: 'error', message: '⚠️ Vui lòng điền đủ: Sân, thứ trong tuần, giờ đá và khoảng ngày!' });
      return;
    }

    setFixedScheduleModal((prev) => ({
      ...prev,
      checkResult: { ...prev.checkResult, loading: true, error: undefined }
    }));

    try {
      const res = await fetch(`${API_BASE}/dat-san/lich-co-dinh/kiem-tra`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_san: Number(ma_san),
          cac_thu_trong_tuan: cac_thu_trong_tuan.join(','),
          gio_bat_dau,
          gio_ket_thuc,
          tu_ngay,
          den_ngay,
          don_gia_moi_buoi: Number(don_gia_moi_buoi || 0)
        })
      });
      const data = await res.json();
      if (data.success && data.data) {
        const { tong_quan, chi_tiet_ngay } = data.data;
        setFixedScheduleModal((prev) => ({
          ...prev,
          checkResult: {
            checked: true,
            loading: false,
            tong_so_buoi_du_kien: tong_quan.tong_so_buoi_du_kien,
            so_buoi_hop_le: tong_quan.so_buoi_hop_le,
            so_buoi_bi_trung: tong_quan.so_buoi_bi_trung,
            tong_tien_du_kien: tong_quan.tong_tien_du_kien,
            hop_le_hoan_toan: Boolean(tong_quan.hop_le_hoan_toan),
            chi_tiet_ngay
          }
        }));
      } else {
        setFixedScheduleModal((prev) => ({
          ...prev,
          checkResult: { checked: false, loading: false, error: data.message || 'Lỗi khi kiểm tra lịch' }
        }));
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi kiểm tra lịch' });
      }
    } catch (err: any) {
      setFixedScheduleModal((prev) => ({
        ...prev,
        checkResult: { checked: false, loading: false, error: err.message || 'Lỗi kết nối máy chủ' }
      }));
      setToastMessage({ type: 'error', message: 'Lỗi kết nối máy chủ khi kiểm tra lịch' });
    }
  };

  const handleSaveFixedSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const {
      ma_nguoi_dung,
      ma_san,
      ten_doi_bong,
      so_dien_thoai,
      cac_thu_trong_tuan,
      gio_bat_dau,
      gio_ket_thuc,
      tu_ngay,
      den_ngay,
      don_gia_moi_buoi,
      tien_coc,
      bo_qua_ngay_trung,
      ghi_chu
    } = fixedScheduleModal.data;

    const isCreatingNewCustomer = String(ma_nguoi_dung) === 'NEW';
    const customerListSource = portalMode === 'CHU_SAN' ? chuSanCustomers : userList;
    const matchedCustomer = customerListSource.find((u: any) => Number(u.id) === Number(ma_nguoi_dung))
      || (currentAdminUser && Number(currentAdminUser.id) === Number(ma_nguoi_dung) ? currentAdminUser : null);
    const customerName = (ten_doi_bong || '').trim() || matchedCustomer?.ho_ten || 'Khách cố định';

    if (!ma_san || !ma_nguoi_dung || (isCreatingNewCustomer && !(ten_doi_bong || '').trim()) || !so_dien_thoai.trim() || cac_thu_trong_tuan.length === 0 || !tu_ngay || !den_ngay) {
      setToastMessage({
        type: 'error',
        message: isCreatingNewCustomer
          ? '⚠️ Vui lòng nhập Tên khách hàng / Đội bóng và Số điện thoại!'
          : '⚠️ Vui lòng chọn khách hàng và điền đầy đủ các thông tin bắt buộc!'
      });
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/dat-san/lich-co-dinh`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_nguoi_dung: isCreatingNewCustomer ? null : Number(ma_nguoi_dung),
          tao_khach_moi: isCreatingNewCustomer,
          ma_san: Number(ma_san),
          ten_doi_bong: customerName,
          so_dien_thoai: so_dien_thoai.trim(),
          cac_thu_trong_tuan: cac_thu_trong_tuan.join(','),
          gio_bat_dau,
          gio_ket_thuc,
          tu_ngay,
          den_ngay,
          don_gia_moi_buoi: Number(don_gia_moi_buoi || 0),
          tien_coc: Number(tien_coc || 0),
          bo_qua_ngay_trung: Boolean(bo_qua_ngay_trung),
          ghi_chu: ghi_chu ? ghi_chu.trim() : undefined
        })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({ type: 'success', message: data.message || '✅ Đã tạo hợp đồng lịch cố định thành công!' });
        setFixedScheduleModal({ isOpen: false, data: {} as any, checkResult: { checked: false, loading: false } });
        loadAllDataFromBackend();
      } else {
        setToastMessage({ type: 'error', message: `❌ ${data.message || 'Không thể tạo hợp đồng lịch cố định'}` });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: `❌ Lỗi kết nối: ${err.message}` });
    }
  };

  const handleToggleStatusFixedSchedule = async (id: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'DANG_HOAT_DONG' ? 'TAM_DUNG' : 'DANG_HOAT_DONG';
    const statusLabel = nextStatus === 'DANG_HOAT_DONG' ? 'Kích hoạt' : 'Tạm dừng';

    try {
      const res = await fetch(`${API_BASE}/dat-san/lich-co-dinh/${id}/trang-thai`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ trang_thai: nextStatus })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({ type: 'success', message: `✅ Đã chuyển trạng thái hợp đồng sang: ${statusLabel}!` });
        loadAllDataFromBackend();
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi cập nhật trạng thái' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ' });
    }
  };

  const handleCancelFixedSchedule = (id: number, teamName?: string) => {
    openDeleteConfirm(
      'Hủy Hợp Đồng Lịch Cố Định',
      `Bạn có chắc chắn muốn hủy hợp đồng của "${teamName || `HĐ #${id}`}"?`,
      'Hệ thống sẽ chuyển trạng thái hợp đồng sang [ĐÃ HỦY] và tự động giải phóng toàn bộ các ca thi đấu chưa diễn ra trong tương lai của đội bóng này.',
      async () => {
        try {
          const res = await fetch(`${API_BASE}/dat-san/lich-co-dinh/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
            body: JSON.stringify({ ly_do: 'Hủy hợp đồng theo yêu cầu ban quản lý' })
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã hủy hợp đồng lịch cố định và giải phóng các ca đá tương lai!' });
            loadAllDataFromBackend();
          } else {
            setToastMessage({ type: 'error', message: data.message || 'Lỗi khi hủy hợp đồng' });
          }
        } catch (err: any) {
          setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ' });
        }
      }
    );
  };

  const handleViewScheduleSessions = async (schedule: any) => {
    setViewScheduleSessionsModal({
      isOpen: true,
      schedule,
      sessions: [],
      loading: true
    });

    try {
      const res = await fetch(`${API_BASE}/dat-san/lich-co-dinh/${schedule.id}`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success && data.data) {
        setViewScheduleSessionsModal({
          isOpen: true,
          schedule: data.data.hop_dong || schedule,
          sessions: data.data.danh_sach_buoi || [],
          loading: false
        });
      } else {
        setViewScheduleSessionsModal((prev) => ({ ...prev, loading: false }));
      }
    } catch (err) {
      setViewScheduleSessionsModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleOpenEditFixedSchedule = (lcd: any) => {
    let matchedUserId = lcd.ma_nguoi_dung || '';
    if (!matchedUserId && userList.length > 0) {
      const found = userList.find(
        (u) =>
          (lcd.so_dien_thoai && u.so_dien_thoai === lcd.so_dien_thoai) ||
          (lcd.ten_doi_bong && u.ho_ten?.toLowerCase() === lcd.ten_doi_bong?.toLowerCase())
      );
      if (found) matchedUserId = found.id;
    }

    setEditFixedScheduleModal({
      isOpen: true,
      submitting: false,
      data: {
        id: lcd.id,
        ma_nguoi_dung: matchedUserId,
        ten_doi_bong: lcd.ten_doi_bong || '',
        so_dien_thoai: lcd.so_dien_thoai || '',
        don_gia_moi_buoi: Number(lcd.don_gia_moi_buoi || 0),
        tien_coc: Number(lcd.tien_coc || 0),
        trang_thai: lcd.trang_thai || 'DANG_HIEU_LUC',
        ghi_chu: lcd.ghi_chu || '',
        ten_san: lcd.ten_san || `Sân #${lcd.ma_san}`,
        gio_bat_dau: lcd.gio_bat_dau,
        gio_ket_thuc: lcd.gio_ket_thuc,
        cac_thu_trong_tuan: lcd.cac_thu_trong_tuan,
        tu_ngay: lcd.tu_ngay,
        den_ngay: lcd.den_ngay,
        tong_so_buoi: lcd.tong_so_buoi
      }
    });
  };

  const handleSaveEditFixedSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ma_nguoi_dung, ten_doi_bong, so_dien_thoai, don_gia_moi_buoi, tien_coc, trang_thai, ghi_chu } = editFixedScheduleModal.data;
    if (!ten_doi_bong.trim() || !so_dien_thoai.trim()) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập tên đội bóng và số điện thoại!' });
      return;
    }
    setEditFixedScheduleModal((prev) => ({ ...prev, submitting: true }));
    try {
      const res = await fetch(`${API_BASE}/dat-san/lich-co-dinh/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_nguoi_dung: ma_nguoi_dung ? Number(ma_nguoi_dung) : undefined,
          ten_doi_bong: ten_doi_bong.trim(),
          so_dien_thoai: so_dien_thoai.trim(),
          don_gia_moi_buoi: Number(don_gia_moi_buoi),
          tien_coc: Number(tien_coc),
          trang_thai,
          ghi_chu
        })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({ type: 'success', message: '✅ Cập nhật hợp đồng lịch cố định thành công!' });
        setEditFixedScheduleModal((prev) => ({ ...prev, isOpen: false, submitting: false }));
        loadAllDataFromBackend();
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi cập nhật hợp đồng' });
        setEditFixedScheduleModal((prev) => ({ ...prev, submitting: false }));
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ' });
      setEditFixedScheduleModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  const handleDeleteFixedSchedulePermanent = (id: number, teamName?: string) => {
    openDeleteConfirm(
      'Xóa Vĩnh Viễn Hợp Đồng Lịch Cố Định',
      `Bạn có chắc chắn muốn XÓA VĨNH VIỄN hợp đồng của "${teamName || `HĐ #${id}`}"?`,
      'CẢNH BÁO: Thao tác này sẽ xóa hoàn toàn hợp đồng cùng toàn bộ các buổi thi đấu liên quan khỏi hệ thống và không thể khôi phục!',
      async () => {
        try {
          const res = await fetch(`${API_BASE}/dat-san/lich-co-dinh/${id}/vinh-vien`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa vĩnh viễn hợp đồng lịch cố định thành công!' });
            loadAllDataFromBackend();
          } else {
            setToastMessage({ type: 'error', message: data.message || 'Lỗi khi xóa hợp đồng' });
          }
        } catch (err: any) {
          setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ' });
        }
      }
    );
  };

  // Handlers Quản Trị Sàn & Chủ Sân
  const handleApproveClaimOwner = async (
    id: number,
    trang_thai: 'DA_DUYET' | 'TU_CHOI',
    ma_goi_dich_vu?: number,
    so_thang: number = 1,
    credentials?: { ten_dang_nhap: string; mat_khau: string }
  ): Promise<boolean> => {
    try {
      const isTrial30 = so_thang === -30;
      const res = await fetch(`${API_BASE}/co-so/yeu-cau-chu-san/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          trang_thai,
          ...(trang_thai === 'DA_DUYET' && ma_goi_dich_vu
            ? isTrial30
              ? { ma_goi_dich_vu, so_thang: 0, so_ngay_dung_thu: 30 }
              : { ma_goi_dich_vu, so_thang }
            : {}),
          ...(trang_thai === 'DA_DUYET' && credentials ? credentials : {})
        })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({
          type: 'success',
          message: data.message || (trang_thai === 'DA_DUYET'
            ? '✅ Đã tạo tài khoản chủ sân và kích hoạt gói dịch vụ!'
            : 'Đã từ chối yêu cầu nhận quyền chủ sân.')
        });
        loadAllDataFromBackend(false);
        return true;
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi xử lý yêu cầu' });
        if (data.accountCreated) {
          loadAllDataFromBackend(false);
        }
        return false;
      }
    } catch (e: any) {
      setToastMessage({ type: 'error', message: e.message });
      return false;
    }
  };

  const handleApproveNewFacility = async (id: number, trang_thai: 'DA_DUYET' | 'TU_CHOI') => {
    try {
      const res = await fetch(`${API_BASE}/co-so/yeu-cau-chu-san/${id}/phe-duyet-co-so`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ trang_thai })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({ type: 'success', message: data.message || 'Đã xử lý yêu cầu cơ sở mới.' });
        loadAllDataFromBackend(false);
      } else {
        setToastMessage({
          type: 'error',
          message: [data.message || 'Không thể xử lý yêu cầu cơ sở mới.', data.purchaseUrl].filter(Boolean).join(' ')
        });
        if (data.facilityApproved) loadAllDataFromBackend(false);
      }
    } catch (error: any) {
      setToastMessage({ type: 'error', message: error.message || 'Lỗi kết nối máy chủ.' });
    }
  };

  const submitOwnerApproval = async () => {
    if (!ownerApprovalModal) return;
    setOwnerApprovalModal((current: any) => ({ ...current, isSaving: true }));
    const success = await handleApproveClaimOwner(
      ownerApprovalModal.claim.id,
      'DA_DUYET',
      ownerApprovalModal.ma_goi_dich_vu,
      ownerApprovalModal.so_thang,
      {
        ten_dang_nhap: ownerApprovalModal.ten_dang_nhap,
        mat_khau: ownerApprovalModal.mat_khau
      }
    );
    if (success) {
      setOwnerApprovalModal(null);
    } else {
      setOwnerApprovalModal((current: any) => current ? { ...current, isSaving: false } : null);
    }
  };

  const saveOwnerClaim = async () => {
    if (!claimEditModal) return;
    setClaimEditModal((current: any) => ({ ...current, isSaving: true }));
    try {
      const res = await fetch(`${API_BASE}/co-so/yeu-cau-chu-san/${claimEditModal.id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ten_co_so: claimEditModal.ten_co_so,
          dia_chi: claimEditModal.dia_chi,
          ho_ten: claimEditModal.ho_ten,
          so_dien_thoai: claimEditModal.so_dien_thoai,
          email: claimEditModal.email,
          ghi_chu_xac_minh: claimEditModal.ghi_chu_xac_minh,
          ma_goi_dich_vu: Number(claimEditModal.ma_goi_dich_vu),
          la_dung_thu: claimEditModal.la_dung_thu ? 1 : 0
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Không thể cập nhật yêu cầu.');
      }
      setClaimEditModal(null);
      setToastMessage({ type: 'success', message: data.data?.message || 'Đã cập nhật yêu cầu và đưa về trạng thái chờ duyệt.' });
      loadAllDataFromBackend(false);
    } catch (error: any) {
      setClaimEditModal((current: any) => current ? { ...current, isSaving: false } : null);
      setToastMessage({ type: 'error', message: error.message || 'Không thể cập nhật yêu cầu.' });
    }
  };

  const deleteOwnerClaim = (claim: any) => {
    openDeleteConfirm(
      'Xóa yêu cầu Chủ sân?',
      `Yêu cầu của cơ sở "${claim.ten_co_so}" sẽ bị xóa. Thông tin cơ sở và dữ liệu liên quan không bị xóa.`,
      `Yêu cầu nhận sân: ${claim.ten_co_so}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/co-so/yeu-cau-chu-san/${claim.id}`, {
          method: 'DELETE',
          headers: getAuthHeaders()
          });
          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.message || 'Không thể xóa yêu cầu.');
          }
          setAdminYeuCauChuSan((current) => current.filter((item) => Number(item.id) !== Number(claim.id)));
          setToastMessage({ type: 'success', message: data.message || data.data?.message || 'Đã xóa yêu cầu Chủ sân.' });
          loadAllDataFromBackend(false);
        } catch (error: any) {
          setToastMessage({ type: 'error', message: error.message || 'Không thể xóa yêu cầu.' });
        }
      }
    );
  };

  const deleteOwnerAccount = (owner: any) => {
    openDeleteConfirm(
      'Xóa tài khoản Chủ sân?',
      `Tài khoản "${owner.ten_chu_san}" sẽ bị vô hiệu hóa và biến mất khỏi danh sách. Lịch sử giao dịch và tài khoản khách hàng vẫn được giữ.`,
      `Tài khoản Chủ sân: ${owner.ten_chu_san}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/co-so/admin/chu-san/${owner.ma_chu_san}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.message || 'Không thể vô hiệu hóa tài khoản Chủ sân.');
          }
          setAdminChuSanList((current) => current.filter((item) => Number(item.ma_chu_san) !== Number(owner.ma_chu_san)));
          setToastMessage({ type: 'success', message: data.message || data.data?.message || 'Đã xóa tài khoản Chủ sân.' });
          loadAllDataFromBackend(false);
        } catch (error: any) {
          setToastMessage({ type: 'error', message: error.message || 'Không thể vô hiệu hóa tài khoản Chủ sân.' });
        }
      }
    );
  };

  const deactivateFacility = (facility: any) => {
    openDeleteConfirm(
      'Vô hiệu hóa cơ sở?',
      `Cơ sở "${facility.ten_co_so}" sẽ được chuyển sang trạng thái tạm ngừng và ẩn khỏi danh sách đang hoạt động. Lịch sử đặt sân, đánh giá và gói dịch vụ sẽ được giữ lại; thao tác này không xóa dữ liệu vĩnh viễn.`,
      `Cơ sở: ${facility.ten_co_so} (ID #${facility.ma_co_so})`,
      async () => {
        try {
          const response = await fetch(`${API_BASE}/co-so/admin/co-so/${facility.ma_co_so}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await response.json();
          if (!response.ok || !data.success) {
            throw new Error(data.message || 'Không thể vô hiệu hóa cơ sở.');
          }
          const facilityId = Number(facility.ma_co_so ?? facility.id);
          setAdminFacilityLocations((current) => current.map((item) =>
            Number(item.id) === facilityId ? { ...item, trang_thai: 0 } : item
          ));
          setToastMessage({
            type: 'success',
            message: data.data?.message || data.message || 'Đã vô hiệu hóa cơ sở.'
          });
          loadAllDataFromBackend(false);
        } catch (error: any) {
          setToastMessage({ type: 'error', message: error.message || 'Không thể vô hiệu hóa cơ sở.' });
        }
      },
      {
        itemDescriptionLabel: 'Cơ sở tạm ngừng:',
        warningMessage: 'Dữ liệu vẫn được giữ lại; cơ sở chỉ bị ẩn khỏi danh sách đang hoạt động.',
        confirmButtonLabel: 'Xác nhận tạm ngừng',
        actionType: 'DEACTIVATE'
      }
    );
  };

  const permanentlyDeleteFacility = (facility: { ma_co_so: number; ten_co_so: string }) => {
    openDeleteConfirm(
      'Xóa vĩnh viễn cơ sở?',
      `Hệ thống sẽ xóa hoàn toàn cơ sở "${facility.ten_co_so}" cùng sân, đơn đặt, đánh giá, giao dịch, lịch sử gói và yêu cầu liên quan. Tài khoản Chủ sân chỉ bị xóa nếu không còn liên kết với cơ sở khác; tài khoản Admin được giữ lại.`,
      `Cơ sở: ${facility.ten_co_so} (ID #${facility.ma_co_so})`,
      async () => {
        try {
          const response = await fetch(`${API_BASE}/co-so/admin/co-so/${facility.ma_co_so}/vinh-vien`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await response.json();
          if (!response.ok || !data.success) {
            throw new Error(data.message || 'Không thể xóa vĩnh viễn cơ sở.');
          }
          const facilityId = Number(facility.ma_co_so);
          setAdminFacilityLocations((current) =>
            current.filter((item) => Number(item.id) !== facilityId)
          );
          setAdminCoSoPackages((current) =>
            current.filter((item) => Number(item.ma_co_so) !== facilityId)
          );
          setToastMessage({
            type: 'success',
            message: data.data?.message || data.message || 'Đã xóa vĩnh viễn cơ sở.'
          });
          loadAllDataFromBackend(false);
        } catch (error: unknown) {
          setToastMessage({
            type: 'error',
            message: error instanceof Error ? error.message : 'Không thể xóa vĩnh viễn cơ sở.'
          });
        }
      },
      {
        itemDescriptionLabel: 'Cơ sở sẽ bị xóa:',
        warningMessage: 'Toàn bộ cơ sở và dữ liệu liên quan sẽ bị xóa vĩnh viễn, không thể khôi phục. Tài khoản Chủ sân chỉ bị xóa nếu không liên kết với cơ sở khác.',
        confirmButtonLabel: 'Xóa vĩnh viễn cơ sở',
        actionType: 'DELETE'
      }
    );
  };

  const clearPartnerActionsCloseTimer = () => {
    if (partnerActionsCloseTimer.current) {
      clearTimeout(partnerActionsCloseTimer.current);
      partnerActionsCloseTimer.current = null;
    }
  };

  const openPartnerActionsMenu = (facility: any, trigger: HTMLButtonElement) => {
    clearPartnerActionsCloseTimer();
    const rect = trigger.getBoundingClientRect();
    const menuWidth = 192;
    const hasActiveOwner = Boolean(facility.ma_chu_san) && Number(facility.tai_khoan_bi_vo_hieu_hoa) !== 1;
    const menuHeight = hasActiveOwner ? 174 : 142;
    const opensAbove = rect.bottom + menuHeight + 8 > window.innerHeight;
    const top = opensAbove
      ? Math.max(8, rect.top - menuHeight - 8)
      : Math.min(rect.top, window.innerHeight - menuHeight - 8);
    const left = Math.max(8, Math.min(rect.left - menuWidth - 8, window.innerWidth - menuWidth - 8));
    setPartnerActionsMenu({ ma_co_so: Number(facility.ma_co_so), top, left });
  };

  const closePartnerActionsMenuSoon = () => {
    clearPartnerActionsCloseTimer();
    partnerActionsCloseTimer.current = setTimeout(() => {
      setPartnerActionsMenu(null);
      partnerActionsCloseTimer.current = null;
    }, 250);
  };

  const closePartnerActionsMenu = () => {
    clearPartnerActionsCloseTimer();
    setPartnerActionsMenu(null);
  };

  const saveOwnerAccount = async () => {
    if (!ownerEditModal) return;
    if (ownerEditModal.isPartnerFlow && !ownerEditModal.isNewFacility && !Number(ownerEditModal.ma_co_so)) {
      setToastMessage({ type: 'error', message: 'Vui lòng chọn một cơ sở từ danh sách gợi ý.' });
      return;
    }
    if (ownerEditModal.isPartnerFlow && !Number(ownerEditModal.ma_goi_dich_vu)) {
      setToastMessage({ type: 'error', message: 'Vui lòng chọn gói phần mềm cho đối tác.' });
      return;
    }
    const rawEmail = String(ownerEditModal.email || '').trim();
    const normalizedEmail = rawEmail && !rawEmail.includes('@') ? `${rawEmail}@gmail.com` : rawEmail;
    if (ownerEditModal.isNew && (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail))) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập Gmail / Email hợp lệ.' });
      return;
    }
    setOwnerEditModal((current: any) => ({ ...current, isSaving: true }));
    try {
      const isNewOwner = Boolean(ownerEditModal.isNew);
      const isNewFacility = Boolean(ownerEditModal.isNewFacility);
      const endpoint = isNewFacility
        ? `${API_BASE}/co-so/admin/doi-tac`
        : isNewOwner
          ? `${API_BASE}/co-so/admin/co-so/${ownerEditModal.ma_co_so}/chu-san`
          : `${API_BASE}/co-so/admin/chu-san/${ownerEditModal.ma_chu_san}`;
      const res = await fetch(endpoint, {
        method: isNewOwner ? 'POST' : 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ...(isNewFacility ? {
            ten_co_so: ownerEditModal.ten_co_so_moi,
            dia_chi_co_so: ownerEditModal.dia_chi_co_so,
            tinh_thanh: ownerEditModal.tinh_thanh
          } : {}),
          ...(ownerEditModal.isPartnerFlow ? {
            ma_goi_dich_vu: ownerEditModal.ma_goi_dich_vu || null,
            so_thang: Number(ownerEditModal.so_thang || 1)
          } : {}),
          ho_ten: ownerEditModal.ten_chu_san,
          ten_dang_nhap: ownerEditModal.ten_dang_nhap,
          email: normalizedEmail,
          so_dien_thoai: ownerEditModal.so_dien_thoai,
          dia_chi: ownerEditModal.dia_chi,
          mat_khau: ownerEditModal.mat_khau
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data.accountCreated) {
          setOwnerEditModal(null);
          setToastMessage({ type: 'error', message: data.message || 'Tài khoản đã được tạo nhưng gửi email thất bại.' });
          loadAllDataFromBackend(false);
          return;
        }
        throw new Error(data.message || 'Không thể lưu thông tin đối tác.');
      }
      setOwnerEditModal(null);
      setToastMessage({ type: 'success', message: data.message || 'Đã lưu thông tin đối tác.' });
      loadAllDataFromBackend(false);
    } catch (error: any) {
      setOwnerEditModal((current: any) => current ? { ...current, isSaving: false } : null);
      setToastMessage({ type: 'error', message: error.message || 'Không thể cập nhật tài khoản chủ sân.' });
    }
  };

  const handleUpdateConciergeRequest = async (id: number, trang_thai: string) => {
    try {
      const res = await fetch(`${API_BASE}/co-so/yeu-cau-dat-ho/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ trang_thai })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({ type: 'success', message: '✅ Đã cập nhật trạng thái đặt hộ!' });
        loadAllDataFromBackend(false);
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi cập nhật' });
      }
    } catch (e: any) {
      setToastMessage({ type: 'error', message: e.message });
    }
  };

  const handleCreateBookingFromConciergeRequest = (request: ConciergeRequest) => {
    const requestCourts = courtList.filter((court) => Number(court.ma_co_so) === Number(request.ma_co_so));
    if (requestCourts.length === 0) {
      setToastMessage({ type: 'error', message: `Cơ sở ${request.ten_co_so} chưa có sân để tạo đơn đặt.` });
      return;
    }

    const court = requestCourts[0];
    const startTime = String(request.gio_bat_dau || '17:00').substring(0, 5);
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const duration = Math.max(1, Number(request.thoi_luong_phut) || 90);
    const endTotalMinutes = startHour * 60 + startMinute + duration;
    const endTime = `${String(Math.floor(endTotalMinutes / 60) % 24).padStart(2, '0')}:${String(endTotalMinutes % 60).padStart(2, '0')}`;
    const bookingDate = String(request.ngay_da || new Date().toISOString()).substring(0, 10);
    const price = calculateBookingPitchPrice(court.id, startTime, endTime);
    const matchingUser = userList.find((user) =>
      String(user.so_dien_thoai || '').replace(/\D/g, '') === String(request.sdt_khach || '').replace(/\D/g, '')
    );

    setBookingModal({
      isOpen: true,
      mode: 'ADD',
      data: {
        ma_san: Number(court.id),
        danh_sach_ma_san: [Number(court.id)],
        che_do_gio: 'CHUNG',
        chi_tiet_san: [{
          ma_san: Number(court.id),
          ngay_da: bookingDate,
          gio_bat_dau: startTime,
          gio_ket_thuc: endTime,
          tien_san: price
        }],
        ma_nguoi_dung: matchingUser?.id || userList[0]?.id || 1,
        ten_khach_hang: request.ten_khach_hang || '',
        so_dien_thoai: request.sdt_khach || '',
        yeu_cau_dat_ho_ghi_chu: request.ghi_chu || '',
        ngay_da: bookingDate,
        gio_bat_dau: startTime,
        gio_ket_thuc: endTime,
        tien_san: price,
        tong_tien: price,
        trang_thai: 'CHO_THANH_TOAN',
        phuong_thuc: 'TIEN_MAT',
        trang_thai_gd: 'DANG_CHO',
        thu_ho_web: false,
        ghi_chu: `Tạo từ yêu cầu đặt hộ #${request.id}${request.ghi_chu ? `: ${request.ghi_chu}` : ''}`,
        dich_vu_list: [],
        ma_voucher: '',
        tien_giam_gia: 0,
        yeu_cau_dat_ho_id: Number(request.id),
        ma_co_so_dat_ho: Number(request.ma_co_so)
      }
    });
  };

  const handleSaveAdminFacilityCoordinates = async (event: React.FormEvent) => {
    event.preventDefault();
    const facility = facilityCoordinateModal.facility;
    const latitude = Number(facilityCoordinateModal.vi_do);
    const longitude = Number(facilityCoordinateModal.kinh_do);
    if (!facility?.id || !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập tọa độ vĩ độ/kinh độ hợp lệ.' });
      return;
    }

    setFacilityCoordinateModal((current) => ({ ...current, isSaving: true }));
    try {
      const response = await fetch(`${API_BASE}/co-so/${facility.id}/toa-do`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ vi_do: latitude, kinh_do: longitude })
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể cập nhật tọa độ cơ sở.');
      }

      setAdminFacilityLocations((current) => current.map((item) =>
        Number(item.id) === Number(facility.id)
          ? { ...item, vi_do: latitude, kinh_do: longitude }
          : item
      ));
      setFacilityCoordinateModal({ isOpen: false, facility: null, vi_do: '', kinh_do: '', isSaving: false });
      setToastMessage({ type: 'success', message: 'Đã lưu vị trí ghim của cơ sở.' });
    } catch (error: unknown) {
      setFacilityCoordinateModal((current) => ({ ...current, isSaving: false }));
      setToastMessage({
        type: 'error',
        message: error instanceof Error ? error.message : 'Không thể cập nhật tọa độ cơ sở.'
      });
    }
  };

  const openAdminFacilityForm = (facility?: AdminFacilityLocation) => {
    setFacilityEditModal({
      isOpen: true,
      isSaving: false,
      facility: {
        id: facility?.id,
        ten_co_so: facility?.ten_co_so || '',
        dia_chi: facility?.dia_chi || '',
        quan_huyen: facility?.quan_huyen || '',
        tinh_thanh: facility?.tinh_thanh || '',
        so_dien_thoai: facility?.so_dien_thoai || '',
        hinh_anh: facility?.hinh_anh || '',
        gio_mo_cua: facility?.gio_mo_cua || '06:00',
        gio_dong_cua: facility?.gio_dong_cua || '23:00',
        tien_ich: facility?.tien_ich || '',
        mo_ta: facility?.mo_ta || '',
        loai_san_chinh: facility?.loai_san_chinh || 'Bóng Đá',
        ma_chu_san: facility?.ma_chu_san == null ? '' : String(facility.ma_chu_san),
        da_lien_ket: Number(facility?.da_lien_ket) === 1,
        trang_thai: facility ? Number(facility.trang_thai) === 1 : true,
        vi_do: facility?.vi_do == null ? '' : String(facility.vi_do),
        kinh_do: facility?.kinh_do == null ? '' : String(facility.kinh_do)
      }
    });
  };

  const updateAdminFacilityField = <K extends keyof AdminFacilityForm>(field: K, value: AdminFacilityForm[K]) => {
    setFacilityEditModal((current) => ({
      ...current,
      facility: current.facility ? { ...current.facility, [field]: value } : null
    }));
  };

  const handleSaveAdminFacility = async (event: React.FormEvent) => {
    event.preventDefault();
    const facility = facilityEditModal.facility;
    if (!facility) return;

    const openHour = facility.gio_mo_cua || '06:00';
    const closeHour = facility.gio_dong_cua || '23:00';
    if ((openHour === '24:00' ? '23:59' : openHour) >= (closeHour === '24:00' ? '24:00' : closeHour)) {
      setToastMessage({ type: 'error', message: 'Giờ mở cửa phải nhỏ hơn giờ đóng cửa trong ngày.' });
      return;
    }

    const latitude = facility.vi_do.trim() === '' ? null : Number(facility.vi_do);
    const longitude = facility.kinh_do.trim() === '' ? null : Number(facility.kinh_do);
    if ((latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
      (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)) ||
      ((latitude === null) !== (longitude === null))) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập đủ vĩ độ và kinh độ hợp lệ, hoặc để trống cả hai.' });
      return;
    }

    const ownerId = facility.ma_chu_san === '' ? null : Number(facility.ma_chu_san);
    if (ownerId !== null && (!Number.isInteger(ownerId) || ownerId <= 0)) {
      setToastMessage({ type: 'error', message: 'Chủ sân được chọn không hợp lệ.' });
      return;
    }

    setFacilityEditModal((current) => ({ ...current, isSaving: true }));
    try {
      const isCreate = !facility.id;
      const response = await fetch(
        isCreate ? `${API_BASE}/co-so/admin/co-so` : `${API_BASE}/co-so/admin/co-so/${facility.id}`,
        {
          method: isCreate ? 'POST' : 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ...facility,
            ten_co_so: facility.ten_co_so.trim(),
            dia_chi: facility.dia_chi.trim(),
            quan_huyen: facility.quan_huyen.trim() || null,
            tinh_thanh: facility.tinh_thanh.trim() || null,
            so_dien_thoai: facility.so_dien_thoai.trim() || null,
            hinh_anh: facility.hinh_anh.trim() || null,
            tien_ich: facility.tien_ich.trim() || null,
            mo_ta: facility.mo_ta.trim() || null,
            loai_san_chinh: facility.loai_san_chinh.trim() || 'Bóng Đá',
            ma_chu_san: ownerId,
            vi_do: latitude,
            kinh_do: longitude
          })
        }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể lưu thông tin cơ sở.');
      }

      const savedId = Number(result.data?.id ?? facility.id);
      if (!Number.isInteger(savedId) || savedId <= 0) {
        throw new Error('Đã lưu cơ sở nhưng không nhận được mã cơ sở hợp lệ.');
      }

      const selectedOwner = adminChuSanList.find((owner) => Number(owner.ma_chu_san) === ownerId);
      const savedFacility: AdminFacilityLocation = {
        ...facility,
        id: savedId,
        vi_do: latitude,
        kinh_do: longitude,
        ma_chu_san: ownerId,
        ten_chu_san: selectedOwner?.ten_chu_san || 'Chưa liên kết'
      };
      setAdminFacilityLocations((current) => isCreate
        ? [savedFacility, ...current]
        : current.map((item) => Number(item.id) === savedId ? { ...item, ...savedFacility } : item));
      setFacilityEditModal({ isOpen: false, facility: null, isSaving: false });
      setToastMessage({
        type: 'success',
        message: isCreate ? 'Đã thêm cơ sở mới.' : 'Đã cập nhật thông tin cơ sở.'
      });
      loadAllDataFromBackend(false);
    } catch (error: unknown) {
      setFacilityEditModal((current) => ({ ...current, isSaving: false }));
      setToastMessage({
        type: 'error',
        message: error instanceof Error ? error.message : 'Không thể lưu thông tin cơ sở.'
      });
    }
  };

  const handleSaveCoSoInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coSoEditForm) return;
    const openHour = (coSoEditForm.gio_mo_cua || '06:00').trim();
    const closeHour = (coSoEditForm.gio_dong_cua || '23:00').trim();
    const openCmp = openHour === '24:00' ? '23:59' : openHour;
    const closeCmp = closeHour === '24:00' ? '24:00' : closeHour;
    if (openCmp >= closeCmp) {
      setToastMessage({ type: 'error', message: 'Giờ mở cửa phải nhỏ hơn giờ đóng cửa trong ngày!' });
      return;
    }
    setIsSavingCoSo(true);
    try {
      const isCreate = !coSoEditForm.id;
      const url = isCreate ? `${API_BASE}/co-so` : `${API_BASE}/co-so/${coSoEditForm.id}`;
      const method = isCreate ? 'POST' : 'PUT';
      const payload = isCreate
        ? { ...coSoEditForm, ma_chu_san: currentAdminUser?.id || null }
        : coSoEditForm;

      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({
          type: 'success',
          message: isCreate ? '🎉 Đã tạo cơ sở sân mới thành công!' : '✅ Đã cập nhật thông tin cơ sở thành công!'
        });
        loadAllDataFromBackend(true, data.data?.id);
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi lưu thông tin cơ sở' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    } finally {
      setIsSavingCoSo(false);
    }
  };

  // Khóa / Mở khóa sân nhanh trong Danh Sách Sân
  const handleToggleCourtLock = async (court: SanBong) => {
    const isLocked = court.trang_thai !== 'SAN_SANG';
    const nextStatus = isLocked ? 'SAN_SANG' : 'KHOA_SAN';
    try {
      const res = await fetch(`${API_BASE}/dat-san/san-bong/${court.id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ten_san: court.ten_san,
          ma_loai_san: court.ma_loai_san,
          hinh_anh: court.hinh_anh,
          don_gia_phut: court.don_gia_phut,
          trang_thai: nextStatus,
          tien_ich: court.tien_ich,
          ma_co_so: (court as any).ma_co_so || selectedOwnerCoSoId || undefined
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToastMessage({
          type: 'success',
          message: nextStatus === 'KHOA_SAN' ? `🔒 Đã khóa [${court.ten_san}] — Khách không thể đặt online.` : `🔓 Đã mở khóa [${court.ten_san}] — Sẵn sàng nhận đặt lịch.`
        });
        loadAllDataFromBackend(false);
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Không thể đổi trạng thái sân.' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    }
  };

  // Lưu tài khoản ngân hàng nhận tiền của cơ sở
  const handleSavePaymentConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCoSoId = paymentConfigForm?.ma_co_so || selectedOwnerCoSoId || coSoEditForm?.id;
    if (!targetCoSoId) {
      setToastMessage({ type: 'error', message: 'Vui lòng tạo thông tin Cơ sở thể thao trước khi cấu hình thanh toán!' });
      return;
    }
    setIsSavingPaymentCfg(true);
    try {
      const res = await fetch(`${API_BASE}/thanh-toan/cau-hinh-co-so/${targetCoSoId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          che_do_thanh_toan: 'SAN_THU_HO',
          ten_ngan_hang: paymentConfigForm.ten_ngan_hang,
          ma_bin_ngan_hang: paymentConfigForm.ma_bin_ngan_hang,
          so_tai_khoan: paymentConfigForm.so_tai_khoan,
          ten_chu_tai_khoan: paymentConfigForm.ten_chu_tai_khoan
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToastMessage({ type: 'success', message: data.message || '✅ Đã lưu cấu hình thanh toán & ngân hàng!' });
        await loadPaymentAndPayoutData(targetCoSoId);
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Không thể lưu cấu hình thanh toán.' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    } finally {
      setIsSavingPaymentCfg(false);
    }
  };

  // Gửi yêu cầu rút tiền từ ví thu hộ Sàn về STK Chủ sân (Cách 1)
  const handleCreatePayoutRequest = async () => {
    setIsCreatingPayoutReq(true);
    try {
      const targetCoSoId = selectedOwnerCoSoId || coSoEditForm?.id || undefined;
      const res = await fetch(`${API_BASE}/thanh-toan/rut-tien`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_co_so: targetCoSoId,
          ghi_chu_chu_san: payoutNote.trim() || undefined
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToastMessage({ type: 'success', message: data.message || '✅ Đã gửi yêu cầu rút tiền thành công!' });
        setPayoutNote('');
        await loadPaymentAndPayoutData();
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Không thể gửi yêu cầu rút tiền.' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    } finally {
      setIsCreatingPayoutReq(false);
    }
  };

  // Admin xử lý duyệt chi trả hoặc từ chối yêu cầu rút tiền (Cách 1)
  const handleAdminProcessPayout = async (trangThai: 'DA_CHUYEN_KHOAN' | 'TU_CHOI') => {
    if (!payoutProcessModal.item?.id) return;
    setIsProcessingPayout(true);
    try {
      const res = await fetch(`${API_BASE}/thanh-toan/rut-tien/${payoutProcessModal.item.id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          trang_thai: trangThai,
          ma_giao_dich_chi: payoutProcessModal.ma_giao_dich_chi.trim() || undefined,
          ghi_chu_admin: payoutProcessModal.ghi_chu_admin.trim() || undefined
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToastMessage({ type: 'success', message: data.message });
        setPayoutProcessModal({ isOpen: false, item: null, ma_giao_dich_chi: '', ghi_chu_admin: '' });
        await loadPaymentAndPayoutData();
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi xử lý yêu cầu rút tiền' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    } finally {
      setIsProcessingPayout(false);
    }
  };

  // Admin điều chỉnh % phí sàn khi thu hộ của từng cơ sở
  const handleAdminUpdateFeePercent = async (cfg: any, newFeePercent: number) => {
    try {
      const res = await fetch(`${API_BASE}/thanh-toan/cau-hinh-co-so/${cfg.ma_co_so}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          che_do_thanh_toan: cfg.che_do_thanh_toan,
          ty_le_phi_san: newFeePercent
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToastMessage({ type: 'success', message: `✅ Đã cập nhật phí sàn cơ sở [${cfg.ten_co_so}] = ${newFeePercent}%` });
        await loadPaymentAndPayoutData();
      } else {
        setToastMessage({ type: 'error', message: data.message });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    }
  };

  // Auth check handled in DashboardWorkspace component via isAuthChecking / isAuthorized

  const activeSidebarGroups = portalMode === 'CHU_SAN' ? CHU_SAN_SIDEBAR_GROUPS : ADMIN_SIDEBAR_GROUPS;
  const pendingConciergeRequestCount = adminYeuCauDatHo.filter((request) => request.trang_thai === 'CHO_XU_LY').length;
  const recentPackageRevenue = adminPackageHistory.reduce(
    (total, historyItem) => total + Number(historyItem.so_tien || 0),
    0
  );
  const overviewDate = String(selectedDate || '').substring(0, 10);
  const today = new Date();
  const todayDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const courtOccupancyRate = overviewDate === todayDate && courtList.length > 0
    ? Math.round((kpiStats.activeCourtsCount / courtList.length) * 100)
    : null;

  const activeOwnerCoSo: any = portalMode === 'CHU_SAN'
    ? (ownerCoSoList.find((c: any) => Number(c.id) === Number(selectedOwnerCoSoId)) || ownerCoSoList[0] || null)
    : null;
  const activeOwnerLostPkg: boolean = Boolean(
    portalMode === 'CHU_SAN' && activeOwnerCoSo && !activeOwnerCoSo.ma_goi_dich_vu
  );
  const activeOwnerPkgExpired: boolean = Boolean(
    activeOwnerLostPkg ||
    (activeOwnerCoSo?.ngay_het_han_goi && new Date(activeOwnerCoSo.ngay_het_han_goi).getTime() < Date.now())
  );
  const activeOwnerMaxCourts: number | null =
    activeOwnerCoSo && activeOwnerCoSo.so_san_toi_da !== null && activeOwnerCoSo.so_san_toi_da !== undefined
      ? Number(activeOwnerCoSo.so_san_toi_da)
      : null;
  const activeOwnerHasPos: boolean = portalMode !== 'CHU_SAN' || !activeOwnerCoSo
    ? true
    : (!activeOwnerPkgExpired && !activeOwnerLostPkg && Number(activeOwnerCoSo.co_man_hinh_quay_pos ?? 0) === 1);
  const activeOwnerHasVoucher: boolean = portalMode !== 'CHU_SAN' || !activeOwnerCoSo
    ? true
    : (!activeOwnerPkgExpired && !activeOwnerLostPkg && Number(activeOwnerCoSo.co_voucher ?? 0) === 1);
  const activeOwnerCanAddCourt: boolean = portalMode !== 'CHU_SAN' || !activeOwnerCoSo
    ? true
    : (!activeOwnerPkgExpired && !activeOwnerLostPkg && (activeOwnerMaxCourts === null || courtList.length < activeOwnerMaxCourts));

  const [isTogglingFixedBooking, setIsTogglingFixedBooking] = useState(false);

  const handleToggleFixedBooking = async (coSoId: number, enabled: boolean) => {
    if (!coSoId || isTogglingFixedBooking) return;
    setIsTogglingFixedBooking(true);
    try {
      const res = await fetch(`${API_BASE}/co-so/${coSoId}/lich-co-dinh`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ cho_phep_dat_lich_co_dinh: enabled ? 1 : 0 }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Không thể cập nhật trạng thái đặt lịch cố định');
      }
      const nextVal = enabled ? 1 : 0;
      setOwnerCoSoList((prev) =>
        prev.map((c) => (Number(c.id) === Number(coSoId) ? { ...c, cho_phep_dat_lich_co_dinh: nextVal } : c))
      );
      setCoSoEditForm((prev: any) =>
        prev && Number(prev.id) === Number(coSoId) ? { ...prev, cho_phep_dat_lich_co_dinh: nextVal } : prev
      );
      setAdminFacilityLocations((prev) =>
        prev.map((c) => (Number(c.id) === Number(coSoId) ? { ...c, cho_phep_dat_lich_co_dinh: nextVal } : c))
      );
      setToastMessage({
        type: 'success',
        message: json?.message || (enabled ? 'Đã bật đặt sân lịch cố định!' : 'Đã tắt đặt sân lịch cố định!'),
      });
    } catch (err: any) {
      setToastMessage({
        type: 'error',
        message: err?.message || 'Lỗi khi cập nhật chức năng đặt lịch cố định',
      });
    } finally {
      setIsTogglingFixedBooking(false);
    }
  };

  return {
    isTogglingFixedBooking,
    handleToggleFixedBooking,
    isDarkMode,
    setIsDarkMode,
    toggleTheme,
    router,
    portalMode,
    activeTab,
    setActiveTab,
    ownerCoSoList,
    setOwnerCoSoList,
    selectedOwnerCoSoId,
    setSelectedOwnerCoSoId,
    reportStartDate,
    setReportStartDate,
    reportEndDate,
    setReportEndDate,
    reportFacilityId,
    setReportFacilityId,
    isReportModalOpen,
    setIsReportModalOpen,
    isExportingReport,
    setIsExportingReport,
    adminSanStats,
    setAdminSanStats,
    adminChuSanList,
    setAdminChuSanList,
    adminYeuCauChuSan,
    setAdminYeuCauChuSan,
    adminYeuCauDatHo,
    setAdminYeuCauDatHo,
    adminFacilityLocations,
    setAdminFacilityLocations,
    isLoadingAdminFacilityList,
    setIsLoadingAdminFacilityList,
    facilitySearch,
    setFacilitySearch,
    isFacilitySearchExpanded,
    setIsFacilitySearchExpanded,
    facilityTypeFilter,
    setFacilityTypeFilter,
    facilityStatusFilter,
    setFacilityStatusFilter,
    facilityOnlineFilter,
    setFacilityOnlineFilter,
    facilityPage,
    setFacilityPage,
    facilityEditModal,
    setFacilityEditModal,
    facilityCoordinateModal,
    setFacilityCoordinateModal,
    ownerApprovalModal,
    setOwnerApprovalModal,
    ownerEditModal,
    setOwnerEditModal,
    partnerActionsMenu,
    setPartnerActionsMenu,
    claimEditModal,
    setClaimEditModal,
    chuSanCustomers,
    setChuSanCustomers,
    customerSearchKeyword,
    setCustomerSearchKeyword,
    coSoEditForm,
    setCoSoEditForm,
    isSavingCoSo,
    setIsSavingCoSo,
    goiDichVuList,
    setGoiDichVuList,
    adminCoSoPackages,
    setAdminCoSoPackages,
    adminAvailablePartnerFacilities,
    setAdminAvailablePartnerFacilities,
    isLoadingPartnerFacilities,
    setIsLoadingPartnerFacilities,
    partnerFacilitiesLoadError,
    setPartnerFacilitiesLoadError,
    adminPackageHistory,
    setAdminPackageHistory,
    packageSearch,
    setPackageSearch,
    isOwnerRequestsModalOpen,
    setIsOwnerRequestsModalOpen,
    ownerRequestsFilter,
    setOwnerRequestsFilter,
    ownerRequestsSearch,
    setOwnerRequestsSearch,
    partnerFacilitySportFilter,
    setPartnerFacilitySportFilter,
    partnerFacilityProvinceFilter,
    setPartnerFacilityProvinceFilter,
    claimSelectedPackages,
    setClaimSelectedPackages,
    editGoiModal,
    setEditGoiModal,
    deleteGoiModal,
    setDeleteGoiModal,
    assignCoSoPackageModal,
    setAssignCoSoPackageModal,
    ownerPackageModal,
    setOwnerPackageModal,
    bankList,
    setBankList,
    paymentConfigForm,
    setPaymentConfigForm,
    isSavingPaymentCfg,
    setIsSavingPaymentCfg,
    payoutOverview,
    setPayoutOverview,
    payoutNote,
    setPayoutNote,
    isCreatingPayoutReq,
    setIsCreatingPayoutReq,
    adminCoSoPayConfigs,
    setAdminCoSoPayConfigs,
    payoutProcessModal,
    setPayoutProcessModal,
    isProcessingPayout,
    setIsProcessingPayout,
    tabPages,
    setTabPages,
    currentAdminUser,
    setCurrentAdminUser,
    isAuthChecking,
    setIsAuthChecking,
    isAuthorized,
    setIsAuthorized,
    courtList,
    setCourtList,
    categoryList,
    setCategoryList,
    bookingList,
    setBookingList,
    fixedScheduleList,
    setFixedScheduleList,
    fixedScheduleModal,
    setFixedScheduleModal,
    viewScheduleSessionsModal,
    setViewScheduleSessionsModal,
    editFixedScheduleModal,
    setEditFixedScheduleModal,
    fixedScheduleSearch,
    setFixedScheduleSearch,
    fixedScheduleStatusFilter,
    setFixedScheduleStatusFilter,
    fixedScheduleCourtFilter,
    setFixedScheduleCourtFilter,
    serviceDetailList,
    setServiceDetailList,
    serviceList,
    setServiceList,
    inventoryList,
    setInventoryList,
    paymentList,
    setPaymentList,
    refundList,
    setRefundList,
    exchangeList,
    setExchangeList,
    cancelExchangeSubTab,
    setCancelExchangeSubTab,
    exchangeSearch,
    setExchangeSearch,
    exchangeModal,
    setExchangeModal,
    adminRefundQRModal,
    setAdminRefundQRModal,
    confirmRefundModal,
    setConfirmRefundModal,
    revertRefundModal,
    setRevertRefundModal,
    khungGioList,
    setKhungGioList,
    userList,
    setUserList,
    roleList,
    setRoleList,
    configList,
    setConfigList,
    isUpdatingConfig,
    setIsUpdatingConfig,
    lockedSlots,
    setLockedSlots,
    bannerList,
    setBannerList,
    lienHeList,
    setLienHeList,
    loaiTinList,
    setLoaiTinList,
    faqList,
    setFaqList,
    newsList,
    setNewsList,
    aboutUsData,
    setAboutUsData,
    isSavingAboutUs,
    setIsSavingAboutUs,
    bannerModal,
    setBannerModal,
    loaiTinModal,
    setLoaiTinModal,
    faqModal,
    setFaqModal,
    newsModal,
    setNewsModal,
    lienHeDetailModal,
    setLienHeDetailModal,
    replyLienHeModal,
    setReplyLienHeModal,
    voucherList,
    setVoucherList,
    voucherSearch,
    setVoucherSearch,
    voucherFilterStatus,
    setVoucherFilterStatus,
    voucherModal,
    setVoucherModal,
    filterCourtType,
    setFilterCourtType,
    filterCourtId,
    setFilterCourtId,
    filterPaymentMethod,
    setFilterPaymentMethod,
    filterBookingStatus,
    setFilterBookingStatus,
    filterCustomerType,
    setFilterCustomerType,
    isLoading,
    setIsLoading,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    selectedDate,
    setSelectedDate,
    toastMessage,
    setToastMessage,
    isUploadingImage,
    setIsUploadingImage,
    isUploadingCoSoImage,
    setIsUploadingCoSoImage,
    isUploadingLoaiSanIcon,
    setIsUploadingLoaiSanIcon,
    isUploadingServiceImage,
    setIsUploadingServiceImage,
    courtModal,
    setCourtModal,
    courtAmenitiesList,
    setCourtAmenitiesList,
    courtCategoryFilter,
    setCourtCategoryFilter,
    courtStatusFilter,
    setCourtStatusFilter,
    isCourtCategoryDropdownOpen,
    setIsCourtCategoryDropdownOpen,
    isCourtStatusDropdownOpen,
    setIsCourtStatusDropdownOpen,
    loaiSanModal,
    setLoaiSanModal,
    serviceModal,
    setServiceModal,
    importStockModal,
    setImportStockModal,
    bookingModal,
    setBookingModal,
    refundModal,
    setRefundModal,
    khungGioModal,
    setKhungGioModal,
    userModal,
    setUserModal,
    roleModal,
    setRoleModal,
    bookingEditModal,
    setBookingEditModal,
    refundCustomerSearch,
    setRefundCustomerSearch,
    refundSelectedCustomerPhone,
    setRefundSelectedCustomerPhone,
    refundIsChoosingCustomer,
    setRefundIsChoosingCustomer,
    refundIsChoosingOrder,
    setRefundIsChoosingOrder,
    userRoleFilter,
    setUserRoleFilter,
    deleteConfirmModal,
    setDeleteConfirmModal,
    checkoutModal,
    setCheckoutModal,
    miniPosModal,
    setMiniPosModal,
    bookingForm,
    setBookingForm,
    revenuePeriod,
    setRevenuePeriod,
    revenueChartType,
    setRevenueChartType,
    serviceViewMode,
    setServiceViewMode,
    hoveredBarIndex,
    setHoveredBarIndex,
    pendingCourtImageFile,
    setPendingCourtImageFile,
    partnerActionsCloseTimer,
    partnerFacilityDropdownRef,
    getTabPage,
    setTabPage,
    getPaginatedData,
    handleUploadImageFile,
    handleUploadImageUrl,
    handleUploadCoSoImage,
    handleUploadBannerFile,
    handleUploadNewsImageFile,
    checkIsAdmin,
    checkIsAuthorizedForPortal,
    verifyAdminRole,
    handleAdminLogout,
    handleExportFacilityReport,
    loadAllDataFromBackend,
    loadPaymentAndPayoutData,
    loadPackageAdminData,
    handleSaveGoiDichVu,
    handleDeleteGoiDichVu,
    handleAssignCoSoPackage,
    openOwnerPackageModal,
    handleOwnerRenewByWallet,
    handleOwnerCreatePackageQR,
    handleToggleAutoRenew,
    handleAddAmenityRow,
    handleUpdateAmenityRow,
    handleDeleteAmenityRow,
    handleAddTemplateAmenity,
    refundUniqueCustomers,
    refundFilteredCustomers,
    refundSelectedCustomer,
    refundCustomerInvoices,
    refundSelectedBooking,
    formatBookingDateDMY,
    formatBookingTimeRange,
    getSportIcon,
    refundRelatedExchange,
    refundIsExchangeRefund,
    refundBaseAmount,
    handleSelectCustomerForRefund,
    handleSelectBookingForRefund,
    openDeleteConfirm,
    recalculateBookingPrice,
    kpiStats,
    revenueAnalytics,
    topServicesAnalytics,
    recentBookingsAnalytics,
    livePitchStatusAnalytics,
    filteredBookingList,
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
    handleDeleteRole,
    handleSaveBanner,
    handleDeleteBanner,
    handleToggleBannerStatus,
    handleSaveVoucher,
    handleDeleteVoucher,
    handleToggleVoucherStatus,
    handleUpdateLienHeStatus,
    handleDeleteLienHe,
    handleReplyLienHeSubmit,
    handleSaveLoaiTin,
    handleToggleLoaiTinStatus,
    handleDeleteLoaiTin,
    handleSaveFaq,
    handleToggleFaqStatus,
    handleToggleFaqFeatured,
    handleDeleteFaq,
    boundarySyncStatus,
    isSyncingBoundaries,
    handleSyncBoundariesNow,
    handleUpdateBoundarySyncConfig,
    handleSaveTinTuc,
    handleToggleTinTucStatus,
    handleDeleteTinTuc,
    handleSaveAboutUs,
    timeToMinutes,
    getBookingModalSlotStatus,
    getCourtOperatingHours,
    modalLockedTimeSlots,
    calculateBookingPitchPrice,
    calculateVoucherDiscount,
    updateBookingModalTotals,
    recalculateBookingWithCourts,
    handleUpdateCourtTime,
    handleCopyFirstCourtTimeToAll,
    handleAddOrToggleCourt,
    handleRemoveCourt,
    handleSaveDonDatThanhToan,
    handleDeleteDonDatThanhToan,
    handleSaveRefund,
    handleConfirmRefundPaid,
    handleOpenConfirmPaidModal,
    handleExecuteConfirmPaid,
    handleOpenRevertModal,
    handleExecuteRevertRefund,
    handleDeleteRefund,
    handleSaveExchangeOrder,
    handleDeleteExchangeOrder,
    handleSaveKhungGio,
    handleDeleteKhungGio,
    handleResetKhungGio,
    handleConfirmAddService,
    handleDeleteServiceDetail,
    handleConfirmCheckout,
    handleOpenAddFixedScheduleModal,
    handleToggleWeekdayInModal,
    handleCheckFixedSchedule,
    handleSaveFixedSchedule,
    handleToggleStatusFixedSchedule,
    handleCancelFixedSchedule,
    handleViewScheduleSessions,
    handleOpenEditFixedSchedule,
    handleSaveEditFixedSchedule,
    handleDeleteFixedSchedulePermanent,
    handleApproveClaimOwner,
    handleApproveNewFacility,
    submitOwnerApproval,
    saveOwnerClaim,
    deleteOwnerClaim,
    deleteOwnerAccount,
    deactivateFacility,
    permanentlyDeleteFacility,
    clearPartnerActionsCloseTimer,
    openPartnerActionsMenu,
    closePartnerActionsMenuSoon,
    closePartnerActionsMenu,
    saveOwnerAccount,
    handleUpdateConciergeRequest,
    handleCreateBookingFromConciergeRequest,
    handleSaveAdminFacilityCoordinates,
    openAdminFacilityForm,
    updateAdminFacilityField,
    handleSaveAdminFacility,
    handleSaveCoSoInfo,
    handleToggleCourtLock,
    handleSavePaymentConfig,
    handleCreatePayoutRequest,
    handleAdminProcessPayout,
    handleAdminUpdateFeePercent,
    activeSidebarGroups,
    pendingConciergeRequestCount,
    recentPackageRevenue,
    overviewDate,
    today,
    todayDate,
    courtOccupancyRate,
    activeOwnerCoSo,
    activeOwnerLostPkg,
    activeOwnerPkgExpired,
    activeOwnerMaxCourts,
    activeOwnerHasPos,
    activeOwnerHasVoucher,
    activeOwnerCanAddCourt
  };
}

export type DashboardCtx = ReturnType<typeof useDashboardWorkspace>;
