import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { io, Socket } from 'socket.io-client';
import { VietQR } from 'vietqr';
import {
  List,
  LayoutGrid,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Calendar as CalendarIcon,
  Settings,
  Home,
  Receipt,
  Book,
  LandPlot,
  Shirt,
  LogIn,
  LogOut,
  X,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Lock as LockIcon,
  CalendarCheck,
  User as UserIcon,
  ArrowRight,
  Search,
  Filter,
  Users,
  Activity,
  Sparkles,
  TrendingUp,
  CircleDot,
  RefreshCw,
  AlertCircle,
  XCircle,
  Zap,
  Phone,
  SlidersHorizontal,
  DollarSign,
  Globe,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  User,
  Save,
  CreditCard,
  PlusCircle,
  FileText,
  Check,
  Bell,
  QrCode,
  Copy,
  Download,
  Banknote,
  Smartphone,
  ArrowRightLeft,
  AlertTriangle,
  Tag,
  Ticket,
  Percent,
  Crown,
} from 'lucide-react';
import Login, { AuthUser } from '../../pages/Login/login';
import { useBookingSync } from '../useBookingSync';
import { useAppTheme } from '../useAppTheme';

import {
  LoaiSan,
  SanBong,
  TrangThaiSlot,
  SlotLichSan,
  KhungGioItem,
  TIME_OPTIONS_24H,
  SelectedSlotItem,
  SelectedPitchOrder,
  SelectedServiceItem,
  ServiceItemOrder,
  DonDatSanPOS,
  POSNotification,
  DEFAULT_TIME_SLOTS,
  DichVuCSDL,
  API_BASE_URL,
  SOCKET_URL,
  isTimeOverlapping,
  formatDateToISO,
  parseBookingDateISO,
  formatDateDMY,
  isWaitingBookingExpired,
  isBookingExpired,
  playNotificationChime,
  PitchTimeInputsProps,
  PitchTimeInputs
} from '../../utils/posHelpers';

export function usePosState() {
  const router = useRouter();

  // -------------------------------------------------------------
  // REAL-TIME SYNC HOOK (localStorage + CustomEvent cross-tab)
  // -------------------------------------------------------------
  const {
    orders: syncOrders,
    addOrder: addSyncOrder,
    updateOrderStatus: updateSyncOrderStatus,
  } = useBookingSync();

  // -------------------------------------------------------------
  // STATE GIAO DIỆN & THEME (ĐỒNG BỘ THỜI GIAN THỰC TOÀN HỆ THỐNG)
  // -------------------------------------------------------------
  const { isDarkMode, setIsDarkMode, toggleTheme } = useAppTheme(true);
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [isCalendarOpen, setIsCalendarOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('home');
  const [calendarViewDate, setCalendarViewDate] = useState<Date>(() => new Date());

  // -------------------------------------------------------------
  // STATE DỮ LIỆU SÂN BÓNG & LỊCH ĐẶT SÂN TỪ SQL SERVER CŨ
  // -------------------------------------------------------------
  const [sanBongList, setSanBongList] = useState<SanBong[]>([]);
  const [loaiSanList, setLoaiSanList] = useState<LoaiSan[]>([]);
  const [dichVuList, setDichVuList] = useState<DichVuCSDL[]>([]);
  const [timeSlotsList, setTimeSlotsList] = useState<KhungGioItem[]>(DEFAULT_TIME_SLOTS);
  const [gridSlots, setGridSlots] = useState<Record<string, SlotLichSan>>({});
  const [lockedSlots, setLockedSlots] = useState<string[]>([]);
  const [lockedTimeSlots, setLockedTimeSlots] = useState<{ id: number; ma_san: number; gio_bat_dau: string; gio_ket_thuc: string; ly_do?: string | null }[]>([]);
  const [rawBookings, setRawBookings] = useState<any[]>([]);
  const isLoadedFromStorageRef = useRef<boolean>(false);

  // Dọn dẹp các đơn rác/test cũ trong localStorage khi mount để đồng bộ 100% với CSDL SQL Server
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('POS_ORDERS_DATA');
        localStorage.removeItem('SYSTEM_ORDERS');
      } catch (error) {
        console.warn('Lỗi dọn dẹp localStorage:', error);
      }
    }
  }, []);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Bộ lọc lịch đặt sân & Dropdown tùy chỉnh đẹp mắt
  const [coSoList, setCoSoList] = useState<any[]>([]);
  const [isCoSoLoaded, setIsCoSoLoaded] = useState<boolean>(false);
  const [serverPosAccess, setServerPosAccess] = useState<{
    checked: boolean;
    allowed: boolean;
    allowVoucher?: boolean;
    reason?: string;
    packageName?: string;
  }>({ checked: false, allowed: true, allowVoucher: true });
  const [selectedCoSoId, setSelectedCoSoId] = useState<number | 'ALL'>(1);
  const [isFilterCoSoOpen, setIsFilterCoSoOpen] = useState<boolean>(false);
  const filterCoSoRef = useRef<HTMLDivElement>(null);
  const [filterLoaiSan, setFilterLoaiSan] = useState<string>('ALL');
  const [filterSanId, setFilterSanId] = useState<string>('ALL');
  const [isFilterLoaiSanOpen, setIsFilterLoaiSanOpen] = useState<boolean>(false);
  const [isFilterSanOpen, setIsFilterSanOpen] = useState<boolean>(false);
  const filterLoaiSanRef = useRef<HTMLDivElement>(null);
  const filterSanRef = useRef<HTMLDivElement>(null);
  const [searchKeyword, setSearchKeyword] = useState<string>('');

  // -------------------------------------------------------------
  // STATE LỊCH SỬ (TAB HISTORY) CŨ
  // -------------------------------------------------------------
  const [historyBookings, setHistoryBookings] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);
  const [historyFilterStatus, setHistoryFilterStatus] = useState<string>('ALL');
  const [historySearchKeyword, setHistorySearchKeyword] = useState<string>('');
  const [historyFilterDate, setHistoryFilterDate] = useState<string>('');

  // Modal Chi Tiết Slot Đặt Sân Cũ
  const [selectedSlotDetail, setSelectedSlotDetail] = useState<{
    san: SanBong;
    slot: KhungGioItem;
    slotData?: SlotLichSan;
  } | null>(null);

  // -------------------------------------------------------------
  // STATE XÁC THỰC & PHÂN QUYỀN (RBAC) CŨ
  // -------------------------------------------------------------
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);

  // -------------------------------------------------------------
  // STATE POS GIỎ HÀNG & HÓA ĐƠN MỚI
  // -------------------------------------------------------------
  const [selectedSlots, setSelectedSlots] = useState<SelectedSlotItem[]>([]);
  const [selectedPitches, setSelectedPitches] = useState<SelectedPitchOrder[]>([]);
  const [selectedServices, setSelectedServices] = useState<SelectedServiceItem[]>([]);
  const [playingViewMode, setPlayingViewMode] = useState<'list' | 'grid'>('list');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');

  // State tìm kiếm khách hàng theo Tên / Số điện thoại ở Header
  const [userList, setUserList] = useState<Array<{
    id: number;
    ho_ten: string;
    so_dien_thoai?: string;
    email?: string;
    vai_tro?: string;
    anh_dai_dien?: string;
  }>>([]);
  const [customerSearchQuery, setCustomerSearchQuery] = useState<string>('');
  const [isCustomerSearchOpen, setIsCustomerSearchOpen] = useState<boolean>(false);
  const [customerSearchAlert, setCustomerSearchAlert] = useState<string | null>(null);

  // State quản lý Modal Lịch Sử Đặt Sân của Khách Hàng khi tìm kiếm & chọn
  const [selectedCustomerForHistory, setSelectedCustomerForHistory] = useState<{
    id?: number;
    ho_ten: string;
    so_dien_thoai: string;
    email?: string;
    vai_tro?: string;
    source?: string;
    anh_dai_dien?: string;
  } | null>(null);
  const [isCustomerHistoryModalOpen, setIsCustomerHistoryModalOpen] = useState<boolean>(false);

  // State Quản lý Voucher & Giảm giá cho Order POS (Mục Giảm giá)
  const [appliedVoucher, setAppliedVoucher] = useState<{
    ma_code: string;
    tieu_de: string;
    loai_giam: 'PHAN_TRAM' | 'SO_TIEN';
    gia_tri_giam: number;
    giam_toi_da?: number | null;
  } | null>(null);
  const [voucherList, setVoucherList] = useState<any[]>([]);
  const [customVoucherInput, setCustomVoucherInput] = useState<string>('');
  const [isCheckingVoucher, setIsCheckingVoucher] = useState<boolean>(false);

  // State theo dõi đơn đặt sân đã nạp vào POS (trạng thái thanh toán, dịch vụ gốc)
  const [loadedBookingState, setLoadedBookingState] = useState<{
    id: string | number;
    ma_don_dat?: string;
    trang_thai: string;
    isPaid: boolean;
    da_vao_san?: boolean;
    initialServices: SelectedServiceItem[];
    ten_san?: string;
    gio_da?: string;
    ngay_da?: string;
    so_tien_da_tra?: number;
    tong_tien?: number;
  } | null>(null);

  // State Khung Giờ Đá Tùy Chọn Bất Kì & Hình Thức Thanh Toán
  const [customStartTime, setCustomStartTime] = useState<string>('17:00');
  const [customEndTime, setCustomEndTime] = useState<string>('18:30');
  const [isCustomTimeActive, setIsCustomTimeActive] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<'TIEN_MAT' | 'CHUYEN_KHOAN'>('TIEN_MAT');


  // State Modal Tính Tiền Mặt & Tiền Thừa (Cash Calculator)
  const [isCashCalculatorModalOpen, setIsCashCalculatorModalOpen] = useState<boolean>(false);
  const [cashAmountDue, setCashAmountDue] = useState<number>(0);
  const [cashReceivedInput, setCashReceivedInput] = useState<string>('');
  const [pendingCashPaymentInvoice, setPendingCashPaymentInvoice] = useState<DonDatSanPOS | undefined>(undefined);

  // State Modal Mã QR chuyển khoản theo tài khoản của cơ sở
  const [isQRPaymentModalOpen, setIsQRPaymentModalOpen] = useState<boolean>(false);
  const [qrAmountDue, setQrAmountDue] = useState<number>(0);
  const [qrTransferContent, setQrTransferContent] = useState<string>('');
  const [qrImageData, setQrImageData] = useState<string>('');
  const [qrBankInfo, setQrBankInfo] = useState<{
    ma_co_so: number;
    ten_co_so: string;
    ten_ngan_hang: string;
    ma_bin_ngan_hang: string;
    so_tai_khoan: string;
    ten_chu_tai_khoan: string;
  } | null>(null);
  const [pendingQRPaymentInvoice, setPendingQRPaymentInvoice] = useState<DonDatSanPOS | undefined>(undefined);
  const [pendingQRPaymentAction, setPendingQRPaymentAction] = useState<(() => Promise<boolean>) | null>(null);
  const [qrOrderDetails, setQrOrderDetails] = useState<{
    customerName: string;
    customerPhone: string;
    pitchName: string;
    timeSlot: string;
    date: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // State Chuông Thông Báo (Bell notifications - Tiền vào / Đặt sân)
  const [notifications, setNotifications] = useState<POSNotification[]>([
    {
      id: 'init-1',
      title: 'Hệ thống sẵn sàng',
      message: 'Hệ thống POS & Quản lý đã kết nối CSDL và Real-time Socket.',
      time: 'Vừa xong',
      isRead: false,
      type: 'payment',
    },
  ]);
  const [isNotificationOpen, setIsNotificationOpen] = useState<boolean>(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  // Bộ lọc phương thức thanh toán trong Tab Hóa đơn & Lịch sử
  const [historyFilterPaymentMethod, setHistoryFilterPaymentMethod] = useState<string>('ALL');
  const [invoicesFilterPaymentMethod, setInvoicesFilterPaymentMethod] = useState<string>('ALL');

  // Đếm số thông báo chưa đọc
  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  // State lưu ID hóa đơn đang được chỉnh sửa thêm dịch vụ
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | number | null>(null);
  const [selectedInvoiceDetail, setSelectedInvoiceDetail] = useState<DonDatSanPOS | null>(null);
  // State lưu đơn hàng lịch sử đang xem chi tiết (Modal Read-only)
  const [selectedHistoryOrder, setSelectedHistoryOrder] = useState<any | null>(null);

  // State Gia hạn thời gian sân đang đá & Chuyển sân đá tiếp (Đá thêm giờ)
  const [isExtendingModalOpen, setIsExtendingModalOpen] = useState<boolean>(false);
  const [extendingBooking, setExtendingBooking] = useState<any | null>(null);
  const [extendMinutes, setExtendMinutes] = useState<number>(30);
  const [extendCheckResult, setExtendCheckResult] = useState<any | null>(null);
  const [isCheckingExtend, setIsCheckingExtend] = useState<boolean>(false);
  const [selectedAlternativePitch, setSelectedAlternativePitch] = useState<any | null>(null);
  const [extendPayNow, setExtendPayNow] = useState<boolean>(false);
  const [extendPaymentMethod, setExtendPaymentMethod] = useState<'TIEN_MAT' | 'CHUYEN_KHOAN'>('TIEN_MAT');

  // State Kết Thúc Trận Đấu & Giải Phóng Sân
  const [isFinishMatchModalOpen, setIsFinishMatchModalOpen] = useState<boolean>(false);
  const [matchToFinish, setMatchToFinish] = useState<any | null>(null);
  const [isFinishingMatch, setIsFinishingMatch] = useState<boolean>(false);

  // State Modal Xác Nhận Cho Khách Vào Sân Đang Đá
  const [isConfirmVaoSanModalOpen, setIsConfirmVaoSanModalOpen] = useState<boolean>(false);
  const [bookingToVaoSan, setBookingToVaoSan] = useState<any | null>(null);
  const [isProcessingVaoSan, setIsProcessingVaoSan] = useState<boolean>(false);

  // State kéo giãn và thu gọn Cột Order bên phải (Mặc định chiếm 25% màn hình)
  const [orderSidebarWidth, setOrderSidebarWidth] = useState<number>(260);
  const [isOrderSidebarCollapsed, setIsOrderSidebarCollapsed] = useState<boolean>(false);
  const [isResizingSidebar, setIsResizingSidebar] = useState<boolean>(false);
  const isCustomResizedRef = useRef<boolean>(false);

  // State đồng bộ thời gian thực để tự động ẩn các ca giờ đã bắt đầu / trôi qua trong quá khứ
  const [currentMinutesTick, setCurrentMinutesTick] = useState<number>(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const d = new Date();
      setCurrentMinutesTick(d.getHours() * 60 + d.getMinutes());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Tự động căn chỉnh chiều rộng Cột Order là 25% màn hình khi khởi chạy và khi thay đổi kích thước màn hình
  useEffect(() => {
    const updateDefaultWidth = () => {
      if (typeof window !== 'undefined' && !isCustomResizedRef.current) {
        const w25 = Math.max(240, Math.min(380, Math.round(window.innerWidth * 0.25)));
        setOrderSidebarWidth(w25);
      }
    };
    updateDefaultWidth();
    window.addEventListener('resize', updateDefaultWidth);
    return () => window.removeEventListener('resize', updateDefaultWidth);
  }, []);

  // Xử lý kéo thả chuột để co giãn chiều rộng Cột Order
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizingSidebar) return;
      isCustomResizedRef.current = true;
      const newWidth = window.innerWidth - e.clientX;
      const minW = 200; // Kích thước tối thiểu để không bị tràn vỡ giao diện
      const maxW = Math.min(750, window.innerWidth * 0.5); // Tối đa 50% chiều ngang màn hình

      if (newWidth >= minW && newWidth <= maxW) {
        setOrderSidebarWidth(newWidth);
        setIsOrderSidebarCollapsed(false);
      } else if (newWidth < minW - 50) {
        setIsOrderSidebarCollapsed(true);
      }
    };

    const handleMouseUp = () => {
      if (isResizingSidebar) {
        setIsResizingSidebar(false);
        document.body.style.cursor = 'default';
        document.body.style.userSelect = 'auto';
      }
    };

    if (isResizingSidebar) {
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingSidebar]);

  // State thông báo Toast nổi trên màn hình
  const [toastMessage, setToastMessage] = useState<{
    type: 'success' | 'error' | 'info' | 'warning';
    title?: string;
    message: string;
  } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' | 'warning' = 'success', title?: string) => {
    setToastMessage({ type, message, title });
  }, []);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 4500);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Refs
  const socketRef = useRef<Socket | null>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const customerSearchRef = useRef<HTMLDivElement>(null);

  const formattedDateISO = useMemo(() => formatDateToISO(currentDate), [currentDate]);

  // Kiểm tra quyền Admin / Nhân viên cũ
  // Kiểm tra quyền Admin / Nhân viên (Chỉ chấp nhận vai trò thực tế từ CSDL)
  const checkIsAuthorizedRole = (user?: AuthUser | string | null): boolean => {
    if (!user) return false; // Chưa đăng nhập -> Tuyệt đối không cho phép truy cập hệ thống quản trị POS
    const role = typeof user === 'string'
      ? user.trim().toUpperCase().replace(/\s+/g, '_')
      : (user.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
    const maVaiTro = typeof user === 'object' && user ? (user as any).MaVaiTro : undefined;
    return (
      role === 'ADMIN' ||
      role === 'NHAN_VIEN' ||
      role === 'NHANVIEN' ||
      role === 'STAFF' ||
      role === 'CHU_SAN' ||
      role === 'CHUSAN' ||
      role === 'QUAN_TRI_VIEN' ||
      maVaiTro === 1 ||
      maVaiTro === 2 ||
      maVaiTro === 4
    );
  };

  // Lấy vai trò hiển thị chuẩn và thân thiện
  const getDisplayRole = (user?: AuthUser | null): string => {
    if (!user) return 'Khách Hàng';
    const role = (user.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
    const maVaiTro = (user as any)?.MaVaiTro;

    if (
      role === 'ADMIN' ||
      role === 'QUAN_TRI_VIEN' ||
      maVaiTro === 1
    ) {
      return 'Quản Trị Viên';
    }
    if (role === 'CHU_SAN' || role === 'CHUSAN' || maVaiTro === 4) {
      return 'Chủ Sân';
    }
    if (
      role === 'NHAN_VIEN' ||
      role === 'NHANVIEN' ||
      role === 'STAFF' ||
      maVaiTro === 2
    ) {
      return 'Nhân Viên';
    }
    return 'Khách Hàng';
  };

  // Nạp thông tin đăng nhập từ localStorage & tự động đồng bộ vai trò
  const loadUserFromStorage = () => {
    try {
      if (typeof window !== 'undefined') {
        const storedUser = localStorage.getItem('auth_user') || localStorage.getItem('soccer_current_user');
        if (storedUser) {
          const parsedUser: AuthUser = JSON.parse(storedUser);
          if (checkIsAuthorizedRole(parsedUser)) {
            setCurrentUser(parsedUser);
          } else {
            setCurrentUser(null);
            router.replace('/?login=true&requireAdmin=true');
          }
        } else {
          setCurrentUser(null);
          router.replace('/?login=true&requireAdmin=true');
        }
      }
    } catch (error) {
      console.error('Lỗi khi đọc thông tin xác thực:', error);
      setCurrentUser(null);
      router.replace('/?login=true&requireAdmin=true');
    } finally {
      setIsAuthChecking(false);
    }
  };

  useEffect(() => {
    loadUserFromStorage();
  }, []);

  // Xử lý click ngoài dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
        setIsCalendarOpen(false);
      }
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        setIsSettingsOpen(false);
      }
      if (customerSearchRef.current && !customerSearchRef.current.contains(event.target as Node)) {
        setIsCustomerSearchOpen(false);
      }
      if (filterCoSoRef.current && !filterCoSoRef.current.contains(event.target as Node)) {
        setIsFilterCoSoOpen(false);
      }
      if (filterLoaiSanRef.current && !filterLoaiSanRef.current.contains(event.target as Node)) {
        setIsFilterLoaiSanOpen(false);
      }
      if (filterSanRef.current && !filterSanRef.current.contains(event.target as Node)) {
        setIsFilterSanOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setCalendarViewDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), 1));
  }, [currentDate]);

  // Format ngày tiếng Việt: "Thứ Năm, 01/10/2026"
  const formatVietnameseDate = (date: Date): string => {
    const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const dayOfWeek = days[date.getDay()];
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${dayOfWeek}, ${day}/${month}/${year}`;
  };

  // Điều hướng ngày: Không cho phép lùi về ngày quá khứ
  const handlePrevDay = () => {
    handleClearOrder();
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      newDate.setDate(newDate.getDate() - 1);
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const checkDate = new Date(newDate.getFullYear(), newDate.getMonth(), newDate.getDate());
      if (checkDate < today) return prev;
      return newDate;
    });
  };

  const handleNextDay = () => {
    handleClearOrder();
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      newDate.setDate(newDate.getDate() + 1);
      return newDate;
    });
  };

  // -------------------------------------------------------------
  // API FETCH DỮ LIỆU CSDL SQL SERVER
  // -------------------------------------------------------------
  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
      const res = await fetch(`${API_BASE_URL}/auth/users`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setUserList(data.data);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách người dùng:', err);
    }
  };

  const fetchLoaiSan = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/loai-san`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setLoaiSanList(data.data);
      }
    } catch (err) {
      console.error('Lỗi tải loại sân:', err);
    }
  };

  const getChuSanFilterUser = (): { isChuSanOnly: boolean; userId: number | null } => {
    try {
      let activeUser: AuthUser | null = currentUser;
      if (!activeUser && typeof window !== 'undefined') {
        const storedUser = localStorage.getItem('auth_user') || localStorage.getItem('soccer_current_user');
        if (storedUser) activeUser = JSON.parse(storedUser);
      }
      const roleStr = (activeUser?.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
      const maVaiTroVal = (activeUser as any)?.MaVaiTro;
      const isAdminUser =
        roleStr === 'ADMIN' ||
        roleStr === 'QUAN_TRI_VIEN' ||
        maVaiTroVal === 1;
      const isChuSanOnly = !isAdminUser && (roleStr === 'CHU_SAN' || roleStr === 'CHUSAN' || maVaiTroVal === 4);
      const isNhanVien = !isAdminUser && (roleStr === 'NHAN_VIEN' || roleStr === 'NHANVIEN' || roleStr === 'STAFF' || maVaiTroVal === 2);
      const ownerId = isChuSanOnly
        ? (activeUser?.id ? Number(activeUser.id) : null)
        : isNhanVien
          ? ((activeUser as any)?.ma_chu_san_quan_ly ? Number((activeUser as any).ma_chu_san_quan_ly) : null)
          : null;
      return { isChuSanOnly: Boolean((isChuSanOnly || isNhanVien) && ownerId), userId: ownerId };
    } catch (_e) {
      return { isChuSanOnly: false, userId: null };
    }
  };

  const fetchCoSo = async () => {
    try {
      const { isChuSanOnly, userId } = getChuSanFilterUser();
      const url = isChuSanOnly && userId
        ? `${API_BASE_URL}/co-so?ma_chu_san=${userId}`
        : `${API_BASE_URL}/co-so`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setCoSoList(data.data);
        if (isChuSanOnly && data.data.length > 0) {
          setSelectedCoSoId((prev) =>
            prev === 'ALL' || !data.data.some((c: any) => Number(c.id) === Number(prev))
              ? data.data[0].id
              : prev
          );
        }
      }
    } catch (err) {
      console.error('Lỗi tải danh sách cơ sở:', err);
    } finally {
      setIsCoSoLoaded(true);
    }
  };

  const fetchSanBong = async (): Promise<number> => {
    try {
      const { isChuSanOnly, userId } = getChuSanFilterUser();
      const url = isChuSanOnly && userId
        ? `${API_BASE_URL}/dat-san/danh-sach-san?ma_chu_san=${userId}`
        : `${API_BASE_URL}/dat-san/danh-sach-san`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setSanBongList(data.data);
        return data.data.length;
      }
      return 0;
    } catch (err) {
      console.error('Lỗi tải danh sách sân từ SQL Server:', err);
      return 0;
    }
  };

  const fetchDichVu = async (coSoOverride?: number | 'ALL') => {
    try {
      const { isChuSanOnly, userId } = getChuSanFilterUser();
      const targetCoSo = coSoOverride !== undefined ? coSoOverride : selectedCoSoId;
      const params = new URLSearchParams();
      if (isChuSanOnly && userId) params.set('ma_chu_san', String(userId));
      if (targetCoSo !== 'ALL' && Number(targetCoSo) > 0) params.set('ma_co_so', String(targetCoSo));
      const qs = params.toString();
      const url = qs ? `${API_BASE_URL}/dich-vu?${qs}` : `${API_BASE_URL}/dich-vu`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setDichVuList(data.data);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách dịch vụ từ SQL Server:', err);
    }
  };

  const fetchVouchers = async (coSoOverride?: number | 'ALL') => {
    try {
      const { isChuSanOnly, userId } = getChuSanFilterUser();
      const targetCoSo = coSoOverride !== undefined ? coSoOverride : selectedCoSoId;
      const params = new URLSearchParams();
      if (isChuSanOnly && userId) params.set('ma_chu_san', String(userId));
      if (targetCoSo !== 'ALL' && Number(targetCoSo) > 0) params.set('ma_co_so', String(targetCoSo));
      const qs = params.toString();
      const url = qs ? `${API_BASE_URL}/khuyen-mai?${qs}` : `${API_BASE_URL}/khuyen-mai`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setVoucherList(data.data);
      }
    } catch (err: any) {
      console.warn('Lỗi tải danh sách voucher:', err?.message);
    }
  };

  const fetchKhungGio = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/khung-gio`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        const mapped: KhungGioItem[] = data.data.map((kg: any) => ({
          start: (kg.gio_bat_dau || '').substring(0, 5),
          end: (kg.gio_ket_thuc || '').substring(0, 5),
          label: kg.nhan_hien_thi || `${parseInt(kg.gio_bat_dau.split(':')[0])}h${kg.gio_bat_dau.includes(':30') ? '30' : ''}`,
        }));
        setTimeSlotsList(mapped);
      }
    } catch (err) {
      console.error('Lỗi tải khung giờ:', err);
    }
  };

  // Tải tất cả đơn đặt sân (tab Lịch sử) từ backend
  const fetchHistory = useCallback(async () => {
    setIsLoadingHistory(true);
    try {
      const { isChuSanOnly, userId } = getChuSanFilterUser();
      const url = isChuSanOnly && userId
        ? `${API_BASE_URL}/dat-san/tat-ca-don?ma_chu_san=${userId}`
        : `${API_BASE_URL}/dat-san/tat-ca-don`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setHistoryBookings(data.data);
      }
    } catch (err) {
      console.error('Lỗi tải lịch sử đặt sân:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  // Tổng hợp danh sách khách hàng đã từng đặt sân tại cơ sở đang chọn
  const allKnownCustomers = useMemo(() => {
    const map = new Map<string, { id?: number; ho_ten: string; so_dien_thoai: string; email?: string; vai_tro?: string; source: string; anh_dai_dien?: string }>();

    const userById = new Map<number, any>();
    const userByPhoneOrName = new Map<string, any>();
    userList.forEach((u) => {
      if (u.id) userById.set(Number(u.id), u);
      const k = (u.so_dien_thoai || u.ho_ten || '').trim().toLowerCase();
      if (k) userByPhoneOrName.set(k, u);
    });

    const combinedBookings = [...rawBookings, ...historyBookings];
    combinedBookings.forEach((b: any) => {
      if (!b) return;
      if (selectedCoSoId !== 'ALL') {
        const targetId = Number(selectedCoSoId);
        const matchCoSo = (b.ma_co_so && Number(b.ma_co_so) === targetId) ||
          (b.ma_san && sanBongList.some((s) => Number(s.id) === Number(b.ma_san) && Number(s.ma_co_so) === targetId));
        if (!matchCoSo) return;
      }

      const matchedUser = (b.ma_nguoi_dung ? userById.get(Number(b.ma_nguoi_dung)) : null) ||
        userByPhoneOrName.get((b.so_dien_thoai || b.ten_khach_hang || '').trim().toLowerCase());

      const ten = matchedUser?.ho_ten || b.ten_khach_hang;
      const sdt = matchedUser?.so_dien_thoai || b.so_dien_thoai || '';
      if (ten || sdt) {
        const key = (sdt || ten || '').trim().toLowerCase();
        if (key && !map.has(key)) {
          map.set(key, {
            id: matchedUser?.id || b.ma_nguoi_dung,
            ho_ten: ten || 'Khách vãng lai',
            so_dien_thoai: sdt,
            email: matchedUser?.email || b.email,
            vai_tro: matchedUser?.vai_tro || 'Khách đặt sân',
            source: '',
            anh_dai_dien: matchedUser?.anh_dai_dien || b.anh_dai_dien || '',
          });
        }
      }
    });

    return Array.from(map.values());
  }, [userList, rawBookings, historyBookings, selectedCoSoId, sanBongList]);

  // Bộ lọc kết quả tìm kiếm khách hàng
  const filteredCustomers = useMemo(() => {
    const q = customerSearchQuery.trim().toLowerCase();
    if (!q) {
      return allKnownCustomers.slice(0, 6);
    }
    return allKnownCustomers.filter((c) => {
      const matchName = c.ho_ten.toLowerCase().includes(q);
      const matchPhone = c.so_dien_thoai ? c.so_dien_thoai.includes(q) : false;
      const matchEmail = c.email ? c.email.toLowerCase().includes(q) : false;
      return matchName || matchPhone || matchEmail;
    }).slice(0, 10);
  }, [allKnownCustomers, customerSearchQuery]);

  // Chọn khách hàng từ gợi ý -> Chuyển sang Home và Mở Modal Lịch Sử Đặt Sân của khách
  const handleSelectCustomer = (customer: { id?: number; ho_ten: string; so_dien_thoai: string; email?: string; vai_tro?: string; source?: string; anh_dai_dien?: string }) => {
    setSelectedCustomerForHistory(customer);
    setIsCustomerHistoryModalOpen(true);
    setIsCustomerSearchOpen(false);
    setActiveTab('home');
  };

  // Áp dụng giá trị nhập tự do vào tìm kiếm & mở Modal Lịch Sử Đặt Sân
  const handleApplyCustomSearch = () => {
    const q = customerSearchQuery.trim();
    if (!q) return;
    const isDigitsOnly = /^[0-9+() -]+$/.test(q);

    // Tìm trong danh sách khách hàng đã biết
    const matched = allKnownCustomers.find((c) => {
      const matchName = c.ho_ten.toLowerCase() === q.toLowerCase();
      const matchPhone = c.so_dien_thoai ? c.so_dien_thoai.includes(q) : false;
      return matchName || matchPhone;
    });

    if (matched) {
      handleSelectCustomer(matched);
    } else {
      const tempCustomer = {
        ho_ten: isDigitsOnly ? 'Khách hàng' : q,
        so_dien_thoai: isDigitsOnly ? q : '',
        vai_tro: 'Khách tìm kiếm',
        source: 'Tìm kiếm thủ công',
      };
      setSelectedCustomerForHistory(tempCustomer);
      setIsCustomerHistoryModalOpen(true);
      setIsCustomerSearchOpen(false);
      setActiveTab('home');
    }
  };

  // Danh sách lịch sử đặt sân của riêng khách hàng đang xem modal
  const customerHistoryList = useMemo(() => {
    if (!selectedCustomerForHistory) return [];
    const targetPhone = (selectedCustomerForHistory.so_dien_thoai || '').trim().toLowerCase();
    const targetName = (selectedCustomerForHistory.ho_ten || '').trim().toLowerCase();

    const allSources = [...historyBookings, ...rawBookings];
    const seenMap = new Map<string, any>();

    allSources.forEach((b: any) => {
      if (b.trang_thai === 'DA_HUY' || b.trang_thai === 'Đã hủy') return;
      const bPhone = (b.so_dien_thoai || '').trim().toLowerCase();
      const bName = (b.ten_khach_hang || '').trim().toLowerCase();

      const matchPhone = Boolean(targetPhone && bPhone && (bPhone.includes(targetPhone) || targetPhone.includes(bPhone)));
      const matchName = Boolean(targetName && bName && (bName.includes(targetName) || targetName.includes(bName)));

      if (matchPhone || matchName) {
        const uniqueKey = `${b.ma_don_dat || b.id || ''}_${b.ngay_da || ''}_${b.gio_bat_dau || ''}_${b.ma_san || b.ten_san || ''}`;
        if (!seenMap.has(uniqueKey)) {
          seenMap.set(uniqueKey, b);
        }
      }
    });

    return Array.from(seenMap.values());
  }, [selectedCustomerForHistory, historyBookings, rawBookings]);

  // Xử lý khi nhấn vào một đơn trong Modal Lịch sử để nạp thông tin vào Order POS
  const handleSelectCustomerHistoryBookingToOrder = (booking: any) => {
    if (!booking) return;

    // 1. Điền Tên và SĐT vào form Order
    const custName = booking.ten_khach_hang || selectedCustomerForHistory?.ho_ten || '';
    const custPhone = booking.so_dien_thoai || selectedCustomerForHistory?.so_dien_thoai || '';
    setCustomerName(custName);
    setCustomerPhone(custPhone);

    // 2. Điền thông tin sân bóng vào selectedPitches và selectedSlots
    const startT = (booking.gio_bat_dau || '').substring(0, 5) || '17:00';
    const endT = (booking.gio_ket_thuc || '').substring(0, 5) || '18:30';
    const [sh, sm] = startT.split(':').map(Number);
    const [eh, em] = endT.split(':').map(Number);
    const durMin = Math.max(1, (eh * 60 + (em || 0)) - (sh * 60 + (sm || 0)));

    const matchedSan = sanBongList.find((s) => s.id === booking.ma_san || s.ten_san === booking.ten_san);
    const unitPrice = matchedSan ? Number(matchedSan.don_gia_phut) : 5000;
    const pitchPrice = Number(booking.tien_san || (durMin * unitPrice));

    const targetPitch: SanBong = matchedSan || {
      id: Number(booking.ma_san || booking.id || 1),
      ma_loai_san: 1,
      ten_san: booking.ten_san || 'Sân bóng',
      ten_loai: booking.ten_loai || 'Sân bóng',
      don_gia_phut: unitPrice,
      trang_thai: 'SAN_SANG',
    };

    const newPitchOrder: SelectedPitchOrder = {
      pitch: targetPitch,
      startTime: startT,
      endTime: endT,
      durationMin: durMin,
      price: pitchPrice,
    };

    setSelectedPitches([newPitchOrder]);

    setSelectedSlots([
      {
        id: `pitch_${targetPitch.id}_${startT}`,
        ten_san: targetPitch.ten_san,
        gio_da: `${startT} - ${endT}`,
        gia_tien: pitchPrice,
      },
    ]);

    // 3. Điền thông tin dịch vụ vào giỏ hàng
    const rawServices = booking.chi_tiet_dich_vu || booking.dich_vu_da_dung || booking.dich_vu || [];
    const loadedServices: SelectedServiceItem[] = [];
    if (Array.isArray(rawServices) && rawServices.length > 0) {
      rawServices.forEach((dv: any, idx: number) => {
        const svcId = Number(dv.id || dv.ma_dich_vu || idx + 1);
        const matched = dichVuList.find((d) => Number(d.id) === svcId);
        loadedServices.push({
          id: svcId,
          ten_dich_vu: dv.ten_dich_vu || dv.name || matched?.ten_dich_vu || 'Dịch vụ',
          so_luong: Number(dv.so_luong) || 1,
          don_gia: Number(dv.don_gia || dv.gia_luc_ban || matched?.don_gia || 0),
          don_vi: dv.don_vi_tinh || dv.don_vi || matched?.don_vi_tinh || 'Phần',
          so_luong_da_tra: Number(dv.so_luong_da_tra || 0),
        });
      });
    }
    setSelectedServices(loadedServices);

    // 4. Xác định trạng thái đã thanh toán đủ hay chưa
    const soTienDaTra = Number(booking.so_tien_da_tra || 0);
    const tongTien = Number(booking.tong_tien || pitchPrice);
    const rawStatus = (booking.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
    const isPaid = (
      booking.trang_thai === 'Đã thanh toán' ||
      booking.trang_thai === 'DA_CHOT' ||
      booking.trang_thai === 'Đã chốt' ||
      rawStatus.includes('DA_THANH_TOAN') ||
      rawStatus.includes('THANH_TOAN') ||
      rawStatus === 'HOAN_THANH' ||
      (soTienDaTra > 0 && soTienDaTra >= tongTien)
    );
    const effectivePaid = isPaid && soTienDaTra < tongTien ? tongTien : soTienDaTra;

    const bookingId = booking.id || booking.ma_don_dat;
    const isPlaying = Boolean(
      booking.da_vao_san === 1 ||
      booking.da_vao_san === true ||
      rawStatus === 'DANG_DA' ||
      rawStatus === 'dang_da' ||
      String(booking.trang_thai_vao_san || '').toUpperCase() === 'DANG_DA'
    );

    setLoadedBookingState({
      id: bookingId,
      ma_don_dat: booking.ma_don_dat || String(bookingId),
      trang_thai: isPaid ? 'Đã thanh toán' : (effectivePaid > 0 ? 'Đã cọc' : (isPlaying ? 'Đang đá' : 'Chờ thanh toán')),
      isPaid,
      da_vao_san: isPlaying,
      so_tien_da_tra: effectivePaid,
      tong_tien: tongTien,
      initialServices: JSON.parse(JSON.stringify(loadedServices)),
      ten_san: targetPitch.ten_san,
      gio_da: `${startT} - ${endT}`,
      ngay_da: booking.ngay_da || formattedDateISO,
    });

    setEditingInvoiceId(bookingId);

    // 5. Đóng modal & chuyển về Home
    setIsCustomerHistoryModalOpen(false);
    setActiveTab('home');
    showToast(`⚡ Đã điền thông tin đơn #${booking.ma_don_dat || booking.id} vào Thông tin Order!`, 'success', 'Điền Vào Order Thành Công');
  };

  // Helper kiểm tra một đơn đặt đã thanh toán đủ 100% hay chưa
  const isBookingPaid = (b: any) => {
    if (!b) return false;
    const bId = String(b.id || b.ma_don_dat || '');
    const latestFromState = bId
      ? [...rawBookings, ...historyBookings].find((r: any) => {
        const rId = String(r.id || r.ma_don_dat || '');
        return rId === bId && rId !== '';
      })
      : null;
    const source = latestFromState || b;
    const soTienDaTra = Number(source.so_tien_da_tra || source.tien_coc_da_tra || 0);
    const tongTien = Number(source.tong_tien || source.tien_san || 0);
    if (tongTien > 0 && soTienDaTra >= tongTien) return true;
    const st = (source.trang_thai || source.trang_thai_thanh_toan || '').toUpperCase().replace(/\s+/g, '_');
    if (st.includes('CHO') || st.includes('CHUA') || st.includes('TAM')) return false;
    if (st.includes('DA_HUY') || st.includes('HUY')) return false;
    if (st.includes('COC') || st.includes('CỌC')) return false;
    if (st === 'DANG_DA' || st === 'DA_DAT') {
      return (tongTien > 0 && soTienDaTra >= tongTien);
    }
    return st.includes('DA_THANH_TOAN') || st === 'HOAN_THANH';
  };

  const doesBookingBelongToSelectedCoSo = useCallback((b: any) => {
    if (selectedCoSoId === 'ALL') return true;
    const targetId = Number(selectedCoSoId);
    if (b?.ma_co_so && Number(b.ma_co_so) === targetId) return true;
    if (b?.ma_san) {
      return sanBongList.some((s) => Number(s.id) === Number(b.ma_san) && Number(s.ma_co_so) === targetId);
    }
    return false;
  }, [selectedCoSoId, sanBongList]);

  // Danh sách các sân đang sử dụng / đang đá trong thời gian hiện tại (Hỗ trợ nhiều đơn cùng lúc)
  const currentlyPlayingPitches = useMemo(() => {
    const now = new Date();
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();
    const todayISO = formatDateToISO(now);
    const viewingDateISO = formattedDateISO;

    // Gộp tất cả đơn đặt từ CSDL SQL Server (rawBookings & historyBookings)
    const playingBookings = [...rawBookings, ...historyBookings].filter((b) => {
      if (!b || !doesBookingBelongToSelectedCoSo(b)) return false;
      // Không đưa đơn bán lẻ dịch vụ (không có sân bóng) vào danh sách sân đang đá
      if (!b.ma_san || b.ma_san === 0 || String(b.ghi_chu || '').toLowerCase().includes('bán lẻ') || String(b.ghi_chu || '').toLowerCase().includes('ban le') || String(b.ten_san || '').toLowerCase().includes('quầy') || String(b.ten_loai || '').toLowerCase().includes('bán lẻ')) {
        return false;
      }
      if (b.trang_thai === 'DA_HUY' || b.trang_thai === 'Đã hủy' || b.trang_thai === 'da_huy') return false;
      const statusNorm = String(b.trang_thai || '').toLowerCase();
      // Loại bỏ các đơn đã kết thúc (tự động dọn sân sau khi hết giờ)
      if (statusNorm === 'ket_thuc' || statusNorm === 'da_hoan_thanh' || statusNorm === 'hoan_thanh') return false;
      const isDangDa = statusNorm === 'dang_da' || b.trang_thai === 'DANG_DA' || b.da_vao_san === 1 || b.da_vao_san === true || b.trang_thai_vao_san === 'DANG_DA';
      const bDate = parseBookingDateISO(b.ngay_da);
      const isDateMatch = bDate === viewingDateISO || bDate === todayISO || !b.ngay_da;
      const endTime = String(b.khung_gio || '').match(/\d{1,2}:\d{2}\s*-\s*(\d{1,2}:\d{2})/)?.[1] ||
        String(b.gio_ket_thuc || '').match(/\d{1,2}:\d{2}/)?.[0];
      let isExpired = false;
      if (bDate && bDate < todayISO) {
        isExpired = true;
      } else if (bDate === todayISO && endTime) {
        const [endHour, endMinute] = endTime.split(':').map(Number);
        if (Number.isInteger(endHour) && Number.isInteger(endMinute)) {
          isExpired = currentHours * 60 + currentMinutes >= endHour * 60 + endMinute;
        }
      }
      return isDateMatch && isDangDa && !isExpired;
    });

    // Ưu tiên mã đơn/ID để không gộp nhầm nhiều hóa đơn hợp lệ cùng sân và khung giờ.
    // Chỉ dùng khóa sân + ngày + khung giờ cho bản ghi không có định danh.
    const uniqueBookingsMap = new Map<string, any>();
    playingBookings.forEach((b) => {
      const bookingId = b.ma_don_dat || b.id;
      const bookingKey = bookingId
        ? `id_${String(bookingId)}`
        : `slot_${b.ma_san || b.ten_san || 'san'}_${String(b.ngay_da || todayISO).substring(0, 10)}_${String(b.gio_bat_dau || '').substring(0, 5)}_${String(b.gio_ket_thuc || '').substring(0, 5)}`;
      const existing = uniqueBookingsMap.get(bookingKey);
      if (!existing) {
        uniqueBookingsMap.set(bookingKey, b);
        return;
      }

      const existingCreatedAt = Date.parse(String(existing.ngay_tao || '')) || 0;
      const currentCreatedAt = Date.parse(String(b.ngay_tao || '')) || 0;
      if (currentCreatedAt >= existingCreatedAt) uniqueBookingsMap.set(bookingKey, b);
    });

    const activeList: Array<{
      san: SanBong;
      booking: any;
      gio_bat_dau: string;
      gio_ket_thuc: string;
      ten_khach_hang: string;
      so_dien_thoai: string;
      tong_tien: number;
      ma_don_dat: string | number;
      phut_da_da: number;
      phut_con_lai: number;
      phan_tram_tien_do: number;
      trang_thai_da: 'DANG_DA' | 'SAP_DA';
    }> = [];

    Array.from(uniqueBookingsMap.values()).forEach((matched) => {
      const matchedSan = sanBongList.find((s) => s.id === matched.ma_san || s.ten_san === matched.ten_san) || {
        id: matched.ma_san || 1,
        ten_san: matched.ten_san || 'Sân bóng',
        ten_loai: matched.ten_loai || 'Sân bóng',
        ma_loai_san: 1,
        don_gia_phut: 5000,
        trang_thai: 'SAN_SANG' as const,
      };

      const bStart = (matched.gio_bat_dau || '').substring(0, 5) || '17:00';
      const bEnd = (matched.gio_ket_thuc || '').substring(0, 5) || '18:30';
      const [sh, sm] = bStart.split(':').map(Number);
      const [eh, em] = bEnd.split(':').map(Number);
      const startTotalMin = (sh || 0) * 60 + (sm || 0);
      const endTotalMin = (eh || 0) * 60 + (em || 0);
      const curTotalMin = currentHours * 60 + currentMinutes;
      const totalDuration = Math.max(1, endTotalMin - startTotalMin);

      const phut_da_da = Math.min(totalDuration, Math.max(0, curTotalMin - startTotalMin));
      const phut_con_lai = Math.max(0, endTotalMin - curTotalMin);
      const phan_tram_tien_do = Math.min(100, Math.round((phut_da_da / totalDuration) * 100));

      activeList.push({
        san: matchedSan,
        booking: matched,
        gio_bat_dau: bStart,
        gio_ket_thuc: bEnd,
        ten_khach_hang: matched.ten_khach_hang || 'Khách đang đá',
        so_dien_thoai: matched.so_dien_thoai || '',
        tong_tien: Number(matched.tong_tien || matched.tien_san || (matchedSan.don_gia_phut * totalDuration)),
        ma_don_dat: matched.ma_don_dat || matched.id || `POS-${matchedSan.id}`,
        phut_da_da,
        phut_con_lai,
        phan_tram_tien_do,
        trang_thai_da: 'DANG_DA',
      });
    });
    // Sắp xếp: Đơn chưa thanh toán lên đầu, đơn mới nhất lên trước
    activeList.sort((a, b) => {
      // Ưu tiên 1: Đơn chưa thanh toán luôn đứng trước đơn đã thanh toán.
      const aStatus = String(a.booking?.trang_thai || '').toLowerCase().replace(/\s+/g, '_');
      const bStatus = String(b.booking?.trang_thai || '').toLowerCase().replace(/\s+/g, '_');
      const aIsPaid = a.booking?.da_thanh_toan === true ||
        aStatus.includes('da_thanh_toan') ||
        aStatus.includes('đã_thanh_toán') ||
        aStatus.includes('da_chot') ||
        aStatus.includes('đã_chốt') ||
        aStatus === 'hoan_thanh' ||
        aStatus === 'hoàn_thành';
      const bIsPaid = b.booking?.da_thanh_toan === true ||
        bStatus.includes('da_thanh_toan') ||
        bStatus.includes('đã_thanh_toán') ||
        bStatus.includes('da_chot') ||
        bStatus.includes('đã_chốt') ||
        bStatus === 'hoan_thanh' ||
        bStatus === 'hoàn_thành';
      if (aIsPaid !== bIsPaid) return aIsPaid ? 1 : -1;

      // Ưu tiên 2: Thời gian tạo mới nhất lên trước.
      const aCreatedAt = Date.parse(String(a.booking?.ngay_tao || '')) || 0;
      const bCreatedAt = Date.parse(String(b.booking?.ngay_tao || '')) || 0;
      if (aCreatedAt !== bCreatedAt) return bCreatedAt - aCreatedAt;

      // Fallback: ID lớn hơn lên trước nếu thiếu ngày tạo.
      const aId = Number(a.booking?.id || 0);
      const bId = Number(b.booking?.id || 0);
      return bId - aId;
    });

    return activeList;
  }, [sanBongList, rawBookings, historyBookings, formattedDateISO]);

  // Tất cả các ca đá có lịch trong ngày hôm nay (chưa vào sân thi đấu)
  const allTodayBookings = useMemo(() => {
    const viewingDateISO = formattedDateISO;
    const playingBookingIds = new Set(
      currentlyPlayingPitches.map((p) => String(p.ma_don_dat || p.booking?.id || p.booking?.ma_don_dat || ''))
    );

    const allSources = [...rawBookings, ...historyBookings];

    const list = allSources.filter((b) => {
      if (!b || !doesBookingBelongToSelectedCoSo(b)) return false;
      // Không đưa đơn bán lẻ dịch vụ (không có sân bóng) vào danh sách ca đặt chờ vào sân
      if (!b.ma_san || b.ma_san === 0 || String(b.ghi_chu || '').toLowerCase().includes('bán lẻ') || String(b.ghi_chu || '').toLowerCase().includes('ban le') || String(b.ten_san || '').toLowerCase().includes('quầy') || String(b.ten_loai || '').toLowerCase().includes('bán lẻ')) {
        return false;
      }
      const statusNorm = String(b.trang_thai || '').toLowerCase().replace(/\s+/g, '_');
      if (
        statusNorm === 'da_huy' ||
        statusNorm === 'đã_hủy' ||
        statusNorm === 'huy' ||
        statusNorm === 'hoan_thanh' ||
        statusNorm === 'ket_thuc'
      ) {
        return false;
      }

      // Loại bỏ đơn tạm PayOS đang chờ thanh toán (khách chưa chuyển khoản thành công)
      if (
        (b.trang_thai === 'CHO_THANH_TOAN' || b.trang_thai === 'CHUA_THANH_TOAN' || statusNorm === 'cho_thanh_toan' || statusNorm === 'chua_thanh_toan') &&
        String(b.ghi_chu || '').includes('PayOS')
      ) {
        return false;
      }

      // Khớp ngày xem (hỗ trợ cả YYYY-MM-DD, DD/MM/YYYY, ISO timestamp)
      const bDate = parseBookingDateISO(b.ngay_da);
      if (bDate && bDate !== viewingDateISO) return false;

      // Khi đã vào sân hoặc đang thi đấu: sẽ hiển thị ở danh sách Sân đang đá phía trên
      const bId = String(b.ma_don_dat || b.id || '');
      const isAlreadyInPitch =
        b.da_vao_san === 1 ||
        b.da_vao_san === true ||
        statusNorm === 'dang_da' ||
        String(b.trang_thai_vao_san || '').toUpperCase() === 'DANG_DA' ||
        (bId && playingBookingIds.has(bId));

      if (isAlreadyInPitch) return false;

      return true;
    });

    // Lọc trùng ID hoặc cùng sân + khung giờ
    const uniqueMap = new Map<string, any>();
    list.forEach((b) => {
      const bId = b.ma_don_dat || b.id;
      const key = bId
        ? `id_${bId}`
        : `slot_${b.ma_san || b.ten_san}_${b.gio_bat_dau}_${parseBookingDateISO(b.ngay_da)}`;
      if (!uniqueMap.has(key)) {
        const matchedSan = sanBongList.find((s) => s.id === b.ma_san || s.ten_san === b.ten_san);
        uniqueMap.set(key, {
          ...b,
          ten_san: b.ten_san || matchedSan?.ten_san || 'Sân bóng',
          ten_loai: b.ten_loai || matchedSan?.ten_loai || 'Sân bóng',
        });
      }
    });

    return Array.from(uniqueMap.values()).sort((a, b) => {
      const aStart = (a.gio_bat_dau || '').substring(0, 5);
      const bStart = (b.gio_bat_dau || '').substring(0, 5);
      return aStart.localeCompare(bStart);
    });
  }, [rawBookings, historyBookings, formattedDateISO, currentlyPlayingPitches, sanBongList, doesBookingBelongToSelectedCoSo]);

  // Danh sách lịch sử gộp & lọc theo điều kiện từ SQL Server & POS
  const filteredHistoryList = useMemo(() => {
    const combined: any[] = [];
    const seenIds = new Set<string | number>();

    historyBookings.forEach((item) => {
      const idKey = item.ma_don_dat || item.id;
      if (idKey && !seenIds.has(idKey)) {
        seenIds.add(idKey);
        combined.push(item);
      }
    });

    return combined.filter((item) => {
      if (!doesBookingBelongToSelectedCoSo(item)) return false;
      // 1. Lọc theo trạng thái
      if (historyFilterStatus !== 'ALL') {
        const soTienDaTra = Number(item.so_tien_da_tra || item.tien_coc_da_tra || 0);
        const tongTien = Number(item.tong_tien || item.tien_san || 0);
        const rawStatus = (item.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
        const isCancelled = rawStatus.includes('HUY');
        const isPaid = (tongTien > 0 && soTienDaTra >= tongTien) ||
          rawStatus.includes('DA_THANH_TOAN') ||
          rawStatus === 'HOAN_THANH' ||
          rawStatus.includes('ĐÃ_THANH_TOÁN');
        const isDeposit = !isPaid && (
          (soTienDaTra > 0 && soTienDaTra < tongTien) ||
          rawStatus.includes('COC') ||
          rawStatus.includes('CỌC')
        );
        const isUnpaid = !isPaid && !isDeposit && !isCancelled;

        if (historyFilterStatus === 'DA_THANH_TOAN' && !isPaid) return false;
        if (historyFilterStatus === 'DA_COC' && !isDeposit) return false;
        if (historyFilterStatus === 'CHUA_THANH_TOAN' && !isUnpaid) return false;
        if (historyFilterStatus === 'DA_HUY' && !isCancelled) return false;
      }

      // 2. Lọc theo ngày
      if (historyFilterDate) {
        const itemDate = (item.ngay_da || '').substring(0, 10);
        if (itemDate && itemDate !== historyFilterDate) {
          return false;
        }
      }

      // 3. Lọc theo từ khóa tìm kiếm
      if (historySearchKeyword.trim()) {
        const kw = historySearchKeyword.trim().toLowerCase();
        const tenKhach = (item.ten_khach_hang || '').toLowerCase();
        const sdt = (item.so_dien_thoai || '').toLowerCase();
        const tenSan = (item.ten_san || '').toLowerCase();
        const maDon = String(item.ma_don_dat || item.id || '').toLowerCase();
        if (!tenKhach.includes(kw) && !sdt.includes(kw) && !tenSan.includes(kw) && !maDon.includes(kw)) {
          return false;
        }
      }

      // 4. Lọc theo phương thức thanh toán (Tiền mặt / Chuyển khoản VietQR)
      if (historyFilterPaymentMethod !== 'ALL') {
        const pt = (item.phuong_thuc || item.hinh_thuc_thanh_toan || '').toUpperCase();
        if (historyFilterPaymentMethod === 'TIEN_MAT') {
          if (pt.includes('CHUYEN_KHOAN') || pt.includes('QR') || pt.includes('BANK') || pt.includes('VIETQR')) {
            return false;
          }
        } else if (historyFilterPaymentMethod === 'CHUYEN_KHOAN') {
          if (!pt.includes('CHUYEN_KHOAN') && !pt.includes('QR') && !pt.includes('BANK') && !pt.includes('VIETQR')) {
            return false;
          }
        }
      }

      return true;
    });
  }, [historyBookings, historyFilterStatus, historyFilterDate, historySearchKeyword, historyFilterPaymentMethod, doesBookingBelongToSelectedCoSo]);

  // Danh sách hóa đơn chờ thanh toán (CSDL SQL Server & POS)
  const pendingInvoices = useMemo(() => {
    const list: any[] = [];
    const seenIds = new Set<string | number>();

    // Lấy từ CSDL tất cả các đơn có trạng thái Chờ thanh toán / Chưa thanh toán / CHO_XAC_NHAN
    historyBookings.forEach((b: any) => {
      if (!doesBookingBelongToSelectedCoSo(b)) return;
      const st = (b.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
      if (st.includes('CHO') || st.includes('CHUA') || b.trang_thai === 'Chờ thanh toán') {
        const idKey = b.ma_don_dat || b.id;
        if (idKey && !seenIds.has(idKey)) {
          seenIds.add(idKey);
          list.push(b);
        }
      }
    });

    // Chỉ lấy từ CSDL SQL Server

    // Lọc theo phương thức thanh toán nếu có
    if (invoicesFilterPaymentMethod !== 'ALL') {
      return list.filter((item) => {
        const pt = (item.phuong_thuc || item.hinh_thuc_thanh_toan || '').toUpperCase();
        if (invoicesFilterPaymentMethod === 'TIEN_MAT') {
          return !pt.includes('CHUYEN_KHOAN') && !pt.includes('QR') && !pt.includes('BANK') && !pt.includes('VIETQR');
        } else if (invoicesFilterPaymentMethod === 'CHUYEN_KHOAN') {
          return pt.includes('CHUYEN_KHOAN') || pt.includes('QR') || pt.includes('BANK') || pt.includes('VIETQR');
        }
        return true;
      });
    }

    return list;
  }, [historyBookings, invoicesFilterPaymentMethod, doesBookingBelongToSelectedCoSo]);

  // Tải ma trận lịch đặt sân thực tế theo ngày
  const fetchLichSan = useCallback(async (ngayISO: string, currentSanList: SanBong[]) => {
    if (!currentSanList || currentSanList.length === 0) return;
    setIsRefreshing(true);
    try {
      const [res, lockRes] = await Promise.all([
        fetch(`${API_BASE_URL}/dat-san/lich-san?ngay_da=${ngayISO}`),
        fetch(`${API_BASE_URL}/dat-san/khoa-khung-gio?ngay_khoa=${ngayISO}`)
      ]);
      const data = await res.json();
      const bookings = data.success && Array.isArray(data.data) ? data.data : [];
      setRawBookings(bookings);
      const lockJson = await lockRes.json();
      setLockedTimeSlots(lockJson?.success && Array.isArray(lockJson.data) ? lockJson.data : []);

      const newGrid: Record<string, SlotLichSan> = {};
      const activeSlots = timeSlotsList.length > 0 ? timeSlotsList : DEFAULT_TIME_SLOTS;

      currentSanList.forEach((san) => {
        activeSlots.forEach((slot) => {
          const key = `${san.id}_${slot.start}`;

          const matchedBooking = bookings.find((b: any) => {
            if (!b || b.ma_san !== san.id) return false;
            const validStatus = ['DA_THANH_TOAN', 'DA_COC', 'DANG_DA', 'DA_CHOT', 'Da Thanh Toan', 'DA_DAT', 'Đã thanh toán', 'Đã cọc', 'Đang đá', 'Đã chốt', 'Đã đặt'];
            if (!validStatus.includes(b.trang_thai)) return false;
            const bStart = (b.gio_bat_dau || '').substring(0, 5);
            const bEnd = (b.gio_ket_thuc || '').substring(0, 5);
            return isTimeOverlapping(slot.start, slot.end, bStart, bEnd);
          });

          let trangThai: TrangThaiSlot = 'TRONG';
          let khachHang = '';
          let phone = '';
          let maDon: number | undefined = undefined;
          let bStartDon: string | undefined = undefined;
          let bEndDon: string | undefined = undefined;

          if (matchedBooking) {
            trangThai = 'DA_CHOT';
            khachHang = matchedBooking.ten_khach_hang || 'Khách đã đặt';
            phone = matchedBooking.so_dien_thoai || '';
            maDon = matchedBooking.id || matchedBooking.ma_don_dat;
            bStartDon = (matchedBooking.gio_bat_dau || '').substring(0, 5);
            bEndDon = (matchedBooking.gio_ket_thuc || '').substring(0, 5);
          }

          const donGiaPhut = Number(san.don_gia_phut) || 5000;
          const giaApDung = 30 * donGiaPhut;

          newGrid[key] = {
            ma_san: san.id,
            gio_bat_dau: slot.start,
            gio_ket_thuc: slot.end,
            trang_thai: trangThai,
            ten_khach_hang: khachHang,
            so_dien_thoai: phone,
            ma_don_dat: maDon,
            gio_bat_dau_don: bStartDon,
            gio_ket_thuc_don: bEndDon,
            gia_ap_dung: giaApDung,
          };
        });
      });

      setGridSlots(newGrid);
    } catch (err) {
      console.error('Lỗi khi tải lịch sân:', err);
    } finally {
      setIsRefreshing(false);
      setIsLoadingData(false);
    }
  }, [timeSlotsList]);

  // Nạp toàn bộ dữ liệu ban đầu từ CSDL SQL Server
  useEffect(() => {
    const initData = async () => {
      setIsLoadingData(true);
      const [, , , sanCount] = await Promise.all([
        fetchUsers(),
        fetchCoSo(),
        fetchLoaiSan(),
        fetchSanBong(),
        fetchKhungGio(),
        fetchDichVu(),
        fetchVouchers(),
        fetchHistory(),
      ]);
      if (!sanCount) {
        setIsLoadingData(false);
      }
    };
    initData();
  }, [fetchHistory]);

  // Kiểm tra quyền POS theo gói cơ sở từ SQL Server Procedure (dbo.sp_KiemTraQuyenPOS)
  useEffect(() => {
    if (isAuthChecking || !currentUser || !isCoSoLoaded) return;
    const r = (currentUser?.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
    const mv = (currentUser as any)?.MaVaiTro;
    const isAdmin = r === 'ADMIN' || r === 'QUAN_TRI_VIEN' || mv === 1;
    if (isAdmin) {
      setServerPosAccess({ checked: true, allowed: true, allowVoucher: true });
      return;
    }

    let cancelled = false;
    const coSoParam = selectedCoSoId !== 'ALL' && coSoList.some((c) => Number(c.id) === Number(selectedCoSoId))
      ? `&ma_co_so=${selectedCoSoId}`
      : '';
    fetch(`${API_BASE_URL}/co-so/kiem-tra-pos?ma_nguoi_dung=${currentUser.id}${coSoParam}`)
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        if (json?.success && json?.data) {
          setServerPosAccess({
            checked: true,
            allowed: Boolean(json.data.duoc_truy_cap),
            allowVoucher: json.data.duoc_dung_voucher !== undefined ? Boolean(json.data.duoc_dung_voucher) : true,
            reason: json.data.ly_do || '',
            packageName: json.data.ten_goi || ''
          });
        } else {
          setServerPosAccess({ checked: true, allowed: false, allowVoucher: false, reason: json?.message || 'Không đủ điều kiện truy cập POS.' });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setServerPosAccess({ checked: true, allowed: true, allowVoucher: true });
        }
      });

    return () => { cancelled = true; };
  }, [isAuthChecking, currentUser?.id, isCoSoLoaded, selectedCoSoId, coSoList.length]);

  // Cập nhật ma trận lịch khi danh sách sân hoặc ngày thay đổi
  useEffect(() => {
    if (sanBongList.length > 0) {
      fetchLichSan(formattedDateISO, sanBongList);
    }
  }, [formattedDateISO, sanBongList, fetchLichSan]);

  // Khi đổi cơ sở đang xem: tải lại Dịch vụ, Voucher theo cơ sở và dọn giỏ POS cũ để không lẫn cơ sở
  const prevCoSoRef = useRef<number | 'ALL'>(selectedCoSoId);
  useEffect(() => {
    if (!isCoSoLoaded) return;
    void fetchDichVu(selectedCoSoId);
    void fetchVouchers(selectedCoSoId);
    if (prevCoSoRef.current !== selectedCoSoId) {
      prevCoSoRef.current = selectedCoSoId;
      setAppliedVoucher(null);
      setSelectedSlots([]);
      setSelectedPitches([]);
      setSelectedServices([]);
      setLoadedBookingState(null);
    }
  }, [selectedCoSoId, isCoSoLoaded]);

  // Tải lịch sử khi chuyển sang tab history
  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory();
    }
  }, [activeTab, fetchHistory]);

  // Tải danh sách voucher khi mở tab Giảm giá (chỉ khi cơ sở đạt Gói 3 hoặc Admin)
  useEffect(() => {
    const r = (currentUser?.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
    const mv = (currentUser as any)?.MaVaiTro;
    const isAdmin = r === 'ADMIN' || r === 'QUAN_TRI_VIEN' || mv === 1;
    const curCoSo = selectedCoSoId !== 'ALL' ? coSoList.find((c) => Number(c.id) === Number(selectedCoSoId)) || coSoList[0] : coSoList[0];
    const expired = Boolean(curCoSo?.ngay_het_han_goi && new Date(curCoSo.ngay_het_han_goi).getTime() < Date.now());
    const locked = !isAdmin && (
      (serverPosAccess.checked && serverPosAccess.allowVoucher === false) ||
      (Boolean(curCoSo) && (Number(curCoSo.co_voucher ?? 0) === 0 || expired))
    );
    if (locked) {
      if (appliedVoucher) setAppliedVoucher(null);
      if (activeTab === 'discounts') setActiveTab('home');
      return;
    }
    if (activeTab === 'discounts') {
      fetchVouchers();
    }
  }, [activeTab, serverPosAccess, selectedCoSoId, coSoList]);

  // -------------------------------------------------------------
  // KẾT NỐI REAL-TIME SOCKET.IO ĐỒNG BỘ 100% VỚI WEB VÀ APP
  // -------------------------------------------------------------
  useEffect(() => {
    const socket: Socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      timeout: 10000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('⚡ [Management System]: Đã kết nối Real-time Socket server:', socket.id);
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
    });

    socket.on('slots_updated', (updatedSlots: string[]) => {
      setLockedSlots(updatedSlots || []);
    });

    socket.on('service_updated', () => {
      fetchDichVu();
    });

    socket.on('data_updated', () => {
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
      fetchDichVu();
    });

    socket.on('booking_updated', (data?: any) => {
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
      if (data?.ten_khach_hang || data?.ma_don_dat) {
        const notif: POSNotification = {
          id: `book_${Date.now()}_${Math.random()}`,
          title: '⚡ Cập Nhật Lịch Đặt Sân',
          message: `Đơn đặt sân #${data.ma_don_dat || 'POS'} của ${data.ten_khach_hang || 'khách hàng'} vừa được cập nhật.`,
          time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
          isRead: false,
          type: 'booking',
        };
        setNotifications((prev) => [notif, ...prev.slice(0, 29)]);
      }
    });

    socket.on('payment_success', (data?: any) => {
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();

      const amount = data?.so_tien || data?.tong_tien || data?.amount || 0;
      const customer = data?.ten_khach_hang || data?.customerName || 'Khách hàng';
      const orderCode = data?.ma_don_dat || data?.id || data?.orderId || 'HD';

      const notif: POSNotification = {
        id: `pay_${Date.now()}_${Math.random()}`,
        title: '💰 Nhận Chuyển Khoản Thành Công!',
        message: `Khách hàng ${customer} vừa chuyển khoản ${amount ? Number(amount).toLocaleString('vi-VN') + 'đ' : ''
          } cho đơn #${orderCode}.`,
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        isRead: false,
        amount: Number(amount),
        type: 'payment',
      };

      setNotifications((prev) => [notif, ...prev.slice(0, 29)]);
      playNotificationChime();
      setCustomerSearchAlert(`💰 ${customer} đã chuyển khoản ${amount ? Number(amount).toLocaleString('vi-VN') + 'đ' : ''} thành công!`);
      setTimeout(() => setCustomerSearchAlert(null), 5000);
    });

    // CƠ CHẾ DỰ PHÒNG THÔNG MINH CHO MÔI TRƯỜNG VERCEL / SERVERLESS:
    // Tự động đồng bộ mỗi 5 giây và khi người dùng quay lại tab (Window Focus)
    const syncInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        fetchLichSan(formattedDateISO, sanBongList);
      }
    }, 5000);

    const handleWindowFocus = () => {
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', handleWindowFocus);
      document.addEventListener('visibilitychange', handleWindowFocus);
    }

    return () => {
      socket.disconnect();
      clearInterval(syncInterval);
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleWindowFocus);
        document.removeEventListener('visibilitychange', handleWindowFocus);
      }
    };
  }, [formattedDateISO, sanBongList, fetchLichSan, fetchHistory]);

  // Giữ ref cho các danh sách để tránh re-render lặp vô tận trong timer
  const rawBookingsRef = useRef<any[]>([]);
  rawBookingsRef.current = rawBookings;
  const historyBookingsRef = useRef<any[]>([]);
  historyBookingsRef.current = historyBookings;
  const syncOrdersRef = useRef<any[]>([]);
  syncOrdersRef.current = syncOrders;
  const updateSyncOrderStatusRef = useRef(updateSyncOrderStatus);
  updateSyncOrderStatusRef.current = updateSyncOrderStatus;

  // -------------------------------------------------------------
  // AUTO-CLEANUP: Tự động đánh dấu trận đấu kết thúc khi hết giờ (KHÔNG XÓA HÓA ĐƠN TRONG CSDL)
  // -------------------------------------------------------------
  const cleanupExpiredOrders = useCallback(async () => {
    const now = new Date();

    const isExpiredPlayingOrder = (order: any) => {
      const status = String(order.trang_thai || '').toLowerCase();
      const isPlaying =
        status === 'dang_da' ||
        order.da_vao_san === true ||
        order.da_vao_san === 1 ||
        String(order.trang_thai_vao_san || '').toUpperCase() === 'DANG_DA';

      if (
        !isPlaying ||
        status === 'ket_thuc' ||
        status === 'hoan_thanh' ||
        status === 'da_huy' ||
        status === 'đã hủy'
      ) {
        return false;
      }

      const timeRange = String(order.khung_gio || '').match(
        /(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/
      );
      const endTime = timeRange?.[2] || String(order.gio_ket_thuc || '').match(/\d{1,2}:\d{2}/)?.[0];
      if (!endTime) return false;

      const [endHour, endMinute] = endTime.split(':').map(Number);
      if (!Number.isInteger(endHour) || !Number.isInteger(endMinute) || endHour > 23 || endMinute > 59) {
        return false;
      }

      const todayDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const rawOrderDate = String(order.ngay_da || '').trim();
      const slashDate = rawOrderDate.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      const orderDate = slashDate
        ? `${slashDate[3]}-${slashDate[2].padStart(2, '0')}-${slashDate[1].padStart(2, '0')}`
        : rawOrderDate.substring(0, 10);
      if (orderDate && orderDate > todayDate) return false;
      if (orderDate && orderDate < todayDate) return true;

      const endDate = new Date(now);
      endDate.setHours(endHour, endMinute, 0, 0);
      return now >= endDate;
    };

    setRawBookings((prevOrders) => {
      let changed = false;
      const updated = prevOrders.map((order) => {
        if (isExpiredPlayingOrder(order)) {
          changed = true;
          return { ...order, trang_thai: 'hoan_thanh' };
        }
        return order;
      });
      return changed ? updated : prevOrders;
    });

    setHistoryBookings((prevOrders) => {
      let changed = false;
      const updated = prevOrders.map((order) => {
        if (isExpiredPlayingOrder(order)) {
          changed = true;
          return { ...order, trang_thai: 'hoan_thanh' };
        }
        return order;
      });
      return changed ? updated : prevOrders;
    });

    syncOrdersRef.current.forEach((order) => {
      if (isExpiredPlayingOrder(order)) {
        updateSyncOrderStatusRef.current(order.id || order.ma_don_dat, 'hoan_thanh');
      }
    });
  }, []);

  useEffect(() => {
    const autoCleanupInterval = setInterval(() => {
      void cleanupExpiredOrders();
    }, 60000);

    const initialTimer = setTimeout(() => {
      void cleanupExpiredOrders();
    }, 1000);

    return () => {
      clearInterval(autoCleanupInterval);
      clearTimeout(initialTimer);
    };
  }, [cleanupExpiredOrders]);

  // Đăng nhập thành công từ modal
  const handleLoginSuccess = (userData: AuthUser) => {
    setCurrentUser(userData);
    setIsLoginModalOpen(false);
    setIsSettingsOpen(false);
  };

  // Đăng xuất và chuyển hướng ra trang chủ
  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('token');
      localStorage.removeItem('auth_user');
      localStorage.removeItem('soccer_current_user');
      window.dispatchEvent(new Event('app:logout'));
    }
    setCurrentUser(null);
    setIsSettingsOpen(false);
    router.push('/');
  };

  const isAuthorized = Boolean(currentUser && checkIsAuthorizedRole(currentUser));

  // Tên cơ sở đang chọn
  const currentCoSoName = useMemo(() => {
    if (selectedCoSoId === 'ALL') return 'Tất cả cơ sở';
    const found = coSoList.find((c) => c.id === selectedCoSoId);
    return found ? found.ten_co_so : 'Cơ sở Lạc Hồng';
  }, [selectedCoSoId, coSoList]);

  // Danh sách sân sau lọc
  const filteredSanList = useMemo(() => {
    return sanBongList.filter((san) => {
      const matchCoSo = selectedCoSoId === 'ALL' || san.ma_co_so === selectedCoSoId;
      const matchLoai = filterLoaiSan === 'ALL' || san.ten_loai === filterLoaiSan;
      const matchSan = filterSanId === 'ALL' || String(san.id) === filterSanId;
      const matchSearch = !searchKeyword.trim() ||
        san.ten_san.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        san.ten_loai.toLowerCase().includes(searchKeyword.toLowerCase());
      return matchCoSo && matchLoai && matchSan && matchSearch;
    });
  }, [sanBongList, selectedCoSoId, filterLoaiSan, filterSanId, searchKeyword]);

  // Lọc danh sách khung giờ theo ngày đang xem (currentDate) và giờ mở/đóng cửa của cơ sở đang chọn
  const availableTimeSlots = useMemo(() => {
    const rawSlots = timeSlotsList.length > 0 ? timeSlotsList : DEFAULT_TIME_SLOTS;
    if (!currentDate) return [];

    const activeCoSo = selectedCoSoId !== 'ALL'
      ? coSoList.find((c) => Number(c.id) === Number(selectedCoSoId))
      : null;
    const toMin = (t?: string | null, fallback = 0) => {
      if (!t) return fallback;
      const clean = String(t).trim().slice(0, 5);
      if (clean === '24:00') return 24 * 60;
      const [h, m] = clean.split(':').map(Number);
      return Number.isFinite(h) ? h * 60 + (Number.isFinite(m) ? m : 0) : fallback;
    };
    const openMin = activeCoSo ? toMin(activeCoSo.gio_mo_cua || '06:00', 360) : 0;
    const closeMin = activeCoSo ? toMin(activeCoSo.gio_dong_cua || '23:00', 24 * 60) : 24 * 60;

    const facilitySlots = rawSlots.filter((slot) => {
      const sMin = toMin(slot.start, 0);
      const eMin = toMin(slot.end, 24 * 60);
      return sMin >= openMin && eMin <= closeMin;
    });

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const selectedDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate()).getTime();

    // 1. Nếu ngày đang xem là ngày trong quá khứ -> Không hiển thị khung giờ
    if (selectedDay < today) {
      return [];
    }

    // 2. Nếu ngày đang xem là HÔM NAY -> Tự động ẩn hoàn toàn toàn bộ các ca giờ đã bắt đầu hoặc trôi qua trong quá khứ
    if (selectedDay === today) {
      return facilitySlots.filter((slot) => {
        const [startHourStr, startMinStr] = slot.start.split(':');
        const slotStartMinutes = parseInt(startHourStr, 10) * 60 + parseInt(startMinStr || '0', 10);
        return slotStartMinutes >= currentMinutesTick;
      });
    }

    // 3. Nếu là ngày tương lai -> Hiển thị đầy đủ tất cả khung giờ trong giờ hoạt động của cơ sở
    return facilitySlots;
  }, [currentDate, timeSlotsList, currentMinutesTick, selectedCoSoId, coSoList]);

  // Thống kê nhanh hôm nay (theo cơ sở đang chọn)
  const statsSummary = useMemo(() => {
    const scopedPitches = sanBongList.filter((s) => selectedCoSoId === 'ALL' || Number(s.ma_co_so) === Number(selectedCoSoId));
    const totalPitches = scopedPitches.length;
    const scopedPitchIds = new Set(scopedPitches.map((s) => Number(s.id)));
    let bookedSlotsCount = 0;
    let totalSlotsCount = 0;

    Object.values(gridSlots).forEach((slot) => {
      if (!scopedPitchIds.has(Number(slot.ma_san))) return;
      totalSlotsCount++;
      if (slot.trang_thai === 'DA_CHOT') {
        bookedSlotsCount++;
      }
    });

    const bookedPitchesSet = new Set(
      rawBookings.filter((b) => scopedPitchIds.has(Number(b.ma_san))).map((b) => b.ma_san)
    );
    const activePitchesCount = bookedPitchesSet.size;
    const availablePitchesCount = Math.max(0, totalPitches - activePitchesCount);

    return {
      totalPitches,
      activePitchesCount,
      availablePitchesCount,
      bookedSlotsCount,
      totalSlotsCount,
    };
  }, [sanBongList, selectedCoSoId, gridSlots, rawBookings]);

  // Render lịch popup
  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => {
    const d = new Date(year, month, 1).getDay();
    return d === 0 ? 6 : d - 1;
  };

  const handleMonthChange = (direction: 'prev' | 'next') => {
    setCalendarViewDate((prev) => {
      const newDate = new Date(prev);
      newDate.setMonth(newDate.getMonth() + (direction === 'prev' ? -1 : 1));
      const now = new Date();
      // Không cho phép lùi về tháng trước tháng hiện tại
      if (direction === 'prev') {
        const isPastMonth = newDate.getFullYear() < now.getFullYear() ||
          (newDate.getFullYear() === now.getFullYear() && newDate.getMonth() < now.getMonth());
        if (isPastMonth) return prev;
      }
      return newDate;
    });
  };

  const handleSelectCalendarDate = (day: number) => {
    const selected = new Date(calendarViewDate.getFullYear(), calendarViewDate.getMonth(), day);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(selected.getFullYear(), selected.getMonth(), selected.getDate());
    if (target < today) return; // Chặn ngày quá khứ
    handleClearOrder();
    setCurrentDate(selected);
    setIsCalendarOpen(false);
  };

  const renderCalendarDays = () => {
    const year = calendarViewDate.getFullYear();
    const month = calendarViewDate.getMonth();
    const totalDays = getDaysInMonth(year, month);
    const startOffset = getFirstDayOfMonth(year, month);
    const daysArray = [];

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    for (let i = 0; i < startOffset; i++) {
      daysArray.push(<div key={`empty-${i}`} className="h-8 w-8 flex items-center justify-center text-xs opacity-20">-</div>);
    }

    for (let d = 1; d <= totalDays; d++) {
      const cellDate = new Date(year, month, d);
      const isPast = cellDate < today;
      const isSelected = currentDate.getDate() === d && currentDate.getMonth() === month && currentDate.getFullYear() === year;
      const isToday = now.getDate() === d && now.getMonth() === month && now.getFullYear() === year;

      daysArray.push(
        <button
          key={`day-${d}`}
          type="button"
          disabled={isPast}
          onClick={() => !isPast && handleSelectCalendarDate(d)}
          className={`h-8 w-8 rounded-xl text-xs font-bold flex items-center justify-center transition-all ${isPast
            ? 'opacity-25 cursor-not-allowed text-slate-600 pointer-events-none'
            : isSelected
              ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30 scale-105'
              : isToday
                ? 'border border-emerald-500 text-emerald-500 font-bold hover:bg-emerald-500/10 cursor-pointer'
                : isDarkMode
                  ? 'text-slate-200 hover:bg-slate-800 cursor-pointer'
                  : 'text-slate-700 hover:bg-slate-100 cursor-pointer'
            }`}
        >
          {d}
        </button>
      );
    }
    return daysArray;
  };

  // -------------------------------------------------------------
  // POS LOGIC: CHỌN NHIỀU SÂN & DỊCH VỤ VÀO GIỎ HÀNG 25%
  // -------------------------------------------------------------

  // Chuyển đổi slotId nội bộ POS sang định dạng key của backend: {ngay}_{sanId}_{gio}
  const toSocketSlotKey = (sanId: number, gioStart: string) =>
    `${formattedDateISO}_${sanId}_${gioStart}`;

  // Tính khoảng cách phút giữa 2 mốc giờ "HH:mm"
  const calculateMinutesDiff = (start: string, end: string): number => {
    if (!start || !end) return 0;
    const [h1, m1] = start.split(':').map(Number);
    const [h2, m2] = end.split(':').map(Number);
    const diff = (h2 * 60 + (m2 || 0)) - (h1 * 60 + (m1 || 0));
    return diff > 0 ? diff : 0;
  };

  // Tính toán cộng thêm phút vào mốc giờ "HH:mm" (24h)
  const addMinutesToTimeStr = (timeStr: string, minutes: number): string => {
    if (!timeStr) return '17:00';
    const [h, m] = timeStr.split(':').map(Number);
    const total = (h || 0) * 60 + (m || 0) + minutes;
    const clamped = Math.min(23 * 60 + 59, Math.max(0, total));
    const newH = Math.floor(clamped / 60);
    const newM = clamped % 60;
    return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
  };

  // Tìm mốc giờ bắt đầu của ca đặt tiếp theo trên cùng sân (sau một mốc giờ hiện tại)
  const getNextBookingStartTime = (pitchId: number, afterTime: string, excludeId?: any): string => {
    const targetSanId = Number(pitchId);
    const excludeStr = String(excludeId || editingInvoiceId || loadedBookingState?.id || '');

    let earliest = '23:59';
    rawBookings.forEach((b: any) => {
      if (Number(b.ma_san) !== targetSanId) return;
      const bId = String(b.id || b.ma_don_dat || '');
      if (excludeStr && bId === excludeStr) return;
      const st = String(b.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
      if (st === 'DA_HUY' || st === 'HOAN_THANH' || st === 'KET_THUC' || st === 'HUY') return;
      const bStart = (b.gio_bat_dau || '').substring(0, 5);
      if (bStart >= afterTime && bStart < earliest) {
        earliest = bStart;
      }
    });
    return earliest;
  };

  // Kiểm tra trùng lịch của một sân trong khoảng thời gian [start, end]
  const checkPitchTimeConflict = (pitchId: number, start: string, end: string, excludeId?: any): { hasConflict: boolean; conflictingBooking?: any } => {
    const targetId = Number(pitchId);
    const excludeStr = String(excludeId || editingInvoiceId || loadedBookingState?.id || '');

    for (const b of rawBookings) {
      if (Number(b.ma_san) !== targetId) continue;
      const bId = String(b.id || b.ma_don_dat || '');
      if (excludeStr && bId === excludeStr) continue;
      const validStatus = ['DA_THANH_TOAN', 'DA_COC', 'DANG_DA', 'DA_CHOT', 'Da Thanh Toan', 'DA_DAT', 'Đã thanh toán', 'Đã cọc', 'Đang đá', 'Đã chốt', 'Đã đặt'];
      if (!validStatus.includes(b.trang_thai)) continue;
      const bStart = (b.gio_bat_dau || '').substring(0, 5);
      const bEnd = (b.gio_ket_thuc || '').substring(0, 5);
      if (isTimeOverlapping(start, end, bStart, bEnd)) {
        return { hasConflict: true, conflictingBooking: b };
      }
    }
    return { hasConflict: false };
  };

  // Tìm danh sách các sân còn trống hoàn toàn trong khung giờ [startTime, endTime]
  const getAvailablePitchesAtTime = (startTime: string, endTime: string, currentSanId?: number): SanBong[] => {
    return sanBongList.filter((s) => {
      if (currentSanId && s.id === currentSanId) return false;
      const conflict = checkPitchTimeConflict(s.id, startTime, endTime);
      return !conflict.hasConflict;
    });
  };

  // Đồng bộ danh sách các sân đã chọn với các slot 30m và phát tín hiệu khóa Real-time (Màu cam)
  const syncPitchesAndSlots = useCallback((pitches: SelectedPitchOrder[]) => {
    setSelectedPitches(pitches);

    if (pitches.length === 0) {
      setSelectedSlots([]);
      if (socketRef.current?.connected) {
        socketRef.current.emit('unlock_all');
      }
      return;
    }

    const allSlots: SelectedSlotItem[] = [];
    const socketKeys: string[] = [];

    pitches.forEach((p) => {
      const overlapping = availableTimeSlots.filter((s) =>
        isTimeOverlapping(s.start, s.end, p.startTime, p.endTime)
      );
      const pricePerSlot = (Number(p.pitch.don_gia_phut) || 3000) * 30;
      overlapping.forEach((s) => {
        allSlots.push({
          id: `pitch_${p.pitch.id}_${s.start}`,
          ten_san: p.pitch.ten_san,
          gio_da: `${s.start} - ${s.end}`,
          gia_tien: pricePerSlot,
        });
        socketKeys.push(`${formattedDateISO}_${p.pitch.id}_${s.start}`);
      });
    });

    setSelectedSlots(allSlots);

    // Emit lock_slots to Socket.IO để tất cả màn hình POS và Trang chủ đổi sang TẠM KHÓA (MÀU CAM)
    if (socketRef.current?.connected) {
      socketRef.current.emit('lock_slots', socketKeys);
    }
  }, [availableTimeSlots, formattedDateISO]);


  const handleClearOrder = () => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('unlock_all');
    }
    setSelectedPitches([]);
    setSelectedSlots([]);
    setSelectedServices([]);
    setCustomerName('');
    setCustomerPhone('');
    setEditingInvoiceId(null);
    setLoadedBookingState(null);
    setIsCustomTimeActive(false);
    setCustomStartTime('');
    setCustomEndTime('');
    setPaymentMethod('TIEN_MAT');
    setAppliedVoucher(null);
    setCustomVoucherInput('');
  };

  const totalPitchPrice = useMemo(() => {
    return selectedPitches.reduce((sum, p) => sum + p.price, 0);
  }, [selectedPitches]);

  const totalServicePrice = useMemo(() => {
    return selectedServices.reduce((sum, item) => sum + item.don_gia * item.so_luong, 0);
  }, [selectedServices]);

  // Tính số tiền giảm giá thực tế (Voucher / Chiết khấu)
  const discountAmount = useMemo(() => {
    if (!appliedVoucher) return 0;
    const rawTotal = (selectedPitches.length === 0 && !loadedBookingState)
      ? totalServicePrice
      : (totalPitchPrice + totalServicePrice);
    if (rawTotal <= 0) return 0;
    let discount = 0;
    if (appliedVoucher.loai_giam === 'PHAN_TRAM') {
      discount = Math.round((rawTotal * appliedVoucher.gia_tri_giam) / 100);
      if (appliedVoucher.giam_toi_da && appliedVoucher.giam_toi_da > 0) {
        discount = Math.min(discount, appliedVoucher.giam_toi_da);
      }
    } else {
      discount = appliedVoucher.gia_tri_giam;
    }
    return Math.min(discount, rawTotal);
  }, [appliedVoucher, selectedPitches.length, loadedBookingState, totalPitchPrice, totalServicePrice]);

  const grandTotal = useMemo(() => {
    const raw = totalPitchPrice + totalServicePrice;
    return Math.max(0, raw - discountAmount);
  }, [totalPitchPrice, totalServicePrice, discountAmount]);

  // Kiểm tra đơn đã thanh toán đủ hay chưa
  const isOrderFullyPaid = useMemo(() => {
    if (!loadedBookingState) return false;
    if (loadedBookingState.isPaid) return true;
    const soTienDaTra = Number(loadedBookingState.so_tien_da_tra || 0);
    const tongTien = Number(loadedBookingState.tong_tien || grandTotal || 0);
    if (soTienDaTra > 0 && soTienDaTra >= tongTien) return true;
    const rawSt = (loadedBookingState.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
    if (rawSt.includes('DA_THANH_TOAN') || rawSt.includes('THANH_TOAN') || rawSt === 'HOAN_THANH') return true;
    return false;
  }, [loadedBookingState, grandTotal]);

  // Số tiền thực tế cần thanh toán:
  // - Nếu đơn bán lẻ (không sân): totalServicePrice - discountAmount
  // - Nếu đơn có sân hoặc dịch vụ: Số tiền còn lại = grandTotal - soTienDaTra
  const amountDueToPay = useMemo(() => {
    if (selectedPitches.length === 0 && !loadedBookingState) {
      return Math.max(0, totalServicePrice - discountAmount);
    }

    const soTienDaTra = Number(loadedBookingState?.so_tien_da_tra || 0);
    return Math.max(0, grandTotal - soTienDaTra);
  }, [grandTotal, loadedBookingState, selectedPitches.length, totalServicePrice, discountAmount]);

  const checkVoucherAllowedForCoSo = (): boolean => {
    const r = (currentUser?.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
    const mv = (currentUser as any)?.MaVaiTro;
    const isAdmin = r === 'ADMIN' || r === 'QUAN_TRI_VIEN' || mv === 1;
    if (isAdmin) return true;
    const cs = selectedCoSoId !== 'ALL' ? coSoList.find((c) => Number(c.id) === Number(selectedCoSoId)) || coSoList[0] : coSoList[0];
    if (!cs) return true;
    if (cs.ngay_het_han_goi && new Date(cs.ngay_het_han_goi).getTime() < Date.now()) {
      showToast(`Gói phần mềm của cơ sở "${cs.ten_co_so}" đã hết hạn.`, 'warning', 'Hết Hạn Gói');
      return false;
    }
    if (Number(cs.co_voucher ?? 1) === 0) {
      showToast(`Tính năng Voucher chỉ mở ở Gói 3 - Toàn Diện (cơ sở đang dùng ${cs.ten_goi || 'Gói thấp hơn'}).`, 'warning', 'Cần Nâng Cấp Gói 3');
      return false;
    }
    return true;
  };

  // Xử lý áp dụng voucher trực tiếp từ danh sách CSDL

  const hasAddedExtraServices = useMemo(() => {
    if (!loadedBookingState) return false;
    const initial = loadedBookingState.initialServices || [];
    for (const cur of selectedServices) {
      const match = initial.find((s) => s.id === cur.id || s.ten_dich_vu === cur.ten_dich_vu);
      const paidQty = Number(match?.so_luong_da_tra ?? (isOrderFullyPaid ? match?.so_luong : 0) ?? 0);
      if (!match || cur.so_luong > paidQty) {
        return true;
      }
    }
    return false;
  }, [loadedBookingState, isOrderFullyPaid, selectedServices]);

  // Xử lý khi bấm nút "VÀO SÂN" (khi khách đã thanh toán đủ)
  // Xử lý khi bấm nút "VÀO SÂN" (khi khách đã thanh toán đủ hoặc muốn vào sân trực tiếp)

  const getPOSAuthHeaders = () => {
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const getPOSRequestErrorMessage = (error: unknown, fallback: string): string =>
    error instanceof Error ? error.message : fallback;

  const resolvePOSFacilityId = (invoice?: Partial<DonDatSanPOS>): number | null => {
    const invoiceFacilityId = Number(invoice?.ma_co_so);
    if (Number.isInteger(invoiceFacilityId) && invoiceFacilityId > 0) return invoiceFacilityId;
    const pitchId = Number(invoice?.ma_san || selectedPitches[0]?.pitch?.id);
    const pitch = Number.isFinite(pitchId) && pitchId > 0
      ? sanBongList.find((item) => Number(item.id) === pitchId)
      : null;
    const pitchFacilityId = Number(pitch?.ma_co_so);
    if (Number.isInteger(pitchFacilityId) && pitchFacilityId > 0) return pitchFacilityId;

    if (selectedCoSoId !== 'ALL') {
      const selected = coSoList.find((item) => Number(item.id) === Number(selectedCoSoId));
      const selectedId = Number(selected?.id);
      if (Number.isInteger(selectedId) && selectedId > 0) return selectedId;
    }
    return null;
  };

  const loadPOSBankInfo = async (coSoId: number) => {
    const response = await fetch(`${API_BASE_URL}/thanh-toan/cau-hinh-co-so/${coSoId}`, {
      headers: getPOSAuthHeaders(),
    });
    const result = await response.json();
    if (!response.ok || !result.success || !result.data) {
      throw new Error(result.message || 'Không thể tải thông tin nhận tiền của cơ sở.');
    }

    const bank = result.data;
    if (!bank.ma_bin_ngan_hang || !bank.so_tai_khoan || !bank.ten_chu_tai_khoan) {
      throw new Error('Cơ sở chưa cập nhật đủ ngân hàng, số tài khoản và tên chủ tài khoản trong Dashboard Chủ sân.');
    }
    return {
      ma_co_so: coSoId,
      ten_co_so: String(bank.ten_co_so || ''),
      ten_ngan_hang: String(bank.ten_ngan_hang || bank.ma_bin_ngan_hang),
      ma_bin_ngan_hang: String(bank.ma_bin_ngan_hang),
      so_tai_khoan: String(bank.so_tai_khoan),
      ten_chu_tai_khoan: String(bank.ten_chu_tai_khoan),
    };
  };

  const generatePOSQRCode = async (
    bankInfo: Awaited<ReturnType<typeof loadPOSBankInfo>>,
    amount: number,
    memo: string
  ): Promise<string> => {
    const result = await new VietQR().genQRCodeBase64({
      bank: bankInfo.ma_bin_ngan_hang,
      accountNumber: bankInfo.so_tai_khoan,
      accountName: bankInfo.ten_chu_tai_khoan,
      amount: String(Math.round(amount)),
      memo,
      media: 'png',
    });
    const imageData = result.data.data?.qrDataURL;
    if (result.data.code !== '00' || !imageData) {
      throw new Error(result.data.desc || 'Không thể tạo mã QR chuyển khoản.');
    }
    return imageData;
  };


  const checkPitchExtension = async (bookingId: number | string, minutes: number) => {
    setIsCheckingExtend(true);
    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/kiem-tra-gia-han`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ma_don_dat: Number(bookingId),
          so_phut_them: minutes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setExtendCheckResult(data.data);
      } else {
        setExtendCheckResult(null);
        showToast(data.message || 'Lỗi khi kiểm tra gia hạn sân!', 'error');
      }
    } catch (err: any) {
      console.error('Lỗi checkPitchExtension:', err);
      showToast('Lỗi kết nối máy chủ khi kiểm tra lịch sân!', 'error');
    } finally {
      setIsCheckingExtend(false);
    }
  };


  return {
    router,
    currentDate,
    setCurrentDate,
    isCalendarOpen,
    setIsCalendarOpen,
    isSettingsOpen,
    setIsSettingsOpen,
    isLoginModalOpen,
    setIsLoginModalOpen,
    activeTab,
    setActiveTab,
    calendarViewDate,
    setCalendarViewDate,
    sanBongList,
    setSanBongList,
    loaiSanList,
    setLoaiSanList,
    dichVuList,
    setDichVuList,
    timeSlotsList,
    setTimeSlotsList,
    gridSlots,
    setGridSlots,
    lockedSlots,
    setLockedSlots,
    lockedTimeSlots,
    setLockedTimeSlots,
    rawBookings,
    setRawBookings,
    isLoadedFromStorageRef,
    isLoadingData,
    setIsLoadingData,
    isRefreshing,
    setIsRefreshing,
    coSoList,
    setCoSoList,
    isCoSoLoaded,
    setIsCoSoLoaded,
    serverPosAccess,
    setServerPosAccess,
    selectedCoSoId,
    setSelectedCoSoId,
    isFilterCoSoOpen,
    setIsFilterCoSoOpen,
    filterCoSoRef,
    filterLoaiSan,
    setFilterLoaiSan,
    filterSanId,
    setFilterSanId,
    isFilterLoaiSanOpen,
    setIsFilterLoaiSanOpen,
    isFilterSanOpen,
    setIsFilterSanOpen,
    filterLoaiSanRef,
    filterSanRef,
    searchKeyword,
    setSearchKeyword,
    historyBookings,
    setHistoryBookings,
    isLoadingHistory,
    setIsLoadingHistory,
    historyFilterStatus,
    setHistoryFilterStatus,
    historySearchKeyword,
    setHistorySearchKeyword,
    historyFilterDate,
    setHistoryFilterDate,
    selectedSlotDetail,
    setSelectedSlotDetail,
    currentUser,
    setCurrentUser,
    isAuthChecking,
    setIsAuthChecking,
    selectedSlots,
    setSelectedSlots,
    selectedPitches,
    setSelectedPitches,
    selectedServices,
    setSelectedServices,
    playingViewMode,
    setPlayingViewMode,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    userList,
    setUserList,
    customerSearchQuery,
    setCustomerSearchQuery,
    isCustomerSearchOpen,
    setIsCustomerSearchOpen,
    customerSearchAlert,
    setCustomerSearchAlert,
    selectedCustomerForHistory,
    setSelectedCustomerForHistory,
    isCustomerHistoryModalOpen,
    setIsCustomerHistoryModalOpen,
    appliedVoucher,
    setAppliedVoucher,
    voucherList,
    setVoucherList,
    customVoucherInput,
    setCustomVoucherInput,
    isCheckingVoucher,
    setIsCheckingVoucher,
    loadedBookingState,
    setLoadedBookingState,
    customStartTime,
    setCustomStartTime,
    customEndTime,
    setCustomEndTime,
    isCustomTimeActive,
    setIsCustomTimeActive,
    paymentMethod,
    setPaymentMethod,
    isCashCalculatorModalOpen,
    setIsCashCalculatorModalOpen,
    cashAmountDue,
    setCashAmountDue,
    cashReceivedInput,
    setCashReceivedInput,
    pendingCashPaymentInvoice,
    setPendingCashPaymentInvoice,
    isQRPaymentModalOpen,
    setIsQRPaymentModalOpen,
    qrAmountDue,
    setQrAmountDue,
    qrTransferContent,
    setQrTransferContent,
    qrImageData,
    setQrImageData,
    qrBankInfo,
    setQrBankInfo,
    pendingQRPaymentInvoice,
    setPendingQRPaymentInvoice,
    pendingQRPaymentAction,
    setPendingQRPaymentAction,
    qrOrderDetails,
    setQrOrderDetails,
    copiedField,
    setCopiedField,
    notifications,
    setNotifications,
    isNotificationOpen,
    setIsNotificationOpen,
    notificationRef,
    historyFilterPaymentMethod,
    setHistoryFilterPaymentMethod,
    invoicesFilterPaymentMethod,
    setInvoicesFilterPaymentMethod,
    unreadNotificationCount,
    editingInvoiceId,
    setEditingInvoiceId,
    selectedInvoiceDetail,
    setSelectedInvoiceDetail,
    selectedHistoryOrder,
    setSelectedHistoryOrder,
    isExtendingModalOpen,
    setIsExtendingModalOpen,
    extendingBooking,
    setExtendingBooking,
    extendMinutes,
    setExtendMinutes,
    extendCheckResult,
    setExtendCheckResult,
    isCheckingExtend,
    setIsCheckingExtend,
    selectedAlternativePitch,
    setSelectedAlternativePitch,
    extendPayNow,
    setExtendPayNow,
    extendPaymentMethod,
    setExtendPaymentMethod,
    isFinishMatchModalOpen,
    setIsFinishMatchModalOpen,
    matchToFinish,
    setMatchToFinish,
    isFinishingMatch,
    setIsFinishingMatch,
    isConfirmVaoSanModalOpen,
    setIsConfirmVaoSanModalOpen,
    bookingToVaoSan,
    setBookingToVaoSan,
    isProcessingVaoSan,
    setIsProcessingVaoSan,
    orderSidebarWidth,
    setOrderSidebarWidth,
    isOrderSidebarCollapsed,
    setIsOrderSidebarCollapsed,
    isResizingSidebar,
    setIsResizingSidebar,
    isCustomResizedRef,
    currentMinutesTick,
    setCurrentMinutesTick,
    toastMessage,
    setToastMessage,
    showToast,
    socketRef,
    calendarRef,
    settingsRef,
    customerSearchRef,
    formattedDateISO,
    checkIsAuthorizedRole,
    getDisplayRole,
    loadUserFromStorage,
    formatVietnameseDate,
    handlePrevDay,
    handleNextDay,
    fetchUsers,
    fetchLoaiSan,
    getChuSanFilterUser,
    fetchCoSo,
    fetchSanBong,
    fetchDichVu,
    fetchVouchers,
    fetchKhungGio,
    fetchHistory,
    allKnownCustomers,
    filteredCustomers,
    handleSelectCustomer,
    handleApplyCustomSearch,
    customerHistoryList,
    handleSelectCustomerHistoryBookingToOrder,
    isBookingPaid,
    doesBookingBelongToSelectedCoSo,
    currentlyPlayingPitches,
    allTodayBookings,
    filteredHistoryList,
    pendingInvoices,
    fetchLichSan,
    prevCoSoRef,
    rawBookingsRef,
    historyBookingsRef,
    syncOrdersRef,
    updateSyncOrderStatusRef,
    cleanupExpiredOrders,
    handleLoginSuccess,
    handleLogout,
    isAuthorized,
    currentCoSoName,
    filteredSanList,
    availableTimeSlots,
    statsSummary,
    getDaysInMonth,
    getFirstDayOfMonth,
    handleMonthChange,
    handleSelectCalendarDate,
    renderCalendarDays,
    toSocketSlotKey,
    calculateMinutesDiff,
    addMinutesToTimeStr,
    getNextBookingStartTime,
    checkPitchTimeConflict,
    getAvailablePitchesAtTime,
    syncPitchesAndSlots,
    handleClearOrder,
    totalPitchPrice,
    totalServicePrice,
    discountAmount,
    grandTotal,
    isOrderFullyPaid,
    amountDueToPay,
    checkVoucherAllowedForCoSo,
    hasAddedExtraServices,
    getPOSAuthHeaders,
    getPOSRequestErrorMessage,
    resolvePOSFacilityId,
    loadPOSBankInfo,
    generatePOSQRCode,
    checkPitchExtension,
    syncOrders,
    addSyncOrder,
    updateSyncOrderStatus,
    isDarkMode,
    setIsDarkMode,
    toggleTheme
  };
}

export type PosState = ReturnType<typeof usePosState>;
