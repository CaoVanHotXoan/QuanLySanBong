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
import Login, { AuthUser } from '../pages/Login/login';
import { useBookingSync } from '../hooks/useBookingSync';
import { useAppTheme } from '../hooks/useAppTheme';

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
} from '../utils/posHelpers';

export function usePosSystem() {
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

  // Tổng hợp danh sách khách hàng từ Bảng Nguoi_Dung & Lịch sử Đơn Đặt Sân CSDL
  const allKnownCustomers = useMemo(() => {
    const map = new Map<string, { id?: number; ho_ten: string; so_dien_thoai: string; email?: string; vai_tro?: string; source: string; anh_dai_dien?: string }>();

    // 1. Thêm từ CSDL Nguoi_Dung
    userList.forEach((u) => {
      if (u.ho_ten || u.so_dien_thoai) {
        const key = (u.so_dien_thoai || u.ho_ten || '').trim().toLowerCase();
        if (key) {
          map.set(key, {
            id: u.id,
            ho_ten: u.ho_ten || 'Khách hàng',
            so_dien_thoai: u.so_dien_thoai || '',
            email: u.email,
            vai_tro: u.vai_tro || 'Khách hàng',
            source: '',
            anh_dai_dien: u.anh_dai_dien || '',
          });
        }
      }
    });

    // 2. Thêm từ Lịch sử Đơn Đặt Sân POS & CSDL
    const combinedBookings = [...rawBookings, ...historyBookings];
    combinedBookings.forEach((b: any) => {
      const ten = b.ten_khach_hang;
      const sdt = b.so_dien_thoai;
      if (ten || sdt) {
        const key = (sdt || ten || '').trim().toLowerCase();
        if (key && !map.has(key)) {
          map.set(key, {
            ho_ten: ten || 'Khách vãng lai',
            so_dien_thoai: sdt || '',
            vai_tro: 'Khách đặt sân',
            source: '',
            anh_dai_dien: b.anh_dai_dien || '',
          });
        }
      }
    });

    return Array.from(map.values());
  }, [userList, rawBookings, historyBookings]);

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
      if (!b) return false;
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
  }, [rawBookings, historyBookings, formattedDateISO, currentlyPlayingPitches, sanBongList]);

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

  const handleToggleSlotFromMatrix = (san: SanBong, slot: KhungGioItem, slotData?: SlotLichSan) => {
    const slotKeyRealtime = `${formattedDateISO}_${san.id}_${slot.start}`;
    const slotId = `pitch_${san.id}_${slot.start}`;

    // Kiểm tra xem ô này có đang được chọn trong giỏ hàng POS của chính mình hay không
    const existingIdx = selectedPitches.findIndex((p) => p.pitch.id === san.id);
    const curr = existingIdx !== -1 ? selectedPitches[existingIdx] : null;
    const isThisSlotSelected =
      selectedSlots.some((s) => s.id === slotId) ||
      (curr ? isTimeOverlapping(slot.start, slot.end, curr.startTime, curr.endTime) : false);

    // Chỉ chặn nếu ô này đang bị giữ chỗ bởi người khác (không phải ô trong giỏ của chính mình)
    if (lockedSlots.includes(slotKeyRealtime) && !isThisSlotSelected) {
      showToast(`⚠️ Ô giờ ${slot.start} - ${slot.end} của ${san.ten_san} đang được giữ chỗ, không thể chọn!`, 'warning', 'Đang Giữ Chỗ');
      return;
    }

    if (slotData && slotData.trang_thai === 'DA_CHOT') {
      setSelectedSlotDetail({ san, slot, slotData });
      return;
    }

    if (existingIdx === -1) {
      // -------------------------------------------------------------
      // NHẤN LẦN 1 THÌ CHỌN: SÂN NÀY CHƯA CÓ TRONG ĐƠN -> CHỌN Ô NÀY (30 PHÚT)
      // -------------------------------------------------------------
      const defaultStart = slot.start;
      const defaultEnd = slot.end;

      // KIỂM TRA TRÙNG LỊCH TRÊN SÂN MỚI ĐƯỢC CHỌN
      const conflict = checkPitchTimeConflict(san.id, defaultStart, defaultEnd);
      if (conflict.hasConflict) {
        const confBooking = conflict.conflictingBooking;
        const bStart = (confBooking?.gio_bat_dau || '').substring(0, 5);
        const bEnd = (confBooking?.gio_ket_thuc || '').substring(0, 5);
        const khach = confBooking?.ten_khach_hang || 'Khách khác';

        // Tìm danh sách các sân khác thực sự còn trống trong khung giờ này
        const freePitches = getAvailablePitchesAtTime(defaultStart, defaultEnd, san.id);
        const freeNames = freePitches.map((p) => p.ten_san).join(', ');

        if (freePitches.length > 0) {
          showToast(
            `⚠️ Sân ${san.ten_san} đã có ca đặt (${bStart} - ${bEnd} • ${khach}). Gợi ý sân còn trống từ ${defaultStart}: ${freeNames}`,
            'warning',
            'Sân Bị Trùng Lịch'
          );
        } else {
          showToast(
            `⚠️ Sân ${san.ten_san} đã kín lịch lúc ${defaultStart} (${bStart} - ${bEnd}). Hiện tất cả sân đều đã kín trong khung giờ này!`,
            'error',
            'Tất Cả Sân Đều Kín Lịch'
          );
        }
        return;
      }

      const durationMin = calculateMinutesDiff(defaultStart, defaultEnd) || 30;
      const price = Math.round(durationMin * (Number(san.don_gia_phut) || 3000));
      const newPitchItem: SelectedPitchOrder = {
        pitch: san,
        startTime: defaultStart,
        endTime: defaultEnd,
        durationMin,
        price,
      };
      const newPitches = [...selectedPitches, newPitchItem];
      syncPitchesAndSlots(newPitches);
      return;
    }

    if (!curr) return;

    if (isThisSlotSelected) {
      // -------------------------------------------------------------
      // NHẤN LẦN 2 THÌ GỠ RA:
      // CHỈ GỠ ĐƯỢC Ở ĐẦU THỜI GIAN VỚI CUỐI THỜI GIAN
      // NHỮNG Ô Ở GIỮA THÌ KHÔNG GỠ ĐƯỢC
      // -------------------------------------------------------------
      // Tìm danh sách tất cả các ô slot đang giao thoa với khung giờ của sân này
      const pitchSlots = availableTimeSlots.filter((s) =>
        isTimeOverlapping(s.start, s.end, curr.startTime, curr.endTime)
      );
      const isStartSlot = slot.start === curr.startTime || (pitchSlots.length > 0 && pitchSlots[0].start === slot.start);
      const isEndSlot = slot.end === curr.endTime || (pitchSlots.length > 0 && pitchSlots[pitchSlots.length - 1].start === slot.start);

      // Nếu không phải ô đầu cũng không phải ô cuối -> Ô Ở GIỮA -> KHÔNG GỠ ĐƯỢC
      if (!isStartSlot && !isEndSlot) {
        showToast(
          `⚠️ Không thể gỡ ô ở giữa (${slot.start} - ${slot.end})! Khung giờ đặt sân phải liên tục, chỉ có thể gỡ ô ở đầu (${curr.startTime}) hoặc cuối (${curr.endTime}).`,
          'warning',
          'Không Thể Gỡ Ô Ở Giữa'
        );
        return;
      }

      // Nếu ô này vừa là đầu vừa là cuối (khoảng chỉ có đúng 1 ô 30 phút) -> Hủy chọn sân này
      if (isStartSlot && isEndSlot) {
        const newPitches = selectedPitches.filter((p) => p.pitch.id !== san.id);
        syncPitchesAndSlots(newPitches);
        showToast(`Đã bỏ chọn sân ${san.ten_san}!`, 'info', 'Đã Bỏ Chọn Sân');
        return;
      }

      let newStart = curr.startTime;
      let newEnd = curr.endTime;

      if (isStartSlot) {
        // Gỡ ô đầu thời gian: dịch giờ bắt đầu tới kết thúc của ô này
        newStart = slot.end;
      } else if (isEndSlot) {
        // Gỡ ô cuối thời gian: dịch giờ kết thúc về bắt đầu của ô này
        newEnd = slot.start;
      }

      if (newStart >= newEnd) {
        // Không còn khung giờ -> Hủy chọn sân này
        const newPitches = selectedPitches.filter((p) => p.pitch.id !== san.id);
        syncPitchesAndSlots(newPitches);
        showToast(`Đã bỏ chọn sân ${san.ten_san}!`, 'info', 'Đã Bỏ Chọn Sân');
      } else {
        const durationMin = calculateMinutesDiff(newStart, newEnd);
        const price = Math.round(durationMin * (Number(san.don_gia_phut) || 3000));
        const newPitches = selectedPitches.map((p, idx) =>
          idx === existingIdx
            ? { ...p, startTime: newStart, endTime: newEnd, durationMin, price }
            : p
        );
        syncPitchesAndSlots(newPitches);
      }
      return;
    }

    // -------------------------------------------------------------
    // NHẤN LẦN 1 THÌ CHỌN: Ô NÀY CHƯA ĐƯỢC CHỌN -> MỞ RỘNG KHUNG GIỜ
    // -------------------------------------------------------------
    let newStart = curr.startTime;
    let newEnd = curr.endTime;

    if (slot.end <= curr.startTime) {
      newStart = slot.start;
    } else if (slot.start >= curr.endTime) {
      newEnd = slot.end;
    } else {
      if (slot.start < newStart) newStart = slot.start;
      if (slot.end > newEnd) newEnd = slot.end;
    }

    // KIỂM TRA TRÙNG LỊCH TRÊN SÂN KHI MỞ RỘNG
    const conflict = checkPitchTimeConflict(san.id, newStart, newEnd, editingInvoiceId);
    if (conflict.hasConflict) {
      const confBooking = conflict.conflictingBooking;
      const bStart = (confBooking?.gio_bat_dau || '').substring(0, 5);
      const bEnd = (confBooking?.gio_ket_thuc || '').substring(0, 5);
      const khach = confBooking?.ten_khach_hang || 'Khách khác';
      showToast(
        `⚠️ Không thể mở rộng giờ vì khoảng ${newStart} - ${newEnd} bị trùng lịch với ca của ${khach} (${bStart} - ${bEnd})!`,
        'warning',
        'Trùng Lịch Sân'
      );
      return;
    }

    const durationMin = calculateMinutesDiff(newStart, newEnd);
    const price = Math.round(durationMin * (Number(san.don_gia_phut) || 3000));
    const newPitches = selectedPitches.map((p, idx) =>
      idx === existingIdx
        ? { ...p, startTime: newStart, endTime: newEnd, durationMin, price }
        : p
    );
    syncPitchesAndSlots(newPitches);
  };

  const handleUpdatePitchTime = (pitchId: number, newStart: string, newEnd: string) => {
    // Tự động bảo đảm giờ kết thúc phải sau giờ bắt đầu
    let resolvedEnd = newEnd;
    if (newStart && resolvedEnd && resolvedEnd <= newStart) {
      const prevP = selectedPitches.find((x) => x.pitch.id === pitchId);
      const duration = prevP?.durationMin || 60;
      resolvedEnd = addMinutesToTimeStr(newStart, duration);
    }

    // Ràng buộc 2: Kiểm tra trùng lịch với ca đặt khác trên cùng sân
    if (newStart && resolvedEnd && newStart.length === 5 && resolvedEnd.length === 5) {
      const conflict = checkPitchTimeConflict(pitchId, newStart, resolvedEnd, editingInvoiceId);
      if (conflict.hasConflict) {
        const confBooking = conflict.conflictingBooking;
        const bStart = (confBooking?.gio_bat_dau || '').substring(0, 5);
        const bEnd = (confBooking?.gio_ket_thuc || '').substring(0, 5);
        const khach = confBooking?.ten_khach_hang || 'Khách khác';
        showToast(`⚠️ Khung giờ ${newStart} - ${resolvedEnd} bị trùng lịch với ca đặt của ${khach} (${bStart} - ${bEnd}). Vui lòng chọn mốc giờ hoặc sân khác!`, 'warning', 'Trùng Lịch Sân');
        return;
      }
    }

    const newPitches = selectedPitches.map((p) => {
      if (p.pitch.id === pitchId) {
        const durationMin = calculateMinutesDiff(newStart, resolvedEnd);
        const price = Math.round(durationMin * (Number(p.pitch.don_gia_phut) || 3000));
        return { ...p, startTime: newStart, endTime: resolvedEnd, durationMin, price };
      }
      return p;
    });
    syncPitchesAndSlots(newPitches);
  };

  const handleQuickExtendPitch = (pitchId: number, extraMinutes: number) => {
    const p = selectedPitches.find((x) => x.pitch.id === pitchId);
    if (!p) return;
    const newEnd = addMinutesToTimeStr(p.endTime, extraMinutes);

    // Kiểm tra lịch trống phía sau của sân này
    const maxAvailableTime = getNextBookingStartTime(pitchId, p.startTime, editingInvoiceId);

    if (newEnd > maxAvailableTime) {
      if (p.endTime >= maxAvailableTime) {
        showToast(`⚠️ Sân ${p.pitch.ten_san} đã kín lịch từ ${maxAvailableTime} (có ca đặt sau đó). Vui lòng chọn sân khác trên bảng lịch để đá tiếp!`, 'warning', 'Sân Kín Lịch');
      } else {
        const diffMins = calculateMinutesDiff(p.endTime, maxAvailableTime);
        showToast(`⚠️ Sân ${p.pitch.ten_san} chỉ còn trống ${diffMins} phút (đến ${maxAvailableTime}). Đã điều chỉnh đến ${maxAvailableTime}. Bạn có thể chọn sân khác để đá tiếp!`, 'warning', 'Giới Hạn Lịch Trống');
        handleUpdatePitchTime(pitchId, p.startTime, maxAvailableTime);
      }
      return;
    }

    handleUpdatePitchTime(pitchId, p.startTime, newEnd);
    showToast(`⏱️ Đã gia hạn +${extraMinutes} phút cho ${p.pitch.ten_san} (Kết thúc mới: ${newEnd})!`, 'info', 'Thêm Giờ Đá');
  };

  const handleRemovePitch = (pitchId: number) => {
    const newPitches = selectedPitches.filter((p) => p.pitch.id !== pitchId);
    syncPitchesAndSlots(newPitches);
  };

  const handleRemoveSlot = (slotId: string) => {
    const parts = slotId.replace('pitch_', '').split('_');
    const pitchId = Number(parts[0]);
    if (pitchId) {
      handleRemovePitch(pitchId);
    }
  };

  const handleAddServiceToCart = (item: DichVuCSDL | { id: number; ten_dich_vu?: string; name?: string; don_gia?: number; price?: number; don_vi_tinh?: string; unit?: string }) => {
    const id = item.id;
    const name = (item as any).ten_dich_vu || (item as any).name || 'Dịch vụ';
    const price = Number((item as any).don_gia ?? (item as any).price ?? 0);
    const unit = (item as any).don_vi_tinh || (item as any).unit || 'Phần';

    setSelectedServices((prev) => {
      const existing = prev.find((s) => s.id === id);
      if (existing) {
        return prev.map((s) => (s.id === id ? { ...s, so_luong: s.so_luong + 1 } : s));
      }
      return [
        ...prev,
        {
          id,
          ten_dich_vu: name,
          don_gia: price,
          so_luong: 1,
          don_vi: unit,
        },
      ];
    });
  };

  const handleUpdateServiceQuantity = (id: number, delta: number) => {
    setSelectedServices((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const initialMatch = loadedBookingState?.initialServices?.find((s: any) => s.id === id);
            const minQty = Number(initialMatch?.so_luong_da_tra ?? (isOrderFullyPaid ? initialMatch?.so_luong : 0) ?? 0);
            const nextQty = item.so_luong + delta;
            if (nextQty < minQty) {
              showToast(`Dịch vụ này đã được thanh toán trước đó (${minQty} ${item.don_vi || 'phần'}), không thể giảm tiếp!`, 'warning');
              return item;
            }
            return nextQty > 0 ? { ...item, so_luong: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean) as SelectedServiceItem[]
    );
  };

  const handleRemoveService = (id: number) => {
    const initialMatch = loadedBookingState?.initialServices?.find((s: any) => s.id === id);
    const paidQty = Number(initialMatch?.so_luong_da_tra ?? (isOrderFullyPaid ? initialMatch?.so_luong : 0) ?? 0);
    if (paidQty > 0) {
      showToast(`Dịch vụ này đã được thanh toán trước đó (${paidQty} phần), không thể xóa khỏi đơn!`, 'warning');
      return;
    }
    setSelectedServices((prev) => prev.filter((item) => item.id !== id));
  };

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
  const handleApplyVoucherFromList = async (v: any) => {
    if (!checkVoucherAllowedForCoSo()) return;
    const rawOrderTotal = (selectedPitches.length === 0 && !loadedBookingState)
      ? totalServicePrice
      : (totalPitchPrice + totalServicePrice);

    if (rawOrderTotal <= 0) {
      showToast('Vui lòng chọn ít nhất 1 sân bóng hoặc dịch vụ trước khi áp dụng voucher!', 'warning', 'Giỏ Hàng Trống');
      return;
    }

    const code = v.ma_code || v.ma_voucher;
    setIsCheckingVoucher(true);
    try {
      const res = await fetch(`${API_BASE_URL}/khuyen-mai/kiem-tra`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ma_code: code,
          tong_tien: rawOrderTotal,
          ma_nguoi_dung: currentUser?.id || null,
          ma_co_so: selectedCoSoId !== 'ALL' ? selectedCoSoId : undefined,
          ngay_da: formattedDateISO,
          gio_bat_dau: selectedPitches[0]?.startTime || '17:00',
        }),
      });
      const data = await res.json();
      if (data.success && data.data?.hop_le) {
        const tienGiam = Number(data.data.tien_giam || 0);
        setAppliedVoucher({
          ma_code: code,
          tieu_de: data.data.tieu_de || v.tieu_de || code,
          loai_giam: 'SO_TIEN',
          gia_tri_giam: tienGiam,
          giam_toi_da: null,
        });
        showToast(`🎉 Đã áp dụng mã ${code}: Giảm ${tienGiam.toLocaleString('vi-VN')} VNĐ!`, 'success', 'Áp Dụng Thành Công');
      } else {
        const lyDo = data.data?.ly_do || data.message || 'Mã ưu đãi không đủ điều kiện áp dụng!';
        showToast(lyDo, 'error', 'Không Áp Dụng Được');
      }
    } catch (err: any) {
      console.error('Lỗi kiểm tra voucher:', err);
      const loaiGiam = v.loai_giam || (v.phan_tram_giam ? 'PHAN_TRAM' : 'SO_TIEN');
      const giaTri = Number(v.gia_tri_giam || v.phan_tram_giam || v.so_tien_giam || 0);
      setAppliedVoucher({
        ma_code: code,
        tieu_de: v.tieu_de || code,
        loai_giam: loaiGiam,
        gia_tri_giam: giaTri,
        giam_toi_da: v.giam_toi_da || null,
      });
      showToast(`🎉 Đã chọn mã giảm giá ${code}!`, 'success', 'Áp Dụng Thành Công');
    } finally {
      setIsCheckingVoucher(false);
    }
  };

  // Xử lý áp dụng mã tự nhập
  const handleApplyCustomCode = async () => {
    if (!checkVoucherAllowedForCoSo()) return;
    const code = customVoucherInput.trim().toUpperCase();
    if (!code) {
      showToast('Vui lòng nhập mã giảm giá!', 'warning', 'Chưa Nhập Mã');
      return;
    }

    const rawOrderTotal = (selectedPitches.length === 0 && !loadedBookingState)
      ? totalServicePrice
      : (totalPitchPrice + totalServicePrice);

    if (rawOrderTotal <= 0) {
      showToast('Vui lòng chọn ít nhất 1 sân bóng hoặc dịch vụ trước khi áp dụng voucher!', 'warning', 'Giỏ Hàng Trống');
      return;
    }

    setIsCheckingVoucher(true);
    try {
      const res = await fetch(`${API_BASE_URL}/khuyen-mai/kiem-tra`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ma_code: code,
          tong_tien: rawOrderTotal,
          ma_nguoi_dung: currentUser?.id || null,
          ma_co_so: selectedCoSoId !== 'ALL' ? selectedCoSoId : undefined,
          ngay_da: formattedDateISO,
          gio_bat_dau: selectedPitches[0]?.startTime || '17:00',
        }),
      });
      const data = await res.json();
      if (data.success && data.data?.hop_le) {
        const tienGiam = Number(data.data.tien_giam || 0);
        setAppliedVoucher({
          ma_code: code,
          tieu_de: data.data.tieu_de || code,
          loai_giam: 'SO_TIEN',
          gia_tri_giam: tienGiam,
          giam_toi_da: null,
        });
        showToast(`🎉 Đã áp dụng mã ${code}: Giảm ${tienGiam.toLocaleString('vi-VN')} VNĐ!`, 'success', 'Áp Dụng Thành Công');
      } else {
        const lyDo = data.data?.ly_do || data.message || 'Mã ưu đãi không hợp lệ hoặc đã hết lượt!';
        showToast(lyDo, 'error', 'Mã Không Hợp Lệ');
      }
    } catch (err: any) {
      showToast('Lỗi máy chủ khi kiểm tra mã voucher!', 'error', 'Lỗi Kết Nối');
    } finally {
      setIsCheckingVoucher(false);
    }
  };

  // Áp dụng chiết khấu nhanh theo % hoặc số tiền cố định tại quầy
  const handleApplyQuickDiscount = (val: number, isPercent: boolean) => {
    if (!checkVoucherAllowedForCoSo()) return;
    const rawOrderTotal = (selectedPitches.length === 0 && !loadedBookingState)
      ? totalServicePrice
      : (totalPitchPrice + totalServicePrice);

    if (rawOrderTotal <= 0) {
      showToast('Vui lòng chọn ít nhất 1 sân bóng hoặc dịch vụ trước khi áp dụng giảm giá!', 'warning', 'Giỏ Hàng Trống');
      return;
    }

    const code = isPercent ? `GIAM_${val}%` : `GIAM_${val / 1000}K`;
    const title = isPercent ? `Giảm trực tiếp ${val}%` : `Giảm ngay ${val.toLocaleString('vi-VN')}đ`;
    setAppliedVoucher({
      ma_code: code,
      tieu_de: title,
      loai_giam: isPercent ? 'PHAN_TRAM' : 'SO_TIEN',
      gia_tri_giam: val,
      giam_toi_da: null,
    });
    showToast(`✅ Đã áp dụng ${title} cho đơn hàng!`, 'success', 'Giảm Giá Quầy');
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setCustomVoucherInput('');
    showToast('Đã xóa mã giảm giá khỏi đơn!', 'info', 'Đã Hủy');
  };

  // Kiểm tra khách hàng có mua thêm dịch vụ mới hay không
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
  const handleCheckInPitch = async () => {
    if (!customerName && selectedPitches.length === 0 && !loadedBookingState) {
      showToast('Vui lòng chọn hoặc nạp thông tin sân bóng trước khi vào sân!', 'warning', 'Chưa có thông tin sân');
      return;
    }

    const firstP = selectedPitches[0];
    const start = firstP ? firstP.startTime : (loadedBookingState?.gio_da?.split(' - ')[0] || '17:00');
    const end = firstP ? firstP.endTime : (loadedBookingState?.gio_da?.split(' - ')[1] || '18:30');

    const dichVuListPayload = selectedServices.map((s) => ({
      ma_dich_vu: s.id,
      so_luong: s.so_luong,
    }));

    const numEditCheck = Number(editingInvoiceId);
    if (editingInvoiceId && !String(editingInvoiceId).startsWith('temp_') && Number.isInteger(numEditCheck) && numEditCheck > 0 && numEditCheck <= 2147483647) {
      try {
        if (selectedServices.length > 0 || hasAddedExtraServices) {
          const firstP = selectedPitches[0];
          await fetch(`${API_BASE_URL}/dat-san/don-dat-thanh-toan/${numEditCheck}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ma_nguoi_dung: currentUser?.id || 1,
              ten_khach_hang: customerName.trim(),
              so_dien_thoai: customerPhone.trim(),
              ma_san: firstP?.pitch?.id || null,
              ngay_da: formattedDateISO,
              gio_bat_dau: (firstP?.startTime || '17:00').length === 5 ? `${firstP?.startTime}:00` : firstP?.startTime,
              gio_ket_thuc: (firstP?.endTime || '18:30').length === 5 ? `${firstP?.endTime}:00` : firstP?.endTime,
              tien_san: totalPitchPrice,
              tong_tien: grandTotal,
              ghi_chu: customerName ? `Khách: ${customerName} - ${customerPhone}` : 'Khách sân đang đá',
              trang_thai: 'DANG_DA',
              phuong_thuc: paymentMethod,
              loai_thanh_toan: Number(loadedBookingState?.so_tien_da_tra || 0) >= grandTotal ? 'TRA_HET' : (Number(loadedBookingState?.so_tien_da_tra || 0) > 0 ? 'DAT_COC' : null),
              so_tien: Number(loadedBookingState?.so_tien_da_tra || 0),
              trang_thai_gd: 'THANH_CONG',
              dich_vu_list: dichVuListPayload,
            }),
          });
        }
        await fetch(`${API_BASE_URL}/dat-san/vao-san/${numEditCheck}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ trang_thai: 'DANG_DA' }),
        });
      } catch (err) {
        console.warn('Lỗi gọi API vao-san:', err);
      }
    } else if (selectedPitches.length > 0) {
      // Đơn mới tạo trực tiếp từ POS -> Lưu vào CSDL SQL Server với trạng thái DANG_DA
      try {
        const pitchToUse = selectedPitches[0];
        const res = await fetch(`${API_BASE_URL}/dat-san/don-dat-thanh-toan`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ma_nguoi_dung: currentUser?.id || 1,
            ten_khach_hang: customerName.trim() || 'Khách vào sân',
            so_dien_thoai: customerPhone.trim() || '',
            ma_san: pitchToUse.pitch.id,
            ngay_da: formattedDateISO,
            gio_bat_dau: pitchToUse.startTime.length === 5 ? `${pitchToUse.startTime}:00` : pitchToUse.startTime,
            gio_ket_thuc: pitchToUse.endTime.length === 5 ? `${pitchToUse.endTime}:00` : pitchToUse.endTime,
            tien_san: pitchToUse.price,
            tong_tien: grandTotal,
            ghi_chu: customerName ? `Khách: ${customerName} - ${customerPhone}` : 'Khách vào sân trực tiếp POS',
            trang_thai: 'DANG_DA',
            phuong_thuc: paymentMethod,
            loai_thanh_toan: isOrderFullyPaid ? 'TRA_HET' : 'DAT_COC',
            so_tien: isOrderFullyPaid ? grandTotal : 0,
            trang_thai_gd: 'THANH_CONG',
            dich_vu_list: dichVuListPayload,
          }),
        });
        const data = await res.json();
        const createdId = data.data?.id;
        if (createdId && Number.isInteger(Number(createdId))) {
          try {
            await fetch(`${API_BASE_URL}/dat-san/vao-san/${createdId}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ trang_thai: 'DANG_DA' }),
            });
          } catch (vErr) {
            console.warn('Lỗi gọi API vao-san đơn mới:', vErr);
          }
        }
      } catch (saveErr) {
        console.error('Lỗi lưu đơn vào sân mới:', saveErr);
      }
    }

    // 3. Tải lại dữ liệu mới nhất từ CSDL SQL Server
    await fetchLichSan(formattedDateISO, sanBongList);
    await fetchHistory();
    if (socketRef.current?.connected) {
      socketRef.current.emit('unlock_all');
      socketRef.current.emit('booking_updated', {
        ten_khach_hang: customerName || 'Khách vào sân',
        ngay_da: formattedDateISO,
      });
    }

    showToast(`⚽ Khách hàng ${customerName || 'Khách'} đã vào sân thi đấu thành công! Đơn đã chuyển vào Sân đang đá.`, 'success', 'Vào Sân Thành Công');
    handleClearOrder();
    setActiveTab('pitch');
  };

  // Cho khách vào sân trực tiếp từ danh sách đơn đặt hôm nay
  const handleVaoSan = async (maDon: string | number, databaseId?: string | number) => {
    if (!maDon) return;
    const targetId = String(maDon);
    const gioVaoSan = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    const markAsPlaying = (order: any) => {
      const currentId = String(order.ma_don_dat || order.id);
      return currentId === targetId
        ? {
          ...order,
          trang_thai: 'dang_da',
          da_vao_san: true,
          trang_thai_vao_san: 'DANG_DA',
          gio_vao_san: gioVaoSan,
        }
        : order;
    };

    // 1. Immutable update state ngay lập tức
    setRawBookings((prev) => prev.map(markAsPlaying));
    setHistoryBookings((prev) => prev.map(markAsPlaying));

    // 2. Đồng bộ xuống Backend API SQL Server
    const apiId = String(databaseId ?? maDon);
    const numApiId = Number(apiId);
    if (!apiId.startsWith('temp_') && Number.isInteger(numApiId) && numApiId > 0 && numApiId <= 2147483647) {
      try {
        await fetch(`${API_BASE_URL}/dat-san/vao-san/${numApiId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ trang_thai: 'DANG_DA' }),
        });
      } catch (err) {
        console.warn('Lỗi gọi API vao-san:', err);
      }
    }

    // 3. Tải lại dữ liệu để đồng bộ 100% CSDL
    await fetchLichSan(formattedDateISO, sanBongList);
    await fetchHistory();
    if (socketRef.current?.connected) {
      socketRef.current.emit('booking_updated', { ma_don_dat: maDon, ngay_da: formattedDateISO });
    }

    showToast(`⚽ Đơn #${maDon} đã vào sân thi đấu thành công!`, 'success', 'Vào Sân Thành Công');
    setActiveTab('pitch');
  };

  // Mở modal xác nhận trước khi cho khách vào sân đang đá
  const handleOpenVaoSanModal = (booking: any) => {
    setBookingToVaoSan(booking);
    setIsConfirmVaoSanModalOpen(true);
  };

  // Thực hiện cho khách vào sân sau khi xác nhận trong Modal
  const handleConfirmVaoSan = async () => {
    if (!bookingToVaoSan) return;
    setIsProcessingVaoSan(true);
    try {
      const bId = bookingToVaoSan.ma_don_dat || bookingToVaoSan.id;
      await handleVaoSan(bId, bookingToVaoSan.id || bookingToVaoSan.ma_don_dat);
      setIsConfirmVaoSanModalOpen(false);
      setBookingToVaoSan(null);
    } catch (err) {
      console.error('Lỗi xác nhận vào sân:', err);
    } finally {
      setIsProcessingVaoSan(false);
    }
  };

  // Mở Modal Drawer Xác Nhận & Chi Tiết Thanh Toán cho đơn đang đá
  const handleOpenPaymentModal = (item: any) => {
    const b = item.booking || item;
    const inv: DonDatSanPOS = {
      id: b.id || item.ma_don_dat || b.ma_don_dat,
      ma_don_dat: String(b.ma_don_dat || item.ma_don_dat || b.id),
      ten_khach_hang: b.ten_khach_hang || item.ten_khach_hang || 'Khách đang đá',
      so_dien_thoai: b.so_dien_thoai || item.so_dien_thoai || '',
      ten_san: item.san?.ten_san || b.ten_san || 'Sân bóng',
      ma_san: item.san?.id || b.ma_san,
      gio_bat_dau: (b.gio_bat_dau || item.gio_bat_dau || '17:00').substring(0, 5),
      gio_ket_thuc: (b.gio_ket_thuc || item.gio_ket_thuc || '18:30').substring(0, 5),
      ngay_da: b.ngay_da || formattedDateISO,
      tien_san: Number(b.tien_san || item.tong_tien || 0),
      dich_vu: b.dich_vu || b.chi_tiet_dich_vu || [],
      tong_tien: Number(b.tong_tien || item.tong_tien || b.tien_san || 0),
      so_tien_da_tra: Number(b.so_tien_da_tra || 0),
      trang_thai: b.trang_thai || 'DANG_DA',
      ngay_tao: b.ngay_tao || new Date().toISOString(),
    };
    setSelectedInvoiceDetail(inv);
  };

  const handleDirectCheckIn = async (b: any, status: 'DANG_DA' = 'DANG_DA') => {
    const bookingId = b.ma_don_dat || b.id;
    await handleVaoSan(bookingId);
  };

  // -------------------------------------------------------------
  // POS ACTIONS: LƯU & THANH TOÁN GỘP NHIỀU SÂN (CSDL SQL SERVER - sp_ThemDonDatVaThanhToan)
  // -------------------------------------------------------------
  const handleSaveOrder = async () => {
    if (selectedPitches.length === 0 && selectedServices.length === 0) {
      showToast('Giỏ hàng đang trống! Vui lòng chọn ít nhất 1 sân hoặc dịch vụ trước khi lưu.', 'warning', 'Giỏ Hàng Trống');
      return;
    }

    const serviceItems: ServiceItemOrder[] = selectedServices.map((item, idx) => ({
      id: item.id || idx + 1,
      ten_dich_vu: item.ten_dich_vu,
      so_luong: item.so_luong,
      don_gia: item.don_gia,
      thanh_tien: item.don_gia * item.so_luong,
    }));

    const dichVuListPayload = selectedServices.map((s) => ({
      ma_dich_vu: s.id,
      so_luong: s.so_luong,
    }));

    // TRƯỜNG HỢP 1: BÁN LẺ DỊCH VỤ / NƯỚC UỐNG (KHÔNG ĐẶT SÂN) - LƯU CHỜ THANH TOÁN
    if (selectedPitches.length === 0 && selectedServices.length > 0 && !editingInvoiceId) {
      try {
        const res = await fetch(`${API_BASE_URL}/dat-san/ban-le-dich-vu`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ten_khach_hang: customerName.trim() || 'Khách lẻ quầy',
            so_dien_thoai: customerPhone.trim() || null,
            phuong_thuc: paymentMethod,
            ghi_chu: 'Bán lẻ dịch vụ / nước uống (Chờ thanh toán sau)',
            da_thanh_toan: false,
            dich_vu_list: dichVuListPayload,
          }),
        });
        const data = await res.json();
        if (data.success) {
          showToast(`💾 Đã lưu đơn bán lẻ #${data.data?.id || ''} thành công! Khách sẽ thanh toán sau.`, 'success', 'Lưu Đơn Bán Lẻ');
        } else {
          showToast(data.message || 'Lỗi lưu đơn bán lẻ', 'error');
        }
      } catch (e: any) {
        console.error('Lỗi lưu đơn bán lẻ:', e);
      }
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
      handleClearOrder();
      return;
    }

    try {
      if (editingInvoiceId && !String(editingInvoiceId).startsWith('temp_')) {
        // CẬP NHẬT HÓA ĐƠN ĐANG SỬA TRÊN CSDL SQL SERVER (sp_SuaDonDatVaThanhToan)
        const firstP = selectedPitches[0];
        const isAlreadyPlaying = Boolean(
          loadedBookingState?.da_vao_san === true ||
          loadedBookingState?.trang_thai === 'Đang đá' ||
          loadedBookingState?.trang_thai === 'DANG_DA'
        );
        const preservedPaid = Number(loadedBookingState?.so_tien_da_tra || (isOrderFullyPaid ? totalPitchPrice : 0));

        // NẾU ĐƠN ĐÃ VÀO SÂN THI ĐẤU RỒI: Duy trì DANG_DA hoặc DA_THANH_TOAN
        // NẾU ĐƠN CHƯA VÀO SÂN (Ở danh sách Chờ vào sân): TUYỆT ĐỐI KHÔNG gán DANG_DA, chỉ cập nhật trạng thái thanh toán
        let targetStatus = 'CHO_THANH_TOAN';
        if (isAlreadyPlaying) {
          targetStatus = (isOrderFullyPaid && !hasAddedExtraServices) ? 'DA_THANH_TOAN' : 'DANG_DA';
        } else {
          if (preservedPaid >= grandTotal && grandTotal > 0) {
            targetStatus = 'DA_THANH_TOAN';
          } else if (preservedPaid > 0) {
            targetStatus = 'DA_COC';
          } else {
            targetStatus = 'CHO_THANH_TOAN';
          }
        }

        const res = await fetch(`${API_BASE_URL}/dat-san/don-dat-thanh-toan/${editingInvoiceId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ma_nguoi_dung: currentUser?.id || 1,
            ten_khach_hang: customerName.trim(),
            so_dien_thoai: customerPhone.trim(),
            ma_san: firstP?.pitch?.id || null,
            ngay_da: formattedDateISO,
            gio_bat_dau: (firstP?.startTime || '17:00').length === 5 ? `${firstP?.startTime}:00` : firstP?.startTime,
            gio_ket_thuc: (firstP?.endTime || '18:30').length === 5 ? `${firstP?.endTime}:00` : firstP?.endTime,
            tien_san: totalPitchPrice,
            tong_tien: grandTotal,
            ma_voucher: appliedVoucher?.ma_code || null,
            tien_giam_gia: discountAmount || 0,
            ghi_chu: customerName ? `Khách: ${customerName} - ${customerPhone}` : (isAlreadyPlaying ? 'Khách sân đang đá' : 'Khách đặt sân'),
            trang_thai: targetStatus,
            phuong_thuc: paymentMethod,
            loai_thanh_toan: preservedPaid >= grandTotal ? 'TRA_HET' : (preservedPaid > 0 ? 'DAT_COC' : null),
            so_tien: preservedPaid,
            trang_thai_gd: 'THANH_CONG',
            dich_vu_list: dichVuListPayload,
          }),
        });
        const data = await res.json();
        if (!data.success) {
          console.warn('Lỗi khi cập nhật CSDL SQL Server:', data.message);
        }

        // CHỈ gọi API vao-san nếu đơn này THỰC SỰ ĐÃ VÀO SÂN từ trước đó
        if (isAlreadyPlaying) {
          try {
            await fetch(`${API_BASE_URL}/dat-san/vao-san/${editingInvoiceId}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ trang_thai: targetStatus }),
            });
          } catch (e: any) {
            console.warn('Lỗi vao-san:', e.message);
          }
        }

        // Cập nhật state đồng bộ
        updateSyncOrderStatus(editingInvoiceId, (preservedPaid >= grandTotal && grandTotal > 0) ? 'Đã thanh toán' : (preservedPaid > 0 ? 'Đã cọc' : 'Chờ thanh toán'), {
          ten_khach_hang: customerName.trim() || 'Khách vãng lai',
          so_dien_thoai: customerPhone.trim() || 'Chưa có SĐT',
          ten_san: selectedPitches.length > 0 ? selectedPitches.map((s) => s.pitch.ten_san).join(', ') : 'Quầy nước / Dịch vụ',
          gio_bat_dau: firstP?.startTime || '17:00',
          gio_ket_thuc: firstP?.endTime || '18:30',
          ngay_da: formattedDateISO,
          tien_san: totalPitchPrice,
          dich_vu: serviceItems,
          tong_tien: grandTotal,
          so_tien_da_tra: preservedPaid,
          da_thanh_toan: preservedPaid >= grandTotal,
          trang_thai_vao_san: isAlreadyPlaying ? 'DANG_DA' : undefined,
          da_vao_san: isAlreadyPlaying,
        });

        const updateLocal = (orders: any[]) => orders.map((o) => {
          if (String(o.id || o.ma_don_dat) === String(editingInvoiceId)) {
            return {
              ...o,
              tien_san: totalPitchPrice,
              tong_tien: grandTotal,
              so_tien_da_tra: preservedPaid,
              chi_tiet_dich_vu: serviceItems,
              dich_vu_da_dung: serviceItems,
              dich_vu: serviceItems,
              trang_thai: targetStatus,
              da_vao_san: isAlreadyPlaying,
              da_thanh_toan: preservedPaid >= grandTotal,
            };
          }
          return o;
        });
        setRawBookings(updateLocal);
        setHistoryBookings(updateLocal);

        if (loadedBookingState) {
          setLoadedBookingState((prev) => prev ? {
            ...prev,
            so_tien_da_tra: preservedPaid,
            tong_tien: grandTotal,
            da_vao_san: isAlreadyPlaying,
            initialServices: JSON.parse(JSON.stringify(selectedServices)),
          } : null);
        }

        await fetchLichSan(formattedDateISO, sanBongList);
        await fetchHistory();
        if (socketRef.current?.connected) {
          socketRef.current.emit('unlock_all');
          socketRef.current.emit('booking_updated', { ngay_da: formattedDateISO });
        }

        if (isAlreadyPlaying) {
          showToast('💾 Đã lưu thay đổi cho sân đang đá!', 'success', 'Lưu Thành Công');
        } else {
          showToast('💾 Đã lưu thông tin dịch vụ thành công! Ca đặt vẫn ở danh sách Chờ vào sân.', 'success', 'Lưu Dịch Vụ Thành Công');
        }
      } else {
        // TẠO CÁC ĐƠN ĐẶT SÂN MỚI TRÊN CSDL SQL SERVER (sp_ThemDonDatVaThanhToan)
        const pitchesToSave = selectedPitches.length > 0
          ? selectedPitches
          : [{
            pitch: sanBongList[0],
            startTime: '17:00',
            endTime: '18:30',
            durationMin: 90,
            price: 0,
          }];

        let lastCreatedId: any = null;
        for (let i = 0; i < pitchesToSave.length; i++) {
          const p = pitchesToSave[i];
          const isFirst = i === 0;
          const pitchDichVu = isFirst ? dichVuListPayload : [];
          const pitchDiscount = isFirst ? (discountAmount || 0) : 0;
          const pitchGrandTotal = Math.max(0, p.price + (isFirst ? totalServicePrice : 0) - pitchDiscount);

          try {
            const res = await fetch(`${API_BASE_URL}/dat-san/don-dat-thanh-toan`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ma_nguoi_dung: currentUser?.id || 1,
                ten_khach_hang: customerName.trim(),
                so_dien_thoai: customerPhone.trim(),
                ma_san: p.pitch.id,
                ngay_da: formattedDateISO,
                gio_bat_dau: p.startTime.length === 5 ? `${p.startTime}:00` : p.startTime,
                gio_ket_thuc: p.endTime.length === 5 ? `${p.endTime}:00` : p.endTime,
                tien_san: p.price,
                tong_tien: pitchGrandTotal,
                ghi_chu: customerName ? `Khách: ${customerName} - ${customerPhone}` : 'Khách đặt sân POS',
                trang_thai: 'DA_DAT',
                phuong_thuc: paymentMethod,
                loai_thanh_toan: null,
                so_tien: 0,
                trang_thai_gd: 'THANH_CONG',
                dich_vu_list: pitchDichVu,
                ma_voucher: isFirst ? (appliedVoucher?.ma_code || null) : null,
                tien_giam_gia: pitchDiscount,
              }),
            });
            const resData = await res.json();
            if (resData.success && resData.data?.id) {
              lastCreatedId = resData.data.id;
            }
          } catch (itemErr: any) {
            console.error('Lỗi khi gọi API đặt sân:', itemErr);
          }
        }

        const generatedId = lastCreatedId || Date.now();
        const newBookingRecord = {
          id: generatedId,
          ma_don_dat: generatedId,
          ma_san: pitchesToSave[0]?.pitch?.id,
          ten_san: selectedPitches.length > 0 ? selectedPitches.map((s) => s.pitch.ten_san).join(', ') : (pitchesToSave[0]?.pitch?.ten_san || 'Sân bóng'),
          ten_loai: pitchesToSave[0]?.pitch?.ten_loai || 'Sân bóng',
          ten_khach_hang: customerName.trim() || 'Khách vãng lai',
          so_dien_thoai: customerPhone.trim() || 'Chưa có SĐT',
          gio_bat_dau: selectedPitches[0]?.startTime || pitchesToSave[0]?.startTime || '17:00',
          gio_ket_thuc: selectedPitches[0]?.endTime || pitchesToSave[0]?.endTime || '18:30',
          ngay_da: formattedDateISO,
          tien_san: totalPitchPrice,
          dich_vu: serviceItems,
          chi_tiet_dich_vu: serviceItems,
          tong_tien: grandTotal,
          so_tien_da_tra: 0,
          trang_thai: 'DA_DAT',
          trang_thai_vao_san: 'CHO_VAO_SAN',
          da_vao_san: false,
          nguon_dat: 'pos',
          ngay_tao: new Date().toISOString(),
        };

        // Cập nhật ngay vào state để danh sách hiển thị lập tức
        setRawBookings((prev) => [newBookingRecord, ...prev.filter((x) => String(x.id || x.ma_don_dat) !== String(generatedId))]);
        setHistoryBookings((prev) => [newBookingRecord, ...prev.filter((x) => String(x.id || x.ma_don_dat) !== String(generatedId))]);

        addSyncOrder(newBookingRecord as any);
        showToast(`💾 Đã lưu đơn đặt sân #${generatedId} vào danh sách đã đặt!`, 'success', 'Lưu Đơn Thành Công');
      }
    } catch (apiErr) {
      console.error('Lỗi kết nối API đặt sân:', apiErr);
    }

    await fetchLichSan(formattedDateISO, sanBongList);
    await fetchHistory();
    handleClearOrder();
  };

  const handleNumpadPress = (val: string) => {
    if (val === 'C') {
      setCashReceivedInput('');
    } else if (val === 'BACK') {
      setCashReceivedInput((prev) => (prev ? prev.slice(0, -1) : ''));
    } else if (val === 'EXACT') {
      setCashReceivedInput(String(cashAmountDue));
    } else if (val === '+10K') {
      const cur = Number(cashReceivedInput || 0);
      setCashReceivedInput(String(cur + 10000));
    } else if (val === '+20K') {
      const cur = Number(cashReceivedInput || 0);
      setCashReceivedInput(String(cur + 20000));
    } else if (val === '+50K') {
      const cur = Number(cashReceivedInput || 0);
      setCashReceivedInput(String(cur + 50000));
    } else if (val === '+100K') {
      const cur = Number(cashReceivedInput || 0);
      setCashReceivedInput(String(cur + 100000));
    } else if (val === '+200K') {
      const cur = Number(cashReceivedInput || 0);
      setCashReceivedInput(String(cur + 200000));
    } else if (val === '+500K') {
      const cur = Number(cashReceivedInput || 0);
      setCashReceivedInput(String(cur + 500000));
    } else if (val === '00' || val === '000') {
      if (!cashReceivedInput || cashReceivedInput === '0') return;
      setCashReceivedInput((prev) => prev + val);
    } else {
      // Digit 0-9
      if (cashReceivedInput === '0' || !cashReceivedInput) {
        setCashReceivedInput(val);
      } else {
        setCashReceivedInput((prev) => prev + val);
      }
    }
  };

  const handleConfirmCashPayment = async () => {
    const received = Number(cashReceivedInput || 0);
    if (received < cashAmountDue) {
      showToast(`Tiền đã nhận (${received.toLocaleString('vi-VN')}đ) chưa đủ so với tiền cần trả (${cashAmountDue.toLocaleString('vi-VN')}đ)!`, 'error', 'Chưa Đủ Tiền');
      return;
    }

    const change = received - cashAmountDue;
    setIsCashCalculatorModalOpen(false);

    const paymentResult = await handlePayOrder(pendingCashPaymentInvoice, true, true);
    if (paymentResult === false) return;

    if (change > 0) {
      showToast(`💵 Tiền khách đưa: ${received.toLocaleString('vi-VN')}đ • Thối lại khách: ${change.toLocaleString('vi-VN')}đ`, 'info', 'Tiền Thừa Trả Khách');
    }
  };

  const handleCopyText = (text: string, label: string) => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(label);
      showToast(`Đã sao chép ${label} vào clipboard!`, 'info', 'Đã Sao Chép');
      setTimeout(() => setCopiedField(null), 2500);
    }
  };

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

  const handleDownloadQRCode = async (qrUrl: string, fileName: string = 'Sport247_VietQR_POS.png') => {
    if (!qrUrl) return;
    try {
      showToast('Đang tải ảnh mã QR VietQR...', 'info');
      const response = await fetch(qrUrl);
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
      showToast('Tải mã QR thành công!', 'success');
    } catch (_e) {
      window.open(qrUrl, '_blank');
    }
  };

  const handleConfirmQRPayment = async () => {
    if (pendingQRPaymentAction) {
      const completed = await pendingQRPaymentAction();
      if (completed) {
        setPendingQRPaymentAction(null);
        setIsQRPaymentModalOpen(false);
      }
      return;
    }
    const paymentResult = await handlePayOrder(pendingQRPaymentInvoice, true, true);
    if (paymentResult !== false) setIsQRPaymentModalOpen(false);
  };

  const handlePayOrder = async (invoiceToPay?: DonDatSanPOS, skipQRCheck: boolean = false, skipCashCheck: boolean = false) => {
    if (!invoiceToPay && selectedPitches.length === 0 && selectedServices.length === 0) {
      showToast('Giỏ hàng đang trống! Vui lòng chọn sân hoặc dịch vụ trước khi thanh toán.', 'warning', 'Giỏ Hàng Trống');
      return false;
    }

    if (paymentMethod === 'TIEN_MAT' && !skipCashCheck) {
      const orderTotal = invoiceToPay
        ? Math.max(0, Number(invoiceToPay.tong_tien || invoiceToPay.tien_san || 0) - Number(invoiceToPay.so_tien_da_tra || 0))
        : (amountDueToPay > 0 ? amountDueToPay : grandTotal);

      if (orderTotal <= 0) {
        showToast('Đơn đặt sân này đã thanh toán đủ 100%!', 'info', 'Đã Thanh Toán Đủ');
        return false;
      }
      setPendingCashPaymentInvoice(invoiceToPay);
      setCashAmountDue(orderTotal);
      setCashReceivedInput(String(orderTotal));
      setIsCashCalculatorModalOpen(true);
      return;
    }

    if (paymentMethod === 'CHUYEN_KHOAN' && !skipQRCheck) {
      const orderTotal = invoiceToPay
        ? Math.max(0, Number(invoiceToPay.tong_tien || invoiceToPay.tien_san || 0) - Number(invoiceToPay.so_tien_da_tra || 0))
        : (amountDueToPay > 0 ? amountDueToPay : grandTotal);

      if (orderTotal <= 0) {
        showToast('Đơn đặt sân này đã thanh toán đủ 100%!', 'info', 'Đã Thanh Toán Đủ');
        return false;
      }

      const rawMaDon = invoiceToPay
        ? (invoiceToPay.ma_don_dat || `HD${invoiceToPay.id}`)
        : (editingInvoiceId ? `HD${editingInvoiceId}` : `POS${Date.now().toString().slice(-6)}`);
      
      const cleanMaDon = String(rawMaDon).replace(/[^a-zA-Z0-9]/g, '');
      const transferContent = `TT POS ${cleanMaDon}`;
      const coSoId = resolvePOSFacilityId(invoiceToPay);
      if (!coSoId) {
        showToast('Hãy chọn một cơ sở hoặc sân thuộc cơ sở cụ thể trước khi tạo mã chuyển khoản.', 'warning', 'Chưa Chọn Cơ Sở');
        return false;
      }

      const khach = customerName.trim() || invoiceToPay?.ten_khach_hang || 'Khách vãng lai';
      const sdt = customerPhone.trim() || invoiceToPay?.so_dien_thoai || '';
      const san = selectedPitches.length > 0
        ? selectedPitches.map((s) => s.pitch.ten_san).join(', ')
        : (invoiceToPay?.ten_san || 'Dịch vụ tại quầy');
      const timeStr = selectedPitches.length > 0
        ? selectedPitches.map((s) => `${s.startTime}-${s.endTime}`).join(', ')
        : (invoiceToPay ? `${invoiceToPay.gio_bat_dau || ''} - ${invoiceToPay.gio_ket_thuc || ''}` : '');

      try {
        const bankInfo = await loadPOSBankInfo(coSoId);
        const qrImage = await generatePOSQRCode(bankInfo, orderTotal, transferContent);
        setQrBankInfo(bankInfo);
        setQrImageData(qrImage);
        setPendingQRPaymentAction(null);
        setPendingQRPaymentInvoice(invoiceToPay);
        setQrAmountDue(orderTotal);
        setQrTransferContent(transferContent);
        setQrOrderDetails({
          customerName: khach,
          customerPhone: sdt,
          pitchName: san,
          timeSlot: timeStr,
          date: formattedDateISO,
        });
        setIsQRPaymentModalOpen(true);
        return true;
      } catch (error: unknown) {
        showToast(getPOSRequestErrorMessage(error, 'Không thể tạo mã chuyển khoản cho cơ sở này.'), 'error', 'Thiếu Thông Tin Ngân Hàng');
        return false;
      }
    }

    const getPaymentSuccessMsg = (extraText = '') => {
      if (paymentMethod === 'CHUYEN_KHOAN') {
        return `✅ Khách đã chuyển khoản thành công!${extraText ? ` (${extraText})` : ''}`;
      }
      return `💵 Đã thanh toán tiền mặt thành công!${extraText ? ` (${extraText})` : ''}`;
    };

    if (invoiceToPay) {
      // Chuẩn bị tất cả các dạng ID có thể (số nguyên DB, chuỗi mã đơn IHD-...)
      const targetNumId = String(invoiceToPay.id || '');
      const targetMaDon = String(invoiceToPay.ma_don_dat || invoiceToPay.id || '');
      const orderTotal = Number(invoiceToPay.tong_tien || invoiceToPay.tien_san || 0);

      if (invoiceToPay.id && !String(invoiceToPay.id).startsWith('temp_')) {
        const coSoId = resolvePOSFacilityId(invoiceToPay);
        const amountDue = Math.max(0, orderTotal - Number(invoiceToPay.so_tien_da_tra || 0));
        if (!coSoId || amountDue <= 0) {
          showToast(!coSoId ? 'Không xác định được cơ sở nhận khoản thu.' : 'Đơn đặt sân này đã thanh toán đủ 100%.', 'error');
          return false;
        }
        try {
          const response = await fetch(`${API_BASE_URL}/thanh-toan/pos`, {
            method: 'POST',
            headers: getPOSAuthHeaders(),
            body: JSON.stringify({
              ma_don_dat: Number(invoiceToPay.id),
              ma_co_so: coSoId,
              phuong_thuc: paymentMethod,
              so_tien: amountDue,
            }),
          });
          const result = await response.json();
          if (!response.ok || !result.success) {
            showToast(result.message || 'Không thể ghi nhận khoản thu POS.', 'error', 'Thanh Toán Thất Bại');
            return false;
          }
        } catch (error: unknown) {
          showToast(getPOSRequestErrorMessage(error, 'Không thể kết nối để ghi nhận khoản thu POS.'), 'error', 'Thanh Toán Thất Bại');
          return false;
        }
      }

      // Hàm kiểm tra ID khớp theo cả 2 dạng (số nguyên DB và mã đơn hiển thị)
      const isMatchingId = (order: any): boolean => {
        const maDon = String(order.ma_don_dat || '');
        const numId = String(order.id || '');
        return (
          maDon === targetMaDon || maDon === targetNumId ||
          numId === targetNumId || numId === targetMaDon
        );
      };

      // Cập nhật functional update cho rawBookings & historyBookings
      setRawBookings((prevOrders) =>
        prevOrders.map((order) => {
          if (isMatchingId(order)) {
            return {
              ...order,
              trang_thai: 'da_thanh_toan',
              trang_thai_vao_san: 'DA_THANH_TOAN',
              so_tien_da_tra: orderTotal,
              da_thanh_toan: true,
            };
          }
          return order;
        })
      );

      setHistoryBookings((prevOrders) =>
        prevOrders.map((order) => {
          if (isMatchingId(order)) {
            return {
              ...order,
              trang_thai: 'da_thanh_toan',
              trang_thai_vao_san: 'DA_THANH_TOAN',
              so_tien_da_tra: orderTotal,
              da_thanh_toan: true,
            };
          }
          return order;
        })
      );

      updateSyncOrderStatus(targetMaDon, 'Đã thanh toán', {
        trang_thai: 'da_thanh_toan',
        trang_thai_vao_san: 'DA_THANH_TOAN',
        so_tien_da_tra: orderTotal,
        da_thanh_toan: true,
      });

      setSelectedInvoiceDetail(null);

      playNotificationChime();
      showToast(getPaymentSuccessMsg(`Đơn #${invoiceToPay.id}`), 'success', paymentMethod === 'CHUYEN_KHOAN' ? 'Chuyển Khoản Thành Công' : 'Thanh Toán Thành Công');

      // Ghi trạng thái thanh toán vào localStorage NGAY LẬP TỨC trước fetchLichSan
      // (tránh race condition: fetchLichSan đọc localStorage cũ rồi ghi đè state vừa update)
      try {
        const storedOrders = JSON.parse(localStorage.getItem('POS_ORDERS_DATA') || '[]');
        const updatedStored = (Array.isArray(storedOrders) ? storedOrders : []).map((o: any) => {
          if (isMatchingId(o)) {
            return { ...o, trang_thai: 'da_thanh_toan', trang_thai_vao_san: 'DA_THANH_TOAN', da_thanh_toan: true, so_tien_da_tra: orderTotal };
          }
          return o;
        });
        localStorage.setItem('POS_ORDERS_DATA', JSON.stringify(updatedStored));
      } catch (_e) { /* bở qua nếu localStorage không hỗ trợ */ }

      // Refresh bảng sân đang đá (ẩn nút Thanh Toán) & đưa hóa đơn vào Lịch Sử
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
      return true;
    }

    if (selectedPitches.length === 0 && selectedServices.length === 0) {
      showToast('Giỏ hàng đang trống! Vui lòng chọn sân hoặc dịch vụ trước khi thanh toán.', 'warning', 'Giỏ Hàng Trống');
      return false;
    }

    const serviceItems: ServiceItemOrder[] = selectedServices.map((item, idx) => ({
      id: item.id || idx + 1,
      ten_dich_vu: item.ten_dich_vu,
      so_luong: item.so_luong,
      don_gia: item.don_gia,
      thanh_tien: item.don_gia * item.so_luong,
    }));

    const dichVuListPayload = selectedServices.map((s) => ({
      ma_dich_vu: s.id,
      so_luong: s.so_luong,
    }));

    // TRƯỜNG HỢP 1: BÁN LẺ DỊCH VỤ / NƯỚC UỐNG TẠI QUẦY (KHÔNG ĐẶT SÂN) - THANH TOÁN NGAY
    if (selectedPitches.length === 0 && selectedServices.length > 0 && !editingInvoiceId) {
      try {
        const coSoId = resolvePOSFacilityId();
        if (!coSoId) {
          showToast('Hãy chọn cơ sở bán hàng trước khi thanh toán dịch vụ.', 'warning');
          return false;
        }
        const res = await fetch(`${API_BASE_URL}/dat-san/pos/ban-le-dich-vu`, {
          method: 'POST',
          headers: getPOSAuthHeaders(),
          body: JSON.stringify({
            ma_co_so: coSoId,
            ten_khach_hang: customerName.trim() || 'Khách lẻ quầy',
            so_dien_thoai: customerPhone.trim() || null,
            phuong_thuc: paymentMethod,
            ghi_chu: 'Bán lẻ dịch vụ / nước uống tại quầy (Đã thanh toán)',
            da_thanh_toan: true,
            dich_vu_list: dichVuListPayload,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          playNotificationChime();
          showToast(getPaymentSuccessMsg(`Đơn bán lẻ #${data.data?.id || ''}`), 'success', paymentMethod === 'CHUYEN_KHOAN' ? 'Chuyển Khoản Thành Công' : 'Thanh Toán Bán Lẻ');
        } else {
          showToast(data.message || 'Lỗi thanh toán bán lẻ', 'error');
          return false;
        }
      } catch (err: unknown) {
        console.error('Lỗi thanh toán bán lẻ:', err);
        showToast(getPOSRequestErrorMessage(err, 'Không thể ghi nhận thanh toán bán lẻ.'), 'error');
        return false;
      }
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
      handleClearOrder();
      return true;
    }

    // TRƯỜNG HỢP 2: CẬP NHẬT & THANH TOÁN CHO ĐƠN HIỆN CÓ / SÂN ĐANG ĐÁ (editingInvoiceId)
    if (editingInvoiceId && !String(editingInvoiceId).startsWith('temp_')) {
      try {
        const firstP = selectedPitches[0];
        const coSoId = resolvePOSFacilityId(invoiceToPay);
        const alreadyPaid = Number(loadedBookingState?.so_tien_da_tra || 0);
        if (!coSoId || !firstP?.pitch?.id) {
          showToast('Không xác định được sân và cơ sở để ghi nhận khoản thu.', 'error');
          return false;
        }
        const amountDue = Math.max(0, grandTotal - alreadyPaid);
        const res = await fetch(`${API_BASE_URL}/dat-san/pos/don-dat-thanh-toan/${editingInvoiceId}`, {
          method: 'PUT',
          headers: getPOSAuthHeaders(),
          body: JSON.stringify({
            ma_co_so: coSoId,
            kenh_thu: 'TAI_SAN',
            ma_nguoi_dung: currentUser?.id || 1,
            ten_khach_hang: customerName.trim(),
            so_dien_thoai: customerPhone.trim(),
            ma_san: firstP?.pitch.id || null,
            ngay_da: formattedDateISO,
            gio_bat_dau: (firstP?.startTime || '17:00').length === 5 ? `${firstP?.startTime}:00` : firstP?.startTime,
            gio_ket_thuc: (firstP?.endTime || '18:30').length === 5 ? `${firstP?.endTime}:00` : firstP?.endTime,
            tien_san: totalPitchPrice,
            tong_tien: grandTotal,
            ma_voucher: appliedVoucher?.ma_code || null,
            tien_giam_gia: discountAmount || 0,
            ghi_chu: customerName ? `Khách: ${customerName} - ${customerPhone}` : 'Khách sân đang đá',
            trang_thai: 'DA_THANH_TOAN',
            phuong_thuc: paymentMethod,
            loai_thanh_toan: 'TRA_HET',
            so_tien: amountDue,
            trang_thai_gd: 'THANH_CONG',
            dich_vu_list: dichVuListPayload,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          playNotificationChime();
          showToast(getPaymentSuccessMsg(`Đơn #${editingInvoiceId}`), 'success', paymentMethod === 'CHUYEN_KHOAN' ? 'Chuyển Khoản Thành Công' : 'Thanh Toán Thành Công');
        } else {
          showToast(data.message || 'Lỗi thanh toán đơn', 'error');
          return false;
        }
      } catch (err: unknown) {
        console.error('Lỗi khi thanh toán đơn đang sửa:', err);
        showToast(getPOSRequestErrorMessage(err, 'Không thể ghi nhận thanh toán đơn.'), 'error');
        return false;
      }

      updateSyncOrderStatus(editingInvoiceId, 'Đã thanh toán', {
        ten_khach_hang: customerName.trim() || 'Khách vãng lai',
        so_dien_thoai: customerPhone.trim() || 'Chưa có SĐT',
        dich_vu: serviceItems,
        tong_tien: grandTotal,
        trang_thai: 'Đã thanh toán',
      });

      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
      handleClearOrder();
      setActiveTab('pitch');
      return true;
    }

    // TRƯỜNG HỢP 3: TẠO ĐƠN ĐẶT SÂN MỚI VÀ THANH TOÁN (Từ Tab Home)
    try {
      const pitchesToPay = selectedPitches.length > 0
        ? selectedPitches
        : [{
          pitch: sanBongList[0],
          startTime: '17:00',
          endTime: '18:30',
          durationMin: 90,
          price: 0,
        }];

      for (let i = 0; i < pitchesToPay.length; i++) {
        const p = pitchesToPay[i];
        const isFirst = i === 0;
        const pitchDichVu = isFirst ? dichVuListPayload : [];
        const pitchDiscount = isFirst ? (discountAmount || 0) : 0;
        const pitchGrandTotal = Math.max(0, p.price + (isFirst ? totalServicePrice : 0) - pitchDiscount);
        const pitchAmountToCharge = (isOrderFullyPaid && isFirst) ? totalServicePrice : pitchGrandTotal;

        const coSoId = resolvePOSFacilityId({ ma_san: p.pitch.id });
        if (!coSoId) {
          throw new Error('Không xác định được cơ sở của sân đang thanh toán.');
        }
        const response = await fetch(`${API_BASE_URL}/dat-san/pos/don-dat-thanh-toan`, {
          method: 'POST',
          headers: getPOSAuthHeaders(),
          body: JSON.stringify({
            ma_co_so: coSoId,
            ma_nguoi_dung: currentUser?.id || 1,
            ten_khach_hang: customerName.trim(),
            so_dien_thoai: customerPhone.trim(),
            ma_san: p.pitch.id,
            ngay_da: formattedDateISO,
            gio_bat_dau: p.startTime.length === 5 ? `${p.startTime}:00` : p.startTime,
            gio_ket_thuc: p.endTime.length === 5 ? `${p.endTime}:00` : p.endTime,
            tien_san: p.price,
            tong_tien: pitchGrandTotal,
            ghi_chu: customerName ? `Khách: ${customerName} - ${customerPhone}` : 'Khách thanh toán trực tiếp POS',
            trang_thai: 'DA_THANH_TOAN',
            phuong_thuc: paymentMethod,
            loai_thanh_toan: 'TRA_HET',
            so_tien: pitchAmountToCharge,
            trang_thai_gd: 'THANH_CONG',
            dich_vu_list: pitchDichVu,
            ma_voucher: isFirst ? (appliedVoucher?.ma_code || null) : null,
            tien_giam_gia: pitchDiscount,
          }),
        });
        const responseData = await response.json();
        if (!response.ok || !responseData.success) {
          throw new Error(responseData.message || 'Không thể ghi nhận đơn POS.');
        }
      }
    } catch (apiErr) {
      console.error('Lỗi khi thanh toán đơn qua API:', apiErr);
      showToast((apiErr as Error).message || 'Không thể ghi nhận thanh toán POS.', 'error');
      return false;
    }

    const firstPayPitch = selectedPitches[0];
    const payStart = firstPayPitch ? firstPayPitch.startTime : '17:00';
    const payEnd = firstPayPitch ? firstPayPitch.endTime : '18:30';

    const newId = Date.now();
    const paidOrder: DonDatSanPOS = {
      id: newId,
      ma_don_dat: `HD-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`,
      ten_khach_hang: customerName.trim() || 'Khách vãng lai',
      so_dien_thoai: customerPhone.trim() || 'Chưa có SĐT',
      ten_san: selectedPitches.length > 0 ? selectedPitches.map((s) => s.pitch.ten_san).join(', ') : 'Quầy nước / Dịch vụ',
      gio_bat_dau: payStart,
      gio_ket_thuc: payEnd,
      ngay_da: formattedDateISO,
      tien_san: totalPitchPrice,
      dich_vu: serviceItems,
      tong_tien: grandTotal,
      trang_thai: 'dang_da',
      trang_thai_vao_san: 'DANG_DA',
      da_vao_san: true,
      nguon_dat: 'pos',
      ngay_tao: new Date().toISOString(),
    };
    addSyncOrder(paidOrder);
    playNotificationChime();
    showToast(getPaymentSuccessMsg(), 'success', paymentMethod === 'CHUYEN_KHOAN' ? 'Chuyển Khoản Thành Công' : 'Thanh Toán Thành Công');

    fetchLichSan(formattedDateISO, sanBongList);
    fetchHistory();
    if (socketRef.current?.connected) {
      socketRef.current.emit('unlock_all');
      socketRef.current.emit('booking_updated', {
        ten_khach_hang: customerName.trim() || 'Khách vãng lai',
        ngay_da: formattedDateISO
      });
    }
    handleClearOrder();
    return true;
  };

  const handleAddMoreService = (invoice: any) => {
    if (!invoice) return;

    // 1. Nạp lại sân từ hóa đơn vào selectedPitches (cột Order đa sân)
    const startT = (invoice.gio_bat_dau || '').substring(0, 5) || '17:00';
    const endT = (invoice.gio_ket_thuc || '').substring(0, 5) || '18:30';
    const [sh, sm] = startT.split(':').map(Number);
    const [eh, em] = endT.split(':').map(Number);
    const durMin = Math.max(1, (eh * 60 + (em || 0)) - (sh * 60 + (sm || 0)));

    const matchedSan = sanBongList.find((s) => s.id === invoice.ma_san || s.ten_san === invoice.ten_san);
    const unitPrice = matchedSan ? Number(matchedSan.don_gia_phut) : 5000;
    const pitchPrice = Number(invoice.tien_san || (durMin * unitPrice));

    const targetPitch: SanBong = matchedSan || {
      id: Number(invoice.ma_san || invoice.id || 1),
      ma_loai_san: 1,
      ten_san: invoice.ten_san || 'Sân bóng',
      ten_loai: invoice.ten_loai || 'Sân bóng',
      don_gia_phut: unitPrice,
      trang_thai: 'SAN_SANG',
    };

    setSelectedPitches([
      {
        pitch: targetPitch,
        startTime: startT,
        endTime: endT,
        durationMin: durMin,
        price: pitchPrice,
      },
    ]);

    // 2. Nạp lại danh sách dịch vụ từ hóa đơn vào giỏ hàng
    const bookingId = invoice.ma_don_dat || invoice.id;
    const soTienDaTra = Number(invoice.so_tien_da_tra || 0);
    const tongTien = Number(invoice.tong_tien || pitchPrice);
    const rawStatus = (invoice.trang_thai || invoice.trang_thai_thanh_toan || '').toUpperCase().replace(/\s+/g, '_');
    const isPaid = (soTienDaTra > 0 && soTienDaTra >= tongTien);
    const effectivePaid = isPaid && soTienDaTra < tongTien ? tongTien : soTienDaTra;

    let remainingServicePaid = Math.max(0, effectivePaid - pitchPrice);
    const loadedSvc: SelectedServiceItem[] = [];
    const initialSvcList: SelectedServiceItem[] = [];
    const rawServices = invoice.chi_tiet_dich_vu || invoice.dich_vu_da_dung || invoice.dich_vu || [];

    if (Array.isArray(rawServices) && rawServices.length > 0) {
      rawServices.forEach((dv: any) => {
        const svcId = Number(dv.id || dv.ma_dich_vu || 0);
        const matched = dichVuList.find((d) => Number(d.id) === svcId);
        const unitPrice = Number(dv.don_gia || dv.gia_luc_ban || dv.price || matched?.don_gia || 0);
        const qty = Number(dv.so_luong || dv.quantity || 1);
        const lineTotal = unitPrice * qty;

        let paidQty = 0;
        if (dv.so_luong_da_tra !== undefined && dv.so_luong_da_tra !== null && Number(dv.so_luong_da_tra) > 0) {
          paidQty = Math.min(qty, Number(dv.so_luong_da_tra));
        } else if (isPaid || remainingServicePaid >= lineTotal) {
          paidQty = qty;
          remainingServicePaid = Math.max(0, remainingServicePaid - lineTotal);
        } else if (remainingServicePaid > 0 && unitPrice > 0) {
          paidQty = Math.min(qty, Math.floor(remainingServicePaid / unitPrice));
          remainingServicePaid = Math.max(0, remainingServicePaid - (paidQty * unitPrice));
        }

        const svcItem: SelectedServiceItem = {
          id: svcId || dv.id || dv.ma_dich_vu,
          ten_dich_vu: dv.ten_dich_vu || dv.name || matched?.ten_dich_vu || 'Dịch vụ',
          so_luong: qty,
          don_gia: unitPrice,
          don_vi: dv.don_vi_tinh || dv.don_vi || matched?.don_vi_tinh || 'Phần',
          so_luong_da_tra: paidQty,
        };

        loadedSvc.push(svcItem);
        initialSvcList.push({ ...svcItem });
      });
    }
    setSelectedServices(loadedSvc);

    // 3. Nạp thông tin khách hàng & lưu ID hóa đơn đang sửa
    setCustomerName(invoice.ten_khach_hang || '');
    setCustomerPhone(invoice.so_dien_thoai || '');
    setEditingInvoiceId(bookingId);

    const isPlaying = Boolean(
      invoice.da_vao_san === 1 ||
      invoice.da_vao_san === true ||
      rawStatus === 'DANG_DA' ||
      invoice.trang_thai_vao_san === 'DANG_DA'
    );

    setLoadedBookingState({
      id: bookingId,
      ma_don_dat: bookingId,
      trang_thai: isPaid ? 'Đã thanh toán' : (effectivePaid > 0 ? 'Đã cọc' : (isPlaying ? 'Đang đá' : 'Chờ thanh toán')),
      isPaid,
      da_vao_san: isPlaying,
      so_tien_da_tra: effectivePaid,
      tong_tien: tongTien,
      initialServices: initialSvcList,
      ten_san: invoice.ten_san,
      gio_da: `${startT} - ${endT}`,
      ngay_da: invoice.ngay_da,
    });

    // 4. Đóng chi tiết modal (nếu có) & chuyển sang Tab Dịch vụ với Cột Order tự động mở
    setSelectedInvoiceDetail(null);
    setActiveTab('services');
    showToast(`🛒 Đã mở giỏ hàng gọi dịch vụ cho ${invoice.ten_san || 'sân'}!`, 'info', 'Thêm Dịch Vụ');
  };

  const handleSelectBookingForPayment = (invoice: any) => {
    if (!invoice) return;

    // 1. Nạp lại sân từ hóa đơn vào selectedPitches (cột Order đa sân)
    const startT = (invoice.gio_bat_dau || '').substring(0, 5) || '17:00';
    const endT = (invoice.gio_ket_thuc || '').substring(0, 5) || '18:30';
    const [sh, sm] = startT.split(':').map(Number);
    const [eh, em] = endT.split(':').map(Number);
    const durMin = Math.max(1, (eh * 60 + (em || 0)) - (sh * 60 + (sm || 0)));

    const matchedSan = sanBongList.find((s) => s.id === invoice.ma_san || s.ten_san === invoice.ten_san);
    const unitPrice = matchedSan ? Number(matchedSan.don_gia_phut) : 5000;
    const pitchPrice = Number(invoice.tien_san || (durMin * unitPrice));

    const targetPitch: SanBong = matchedSan || {
      id: Number(invoice.ma_san || invoice.id || 1),
      ma_loai_san: 1,
      ten_san: invoice.ten_san || 'Sân bóng',
      ten_loai: invoice.ten_loai || 'Sân bóng',
      don_gia_phut: unitPrice,
      trang_thai: 'SAN_SANG',
    };

    setSelectedPitches([
      {
        pitch: targetPitch,
        startTime: startT,
        endTime: endT,
        durationMin: durMin,
        price: pitchPrice,
      },
    ]);

    // 2. Nạp lại danh sách dịch vụ từ hóa đơn vào giỏ hàng
    const bookingId = invoice.ma_don_dat || invoice.id;
    const soTienDaTra = Number(invoice.so_tien_da_tra || 0);
    const tongTien = Number(invoice.tong_tien || pitchPrice);
    const rawStatus = (invoice.trang_thai || invoice.trang_thai_thanh_toan || '').toUpperCase().replace(/\s+/g, '_');
    const isPaid = (soTienDaTra > 0 && soTienDaTra >= tongTien);
    const effectivePaid = isPaid && soTienDaTra < tongTien ? tongTien : soTienDaTra;

    let remainingServicePaid = Math.max(0, effectivePaid - pitchPrice);
    const loadedSvc: SelectedServiceItem[] = [];
    const initialSvcList: SelectedServiceItem[] = [];
    const rawServices = invoice.chi_tiet_dich_vu || invoice.dich_vu_da_dung || invoice.dich_vu || [];

    if (Array.isArray(rawServices) && rawServices.length > 0) {
      rawServices.forEach((dv: any) => {
        const svcId = Number(dv.id || dv.ma_dich_vu || 0);
        const matched = dichVuList.find((d) => Number(d.id) === svcId);
        const unitPrice = Number(dv.don_gia || dv.gia_luc_ban || dv.price || matched?.don_gia || 0);
        const qty = Number(dv.so_luong || dv.quantity || 1);
        const lineTotal = unitPrice * qty;

        let paidQty = 0;
        if (dv.so_luong_da_tra !== undefined && dv.so_luong_da_tra !== null && Number(dv.so_luong_da_tra) > 0) {
          paidQty = Math.min(qty, Number(dv.so_luong_da_tra));
        } else if (isPaid || remainingServicePaid >= lineTotal) {
          paidQty = qty;
          remainingServicePaid = Math.max(0, remainingServicePaid - lineTotal);
        } else if (remainingServicePaid > 0 && unitPrice > 0) {
          paidQty = Math.min(qty, Math.floor(remainingServicePaid / unitPrice));
          remainingServicePaid = Math.max(0, remainingServicePaid - (paidQty * unitPrice));
        }

        const svcItem: SelectedServiceItem = {
          id: svcId || dv.id || dv.ma_dich_vu,
          ten_dich_vu: dv.ten_dich_vu || dv.name || matched?.ten_dich_vu || 'Dịch vụ',
          so_luong: qty,
          don_gia: unitPrice,
          don_vi: dv.don_vi_tinh || dv.don_vi || matched?.don_vi_tinh || 'Phần',
          so_luong_da_tra: paidQty,
        };

        loadedSvc.push(svcItem);
        initialSvcList.push({ ...svcItem });
      });
    }
    setSelectedServices(loadedSvc);

    // 3. Nạp thông tin khách hàng & lưu ID hóa đơn đang sửa
    setCustomerName(invoice.ten_khach_hang || '');
    setCustomerPhone(invoice.so_dien_thoai || '');
    setEditingInvoiceId(bookingId);

    const isPlaying = Boolean(
      invoice.da_vao_san === 1 ||
      invoice.da_vao_san === true ||
      rawStatus === 'DANG_DA' ||
      invoice.trang_thai_vao_san === 'DANG_DA'
    );

    setLoadedBookingState({
      id: bookingId,
      ma_don_dat: bookingId,
      trang_thai: isPaid ? 'Đã thanh toán' : (effectivePaid > 0 ? 'Đã cọc' : (isPlaying ? 'Đang đá' : 'Chờ thanh toán')),
      isPaid,
      da_vao_san: isPlaying,
      so_tien_da_tra: effectivePaid,
      tong_tien: tongTien,
      initialServices: initialSvcList,
      ten_san: invoice.ten_san,
      gio_da: `${startT} - ${endT}`,
      ngay_da: invoice.ngay_da,
    });

    // 4. Chuyển sang Tab Home (Lịch đặt & POS) để thấy rõ Cột Thông tin Order
    setSelectedInvoiceDetail(null);
    setActiveTab('home');
    showToast(`💳 Đã chuyển đơn #${bookingId} sang Order để thanh toán!`, 'info', 'Thanh Toán Đơn');
  };

  // --- CÁC HÀM XỬ LÝ GIA HẠN THỜI GIAN SÂN ĐANG ĐÁ & CHUYỂN SÂN ĐÁ TIẾP ---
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

  const handleOpenExtendModal = (booking: any) => {
    if (!booking) return;
    setExtendingBooking(booking);
    setExtendMinutes(30);
    setExtendCheckResult(null);
    setSelectedAlternativePitch(null);
    setExtendPayNow(false);
    setExtendPaymentMethod('TIEN_MAT');
    setIsExtendingModalOpen(true);
    checkPitchExtension(booking.ma_don_dat || booking.id, 30);
  };

  const handleChangeExtendMinutes = (minutes: number) => {
    setExtendMinutes(minutes);
    if (extendingBooking) {
      checkPitchExtension(extendingBooking.ma_don_dat || extendingBooking.id, minutes);
    }
  };

  const handleConfirmExtendSamePitch = async () => {
    if (!extendingBooking || !extendCheckResult) return;
    const maDonDat = Number(extendingBooking.ma_don_dat || extendingBooking.id);
    const coSoId = resolvePOSFacilityId({ ma_san: Number(extendingBooking.ma_san) });
    if (!coSoId) {
      showToast('Không xác định được cơ sở của đơn gia hạn.', 'error');
      return;
    }

    const submitExtension = async (): Promise<boolean> => {
      try {
        const res = await fetch(`${API_BASE_URL}/dat-san/xac-nhan-gia-han`, {
          method: 'POST',
          headers: getPOSAuthHeaders(),
          body: JSON.stringify({
            ma_don_dat: maDonDat,
            ma_co_so: coSoId,
            so_phut_them: extendMinutes,
            da_thanh_toan_luon: extendPayNow,
            phuong_thuc: extendPaymentMethod,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          showToast(data.message || 'Không thể gia hạn sân này!', 'error');
          return false;
        }
        showToast(data.message || `⚽ Đã gia hạn thêm ${extendMinutes} phút cho sân thành công!`, 'success', 'Gia Hạn Thành Công');
        setIsExtendingModalOpen(false);
        fetchLichSan(formattedDateISO, sanBongList);
        fetchHistory();
        return true;
      } catch (err: unknown) {
        console.error('Lỗi handleConfirmExtendSamePitch:', err);
        showToast(getPOSRequestErrorMessage(err, 'Lỗi khi xác nhận gia hạn!'), 'error');
        return false;
      }
    };

    if (extendPayNow && extendPaymentMethod === 'CHUYEN_KHOAN' && Number(extendCheckResult.tien_san_them) > 0) {
      try {
        const bankInfo = await loadPOSBankInfo(coSoId);
        const qrImage = await generatePOSQRCode(bankInfo, Number(extendCheckResult.tien_san_them), `TT GH${maDonDat}`);
        setQrBankInfo(bankInfo);
        setQrImageData(qrImage);
        setPendingQRPaymentInvoice(undefined);
        setPendingQRPaymentAction(() => submitExtension);
        setQrAmountDue(Number(extendCheckResult.tien_san_them));
        setQrTransferContent(`TT GH${maDonDat}`);
        setQrOrderDetails({
          customerName: extendingBooking.ten_khach_hang || 'Khách tại sân',
          customerPhone: extendingBooking.so_dien_thoai || '',
          pitchName: extendingBooking.ten_san || '',
          timeSlot: `${extendingBooking.gio_bat_dau || ''} - ${extendCheckResult.gio_ket_thuc_moi || ''}`,
          date: formattedDateISO,
        });
        setIsQRPaymentModalOpen(true);
      } catch (error: unknown) {
        showToast(getPOSRequestErrorMessage(error, 'Không thể tạo mã chuyển khoản cho cơ sở này.'), 'error', 'Thiếu Thông Tin Ngân Hàng');
      }
      return;
    }

    await submitExtension();
  };

  const handleConfirmSwitchPitch = async () => {
    if (!extendingBooking || !selectedAlternativePitch || !extendCheckResult) return;
    const maSanMoi = Number(selectedAlternativePitch.id || selectedAlternativePitch.ma_san);
    const coSoId = resolvePOSFacilityId({ ma_san: maSanMoi });
    const soTien = extendPayNow ? Number(selectedAlternativePitch.tien_san_du_kien || 0) : 0;
    if (!coSoId) {
      showToast('Không xác định được cơ sở của sân thay thế.', 'error');
      return;
    }

    const submitSwitch = async (): Promise<boolean> => {
      try {
        const res = await fetch(`${API_BASE_URL}/dat-san/chuyen-san-da-tiep`, {
          method: 'POST',
          headers: getPOSAuthHeaders(),
          body: JSON.stringify({
            ma_don_cu: Number(extendingBooking.ma_don_dat || extendingBooking.id),
            ma_san_moi: maSanMoi,
            gio_bat_dau: extendCheckResult.gio_ket_thuc_cu,
            gio_ket_thuc: extendCheckResult.gio_ket_thuc_moi,
            phuong_thuc: extendPaymentMethod,
            so_tien: soTien,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          showToast(data.message || 'Không thể chuyển sân!', 'error');
          return false;
        }
        showToast(data.message || '⚽ Đã chuyển khách sang sân khác đá tiếp thành công!', 'success', 'Chuyển Sân Mới');
        setIsExtendingModalOpen(false);
        fetchLichSan(formattedDateISO, sanBongList);
        fetchHistory();
        return true;
      } catch (err: unknown) {
        console.error('Lỗi handleConfirmSwitchPitch:', err);
        showToast(getPOSRequestErrorMessage(err, 'Lỗi khi chuyển sân đá tiếp!'), 'error');
        return false;
      }
    };

    if (extendPayNow && extendPaymentMethod === 'CHUYEN_KHOAN' && soTien > 0) {
      try {
        const bankInfo = await loadPOSBankInfo(coSoId);
        const transferContent = `TT DS${maSanMoi}`;
        const qrImage = await generatePOSQRCode(bankInfo, soTien, transferContent);
        setQrBankInfo(bankInfo);
        setQrImageData(qrImage);
        setPendingQRPaymentInvoice(undefined);
        setPendingQRPaymentAction(() => submitSwitch);
        setQrAmountDue(soTien);
        setQrTransferContent(transferContent);
        setQrOrderDetails({
          customerName: extendingBooking.ten_khach_hang || 'Khách tại sân',
          customerPhone: extendingBooking.so_dien_thoai || '',
          pitchName: selectedAlternativePitch.ten_san || '',
          timeSlot: `${extendCheckResult.gio_ket_thuc_cu || ''} - ${extendCheckResult.gio_ket_thuc_moi || ''}`,
          date: formattedDateISO,
        });
        setIsQRPaymentModalOpen(true);
      } catch (error: unknown) {
        showToast(getPOSRequestErrorMessage(error, 'Không thể tạo mã chuyển khoản cho cơ sở này.'), 'error', 'Thiếu Thông Tin Ngân Hàng');
      }
      return;
    }

    await submitSwitch();
  };

  // Mở Modal Xác Nhận Kết Thúc Trận Đấu
  const handleOpenFinishMatchModal = (item: any) => {
    const bookingObj = item.booking || item;
    const bookingId = String(bookingObj.ma_don_dat || bookingObj.id || item.ma_don_dat || item.id || '');

    // Tìm booking mới nhất từ state để kiểm tra trạng thái thanh toán chính xác nhất
    const latestBooking = bookingId
      ? [...rawBookings, ...historyBookings].find((r: any) => {
        const rId = String(r.id || r.ma_don_dat || '');
        return rId === bookingId && rId !== '';
      }) || bookingObj
      : bookingObj;

    const isPaid = isBookingPaid(latestBooking);

    if (!isPaid) {
      // Nếu chưa thanh toán -> Nạp thông tin sang cột Order bên mục Home để tiến hành thanh toán
      handleSelectBookingToOrder(latestBooking, 'home', '⚠️ Ca đặt này chưa thanh toán! Đã chuyển sang Thông tin Order để thanh toán.');
      return;
    }

    setMatchToFinish(item);
    setIsFinishMatchModalOpen(true);
  };

  // Xác nhận Kết Thúc Trận Đấu -> Gọi API giải phóng sân và mở lại các ô giờ trên lịch
  const handleConfirmFinishMatch = async () => {
    if (!matchToFinish) return;
    const bookingId = matchToFinish.ma_don_dat || matchToFinish.booking?.id || matchToFinish.booking?.ma_don_dat || matchToFinish.id;
    setIsFinishingMatch(true);

    // 1. Cập nhật state cục bộ ngay lập tức để giải phóng các ô giờ và dọn sân đang đá tức thì
    const markAsFinished = (order: any) => {
      const currentId = String(order.ma_don_dat || order.id);
      return currentId === String(bookingId)
        ? {
          ...order,
          trang_thai: 'HOAN_THANH',
          da_vao_san: false,
          trang_thai_vao_san: 'HOAN_THANH',
        }
        : order;
    };
    setRawBookings((prev) => prev.map(markAsFinished));
    setHistoryBookings((prev) => prev.map(markAsFinished));

    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/ket-thuc-tran-dau`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ma_don_dat: bookingId }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('⚽ Đã kết thúc trận đấu và giải phóng các khung giờ trên sân thành công!', 'success', 'Kết Thúc Trận Đấu');
        setIsFinishMatchModalOpen(false);
        setMatchToFinish(null);
        if (socketRef.current?.connected) {
          socketRef.current.emit('unlock_all');
          socketRef.current.emit('booking_updated', { ma_don_dat: bookingId });
        }
        await fetchLichSan(formattedDateISO, sanBongList);
        await fetchHistory();
      } else {
        showToast(data.message || 'Lỗi khi kết thúc trận đấu!', 'error');
      }
    } catch (err: any) {
      console.error('Lỗi khi kết thúc trận đấu:', err);
      showToast('Lỗi kết nối khi kết thúc trận đấu!', 'error');
    } finally {
      setIsFinishingMatch(false);
    }
  };

  // Nạp thông tin đơn đặt sân trong ngày vào cột Order (Mục Sân Đang Đá / Chờ Vào Sân)
  const handleSelectBookingToOrder = (
    rawInput: any,
    targetTab: 'services' | 'home' = 'services',
    customToastMessage?: string
  ) => {
    if (!rawInput) return;
    const invoice = rawInput.booking || rawInput;

    // 1. Nạp sân bóng vào selectedPitches
    const startT = (invoice.gio_bat_dau || '').substring(0, 5) || '17:00';
    const endT = (invoice.gio_ket_thuc || '').substring(0, 5) || '18:30';
    const [sh, sm] = startT.split(':').map(Number);
    const [eh, em] = endT.split(':').map(Number);
    const durMin = Math.max(1, (eh * 60 + (em || 0)) - (sh * 60 + (sm || 0)));

    const matchedSan = sanBongList.find((s) => s.id === invoice.ma_san || s.ten_san === invoice.ten_san || s.id === rawInput.san?.id || s.ten_san === rawInput.san?.ten_san);
    const unitPrice = matchedSan ? Number(matchedSan.don_gia_phut) : 5000;
    const pitchPrice = Number(invoice.tien_san || (durMin * unitPrice));

    const targetPitch: SanBong = matchedSan || rawInput.san || {
      id: Number(invoice.ma_san || invoice.id || 1),
      ma_loai_san: 1,
      ten_san: invoice.ten_san || 'Sân bóng',
      ten_loai: invoice.ten_loai || 'Sân bóng',
      don_gia_phut: unitPrice,
      trang_thai: 'SAN_SANG',
    };

    setSelectedPitches([
      {
        pitch: targetPitch,
        startTime: startT,
        endTime: endT,
        durationMin: durMin,
        price: pitchPrice,
      },
    ]);

    // 2. Nạp dịch vụ đi kèm
    const bookingId = invoice.ma_don_dat || invoice.id || rawInput.ma_don_dat || rawInput.id;
    const bId = String(bookingId || '');
    const freshFromState = bId
      ? [...rawBookings, ...historyBookings].find((r: any) => {
        const rId = String(r.id || r.ma_don_dat || '');
        return rId === bId && rId !== '';
      })
      : null;

    const rawServices = freshFromState?.chi_tiet_dich_vu ||
      freshFromState?.dich_vu_da_dung ||
      freshFromState?.dich_vu ||
      invoice.chi_tiet_dich_vu ||
      invoice.dich_vu_da_dung ||
      invoice.dich_vu ||
      rawInput.chi_tiet_dich_vu ||
      rawInput.dich_vu ||
      [];

    const sourceObj = freshFromState || invoice;
    const soTienDaTra = Number(sourceObj.so_tien_da_tra || invoice.so_tien_da_tra || rawInput.so_tien_da_tra || 0);
    const tongTien = Number(sourceObj.tong_tien || invoice.tong_tien || pitchPrice);
    const rawStatus = (sourceObj.trang_thai || invoice.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
    const isPaid = (soTienDaTra > 0 && soTienDaTra >= tongTien) ||
      sourceObj.da_thanh_toan === true ||
      invoice.da_thanh_toan === true ||
      (!rawStatus.includes('DA_COC') && !rawStatus.includes('CHO') && (rawStatus.includes('DA_THANH_TOAN') || rawStatus.includes('THANH_TOAN') || rawStatus === 'HOAN_THANH'));

    const effectivePaid = isPaid && soTienDaTra < tongTien ? tongTien : soTienDaTra;

    // Phân bổ số tiền đã trả cho dịch vụ (sau khi trừ tiền sân)
    let remainingServicePaid = Math.max(0, effectivePaid - pitchPrice);
    const loadedSvc: SelectedServiceItem[] = [];
    const initialSvcList: SelectedServiceItem[] = [];

    if (Array.isArray(rawServices) && rawServices.length > 0) {
      rawServices.forEach((dv: any) => {
        const svcId = Number(dv.id || dv.ma_dich_vu || 0);
        const matched = dichVuList.find((d) => Number(d.id) === svcId);
        const unitPrice = Number(dv.don_gia || dv.gia_luc_ban || dv.price || matched?.don_gia || 0);
        const qty = Number(dv.so_luong || dv.quantity || 1);
        const lineTotal = unitPrice * qty;

        let paidQty = 0;
        if (dv.so_luong_da_tra !== undefined && dv.so_luong_da_tra !== null && Number(dv.so_luong_da_tra) > 0) {
          paidQty = Math.min(qty, Number(dv.so_luong_da_tra));
        } else if (isPaid || remainingServicePaid >= lineTotal) {
          paidQty = qty;
          remainingServicePaid = Math.max(0, remainingServicePaid - lineTotal);
        } else if (remainingServicePaid > 0 && unitPrice > 0) {
          paidQty = Math.min(qty, Math.floor(remainingServicePaid / unitPrice));
          remainingServicePaid = Math.max(0, remainingServicePaid - (paidQty * unitPrice));
        }

        const svcItem: SelectedServiceItem = {
          id: svcId || dv.id || dv.ma_dich_vu,
          ten_dich_vu: dv.ten_dich_vu || dv.name || matched?.ten_dich_vu || 'Dịch vụ',
          so_luong: qty,
          don_gia: unitPrice,
          don_vi: dv.don_vi_tinh || dv.don_vi || matched?.don_vi_tinh || 'Phần',
          so_luong_da_tra: paidQty,
        };

        loadedSvc.push(svcItem);
        initialSvcList.push({ ...svcItem });
      });
    }
    setSelectedServices(loadedSvc);

    // 3. Nạp thông tin khách hàng & số tiền đã trả
    setCustomerName(invoice.ten_khach_hang || rawInput.ten_khach_hang || '');
    setCustomerPhone(invoice.so_dien_thoai || rawInput.so_dien_thoai || '');
    setEditingInvoiceId(bookingId);

    const isPlaying = Boolean(
      sourceObj.da_vao_san === 1 ||
      sourceObj.da_vao_san === true ||
      rawStatus === 'DANG_DA' ||
      String(sourceObj.trang_thai_vao_san || '').toUpperCase() === 'DANG_DA' ||
      invoice.da_vao_san === 1 ||
      invoice.da_vao_san === true ||
      invoice.trang_thai === 'DANG_DA' ||
      String(invoice.trang_thai_vao_san || '').toUpperCase() === 'DANG_DA'
    );

    setLoadedBookingState({
      id: bookingId,
      ma_don_dat: bookingId,
      trang_thai: isPaid ? 'Đã thanh toán' : (effectivePaid > 0 ? 'Đã cọc' : (isPlaying ? 'Đang đá' : 'Chờ thanh toán')),
      isPaid,
      da_vao_san: isPlaying,
      so_tien_da_tra: effectivePaid,
      tong_tien: tongTien,
      initialServices: initialSvcList,
      ten_san: targetPitch.ten_san,
      gio_da: `${startT} - ${endT}`,
      ngay_da: invoice.ngay_da,
    });

    setSelectedInvoiceDetail(null);
    setIsOrderSidebarCollapsed(false);
    setActiveTab(targetTab);

    if (customToastMessage) {
      showToast(customToastMessage, 'info', targetTab === 'home' ? 'Thông Tin Order' : 'Thông Tin Sân');
    } else if (targetTab === 'services') {
      showToast(`📋 Đã nạp thông tin ${targetPitch.ten_san} và mở mục Dịch vụ!`, 'info', 'Gọi Dịch Vụ Sân Đang Đá');
    } else {
      showToast(`📋 Đã nạp thông tin đơn #${bookingId} vào Thông tin Order!`, 'info', 'Thông Tin Order');
    }
  };

  return {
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
    rawBookings,
    setRawBookings,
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
    filterLoaiSan,
    setFilterLoaiSan,
    filterSanId,
    setFilterSanId,
    isFilterLoaiSanOpen,
    setIsFilterLoaiSanOpen,
    isFilterSanOpen,
    setIsFilterSanOpen,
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
    historyFilterPaymentMethod,
    setHistoryFilterPaymentMethod,
    invoicesFilterPaymentMethod,
    setInvoicesFilterPaymentMethod,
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
    currentMinutesTick,
    setCurrentMinutesTick,
    toastMessage,
    setToastMessage,
    syncOrders,
    addSyncOrder,
    updateSyncOrderStatus,
    isDarkMode,
    setIsDarkMode,
    toggleTheme,
    router,
    isLoadedFromStorageRef,
    filterCoSoRef,
    filterLoaiSanRef,
    filterSanRef,
    notificationRef,
    unreadNotificationCount,
    isCustomResizedRef,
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
    currentlyPlayingPitches,
    allTodayBookings,
    filteredHistoryList,
    pendingInvoices,
    fetchLichSan,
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
    handleToggleSlotFromMatrix,
    handleUpdatePitchTime,
    handleQuickExtendPitch,
    handleRemovePitch,
    handleRemoveSlot,
    handleAddServiceToCart,
    handleUpdateServiceQuantity,
    handleRemoveService,
    handleClearOrder,
    totalPitchPrice,
    totalServicePrice,
    discountAmount,
    grandTotal,
    isOrderFullyPaid,
    amountDueToPay,
    checkVoucherAllowedForCoSo,
    handleApplyVoucherFromList,
    handleApplyCustomCode,
    handleApplyQuickDiscount,
    handleRemoveVoucher,
    hasAddedExtraServices,
    handleCheckInPitch,
    handleVaoSan,
    handleOpenVaoSanModal,
    handleConfirmVaoSan,
    handleOpenPaymentModal,
    handleDirectCheckIn,
    handleSaveOrder,
    handleNumpadPress,
    handleConfirmCashPayment,
    handleCopyText,
    getPOSAuthHeaders,
    getPOSRequestErrorMessage,
    resolvePOSFacilityId,
    loadPOSBankInfo,
    generatePOSQRCode,
    handleDownloadQRCode,
    handleConfirmQRPayment,
    handlePayOrder,
    handleAddMoreService,
    handleSelectBookingForPayment,
    checkPitchExtension,
    handleOpenExtendModal,
    handleChangeExtendMinutes,
    handleConfirmExtendSamePitch,
    handleConfirmSwitchPitch,
    handleOpenFinishMatchModal,
    handleConfirmFinishMatch,
    handleSelectBookingToOrder
  };
}

export type PosCtx = ReturnType<typeof usePosSystem>;
