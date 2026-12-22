import { useState, useMemo, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { io, Socket } from 'socket.io-client';
import { useAppTheme } from '../useAppTheme';
import { AuthUser } from '../../pages/Login/login';
import { contentService, BannerItem, LienHePayload, LoaiTinTuc, TinTucItem, AboutUsData, VoucherAdminItem, CauHoiItem } from '../../services/contentService';
import {
  TabType, ConciergeRequest, AdminFacilityLocation, FacilityFilterDropdownOption,
  FacilityFilterDropdownProps, FacilityFilterDropdown, AdminFacilityForm, TIME_OPTIONS_24H,
  parseCleanNumberInput, SanBong, LoaiSan, KhungGio, DonDatSan, ChiTietDichVu, DichVu,
  PhieuNhapKho, ThanhToan, LichSuHoanTien, LichSuDoiSan, NguoiDung, CauHinhHeThong,
  VaiTro, API_BASE, getAuthHeaders, formatVNDate, formatTimeSlot, SidebarItem,
  SidebarGroup, ADMIN_SIDEBAR_GROUPS, CHU_SAN_SIDEBAR_GROUPS
} from '../../types/dashboard';


const toLocalIsoDate = (d: Date = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function useDashboardState(portalMode: 'ADMIN' | 'CHU_SAN' = 'ADMIN') {
  const router = useRouter();
  const { isDarkMode, setIsDarkMode, toggleTheme } = useAppTheme(true);
  const [activeTab, setActiveTab] = useState<TabType>('OVERVIEW');

  // State Đa Chủ Sân & Quản trị Sàn
  const [ownerCoSoList, setOwnerCoSoList] = useState<any[]>([]);
  const [selectedOwnerCoSoId, setSelectedOwnerCoSoId] = useState<number | null>(1);
  const selectedOwnerCoSoIdRef = useRef<number | null>(selectedOwnerCoSoId);
  useEffect(() => {
    selectedOwnerCoSoIdRef.current = selectedOwnerCoSoId;
  }, [selectedOwnerCoSoId]);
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
  const [selectedDate, setSelectedDate] = useState<string>(() => toLocalIsoDate());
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

  const loadAllDataRef = useRef<(showSpinner?: boolean, overrideCoSoId?: number) => Promise<void>>(async () => {});
  const loadPaymentDataRef = useRef<(overrideCoSoId?: number | null, overrideChuSanId?: number | null) => Promise<void>>(async () => {});

  // Lắng nghe Socket Real-time đồng bộ các khung giờ đang chọn và dữ liệu mới
  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || (typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.hostname}:5000` : 'http://localhost:5000');
    const socket: Socket = io(socketUrl, { transports: ['websocket', 'polling'] });

    socket.on('slots_updated', (updatedSlots: string[]) => {
      setLockedSlots(updatedSlots || []);
    });

    socket.on('booking_updated', () => {
      loadAllDataRef.current(false);
    });

    socket.on('payment_success', () => {
      loadAllDataRef.current(false);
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
      loadAllDataRef.current(false);
    });

    socket.on('data_updated', () => {
      loadAllDataRef.current(false);
    });

    socket.on('pitch_updated', () => {
      loadAllDataRef.current(false);
    });

    socket.on('payout_updated', () => {
      loadPaymentDataRef.current();
    });

    socket.on('owner_claim_updated', () => {
      if (portalMode === 'ADMIN') loadAllDataRef.current(false);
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
    const isAdminExport = portalMode === 'ADMIN';
    if (!isAdminExport && !reportFacilityId) {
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
        tu_ngay: reportStartDate,
        den_ngay: reportEndDate
      });
      if (!isAdminExport && reportFacilityId) {
        params.set('ma_co_so', String(reportFacilityId));
      }
      const endpoint = isAdminExport ? `${API_BASE}/bao-cao/admin/xuat-excel` : `${API_BASE}/bao-cao/xuat-excel`;
      const response = await fetch(`${endpoint}?${params.toString()}`, {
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
        || (isAdminExport
          ? `BaoCao_TongQuanSan_${reportStartDate}_${reportEndDate}.xlsx`
          : `BaoCao_CoSo_${reportFacilityId}_${reportStartDate}_${reportEndDate}.xlsx`);
      const downloadUrl = window.URL.createObjectURL(file);
      const downloadLink = document.createElement('a');
      downloadLink.href = downloadUrl;
      downloadLink.download = filename;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 1000);
      setIsReportModalOpen(false);
      setToastMessage({
        type: 'success',
        message: isAdminExport ? 'Đã tải báo cáo Excel Tổng quan sàn.' : 'Đã tải báo cáo Excel của cơ sở.'
      });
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
      let activeCoSoId: number | null = overrideCoSoId || selectedOwnerCoSoIdRef.current || selectedOwnerCoSoId || null;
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
          selectedOwnerCoSoIdRef.current = matched.id;
          setSelectedOwnerCoSoId(matched.id);
          setCoSoEditForm({ ...matched });
        } else {
          hasOwnerFacilities = false;
          activeCoSoId = null;
          selectedOwnerCoSoIdRef.current = null;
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

  useEffect(() => {
    loadAllDataRef.current = loadAllDataFromBackend;
    loadPaymentDataRef.current = loadPaymentAndPayoutData;
  });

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
    if (ownerPackageModal.qrData?.isDemo) return;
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
    ngay_da: toLocalIsoDate(),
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

    const totalOrders = todayOrders.length;
    const todayDepositOrders = todayOrders.filter((b) => {
      const st = String(b.trang_thai || '').toUpperCase();
      return Number(b.tien_coc_da_tra || 0) > 0 || st === 'DA_COC';
    }).length;

    // Lọc đơn theo Tuần và Tháng dựa trên ngày đang chọn
    const [curY, curM, curD] = curDate.split('-').map(Number);
    const baseDateObj = new Date(curY, curM - 1, curD);
    const dayOfWeek = baseDateObj.getDay(); // 0=CN, 1=T2..6=T7
    const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const weekStart = new Date(curY, curM - 1, curD + diffToMon);
    const weekEnd = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6);
    const fmtDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const weekStartStr = fmtDate(weekStart);
    const weekEndStr = fmtDate(weekEnd);
    const curMonthPrefix = curDate.substring(0, 7);

    const activeBookings = bookingList.filter((b) => String(b.trang_thai || '').toUpperCase() !== 'DA_HUY');
    const weekOrderList = activeBookings.filter((b) => {
      const bDate = b.ngay_da ? (String(b.ngay_da).includes('T') ? String(b.ngay_da).split('T')[0] : String(b.ngay_da).substring(0, 10)) : '';
      return bDate >= weekStartStr && bDate <= weekEndStr;
    });
    const monthOrderList = activeBookings.filter((b) => {
      const bDate = b.ngay_da ? (String(b.ngay_da).includes('T') ? String(b.ngay_da).split('T')[0] : String(b.ngay_da).substring(0, 10)) : '';
      return bDate.substring(0, 7) === curMonthPrefix;
    });

    const isDepositOrder = (b: any) => {
      const st = String(b.trang_thai || '').toUpperCase();
      return Number(b.tien_coc_da_tra || 0) > 0 || st === 'DA_COC';
    };
    const weekOrders = weekOrderList.length;
    const weekDepositOrders = weekOrderList.filter(isDepositOrder).length;
    const monthOrders = monthOrderList.length;
    const monthDepositOrders = monthOrderList.filter(isDepositOrder).length;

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

    return {
      totalRevenue,
      totalOrders,
      todayDepositOrders,
      weekOrders,
      weekDepositOrders,
      monthOrders,
      monthDepositOrders,
      activeCourtsCount
    };
  }, [bookingList, courtList, selectedDate]);

  // 1. Dữ liệu Biểu đồ Doanh thu (Theo Ngày / Tuần / Tháng)
  const revenueAnalytics = useMemo(() => {
    if (revenuePeriod === 'NGAY') {
      // 7 ngày gần nhất tính từ ngày được chọn
      const baseDate = selectedDate ? new Date(`${String(selectedDate).substring(0, 10)}T00:00:00`) : new Date();
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(baseDate);
        d.setDate(baseDate.getDate() - i);
        const dateStr = toLocalIsoDate(d);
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
      const baseDate = selectedDate ? new Date(`${String(selectedDate).substring(0, 10)}T00:00:00`) : new Date();
      for (let w = 3; w >= 0; w--) {
        const startWeek = new Date(baseDate);
        startWeek.setDate(baseDate.getDate() - w * 7 - 6);
        const endWeek = new Date(baseDate);
        endWeek.setDate(baseDate.getDate() - w * 7);

        const startStr = toLocalIsoDate(startWeek);
        const endStr = toLocalIsoDate(endWeek);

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
    const curDateStr = selectedDate ? String(selectedDate).split('T')[0] : toLocalIsoDate();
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

  const [pendingCourtImageFile, setPendingCourtImageFile] = useState<File | null>(null);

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


  return {
    router,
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
    partnerActionsCloseTimer,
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
    partnerFacilityDropdownRef,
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
    getTabPage,
    setTabPage,
    getPaginatedData,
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
    newsList,
    setNewsList,
    faqList,
    setFaqList,
    boundarySyncStatus,
    setBoundarySyncStatus,
    isSyncingBoundaries,
    setIsSyncingBoundaries,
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
    courtModal,
    setCourtModal,
    courtAmenitiesList,
    setCourtAmenitiesList,
    handleAddAmenityRow,
    handleUpdateAmenityRow,
    handleDeleteAmenityRow,
    handleAddTemplateAmenity,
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
    modalLockedTimeSlots,
    setModalLockedTimeSlots,
    modalCoSoList,
    setModalCoSoList,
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
    userRoleFilter,
    setUserRoleFilter,
    deleteConfirmModal,
    setDeleteConfirmModal,
    openDeleteConfirm,
    checkoutModal,
    setCheckoutModal,
    miniPosModal,
    setMiniPosModal,
    bookingForm,
    setBookingForm,
    recalculateBookingPrice,
    revenuePeriod,
    setRevenuePeriod,
    revenueChartType,
    setRevenueChartType,
    serviceViewMode,
    setServiceViewMode,
    hoveredBarIndex,
    setHoveredBarIndex,
    kpiStats,
    revenueAnalytics,
    topServicesAnalytics,
    recentBookingsAnalytics,
    livePitchStatusAnalytics,
    filteredBookingList,
    pendingCourtImageFile,
    setPendingCourtImageFile,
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
    activeOwnerCanAddCourt,
    isTogglingFixedBooking,
    setIsTogglingFixedBooking,
    portalMode,
    isDarkMode,
    setIsDarkMode,
    toggleTheme
  };
}

export type DashboardState = ReturnType<typeof useDashboardState>;
