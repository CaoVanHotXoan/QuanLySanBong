import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { googleLogout } from '@react-oauth/google';
import {
  Search,
  Sun,
  Moon,
  User,
  LogOut,
  History,
  Phone,
  LayoutDashboard,
  ShieldCheck,
  ChevronDown,
  LandPlot,
  Menu,
  X,
  CalendarDays,
  Newspaper,
  Info,
  Globe,
  Lock
} from 'lucide-react';
import { useAppTheme } from '@/hooks/useAppTheme';
import Login, { AuthUser } from '@/pages/Login/login';
import Profile from '@/pages/profile';

// Logo hình con chim (Đại học Lạc Hồng) đồng bộ toàn bộ trang web
const SoccerBallIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <img
    src="/logo-bird-transparent.png"
    alt="Logo"
    className={`${className} object-contain`}
  />
);

interface HeaderNavProps {
  activeTab?: 'home' | 'schedule' | 'map' | 'news' | 'software' | 'about' | 'contact';
}

export default function HeaderNav({ activeTab = 'home' }: HeaderNavProps) {
  const router = useRouter();
  const { isDarkMode, toggleTheme } = useAppTheme(true);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [userDropdownOpen, setUserDropdownOpen] = useState<boolean>(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [loginInitialRegister, setLoginInitialRegister] = useState<boolean>(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const userDropdownRef = useRef<HTMLDivElement>(null);
  const authSessionRef = useRef<number>(0);

  // Khôi phục thông tin đăng nhập từ localStorage giống hệt index.tsx
  const syncCurrentUser = async () => {
    const reqSession = authSessionRef.current;
    try {
      const savedAuthUser = localStorage.getItem('auth_user');
      const token = typeof window !== 'undefined'
        ? (localStorage.getItem('auth_token') || localStorage.getItem('token') || '')
        : '';

      if (savedAuthUser) {
        const parsed: any = JSON.parse(savedAuthUser);
        const normalized: AuthUser = {
          ...parsed,
          ho_ten: parsed.ho_ten || parsed.hoTen || '',
          email: parsed.email || '',
          so_dien_thoai: parsed.so_dien_thoai || parsed.soDienThoai || '',
          dia_chi: parsed.dia_chi || parsed.diaChi || '',
          anh_dai_dien: parsed.anh_dai_dien || parsed.avatarUrl || ''
        };
        setCurrentUser(normalized);

        // Luôn đồng bộ vai trò, quyền chủ sân và thông tin mới nhất từ CSDL (sau khi Admin duyệt)
        if (token) {
          try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/auth/me`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            // Tránh ghi đè ngược nếu người dùng vừa bấm Đăng xuất trong lúc request đang chạy
            if (reqSession !== authSessionRef.current || !localStorage.getItem('auth_user')) {
              return;
            }
            if (data.success && data.data) {
              const updated = {
                ...normalized,
                ...data.data,
                anh_dai_dien: data.data.anh_dai_dien || normalized.anh_dai_dien,
                ho_ten: data.data.ho_ten || normalized.ho_ten,
                vai_tro: data.data.vai_tro || data.data.TenVaiTro || normalized.vai_tro,
                MaVaiTro: data.data.MaVaiTro ?? (normalized as any).MaVaiTro
              };
              const nextStr = JSON.stringify(updated);
              if (nextStr !== savedAuthUser) {
                localStorage.setItem('auth_user', nextStr);
                try {
                  localStorage.setItem('soccer_current_user', nextStr);
                } catch (_e) {}
              }
              setCurrentUser(updated);
            }
          } catch (e) {}
        }
      } else {
        const savedSoccerUser = localStorage.getItem('soccer_current_user');
        if (savedSoccerUser) {
          const parsed = JSON.parse(savedSoccerUser);
          const normalized: AuthUser = {
            ...parsed,
            ho_ten: parsed.ho_ten || parsed.hoTen || '',
            email: parsed.email || '',
            anh_dai_dien: parsed.anh_dai_dien || parsed.avatarUrl || ''
          };
          setCurrentUser(normalized);
        } else {
          setCurrentUser(null);
        }
      }
    } catch (e) {
      console.error('Lỗi khi đọc auth_user:', e);
      setCurrentUser(null);
    }
  };

  useEffect(() => {
    syncCurrentUser();

    const authKeys = new Set(['auth_user', 'auth_token', 'token', 'soccer_current_user']);
    const handleStorageChange = (e?: any) => {
      if (e && e.type === 'storage') {
        const key = e.key;
        if (key !== null && key !== undefined && !authKeys.has(key)) return;
      }
      syncCurrentUser();
    };
    const handleFocus = () => {
      syncCurrentUser();
    };
    const handleExternalLogout = () => {
      authSessionRef.current += 1;
      setCurrentUser(null);
      setUserDropdownOpen(false);
      setIsProfileModalOpen(false);
      setIsMobileMenuOpen(false);
    };

    window.addEventListener('app:user-updated', handleStorageChange);
    window.addEventListener('app:logout', handleExternalLogout);
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('app:user-updated', handleStorageChange);
      window.removeEventListener('app:logout', handleExternalLogout);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Lắng nghe click ngoài để đóng dropdown menu
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    };

    if (userDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [userDropdownOpen]);

  const handleLogout = () => {
    authSessionRef.current += 1;
    try {
      localStorage.removeItem('auth_user');
      localStorage.removeItem('auth_token');
      localStorage.removeItem('token');
      localStorage.removeItem('soccer_current_user');
    } catch (_e) {}
    try {
      googleLogout();
    } catch (_e) {}
    setCurrentUser(null);
    setUserDropdownOpen(false);
    setIsProfileModalOpen(false);
    setIsMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('app:logout'));
    }
  };

  // Xác định quyền quản trị viên / chủ sân / nhân viên
  const normalizedRole = (currentUser?.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
  const maVaiTroNum = (currentUser as any)?.MaVaiTro;
  const isUserAdmin =
    normalizedRole === 'ADMIN' ||
    normalizedRole === 'QUAN_TRI_VIEN' ||
    maVaiTroNum === 1 ||
    (currentUser?.email || '').toLowerCase() === 'admin@gmail.com' ||
    (currentUser?.email || '').toLowerCase() === 'xoancao2.0@gmail.com';
  const isUserChuSan = normalizedRole === 'CHU_SAN' || normalizedRole === 'CHUSAN' || maVaiTroNum === 4;
  const isUserChuSanOrAdmin = isUserAdmin || isUserChuSan;
  const isUserStaffOrAdmin =
    isUserAdmin ||
    isUserChuSan ||
    normalizedRole === 'STAFF' ||
    normalizedRole === 'NHAN_VIEN' ||
    normalizedRole === 'NHANVIEN' ||
    maVaiTroNum === 2;
  const isPosLockedByPkg = Boolean(
    !isUserAdmin &&
    isUserStaffOrAdmin &&
    Number((currentUser as any)?.so_co_so_so_huu || 0) > 0 &&
    Number((currentUser as any)?.co_man_hinh_quay_pos ?? 0) === 0
  );

  const navLinks = [
    { key: 'home', label: '🏠 Trang chủ', href: '/' },
    { key: 'schedule', label: '📅 Đặt sân', href: '/dat-san' },
    { key: 'map', label: '🗺️ Bản Đồ', href: '/ban-do' },
    { key: 'news', label: '📰 Tin Tức', href: '/tin-tuc' },
    { key: 'software', label: '💻 Phần mềm', href: '/phan-mem' },
    { key: 'about', label: 'ℹ️ About Us', href: '/about-us' },
    { key: 'contact', label: '📞 Liên Hệ', href: '/lien-he' },
  ];

  return (
    <>
      <header className={`fixed top-0 left-0 right-0 z-50 backdrop-blur-md transition-colors duration-300 border-b shadow-sm ${
        isDarkMode ? 'bg-slate-950/90 border-slate-800 text-slate-100' : 'bg-white/90 border-slate-200 text-slate-900'
      }`}>
        {/* TẦNG 1: LOGO, TÌM KIẾM, THEME & TÀI KHOẢN */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            
            {/* Logo Thương Hiệu */}
            <Link href="/" className="flex items-center gap-3 cursor-pointer group shrink-0">
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-700 flex items-center justify-center overflow-hidden shadow-md group-hover:scale-105 transition-transform p-1">
                <SoccerBallIcon className="w-full h-full" />
              </div>
              <div className="flex flex-col">
                <span className={`text-xl font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-950'}`}>
                  SPORT<span className="text-emerald-500">247</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-500 -mt-1">
                  Sân Thể Thao 24/7
                </span>
              </div>
            </Link>



            {/* Hành động: Dark/Light Mode & Auth */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Nút bật/tắt Theme (Hiện trên Desktop, trên Mobile chuyển vào menu nổi rút) */}
              <button
                type="button"
                onClick={toggleTheme}
                suppressHydrationWarning
                title={isDarkMode ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối"}
                className={`hidden lg:flex p-2 sm:p-2.5 rounded-2xl border transition-all duration-300 items-center justify-center group shadow-sm hover:scale-105 active:scale-95 cursor-pointer ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-700 text-amber-400 hover:bg-slate-800 hover:border-amber-400/50'
                    : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200 hover:text-emerald-600'
                }`}
              >
                {isDarkMode ? (
                  <Sun className="w-4 h-4 text-amber-400 group-hover:rotate-45 transition-transform duration-300" />
                ) : (
                  <Moon className="w-4 h-4 text-emerald-600 group-hover:-rotate-12 transition-transform duration-300" />
                )}
              </button>

              {/* Khu vực Người Dùng / Đăng nhập */}
              {currentUser ? (
                <div className="relative" ref={userDropdownRef}>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !userDropdownOpen;
                      setUserDropdownOpen(next);
                      if (next) syncCurrentUser();
                    }}
                    className={`flex items-center gap-2 p-1 sm:pr-3 rounded-full border transition-all cursor-pointer ${
                      isDarkMode
                        ? 'bg-slate-900 border-emerald-800/50 hover:border-emerald-500/60'
                        : 'bg-slate-100 border-slate-300 hover:border-emerald-500'
                    }`}
                  >
                    {currentUser.anh_dai_dien ? (
                      <img
                        src={currentUser.anh_dai_dien}
                        alt={currentUser.ho_ten || 'Avatar'}
                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border border-emerald-500/40 shadow-inner shrink-0"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          const fallback = e.currentTarget.parentElement?.querySelector('.header-avatar-fallback');
                          if (fallback) (fallback as HTMLElement).style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div
                      className={`header-avatar-fallback w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 items-center justify-center font-bold text-slate-950 text-xs shadow-inner ${
                        currentUser.anh_dai_dien ? 'hidden' : 'flex'
                      }`}
                    >
                      {currentUser.ho_ten ? currentUser.ho_ten.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div className="text-left hidden xl:block">
                      <p className={`text-xs font-semibold leading-tight ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                        {currentUser.ho_ten}
                      </p>
                    </div>
                    <ChevronDown className={`w-3.5 h-3.5 hidden sm:block ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`} />
                  </button>

                  {/* Dropdown Menu User */}
                  {userDropdownOpen && (
                    <div className={`absolute right-0 mt-3 w-64 rounded-2xl border shadow-2xl p-2 z-50 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150 ${
                      isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                    }`}>
                      {/* Nút đi tới Dashboard Chủ sân cho Chủ sân & Admin */}
                      {isUserChuSanOrAdmin && (
                        <a
                          href="/chusan-dashboard"
                          onClick={(e) => {
                            e.preventDefault();
                            setUserDropdownOpen(false);
                            router.push('/chusan-dashboard');
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-black rounded-xl transition-all text-left cursor-pointer mb-1 shadow-sm ${
                            isDarkMode 
                              ? 'text-cyan-300 hover:text-white hover:bg-cyan-900/60 bg-cyan-950/50 border border-cyan-500/40' 
                              : 'text-cyan-700 hover:text-cyan-950 hover:bg-cyan-100 bg-cyan-50 border border-cyan-300'
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <LandPlot className="w-4 h-4 text-cyan-500 shrink-0" />
                            <span className="truncate">🏟️ Dashboard Chủ Sân</span>
                          </span>
                          {(currentUser as any)?.ten_goi_dich_vu && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[9px] font-black shrink-0">
                              {String((currentUser as any).ten_goi_dich_vu).split(' - ')[0]}
                            </span>
                          )}
                        </a>
                      )}

                      {/* Nút đi tới Management System cho Nhân viên, Chủ sân & Admin */}
                      {isUserStaffOrAdmin && (
                        isPosLockedByPkg ? (
                          <button
                            type="button"
                            disabled
                            title={`Màn hình quầy POS mở từ Gói 2 - Tiêu Chuẩn trở lên (Hiện tại: ${(currentUser as any)?.ten_goi_dich_vu || 'Gói 1 - Cơ Bản'})`}
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-black rounded-xl text-left cursor-not-allowed mb-1 opacity-60 border ${
                              isDarkMode
                                ? 'text-slate-400 bg-slate-800/60 border-slate-700'
                                : 'text-slate-500 bg-slate-100 border-slate-300'
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                              <span className="truncate font-black">Quản Lý Sân (POS)</span>
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 text-[9px] font-black shrink-0">
                              🔒 Gói 2+
                            </span>
                          </button>
                        ) : (
                          <a
                            href="/management-system"
                            onClick={(e) => {
                              e.preventDefault();
                              setUserDropdownOpen(false);
                              router.push('/management-system');
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-black rounded-xl transition-all text-left cursor-pointer mb-1 shadow-sm ${
                              isDarkMode 
                                ? 'text-emerald-300 hover:text-white hover:bg-emerald-900/60 bg-emerald-950/50 border border-emerald-500/40' 
                                : 'text-emerald-700 hover:text-emerald-950 hover:bg-emerald-100 bg-emerald-50 border border-emerald-300'
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              <LandPlot className="w-4 h-4 text-emerald-500 shrink-0" />
                              <span className="truncate font-black">⚡ Quản Lý Sân (POS)</span>
                            </span>
                          </a>
                        )
                      )}

                      {/* Nút đi tới Dashboard cho Admin */}
                      {isUserAdmin && (
                        <a
                          href="/Dashboard"
                          onClick={(e) => {
                            e.preventDefault();
                            setUserDropdownOpen(false);
                            router.push('/Dashboard');
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-black rounded-xl transition-all text-left cursor-pointer mb-1 shadow-sm ${
                            isDarkMode 
                              ? 'text-purple-300 hover:text-white hover:bg-purple-900/60 bg-purple-950/50 border border-purple-500/40' 
                              : 'text-purple-700 hover:text-purple-950 hover:bg-purple-100 bg-purple-50 border border-purple-300'
                          }`}
                        >
                          <ShieldCheck className="w-4 h-4 text-purple-500 shrink-0" />
                          <span>🛡️ Trang Quản Trị (Dashboard)</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          setIsProfileModalOpen(true);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl transition-colors text-left cursor-pointer ${
                          isDarkMode ? 'text-slate-300 hover:text-emerald-400 hover:bg-slate-800/60' : 'text-slate-700 hover:text-emerald-600 hover:bg-slate-100'
                        }`}
                      >
                        <User className="w-4 h-4 text-emerald-500" />
                        Thông tin tài khoản
                      </button>

                      <Link
                        href="/history"
                        onClick={() => setUserDropdownOpen(false)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl transition-colors text-left cursor-pointer ${
                          isDarkMode ? 'text-slate-300 hover:text-emerald-400 hover:bg-slate-800/60' : 'text-slate-700 hover:text-emerald-600 hover:bg-slate-100'
                        }`}
                      >
                        <History className="w-4 h-4 text-emerald-500" />
                        Lịch sử đặt sân
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-500 rounded-xl transition-colors text-left mt-1 border-t cursor-pointer ${
                          isDarkMode ? 'hover:bg-rose-950/40 border-slate-800/60' : 'hover:bg-rose-50 border-slate-100'
                        }`}
                      >
                        <LogOut className="w-4 h-4 text-rose-500" />
                        Đăng xuất
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginInitialRegister(false);
                      setIsLoginModalOpen(true);
                    }}
                    className="login-trigger-btn cursor-pointer"
                  >
                    Đăng nhập
                  </button>
                </div>
              )}

              {/* Hamburger Button (Mobile & Tablet) */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className={`p-2 rounded-xl border block lg:hidden transition-all duration-200 cursor-pointer ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                    : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                }`}
                aria-label="Toggle mobile menu"
              >
                {isMobileMenuOpen ? (
                  <X className="w-5 h-5 text-emerald-500" />
                ) : (
                  <Menu className="w-5 h-5" />
                )}
              </button>
            </div>

          </div>
        </div>

        {/* TẦNG 2: SUB-NAVBAR MENU ĐIỀU HƯỚNG (Ẩn trên Mobile & Tablet, chỉ hiện trên PC >= 1024px) */}
        <div className={`hidden lg:block transition-colors duration-300 border-t ${
          isDarkMode ? 'bg-slate-950/70 border-slate-900' : 'bg-slate-100/80 border-slate-200'
        }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-11 flex items-center justify-between overflow-x-auto">
            <nav className="flex items-center gap-1 sm:gap-2 shrink-0 py-1">
              {navLinks.map((link) => {
                const isActive = activeTab === link.key;
                return (
                  <Link
                    key={link.key}
                    href={link.href}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      isActive
                        ? isDarkMode
                          ? 'text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 hover:bg-emerald-900/50'
                          : 'text-emerald-700 bg-emerald-100 border border-emerald-300 hover:bg-emerald-200'
                        : isDarkMode
                        ? 'text-slate-300 hover:text-emerald-400 hover:bg-slate-900/80 font-semibold'
                        : 'text-slate-700 hover:text-emerald-600 hover:bg-slate-200 font-semibold'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="hidden lg:flex items-center gap-4 text-[11px] font-semibold text-slate-400 shrink-0">
              <span className={`flex items-center gap-1.5 ${isDarkMode ? 'text-slate-300' : 'text-slate-800 font-bold'}`}>
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                Hotline Đặt Sân: <strong className="text-emerald-700 dark:text-emerald-500 font-mono text-xs">0816344504</strong>
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ==========================================
          FLOATING MOBILE DROPDOWN POPOVER (KIỂU NỔI RÚT GIỐNG LAYOUT MẪU ĐỎ)
          ========================================== */}
      {/* Lớp phủ Backdrop trong suốt (Click ra ngoài tự đóng) */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/25 backdrop-blur-[2px] z-50 lg:hidden animate-in fade-in duration-200"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Floating Card nổi rút dưới header (Mobile & Tablet: lg:hidden) */}
      <div
        className={`fixed top-[66px] right-3 sm:right-4 z-50 w-64 max-w-[calc(100vw-24px)] rounded-3xl border shadow-2xl p-4 sm:p-5 lg:hidden transition-all duration-300 ease-out origin-top-right ${
          isDarkMode
            ? 'bg-slate-900/95 border-slate-800 text-white shadow-black/60 backdrop-blur-xl'
            : 'bg-white/95 border-slate-200 text-slate-900 shadow-slate-900/15 backdrop-blur-xl'
        } ${
          isMobileMenuOpen
            ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'
        }`}
      >
        {/* Navigation Links */}
        <nav className="flex flex-col space-y-1">
          {navLinks.map((link) => {
            const isActive = activeTab === link.key;
            return (
              <Link
                key={link.key}
                href={link.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-sm font-black transition-all ${
                  isActive
                    ? isDarkMode
                      ? 'text-emerald-400 bg-emerald-950/50 border border-emerald-500/30'
                      : 'text-emerald-700 bg-emerald-100/90 border border-emerald-300'
                    : isDarkMode
                    ? 'text-slate-200 hover:text-emerald-400 hover:bg-slate-800/80 active:bg-slate-800'
                    : 'text-slate-800 hover:text-emerald-600 hover:bg-emerald-50 active:bg-emerald-100'
                }`}
              >
                <span>{link.label}</span>
              </Link>
            );
          })}

          {/* Management / Admin shortcut for staff/admin on mobile */}
          {currentUser && (
            <>
              {isUserStaffOrAdmin && (
                isPosLockedByPkg ? (
                  <button
                    type="button"
                    disabled
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-black border mt-1 cursor-not-allowed opacity-60 ${
                      isDarkMode
                        ? 'bg-slate-800/60 border-slate-700 text-slate-400'
                        : 'bg-slate-100 border-slate-300 text-slate-500'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 text-amber-500" />
                      <span>Quản Lý Sân (POS)</span>
                    </span>
                    <span className="text-[10px] text-amber-500">🔒 Gói 2+</span>
                  </button>
                ) : (
                  <Link
                    href="/management-system"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-black transition-all border mt-1 ${
                      isDarkMode
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    <LandPlot className="w-3.5 h-3.5" />
                    <span>⚡ Quản Lý Sân (POS)</span>
                  </Link>
                )
              )}
              {isUserChuSanOrAdmin && (
                <Link
                  href="/chusan-dashboard"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-black transition-all border ${
                    isDarkMode
                      ? 'bg-cyan-500/15 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/25'
                      : 'bg-cyan-50 border-cyan-300 text-cyan-800 hover:bg-cyan-100'
                  }`}
                >
                  <LandPlot className="w-3.5 h-3.5" />
                  <span>🏟️ Dashboard Chủ Sân</span>
                </Link>
              )}
              {isUserAdmin && (
                <Link
                  href="/Dashboard"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-black transition-all border ${
                    isDarkMode
                      ? 'bg-purple-500/15 border-purple-500/30 text-purple-300 hover:bg-purple-500/25'
                      : 'bg-purple-50 border-purple-300 text-purple-800 hover:bg-purple-100'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>🛡️ Dashboard Admin</span>
                </Link>
              )}
            </>
          )}
        </nav>

        {/* Thông tin người dùng nếu đã đăng nhập */}
        {currentUser && (
          <div className={`mt-2.5 pt-2.5 border-t space-y-2 ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
            <div className="flex items-center gap-2 px-1">
              {currentUser.anh_dai_dien ? (
                <img
                  src={currentUser.anh_dai_dien}
                  alt={currentUser.ho_ten || 'Avatar'}
                  className="w-7 h-7 rounded-full object-cover border border-emerald-500/50 shadow-sm shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-emerald-500 text-slate-950 font-black flex items-center justify-center text-xs shrink-0">
                  {currentUser.ho_ten ? currentUser.ho_ten.charAt(0).toUpperCase() : 'U'}
                </div>
              )}
              <div className="overflow-hidden flex-1">
                <p className={`text-xs font-black truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  {currentUser.ho_ten}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleLogout();
                  setIsMobileMenuOpen(false);
                }}
                className={`p-1.5 rounded-lg border text-rose-500 transition-colors cursor-pointer ${
                  isDarkMode ? 'border-rose-900/60 bg-rose-500/10 hover:bg-rose-500/20' : 'border-rose-200 bg-rose-50 hover:bg-rose-100'
                }`}
                title="Đăng xuất"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Thanh công cụ đáy card: Nút Đổi Theme Sáng/Tối + Nút Quả Địa Cầu Ngôn Ngữ (Chuẩn 100% Layout Mẫu Đỏ) */}
        <div className={`mt-3 pt-3 border-t flex items-center gap-2.5 ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
          <button
            type="button"
            onClick={toggleTheme}
            className={`w-11 h-11 rounded-2xl border flex items-center justify-center transition-all cursor-pointer shadow-sm hover:scale-105 active:scale-95 ${
              isDarkMode
                ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-750'
                : 'bg-[#faf6ee] border-amber-200/60 text-slate-700 hover:bg-[#f5ede0]'
            }`}
            title={isDarkMode ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
          >
            {isDarkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-700" />}
          </button>

          <button
            type="button"
            onClick={() => {
              // Thao tác ngôn ngữ
            }}
            className={`w-11 h-11 rounded-2xl border flex items-center justify-center transition-all cursor-pointer shadow-sm hover:scale-105 active:scale-95 ${
              isDarkMode
                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                : 'bg-[#faf6ee] border-amber-200/60 text-slate-700 hover:bg-[#f5ede0]'
            }`}
            title="Ngôn ngữ: Tiếng Việt"
          >
            <Globe className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Profile Modal */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md overflow-hidden">
          <div className="relative w-full max-w-2xl max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
            <Profile
              onClose={() => {
                setIsProfileModalOpen(false);
                syncCurrentUser();
              }}
              onUpdateUser={(updated) => {
                const normalized: AuthUser = {
                  ...updated,
                  ho_ten: updated.ho_ten || updated.hoTen || '',
                  email: updated.email || '',
                  so_dien_thoai: updated.so_dien_thoai || updated.soDienThoai || '',
                  dia_chi: updated.dia_chi || updated.diaChi || ''
                };
                setCurrentUser(normalized);
              }}
              onLogout={handleLogout}
              initialData={{
                hoTen: currentUser?.ho_ten || '',
                email: currentUser?.email || '',
                soDienThoai: currentUser?.so_dien_thoai || '',
                diaChi: currentUser?.dia_chi || currentUser?.diaChi || '',
                avatarUrl: currentUser?.anh_dai_dien,
              }}
            />
          </div>
        </div>
      )}

      {/* Login / Register Modal */}
      <Login
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        initialRegister={loginInitialRegister}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          setIsLoginModalOpen(false);
        }}
      />
    </>
  );
}
